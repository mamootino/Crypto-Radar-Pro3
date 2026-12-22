const BASE = "https://fapi.binance.com";

async function getJson(path, timeoutMs = 8000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${BASE}${path}`, {
      headers: { "accept": "application/json" },
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`Binance HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchMarketSnapshot(symbol) {
  const encoded = encodeURIComponent(symbol);
  const [klines, openInterest, premium] = await Promise.all([
    getJson(`/fapi/v1/klines?symbol=${encoded}&interval=5m&limit=80`),
    getJson(`/fapi/v1/openInterest?symbol=${encoded}`),
    getJson(`/fapi/v1/premiumIndex?symbol=${encoded}`)
  ]);

  const candles = klines.map(k => ({
    openTime: Number(k[0]),
    open: Number(k[1]),
    high: Number(k[2]),
    low: Number(k[3]),
    close: Number(k[4]),
    volume: Number(k[5]),
    closeTime: Number(k[6]),
    quoteVolume: Number(k[7]),
    trades: Number(k[8])
  }));

  return {
    symbol,
    candles,
    openInterest: Number(openInterest.openInterest),
    fundingRate: Number(premium.lastFundingRate),
    markPrice: Number(premium.markPrice),
    fetchedAt: Date.now()
  };
}
