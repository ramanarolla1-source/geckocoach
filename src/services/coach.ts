import { GoogleGenerativeAI } from "@google/generative-ai";
import { TokenOverview, formatUsd } from "./coingecko";

export interface BeginnerFaq {
  question: string;
  answer: string;
  docLabel: string;
  docUrl: string;
}

export interface CoachResponse {
  faqs: BeginnerFaq[];
  communityChannels: {
    label: string;
    description: string;
    url: string;
  }[];
  source: "gemini-live" | "deterministic-live";
}

const faqCache = new Map<string, { expiresAt: number; data: CoachResponse }>();

const OFFICIAL_COMMUNITY_CHANNELS = [
  {
    label: "CoinGecko A-to-Z Glossary",
    description: "Official definitions for Market Cap, FDV, Liquidity, and DeFi terms.",
    url: "https://www.coingecko.com/en/glossary",
  },
  {
    label: "CoinGecko Official FAQ",
    description: "How CoinGecko calculates prices, trust scores, and supply metrics.",
    url: "https://www.coingecko.com/en/faq",
  },
  {
    label: "Official CoinGecko Discord",
    description: "Ask extra questions directly in CoinGecko's verified community server.",
    url: "https://discord.com/invite/EhrkaCH",
  },
  {
    label: "Official CoinGecko Subreddit",
    description: "Community discussions and beginner Q&A on r/coingecko.",
    url: "https://www.reddit.com/r/coingecko/",
  },
  {
    label: "CoinGecko Help Center (Submit a Ticket)",
    description: "Contact CoinGecko support for official data or account inquiries.",
    url: "https://support.coingecko.com",
  },
];

function buildFallbackFaqs(token: TokenOverview): BeginnerFaq[] {
  const topPool = token.topPools[0];
  const poolUrl = topPool?.address
    ? `https://www.geckoterminal.com/solana/pools/${topPool.address}`
    : "https://www.coingecko.com/en/glossary";

  const mcapText =
    token.marketCapUsd !== null
      ? `${token.symbol}'s Market Cap is ${formatUsd(token.marketCapUsd)} compared to an FDV of ${formatUsd(token.fdvUsd)}.`
      : `${token.symbol}'s Market Cap is currently unverified (null), while its FDV is ${formatUsd(token.fdvUsd)}.`;

  return [
    {
      question: `Is ${token.symbol} "cheap" or "expensive" at ${formatUsd(token.priceUsd)}?`,
      answer: `Avoid judging a coin by its single-token price alone. ${mcapText} Compare Market Cap rather than unit price so you don't fall for unit bias.`,
      docLabel: "Read: Market Cap vs. Unit Price in CoinGecko Glossary",
      docUrl: "https://www.coingecko.com/en/glossary",
    },
    {
      question: `How much real cash is in ${token.symbol}'s Solana pool right now?`,
      answer: `${token.symbol} currently has ${formatUsd(token.totalReserveUsd)} in pool liquidity${topPool ? ` (led by ${topPool.name} on ${topPool.dex})` : ""}. Think of this as the actual cash in the vending machine—trades that are large relative to this reserve will suffer worse prices (slippage).`,
      docLabel: "Inspect Live Solana Pool on GeckoTerminal",
      docUrl: poolUrl,
    },
    {
      question: `What does ${token.symbol}'s 24h trading activity tell a beginner?`,
      answer: `Over the past 24 hours, ${token.symbol} recorded ${formatUsd(token.volume24hUsd)} in trading volume. Steady volume relative to liquidity means active buyers and sellers are present rather than a stagnant pool.`,
      docLabel: "Read: How CoinGecko Methodology & Volume Work",
      docUrl: "https://www.coingecko.com/en/methodology",
    },
    {
      question: `Where can I verify ${token.symbol} or ask follow-up questions if I'm still unsure?`,
      answer: `Cross-check the exact Solana mint address (${token.mint.slice(0, 6)}...${token.mint.slice(-4)}) on CoinGecko/GeckoTerminal before trading, and use the official Discord or Help Center links below if you have extra doubts.`,
      docLabel: "Open CoinGecko Official FAQ & Support Guide",
      docUrl: "https://www.coingecko.com/en/faq",
    },
  ];
}

export async function generateBeginnerCoach(
  token: TokenOverview,
  customQuestion?: string
): Promise<CoachResponse> {
  const cacheKey = `${token.mint}:${customQuestion || "default"}`;
  const hit = faqCache.get(cacheKey);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.data;
  }

  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const topPool = token.topPools[0];
  const poolUrl = topPool?.address
    ? `https://www.geckoterminal.com/solana/pools/${topPool.address}`
    : "https://www.coingecko.com/en/glossary";

  if (!geminiKey || geminiKey === "your_gemini_api_key") {
    const fallback: CoachResponse = {
      faqs: buildFallbackFaqs(token),
      communityChannels: OFFICIAL_COMMUNITY_CHANNELS,
      source: "deterministic-live",
    };
    faqCache.set(cacheKey, { expiresAt: Date.now() + 60_000, data: fallback });
    return fallback;
  }

  try {
    const genAI = new GoogleGenerativeAI(geminiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `You are GeckoCoach, a supportive, jargon-free AI mentor helping a complete crypto beginner understand live CoinGecko data for a Solana token.
You are NOT giving financial advice and NOT teaching an A-to-Z textbook—just helping them understand what the numbers in front of them mean and pointing them to official CoinGecko resources.

Live CoinGecko Telemetry for ${token.name} (${token.symbol}):
- Solana Mint: ${token.mint}
- Spot Price: ${formatUsd(token.priceUsd)} (24h change: ${token.priceChange24h.toFixed(2)}%)
- Market Cap: ${formatUsd(token.marketCapUsd)}
- Fully Diluted Valuation (FDV): ${formatUsd(token.fdvUsd)}
- 24h Trading Volume: ${formatUsd(token.volume24hUsd)}
- Pool Liquidity (Reserve USD): ${formatUsd(token.totalReserveUsd)}
- Top Pool: ${topPool ? `${topPool.name} on ${topPool.dex} (${topPool.buys24h} buys / ${topPool.sells24h} sells in 24h)` : "N/A"}
- GT Score: ${token.gtScore !== null ? `${Math.round(token.gtScore)}/100` : "Unscored"}
${customQuestion ? `\nThe beginner also asked this specific question: "${customQuestion}" — make Question 1 directly answer their question using the live numbers above.` : ""}

Return ONLY valid JSON with this exact schema:
{
  "faqs": [
    {
      "question": "Short beginner-friendly question citing ${token.symbol}",
      "answer": "2-3 clear plain-English sentences citing the exact live numbers above and using simple everyday analogies. Do not give buy/sell financial advice.",
      "docLabel": "Short action label to read more on CoinGecko",
      "docUrl": "Choose the single best URL from: https://www.coingecko.com/en/glossary | https://www.coingecko.com/en/faq | https://www.coingecko.com/en/methodology | ${poolUrl}"
    }
  ]
}
Generate exactly 4 helpful FAQs.`;

    const result = await model.generateContent(prompt);
    const parsed = JSON.parse(result.response.text());
    const faqs: BeginnerFaq[] = Array.isArray(parsed?.faqs) ? parsed.faqs.slice(0, 4) : buildFallbackFaqs(token);

    const response: CoachResponse = {
      faqs,
      communityChannels: OFFICIAL_COMMUNITY_CHANNELS,
      source: "gemini-live",
    };
    faqCache.set(cacheKey, { expiresAt: Date.now() + 120_000, data: response });
    return response;
  } catch {
    const fallback: CoachResponse = {
      faqs: buildFallbackFaqs(token),
      communityChannels: OFFICIAL_COMMUNITY_CHANNELS,
      source: "deterministic-live",
    };
    return fallback;
  }
}
