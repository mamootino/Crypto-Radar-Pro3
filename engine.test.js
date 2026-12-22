import test from "node:test";
import assert from "node:assert/strict";
import { evaluateCandidate } from "../src/engine.js";

test("rejects insufficient candle history", () => {
  const result = evaluateCandidate({ symbol: "BTCUSDT", candles: [] });
  assert.equal(result.status, "rejected");
  assert.equal(result.reason, "insufficient_candles");
});

test("does not call a non-breakout a signal", () => {
  const candles = Array.from({ length: 80 }, (_, i) => ({
    openTime: i * 300000,
    closeTime: (i + 1) * 300000,
    open: 100, high: 101, low: 99, close: 100,
    volume: 10, quoteVolume: 1000, trades: 10
  }));
  const result = evaluateCandidate({
    symbol: "BTCUSDT", candles, openInterest: 1, fundingRate: 0
  });
  assert.equal(result.status, "watch");
});
