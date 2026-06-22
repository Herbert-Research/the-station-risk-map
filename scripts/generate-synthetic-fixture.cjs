'use strict';

/**
 * Generates data/patient-level/synthetic_fixture.csv.
 *
 * Deterministic (seeded RNG) so the committed fixture is reproducible and the
 * calibration tests are stable. The data are SYNTHETIC and exist only to
 * exercise the pipeline — they are never real results. Station positivity is
 * drawn from a known logistic model so that well-powered stations show genuine
 * (recoverable) signal and a deliberately rare station falls below the
 * events-per-variable floor.
 */

const fs = require('node:fs');
const path = require('node:path');

function mulberry32(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20260621);
const choice = (arr) => arr[Math.floor(rng() * arr.length)];
function weightedChoice(pairs) {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [value, weight] of pairs) {
    r -= weight;
    if (r <= 0) return value;
  }
  return pairs[pairs.length - 1][0];
}
const sigmoid = (z) => 1 / (1 + Math.exp(-z));

const N_PATIENTS = 300;

// Station-specific generative model. b0 sets baseline prevalence; location adds
// a station-specific tumor-location effect. Station 12a is deliberately rare.
const STATIONS = {
  1: { b0: -1.2, location: { upper: 1.4, middle: 0.2, lower: -1.5 } },
  3: { b0: -0.2, location: { upper: 0.1, middle: 0.3, lower: 0.4 } },
  6: { b0: -0.4, location: { upper: -1.4, middle: 0.2, lower: 1.3 } },
  7: { b0: -0.6, location: { upper: 0.6, middle: 0.4, lower: -0.2 } },
  '12a': { b0: -3.6, location: { upper: -0.3, middle: 0.0, lower: 0.5 } },
};
const B_T = 0.9;
const B_SIZE = 0.18;
const B_DIFF = 0.45;
const B_LVI = 0.7;

const HEADER = [
  'patient_id', 'station_id', 'station_positive', 't_stage', 'location',
  'longitudinal_location', 'circumferential_location', 'size_cm', 'histology',
  'differentiation', 'lymphovascular_invasion', 'clinical_n', 'surgery_type',
  'lnd_extent', 'neoadjuvant_treatment',
];
const lines = [HEADER.join(',')];

for (let pid = 1; pid <= N_PATIENTS; pid += 1) {
  const tStage = weightedChoice([['T1', 2], ['T2', 3], ['T3', 3], ['T4', 2]]);
  const tNum = { T1: 1, T2: 2, T3: 3, T4: 4 }[tStage];
  const location = weightedChoice([['upper', 2], ['middle', 3], ['lower', 3]]);
  const longitudinal = choice(['lesser_curvature', 'greater_curvature']);
  const circumferential = choice(['anterior', 'posterior', 'lesser', 'greater']);
  const sizeCm = Math.round((1.5 + rng() * 7) * 10) / 10;
  const histology = weightedChoice([['differentiated', 4], ['undifferentiated', 3], ['signet', 2]]);
  const differentiation = weightedChoice([['well', 3], ['moderate', 4], ['poor', 3]]);
  const diffNum = { well: 1, moderate: 2, poor: 3 }[differentiation];
  const lvi = rng() < 0.35 ? 1 : 0;
  const clinicalN = weightedChoice([['cN0', 4], ['cN1', 3], ['cN2', 2], ['cN3', 1]]);
  const surgery = choice(['total', 'subtotal']);
  const lnd = weightedChoice([['D1+', 2], ['D2', 5], ['D2+', 2]]);
  const neoadjuvant = rng() < 0.25 ? 'chemo' : 'none';
  const patientId = `SYN-${String(pid).padStart(4, '0')}`;

  for (const [station, cfg] of Object.entries(STATIONS)) {
    const z =
      cfg.b0 +
      B_T * (tNum - 2.5) +
      B_SIZE * (sizeCm - 4) +
      B_DIFF * (diffNum - 2) +
      B_LVI * lvi +
      (cfg.location[location] || 0);
    const positive = rng() < sigmoid(z) ? 1 : 0;
    lines.push([
      patientId, station, positive, tStage, location, longitudinal, circumferential,
      sizeCm, histology, differentiation, lvi, clinicalN, surgery, lnd, neoadjuvant,
    ].join(','));
  }
}

const outDir = path.join(__dirname, '..', 'data', 'patient-level');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'synthetic_fixture.csv'), `${lines.join('\n')}\n`);
console.log(`wrote synthetic_fixture.csv: ${lines.length - 1} rows (${N_PATIENTS} patients x ${Object.keys(STATIONS).length} stations)`);
