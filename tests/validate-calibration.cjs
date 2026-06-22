const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseCsv } = require('../src/descriptive-prevalence.cjs');
const { fitStationModels } = require('../src/calibration/station-models.cjs');
const { auroc, brier, calibrationSlopeIntercept, expectedCalibrationError } = require('../src/calibration/metrics.cjs');
const { countPredictors, DEFAULT_FEATURE_SPEC } = require('../src/calibration/feature-encoding.cjs');

// --- metric unit checks (guard the hand-rolled math) ---
assert.equal(auroc([1, 1, 0, 0], [0.9, 0.8, 0.2, 0.1]), 1, 'perfect ranking -> AUROC 1');
assert.equal(auroc([1, 1, 0, 0], [0.1, 0.2, 0.8, 0.9]), 0, 'inverted ranking -> AUROC 0');
assert.equal(auroc([1, 0, 1, 0], [0.5, 0.5, 0.5, 0.5]), 0.5, 'all-ties -> AUROC 0.5');
assert.ok(Number.isNaN(auroc([1, 1, 1], [0.2, 0.3, 0.4])), 'single class -> NaN');
assert.ok(Math.abs(brier([1, 0], [1, 0]) - 0) < 1e-9, 'perfect Brier 0');
assert.ok(Math.abs(brier([1, 0], [0, 1]) - 1) < 1e-9, 'worst Brier 1');
const calIdeal = calibrationSlopeIntercept([1, 1, 0, 0, 1, 0], [0.9, 0.8, 0.1, 0.2, 0.95, 0.05]);
assert.ok(Number.isFinite(calIdeal.slope) && Number.isFinite(calIdeal.intercept), 'calibration finite');
assert.ok(expectedCalibrationError([1, 0], [1, 0]) >= 0, 'ECE non-negative');

// --- end-to-end pipeline on the synthetic fixture ---
const csvPath = path.join(__dirname, '..', 'data', 'patient-level', 'synthetic_fixture.csv');
const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
assert.equal(rows.length, 1500, 'synthetic fixture should have 300 patients x 5 stations');

const report = fitStationModels(rows);
assert.equal(report.nPredictors, countPredictors(DEFAULT_FEATURE_SPEC));
assert.equal(report.nPredictors, 6, 'default spec encodes 6 predictors');
assert.equal(report.minEventsRequired, 60, 'EPV floor 10 x 6 predictors');

const byStation = Object.fromEntries(report.stations.map((s) => [s.station, s]));

// Sparse station must be guarded out, not modelled.
assert.equal(byStation['12a'].status, 'descriptive_only', 'rare station 12a below EPV floor');
assert.ok(byStation['12a'].nPositive < report.minEventsRequired);

// Well-powered stations must be modelled with recoverable signal and sane calibration.
for (const station of ['1', '3', '6', '7']) {
  const s = byStation[station];
  assert.equal(s.status, 'modelled', `station ${station} should be modelled`);
  const cv = s.crossValidated;
  assert.equal(cv.nEvaluated, s.nPatients, `station ${station} should evaluate every patient out-of-fold`);
  assert.ok(cv.auroc > 0.65, `station ${station} CV AUROC ${cv.auroc} should exceed 0.65 (known signal)`);
  assert.ok(cv.calibrationSlope > 0.5 && cv.calibrationSlope < 1.5, `station ${station} calibration slope ${cv.calibrationSlope} should be near 1`);
  assert.ok(Math.abs(cv.calibrationIntercept) < 0.5, `station ${station} calibration intercept ${cv.calibrationIntercept} should be near 0`);
  assert.ok(cv.brier > 0 && cv.brier < 0.35, `station ${station} Brier ${cv.brier} out of expected range`);
  assert.ok(cv.expectedCalibrationError >= 0 && cv.expectedCalibrationError < 0.15, `station ${station} ECE ${cv.expectedCalibrationError} too high`);
  assert.ok(Number.isFinite(s.coefficients['(intercept)']), `station ${station} reports coefficients`);
}

// EPV floor is configurable: a very high floor must demote every station.
const strict = fitStationModels(rows, { epvFloor: 1000 });
assert.ok(strict.stations.every((s) => s.status === 'descriptive_only'), 'high EPV floor demotes all stations');

console.log('validate-calibration: ok');
