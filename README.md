# GeckoCoach — Plain-English CoinGecko & Solana Learning Mentor

**Data by CoinGecko API**

GeckoCoach is a beginner-first consumer web application built for the **Superteam Earn / CoinGecko Hackathon ("Long Tail: Consumer Apps with CoinGecko Data")**. It helps crypto newcomers understand live CoinGecko market and Solana DEX telemetry without financial jargon or intimidation.

Demo Video: https://youtu.be/EtxvMo98FrA

Live MVP: https://geckocoach.netlify.app/


## 4-Phase Guided Learning Experience

1. **Phase 1 — Live Jargon Decoder & AI Support FAQs (Free):**
   - Translates core CoinGecko/GeckoTerminal metrics (`Spot Price`, `Market Cap`, `FDV`, `Pool Liquidity`, `24h Volume`, `Buys vs. Sells`, and `GT Score`) into plain English and everyday physical analogies using live Solana token data.
   - Generates supportive, token-specific beginner FAQs grounded in live telemetry, paired with direct links to CoinGecko's A-to-Z Glossary, Official FAQ, Methodology, Official Discord/Reddit communities, and Help Center Support.
2. **Phase 2 — How CoinGecko Extracts & Cleans Data (Free):**
   - Visualizes CoinGecko's dual data engine (1,500+ CEX ticker aggregation with outlier filtering & VWAP vs. real-time Solana DEX pool indexing) illustrated with the active token's live contributing pools.
3. **Phase 3 — 8-Category Solana Asset Walkthrough (Free):**
   - Guided step-by-step tour across 8 distinct Solana asset categories (Layer-1 Native, Fiat Stablecoin, DeFi DEX, Liquid Staking, Meme Coin, DePIN, Tokenized RWA, and Newly Launched Pool) powered by `/onchain/networks/solana/tokens/multi/{addresses}` and `/new_pools`, highlighting a focused 4-line JSON spotlight per asset.
4. **Phase 4 — Optional Solana Receipt Practicum:**
   - Completely optional hands-on module where learners can inspect live `SOL/USD` conversion rates via `/simple/price`, send a nominal micro-fee (`0.001 SOL` on Devnet or Mainnet), and record a verifiable completion stamp on-chain via the native **Solana Memo Program** (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`).

## How CoinGecko API & Solana Are Used

- **CoinGecko Endpoints:** `/onchain/networks/solana/tokens/{address}`, `/info`, `/pools`, `/tokens/multi/{addresses}`, `/new_pools`, `/onchain/wallets/{address}/balances`, and `/simple/price`.
- **Solana Integration:** SPL token mint lookup, Raydium/Orca/Meteora DEX pool inspection, Phantom wallet SPL balance audit, and native Solana Memo Program completion receipts.

## Local Setup

```bash
npm install
cp .env.example .env
# Add COINGECKO_API_KEY, GEMINI_API_KEY, and SOLANA_TREASURY_ADDRESS to .env
npm run build
npm run dev

