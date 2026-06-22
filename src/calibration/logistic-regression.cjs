'use strict';

/**
 * L2-regularized logistic regression via gradient descent.
 *
 * Pure JavaScript, no external dependencies (the repo is dependency-free on
 * purpose). Features are standardized internally for stable optimization; the
 * stored mean/sd are reused at prediction time.
 */

function sigmoid(z) {
  if (z >= 0) {
    const e = Math.exp(-z);
    return 1 / (1 + e);
  }
  const e = Math.exp(z);
  return e / (1 + e);
}

function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i];
  return sum;
}

function standardize(X) {
  const n = X.length;
  const d = X[0]?.length ?? 0;
  const mean = new Array(d).fill(0);
  const sd = new Array(d).fill(0);
  for (const row of X) for (let j = 0; j < d; j += 1) mean[j] += row[j];
  for (let j = 0; j < d; j += 1) mean[j] /= n;
  for (const row of X) for (let j = 0; j < d; j += 1) sd[j] += (row[j] - mean[j]) ** 2;
  for (let j = 0; j < d; j += 1) sd[j] = Math.sqrt(sd[j] / n) || 1;
  const Z = X.map((row) => row.map((value, j) => (value - mean[j]) / sd[j]));
  return { Z, mean, sd };
}

function fitLogistic(X, y, options = {}) {
  const { l2 = 1.0, lr = 0.1, iters = 2000 } = options;
  const n = X.length;
  if (n === 0) throw new Error('cannot fit logistic regression on zero samples');
  const d = X[0].length;
  const { Z, mean, sd } = standardize(X);
  const w = new Array(d).fill(0);
  let b = 0;
  for (let iter = 0; iter < iters; iter += 1) {
    const gw = new Array(d).fill(0);
    let gb = 0;
    for (let i = 0; i < n; i += 1) {
      const p = sigmoid(b + dot(w, Z[i]));
      const error = p - y[i];
      gb += error;
      for (let j = 0; j < d; j += 1) gw[j] += error * Z[i][j];
    }
    for (let j = 0; j < d; j += 1) {
      gw[j] = gw[j] / n + (l2 * w[j]) / n;
      w[j] -= lr * gw[j];
    }
    b -= (lr * gb) / n;
  }
  return { w, b, mean, sd };
}

function predictProbaStd(model, x) {
  const { w, b, mean, sd } = model;
  let z = b;
  for (let j = 0; j < w.length; j += 1) z += w[j] * ((x[j] - mean[j]) / sd[j]);
  return sigmoid(z);
}

module.exports = { sigmoid, fitLogistic, predictProbaStd };
