function mean(values) {
  return values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1);
}

function atr(candles, period = 14) {
  const ranges = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i], p = candles[i - 1];
    ranges.push(Math.max(c.high - c.low, Math.abs(c.high - p.close), Math.abs(c.low - p.close)));
  }
  return mean(ranges.slice(-period));
}

/**
 * Research-only breakout screen.
 * This is deliberately a candidate detector, not an execution-ready signal.
 * OI is a single snapshot here; production logic must compare timestamped OI history.
 */
export function evaluateCandidate(snapshot) {
  const c = snapshot.candles;
  if (!Array.isArray(c) || c.length < 60) {
    return { status: "rejected", reason: "insufficient_candles", symbol: snapshot.symbol };
  }

  const closed = c.slice(0, -1); // exclude the still-forming candle
  const last = closed.at(-1);
  const prior = closed.slice(-21, -1);
  const resistance = Math.max(...prior.map(x => x.high));
  const support = Math.min(...prior.map(x => x.low));
  const baselineVolume = mean(closed.slice(-31, -1).map(x => x.quoteVolume));
  const relativeVolume = last.quoteVolume / Math.max(baselineVolume, 1);
  const volatility = atr(closed);
  const breakoutLong = last.close > resistance;
  const breakoutShort = last.close < support;

  if (!breakoutLong && !breakoutShort) {
    return { status: "watch", symbol: snapshot.symbol, reason: "no_closed_candle_breakout" };
  }

  const side = breakoutLong ? "LONG" : "SHORT";
  const entry = last.close;
  const structuralStop = breakoutLong
    ? Math.min(...closed.slice(-5).map(x => x.low))
    : Math.max(...closed.slice(-5).map(x => x.high));
  const risk = Math.abs(entry - structuralStop);
  if (!(risk > 0) || !(volatility > 0)) {
    return { status: "rejected", symbol: snapshot.symbol, reason: "invalid_risk_or_atr" };
  }

  const riskPct = risk / entry;
  const targetPctMinimum = 0.01;
  const targetDistance = Math.max(entry * targetPctMinimum, risk * 2);
  const target = side === "LONG" ? entry + targetDistance : entry - targetDistance;
  const rewardRisk = targetDistance / risk;

  const checks = {
    closedCandleBreakout: true,
    relativeVolumeAtLeast15: relativeVolume >= 1.5,
    minimumTargetOnePercent: Math.abs(target - entry) / entry >= targetPctMinimum,
    rewardRiskAtLeastTwo: rewardRisk >= 2
  };

  const passed = Object.values(checks).every(Boolean);
  return {
    status: passed ? "candidate_research_only" : "rejected",
    symbol: snapshot.symbol,
    side,
    entry,
    stop: structuralStop,
    target,
    targetMovePct: Math.abs(target - entry) / entry * 100,
    riskPct: riskPct * 100,
    rewardRisk,
    relativeVolume,
    atr: volatility,
    openInterest: snapshot.openInterest,
    fundingRate: snapshot.fundingRate,
    checks,
    reason: passed ? "screen_passed_not_validated_for_live_alerts" : "one_or_more_filters_failed",
    candleCloseTime: last.closeTime,
    evaluatedAt: Date.now()
  };
}
