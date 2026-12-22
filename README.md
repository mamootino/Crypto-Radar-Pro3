# Crypto-Radar-Pro3

A research-first crypto market radar. This repository starts with a transparent data-ingestion and signal-research foundation; it is **not** a production trading system and does not place orders.

## Current scope
- Binance USD-M futures public market data (no trading keys).
- BTCUSDT, ETHUSDT, SOLUSDT starter universe.
- Scheduled scan entry point for Cloudflare Workers.
- Conservative breakout candidate filter with explicit reasons.
- No live trade alerts until validation, persistence, deduplication, and push delivery are implemented and tested.

## Important
A 1% projected move within 24 hours is a screening condition, not a promise. The engine must estimate net reward/risk after fees and slippage and reject setups without a valid structural stop. Backtests must use point-in-time data and avoid look-ahead bias.

## Development
Install Node.js 20+, then:
```bash
npm install
npm test
```

Cloudflare deployment is intentionally not enabled yet. Configure D1, secrets, alert delivery, rate-limit handling, and backtesting before enabling scheduled production scans.
