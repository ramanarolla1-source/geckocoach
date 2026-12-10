export interface JargonItem {
  id: string;
  term: string;
  liveValue: string;
  plainMeaning: string;
  analogy: string;
  status: "healthy" | "caution" | "info";
}

export interface PoolSummary {
  address: string;
  name: string;
  dex: string;
  reserveUsd: number;
  volume24hUsd: number;
  priceUsd: number;
  buys24h: number;
  sells24h: number;
  poolCreatedAt: string | null;
}

export interface TokenOverview {
  mint: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  coingeckoCoinId: string | null;
  priceUsd: number;
  priceChange24h: number;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number;
  totalReserveUsd: number;
  gtScore: number | null;
  description: string | null;
  websites: string[];
  twitterHandle: string | null;
  topPools: PoolSummary[];
  jargonList: JargonItem[];
  rawJsonSpotlight: Record<string, unknown>;
}

export interface CategoryTourItem {
  step: number;
  category: string;
  mint: string;
  name: string;
  symbol: string;
  priceUsd: number;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number;
  whatToLookFor: string;
  practicalUseTip: string;
  jsonSpotlight: Record<string, unknown>;
}

interface CacheEntry<T> {
  expiresAt: number;
  data: T;
}

const cache = new Map<string, CacheEntry<unknown>>();
const CACHE_TTL_MS = 60_000;

export const PRESET_TOKENS: Record<string, string> = {
  SOL: "So11111111111111111111111111111111111111112",
  USDC: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
};

const CATEGORY_ROSTER = [
  {
    step: 1,
    category: "Layer-1 Native Coin",
    mint: "So11111111111111111111111111111111111111112",
    fallbackName: "Wrapped SOL",
    fallbackSymbol: "SOL",
    whatToLookFor: "Deep liquidity across major exchanges and Solana DEXs, keeping price aligned across pools.",
    practicalUseTip: "Use SOL on CoinGecko as your baseline benchmark—compare other Solana tokens against SOL's 24h move.",
  },
  {
    step: 2,
    category: "Fiat-Backed Stablecoin",
    mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
    fallbackName: "USD Coin",
    fallbackSymbol: "USDC",
    whatToLookFor: "Price anchored tightly around $1.00 with massive pool reserves and near-zero 24h % volatility.",
    practicalUseTip: "Check USDC pool reserves on CoinGecko to verify a trading pair has deep cash backing before swapping.",
  },
  {
    step: 3,
    category: "DeFi DEX / Aggregator",
    mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    fallbackName: "Jupiter",
    fallbackSymbol: "JUP",
    whatToLookFor: "Compare market_cap_usd vs. fdv_usd to see how many tokens are already unlocked vs. reserved.",
    practicalUseTip: "Whenever FDV is much higher than Market Cap on CoinGecko, check token unlock schedules before holding long-term.",
  },
  {
    step: 4,
    category: "Liquid Staking Token (LST)",
    mint: "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
    fallbackName: "Jito Staked SOL",
    fallbackSymbol: "JitoSOL",
    whatToLookFor: "Trades slightly above regular SOL because staking rewards accumulate inside the token's value.",
    practicalUseTip: "Compare an LST's price against SOL on CoinGecko to confirm it tracks closely without losing its peg.",
  },
  {
    step: 5,
    category: "Community Meme Coin",
    mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
    fallbackName: "Bonk",
    fallbackSymbol: "BONK",
    whatToLookFor: "Tiny unit price ($0.0000x) paired with trillions in supply—judge size by Market Cap rather than coin price.",
    practicalUseTip: "Watch 24h volume and buy/sell counts on CoinGecko to see whether momentum is active or fading.",
  },
  {
    step: 6,
    category: "DePIN / Infrastructure",
    mint: "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
    fallbackName: "Render",
    fallbackSymbol: "RENDER",
    whatToLookFor: "Tokens tied to physical GPU/hardware networks—check whether 24h volume supports the valuation.",
    practicalUseTip: "Use CoinGecko's DePIN category filter to compare real infrastructure tokens side-by-side.",
  },
  {
    step: 7,
    category: "Tokenized Real-World Asset (RWA)",
    mint: "A1KLoBrKBde8Ty9qtNQUtq3C2ortoCWru7vy65QgE3tV",
    fallbackName: "Ondo US Dollar Yield",
    fallbackSymbol: "USDY",
    whatToLookFor: "Yield-bearing treasury-backed asset with calmer price action and steady institutional pool depth.",
    practicalUseTip: "Use CoinGecko's RWA tracker to distinguish treasury-backed assets from speculative crypto tokens.",
  },
  {
    step: 8,
    category: "Brand-New / Unverified Pool",
    mint: "NEW_POOL_DYNAMIC",
    fallbackName: "Newly Launched Solana Pool",
    fallbackSymbol: "NEW",
    whatToLookFor: "Notice market_cap_usd is often null—CoinGecko leaves Market Cap blank until supply is verified.",
    practicalUseTip: "Treat null Market Cap + low reserve USD as an early-stage warning sign requiring extra caution.",
  },
];

function getCached<T>(key: string): T | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    cache.delete(key);
    return null;
  }
  return hit.data as T;
}

function setCached<T>(key: string, data: T): T {
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
  return data;
}

async function cgFetch<T>(path: string): Promise<T> {
  const cached = getCached<T>(path);
  if (cached) return cached;

  const apiKey = (process.env.COINGECKO_API_KEY || "").trim();
  const isDemo =
    (process.env.COINGECKO_BASE_URL || "").includes("api.coingecko.com") &&
    !(process.env.COINGECKO_BASE_URL || "").includes("pro-api");
  const baseUrl =
    process.env.COINGECKO_BASE_URL ||
    (isDemo ? "https://api.coingecko.com/api/v3" : "https://pro-api.coingecko.com/api/v3");

  const headers: Record<string, string> = { Accept: "application/json" };
  if (apiKey && apiKey !== "your_coingecko_api_key") {
    headers[isDemo ? "x-cg-demo-api-key" : "x-cg-pro-api-key"] = apiKey;
  }

  const res = await fetch(`${baseUrl}${path}`, { headers });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`CoinGecko API ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const json = (await res.json()) as T;
  return setCached(path, json);
}

export function formatUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "Not Verified (null)";
  if (val === 0) return "$0.00";
  if (val < 0.0001) return `$${val.toExponential(2)}`;
  if (val < 1) return `$${val.toFixed(4)}`;
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(2)}K`;
  return `$${val.toFixed(2)}`;
}

function buildJargonList(params: {
  priceUsd: number;
  priceChange24h: number;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  volume24hUsd: number;
  totalReserveUsd: number;
  buys24h: number;
  sells24h: number;
  gtScore: number | null;
}): JargonItem[] {
  const {
    priceUsd,
    priceChange24h,
    marketCapUsd,
    fdvUsd,
    volume24hUsd,
    totalReserveUsd,
    buys24h,
    sells24h,
    gtScore,
  } = params;

  const fdvRatio =
    marketCapUsd && fdvUsd && marketCapUsd > 0 ? fdvUsd / marketCapUsd : null;

  return [
    {
      id: "price",
      term: "Spot Price & 24h Change",
      liveValue: `${formatUsd(priceUsd)} (${priceChange24h >= 0 ? "+" : ""}${priceChange24h.toFixed(2)}%)`,
      plainMeaning: "The current cost of 1 single token and how much it moved over the last 24 hours.",
      analogy: "Like the price tag per slice of pizza—cheap per slice doesn't mean the whole pizza is small.",
      status: Math.abs(priceChange24h) > 20 ? "caution" : "info",
    },
    {
      id: "mcap",
      term: "Market Cap (Circulating)",
      liveValue: formatUsd(marketCapUsd),
      plainMeaning: "Current price multiplied by all tokens currently unlocked and circulating in public hands.",
      analogy: "Total value of concert tickets already sold and in fans' hands today.",
      status: marketCapUsd === null ? "caution" : "healthy",
    },
    {
      id: "fdv",
      term: "FDV (Fully Diluted Valuation)",
      liveValue: formatUsd(fdvUsd),
      plainMeaning: "What the Market Cap would be if 100% of maximum possible tokens existed today.",
      analogy: "Total value if every single seat in a 100,000-seat stadium were filled, even empty ones.",
      status: fdvRatio && fdvRatio > 3 ? "caution" : "healthy",
    },
    {
      id: "liquidity",
      term: "Pool Liquidity (Reserve USD)",
      liveValue: formatUsd(totalReserveUsd),
      plainMeaning: "Actual cash and tokens locked inside Solana DEX pools available to fill your trade right now.",
      analogy: "Actual cash sitting inside a vending machine—if it only holds $500, you can't cash out $5,000.",
      status: totalReserveUsd < 25_000 ? "caution" : "healthy",
    },
    {
      id: "volume",
      term: "24h Trading Volume",
      liveValue: formatUsd(volume24hUsd),
      plainMeaning: "Total dollar value of this token bought and sold across DEX pools over the past 24 hours.",
      analogy: "How busy the store is today—higher steady traffic makes entering and exiting easier.",
      status: volume24hUsd < 5_000 ? "caution" : "healthy",
    },
    {
      id: "txns",
      term: "24h Buys vs. Sells",
      liveValue: `${buys24h.toLocaleString()} Buys / ${sells24h.toLocaleString()} Sells`,
      plainMeaning: "Count of individual buy swaps versus sell swaps executed on-chain in the past 24 hours.",
      analogy: "Counting people walking into the shop vs. walking out—shows crowd sentiment at a glance.",
      status: sells24h > buys24h * 1.5 && buys24h > 0 ? "caution" : "info",
    },
    {
      id: "gtscore",
      term: "GT Score & Pool Verification",
      liveValue: gtScore !== null ? `${Math.round(gtScore)} / 100` : "Unscored / New",
      plainMeaning: "CoinGecko's composite health score measuring pool liquidity, age, transactions, and metadata.",
      analogy: "A store's health-inspection badge on the front window before you step inside.",
      status: gtScore !== null && gtScore >= 70 ? "healthy" : "caution",
    },
  ];
}

export async function getTokenOverview(mintInput: string): Promise<TokenOverview> {
  const mint = (PRESET_TOKENS[mintInput.toUpperCase()] || mintInput).trim();

  const [tokenRes, infoRes, poolsRes] = await Promise.allSettled([
    cgFetch<any>(`/onchain/networks/solana/tokens/${mint}?include=top_pools`),
    cgFetch<any>(`/onchain/networks/solana/tokens/${mint}/info`),
    cgFetch<any>(`/onchain/networks/solana/tokens/${mint}/pools`),
  ]);

  if (tokenRes.status === "rejected") {
    throw new Error(`Could not fetch Solana token ${mint}: ${tokenRes.reason?.message || "Not found"}`);
  }

  const attrs = tokenRes.value?.data?.attributes || {};
  const infoAttrs = infoRes.status === "fulfilled" ? infoRes.value?.data?.attributes || {} : {};
  const rawPools: any[] =
    poolsRes.status === "fulfilled" && Array.isArray(poolsRes.value?.data)
      ? poolsRes.value.data
      : Array.isArray(tokenRes.value?.included)
      ? tokenRes.value.included.filter((i: any) => i.type === "pool")
      : [];

  const topPools: PoolSummary[] = rawPools.slice(0, 4).map((p: any) => {
    const pa = p.attributes || {};
    const dexId = p.relationships?.dex?.data?.id || "Solana DEX";
    return {
      address: pa.address || "",
      name: pa.name || "Solana Pool",
      dex: dexId,
      reserveUsd: Number(pa.reserve_in_usd || 0),
      volume24hUsd: Number(pa.volume_usd?.h24 || 0),
      priceUsd: Number(pa.base_token_price_usd || attrs.price_usd || 0),
      buys24h: Number(pa.transactions?.h24?.buys || 0),
      sells24h: Number(pa.transactions?.h24?.sells || 0),
      poolCreatedAt: pa.pool_created_at || null,
    };
  });

  const priceUsd = Number(attrs.price_usd || 0);
  const marketCapUsd = attrs.market_cap_usd !== null && attrs.market_cap_usd !== undefined ? Number(attrs.market_cap_usd) : null;
  const fdvUsd = attrs.fdv_usd !== null && attrs.fdv_usd !== undefined ? Number(attrs.fdv_usd) : null;
  const volume24hUsd = Number(attrs.volume_usd?.h24 || 0);
  const totalReserveUsd = Number(attrs.total_reserve_in_usd || topPools[0]?.reserveUsd || 0);
  const priceChange24h = Number(topPools[0] ? rawPools[0]?.attributes?.price_change_percentage?.h24 || 0 : 0);
  const buys24h = topPools.reduce((acc, p) => acc + p.buys24h, 0);
  const sells24h = topPools.reduce((acc, p) => acc + p.sells24h, 0);
  const gtScore = infoAttrs.gt_score !== undefined && infoAttrs.gt_score !== null ? Number(infoAttrs.gt_score) : null;

  const jargonList = buildJargonList({
    priceUsd,
    priceChange24h,
    marketCapUsd,
    fdvUsd,
    volume24hUsd,
    totalReserveUsd,
    buys24h,
    sells24h,
    gtScore,
  });

  return {
    mint,
    name: attrs.name || infoAttrs.name || "Unknown Solana Token",
    symbol: attrs.symbol || infoAttrs.symbol || "TOKEN",
    imageUrl: attrs.image_url || infoAttrs.image_url || null,
    coingeckoCoinId: attrs.coingecko_coin_id || infoAttrs.coingecko_coin_id || null,
    priceUsd,
    priceChange24h,
    marketCapUsd,
    fdvUsd,
    volume24hUsd,
    totalReserveUsd,
    gtScore,
    description: infoAttrs.description || null,
    websites: Array.isArray(infoAttrs.websites) ? infoAttrs.websites : [],
    twitterHandle: infoAttrs.twitter_handle || null,
    topPools,
    jargonList,
    rawJsonSpotlight: {
      symbol: attrs.symbol || "TOKEN",
      price_usd: attrs.price_usd ?? null,
      market_cap_usd: attrs.market_cap_usd ?? null,
      fdv_usd: attrs.fdv_usd ?? null,
      volume_usd_h24: attrs.volume_usd?.h24 ?? null,
      total_reserve_in_usd: attrs.total_reserve_in_usd ?? null,
    },
  };
}

export async function getCategoryTour(): Promise<CategoryTourItem[]> {
  const staticMints = CATEGORY_ROSTER.filter((c) => c.mint !== "NEW_POOL_DYNAMIC").map((c) => c.mint);

  const [multiRes, newPoolsRes] = await Promise.allSettled([
    cgFetch<any>(`/onchain/networks/solana/tokens/multi/${staticMints.join(",")}`),
    cgFetch<any>(`/onchain/networks/solana/new_pools`),
  ]);

  const tokenMap = new Map<string, any>();
  if (multiRes.status === "fulfilled" && Array.isArray(multiRes.value?.data)) {
    for (const item of multiRes.value.data) {
      const addr = item?.attributes?.address;
      if (addr) tokenMap.set(addr, item.attributes);
    }
  }

  const latestNewPool =
    newPoolsRes.status === "fulfilled" && Array.isArray(newPoolsRes.value?.data)
      ? newPoolsRes.value.data[0]
      : null;

  return CATEGORY_ROSTER.map((entry) => {
    if (entry.mint === "NEW_POOL_DYNAMIC") {
      const pa = latestNewPool?.attributes || {};
      const baseTokenId: string = latestNewPool?.relationships?.base_token?.data?.id || "";
      const extractedMint = baseTokenId.replace("solana_", "") || "NewSolanaPoolMint";
      const priceUsd = Number(pa.base_token_price_usd || 0);
      const fdvUsd = pa.fdv_usd ? Number(pa.fdv_usd) : null;
      const volume24hUsd = Number(pa.volume_usd?.h24 || 0);

      return {
        step: entry.step,
        category: entry.category,
        mint: extractedMint,
        name: pa.name || entry.fallbackName,
        symbol: (pa.name || "NEW").split("/")[0].trim(),
        priceUsd,
        marketCapUsd: null,
        fdvUsd,
        volume24hUsd,
        whatToLookFor: entry.whatToLookFor,
        practicalUseTip: entry.practicalUseTip,
        jsonSpotlight: {
          pool_name: pa.name || "Fresh DEX Pair",
          base_token_price_usd: pa.base_token_price_usd ?? null,
          market_cap_usd: null,
          reserve_in_usd: pa.reserve_in_usd ?? null,
        },
      };
    }

    const live = tokenMap.get(entry.mint) || {};
    const priceUsd = Number(live.price_usd || 0);
    const marketCapUsd =
      live.market_cap_usd !== null && live.market_cap_usd !== undefined ? Number(live.market_cap_usd) : null;
    const fdvUsd = live.fdv_usd !== null && live.fdv_usd !== undefined ? Number(live.fdv_usd) : null;
    const volume24hUsd = Number(live.volume_usd?.h24 || 0);

    return {
      step: entry.step,
      category: entry.category,
      mint: entry.mint,
      name: live.name || entry.fallbackName,
      symbol: live.symbol || entry.fallbackSymbol,
      priceUsd,
      marketCapUsd,
      fdvUsd,
      volume24hUsd,
      whatToLookFor: entry.whatToLookFor,
      practicalUseTip: entry.practicalUseTip,
      jsonSpotlight: {
        symbol: live.symbol || entry.fallbackSymbol,
        price_usd: live.price_usd ?? null,
        market_cap_usd: live.market_cap_usd ?? null,
        fdv_usd: live.fdv_usd ?? null,
      },
    };
  });
}

export async function getWalletBalances(walletAddress: string): Promise<any[]> {
  const res = await cgFetch<any>(`/onchain/wallets/${walletAddress.trim()}/balances`);
  const items = Array.isArray(res?.data) ? res.data : [];
  return items
    .filter((item: any) => String(item?.id || "").startsWith("solana_"))
    .slice(0, 10)
    .map((item: any) => {
      const a = item.attributes || {};
      return {
        mint: a.address || String(item.id).replace("solana_", ""),
        symbol: a.symbol || "SPL",
        name: a.name || "Solana Token",
        amount: Number(a.amount || 0),
        valueUsd: Number(a.value_usd || 0),
      };
    });
}

export async function getSolUsdPrice(): Promise<number> {
  const res = await cgFetch<any>(`/simple/price?ids=solana&vs_currencies=usd`);
  return Number(res?.solana?.usd || 150);
}
