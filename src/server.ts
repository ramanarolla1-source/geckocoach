import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import {
  getTokenOverview,
  getCategoryTour,
  getWalletBalances,
  getSolUsdPrice,
  PRESET_TOKENS,
} from "./services/coingecko";
import { generateBeginnerCoach } from "./services/coach";

export const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(process.cwd(), "public")));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "GeckoCoach API",
    attribution: "Data by CoinGecko API",
    presets: PRESET_TOKENS,
  });
});

app.get("/api/token/:mint", async (req, res) => {
  try {
    const customQuestion = typeof req.query.q === "string" ? req.query.q.trim() : undefined;
    const overview = await getTokenOverview(req.params.mint);
    const coach = await generateBeginnerCoach(overview, customQuestion);
    res.json({ ok: true, overview, coach, attribution: "Data by CoinGecko API" });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err?.message || "Failed to load token data" });
  }
});

app.get("/api/tour", async (_req, res) => {
  try {
    const tour = await getCategoryTour();
    res.json({ ok: true, tour, attribution: "Data by CoinGecko API" });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err?.message || "Failed to load category tour" });
  }
});

app.get("/api/wallet/:address", async (req, res) => {
  try {
    const balances = await getWalletBalances(req.params.address);
    res.json({ ok: true, balances, attribution: "Data by CoinGecko API" });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err?.message || "Failed to load wallet balances" });
  }
});

app.get("/api/practicum-quote", async (_req, res) => {
  try {
    const solUsd = await getSolUsdPrice();
    const feeSol = 0.001;
    const networkFeeSol = 0.000005;
    res.json({
      ok: true,
      solUsd,
      feeSol,
      feeUsd: Number((feeSol * solUsd).toFixed(4)),
      networkFeeSol,
      treasuryAddress: process.env.SOLANA_TREASURY_ADDRESS || "11111111111111111111111111111111",
      attribution: "Data by CoinGecko API",
    });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err?.message || "Failed to fetch SOL quote" });
  }
});

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`GeckoCoach running on http://localhost:${port}`);
  });
}
