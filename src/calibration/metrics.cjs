'use strict';

/**
 * Discrimination and calibration metrics for station-level models.
 * All pure JavaScript, no dependencies.
 */

function auroc(y, p) {
  // Mann-Whitney U statistic using average ranks (handles ties).
  let nPos = 0;
  let nNeg = 0;
  for (const label of y) (label === 1 ? (nPos += 1) : (nNeg += 1));
  if (nPos === 0 || nNeg === 0) return NaN;
  const order = p.map((_, i) => i).sort((a, b) => p[a] - p[b]);
  const ranks = new Array(p.length);
  let i = 0;
  while (i < order.length) {
    let j = i;
    while (j + 1 < order.length && p[order[j + 1]] === p[order[i]]) j += 1;
    const averageRank = (i + j) / 2 + 1; // 1-based average rank for the tie group
    for (let k = i; k <= j; k += 1) ranks[order[k]] = averageRank;
    i = j + 1;
  }
  let sumRanksPos = 0;
  for (let k = 0; k < y.length; k += 1) if (y[k] === 1) sumRanksPos += ranks[k];
  const u = sumRanksPos - (nPos * (nPos + 1)) / 2;
  return u / (nPos * nNeg);
}

function brier(y, p) {
  let sum = 0;
  for (let i = 0; i < y.length; i += 1) sum += (p[i] - y[i]) ** 2;
  return sum / y.length;
}

function clip(p, eps = 1e-6) {
  return Math.min(1 - eps, Math.max(eps, p));
}

function calibrationSlopeIntercept(y, p) {
  // Logistic regression of the outcome on the linear predictor logit(p).
  // Perfect calibration => slope 1, intercept 0.
  const lp = p.map((value) => Math.log(clip(value) / (1 - clip(value))));
  let intercept = 0;
  let slope = 1;
  const lr = 0.05;
  const iters = 4000;
  const n = y.length;
  for (let iter = 0; iter < iters; iter += 1) {
    let gIntercept = 0;
    let gSlope = 0;
    for (let i = 0; i < n; i += 1) {
      const pr = 1 / (1 + Math.exp(-(intercept + slope * lp[i])));
      const error = pr - y[i];
      gIntercept += error;
      gSlope += error * lp[i];
    }
    intercept -= (lr * gIntercept) / n;
    slope -= (lr * gSlope) / n;
  }
  return { slope, intercept };
}

function expectedCalibrationError(y, p, bins = 10) {
  const n = y.length;
  let ece = 0;
  for (let bin = 0; bin < bins; bin += 1) {
    const lo = bin / bins;
    const hi = (bin + 1) / bins;
    let count = 0;
    let sumP = 0;
    let sumY = 0;
    for (let i = 0; i < n; i += 1) {
      const inBin = bin === bins - 1 ? p[i] >= lo && p[i] <= hi : p[i] >= lo && p[i] < hi;
      if (inBin) {
        count += 1;
        sumP += p[i];
        sumY += y[i];
      }
    }
    if (count > 0) ece += (count / n) * Math.abs(sumP / count - sumY / count);
  }
  return ece;
}

module.exports = { auroc, brier, calibrationSlopeIntercept, expectedCalibrationError };
