import { fetchMarketSnapshot } from "./market.js";
import { evaluateCandidate } from "./engine.js";

const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
  status,
  headers: { "content-type": "application/json; charset=utf-8" }
});

async function scan(env) {
  const symbols = (env.WATCHLIST || "BTCUSDT,ETHUSDT,SOLUSDT")
    .split(",").map(s => s.trim()).filter(Boolean);

  const results = await Promise.allSettled(
    symbols.map(async symbol => evaluateCandidate(await fetchMarketSnapshot(symbol)))
  );

  return results.map((r, i) => r.status === "fulfilled"
    ? r.value
    : { status: "data_error", symbol: symbols[i], reason: String(r.reason) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return json({ app: "Crypto-Radar-Pro3", status: "research_mode", timestamp: Date.now() });
    }
    if (url.pathname === "/scan") {
      return json({ mode: "manual_research_scan", results: await scan(env) });
    }
    return json({
      app: "Crypto-Radar-Pro3",
      message: "Research foundation is running. No live alerts or order execution are enabled.",
      endpoints: ["/health", "/scan"]
    });
  },

  async scheduled(_event, env, ctx) {
    // Scheduled scans currently log research output only.
    // Persistent storage, deduplication, alert thresholds, and push delivery must be added
    // and tested before any notification is sent.
    ctx.waitUntil(scan(env).then(results => console.log(JSON.stringify({
      event: "scheduled_research_scan",
      timestamp: Date.now(),
      results
    }))));
  }
};
