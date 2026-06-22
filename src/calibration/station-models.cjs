'use strict';

/**
 * Station-level calibration orchestrator.
 *
 * Given patient-level rows (long format: one row per patient x station), fits a
 * logistic model per station, applies an events-per-variable floor, and reports
 * cross-validated discrimination and calibration. Stations below the floor are
 * reported as descriptive_only and NOT modelled — this is the guardrail that
 * keeps the pipeline honest on sparse stations.
 */

const { encodeRow, countPredictors, DEFAULT_FEATURE_SPEC } = require('./feature-encoding.cjs');
const { fitLogistic, predictProbaStd } = require('./logistic-regression.cjs');
const { auroc, brier, calibrationSlopeIntercept, expectedCalibrationError } = require('./metrics.cjs');

function round(x) {
  return x == null || Number.isNaN(x) ? null : Math.round(x * 1000) / 1000;
}

function groupByStation(rows) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row.station_id)) map.set(row.station_id, []);
    map.get(row.station_id).push(row);
  }
  return map;
}

function stratifiedFolds(y, k) {
  // Deterministic round-robin assignment within each class -> balanced folds,
  // reproducible without any RNG so metrics are stable across runs.
  const folds = Array.from({ length: k }, () => []);
  let posCursor = 0;
  let negCursor = 0;
  for (let i = 0; i < y.length; i += 1) {
    if (y[i] === 1) {
      folds[posCursor % k].push(i);
      posCursor += 1;
    } else {
      folds[negCursor % k].push(i);
      negCursor += 1;
    }
  }
  return folds;
}

function crossValidate(X, y, options, k) {
  const folds = stratifiedFolds(y, k);
  const outOfFoldP = new Array(y.length).fill(null);
  for (let f = 0; f < k; f += 1) {
    const testIdx = new Set(folds[f]);
    const Xtrain = [];
    const ytrain = [];
    for (let i = 0; i < y.length; i += 1) {
      if (!testIdx.has(i)) {
        Xtrain.push(X[i]);
        ytrain.push(y[i]);
      }
    }
    if (!(ytrain.includes(0) && ytrain.includes(1))) continue; // skip degenerate fold
    const model = fitLogistic(Xtrain, ytrain, options);
    for (const i of folds[f]) outOfFoldP[i] = predictProbaStd(model, X[i]);
  }
  const yy = [];
  const pp = [];
  for (let i = 0; i < y.length; i += 1) {
    if (outOfFoldP[i] !== null) {
      yy.push(y[i]);
      pp.push(outOfFoldP[i]);
    }
  }
  return { y: yy, p: pp };
}

function coefficientMap(model, names) {
  const out = { '(intercept)': round(model.b), _note: 'standardized-feature coefficients' };
  names.forEach((name, j) => {
    out[name] = round(model.w[j]);
  });
  return out;
}

function fitStationModels(rows, options = {}) {
  const {
    featureSpec = DEFAULT_FEATURE_SPEC,
    epvFloor = 10,
    l2 = 1.0,
    lr = 0.1,
    iters = 2000,
    cvFolds = 5,
  } = options;

  const nPredictors = countPredictors(featureSpec);
  const minEventsRequired = epvFloor * nPredictors;
  const fitOptions = { l2, lr, iters };
  const byStation = groupByStation(rows);
  const stations = [];

  for (const [station, stationRows] of [...byStation.entries()].sort()) {
    const usable = stationRows.filter((r) => r.station_positive === '0' || r.station_positive === '1');
    const y = usable.map((r) => Number(r.station_positive));
    const nPositive = y.reduce((a, b) => a + b, 0);
    const nNegative = usable.length - nPositive;
    const entry = {
      station,
      nPatients: usable.length,
      nPositive,
      prevalencePercent: usable.length ? round((nPositive / usable.length) * 100) : 0,
      nPredictors,
      minEventsRequired,
    };

    if (nPositive < minEventsRequired || nNegative < minEventsRequired) {
      entry.status = 'descriptive_only';
      entry.reason = `insufficient events for modelling (need >= ${minEventsRequired} per class; have ${nPositive} positive / ${nNegative} negative)`;
      stations.push(entry);
      continue;
    }

    let X;
    let featureNames;
    try {
      const encoded = usable.map((r) => encodeRow(r, featureSpec));
      X = encoded.map((e) => e.features);
      featureNames = encoded[0].names;
    } catch (error) {
      entry.status = 'error';
      entry.reason = error.message;
      stations.push(entry);
      continue;
    }

    const model = fitLogistic(X, y, fitOptions);
    const apparentP = X.map((x) => predictProbaStd(model, x));
    const cv = crossValidate(X, y, fitOptions, cvFolds);
    const calibration = calibrationSlopeIntercept(cv.y, cv.p);

    entry.status = 'modelled';
    entry.featureNames = featureNames;
    entry.apparent = { auroc: round(auroc(y, apparentP)), brier: round(brier(y, apparentP)) };
    entry.crossValidated = {
      nEvaluated: cv.y.length,
      auroc: round(auroc(cv.y, cv.p)),
      brier: round(brier(cv.y, cv.p)),
      calibrationSlope: round(calibration.slope),
      calibrationIntercept: round(calibration.intercept),
      expectedCalibrationError: round(expectedCalibrationError(cv.y, cv.p)),
    };
    entry.coefficients = coefficientMap(model, featureNames);
    stations.push(entry);
  }

  return {
    generatedAt: new Date().toISOString(),
    nPredictors,
    epvFloor,
    minEventsRequired,
    cvFolds,
    stations,
  };
}

module.exports = { fitStationModels, groupByStation, stratifiedFolds };
