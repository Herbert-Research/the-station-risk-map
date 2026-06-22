'use strict';

/**
 * Feature encoding for station-level patient data.
 *
 * Turns one patient row (parsed from the calibration schema CSV) into a numeric
 * feature vector. The spec is deliberately small so the events-per-variable
 * floor stays realistic; histology, clinical_n, etc. can be added once the real
 * dataset is large enough to support more predictors.
 */

const ORDINAL = {
  t_stage: { T1: 1, T2: 2, T3: 3, T4: 4 },
  differentiation: { well: 1, moderate: 2, poor: 3 },
  clinical_n: { cN0: 0, cN1: 1, cN2: 2, cN3: 3, N0: 0, N1: 1, N2: 2, N3: 3 },
};

const DEFAULT_FEATURE_SPEC = {
  ordinal: ['t_stage', 'differentiation'],
  numeric: ['size_cm'],
  binary: [{ field: 'lymphovascular_invasion', positiveValues: ['1', 'yes', 'present', 'true'] }],
  categorical: [{ field: 'location', levels: ['upper', 'middle', 'lower'], dropFirst: true }],
};

function encodeRow(row, spec = DEFAULT_FEATURE_SPEC) {
  const features = [];
  const names = [];
  for (const field of spec.ordinal || []) {
    const map = ORDINAL[field];
    const value = map?.[String(row[field])];
    if (value === undefined) throw new Error(`unknown ordinal value for ${field}: ${row[field]}`);
    features.push(value);
    names.push(field);
  }
  for (const field of spec.numeric || []) {
    const value = Number(row[field]);
    if (!Number.isFinite(value)) throw new Error(`non-numeric value for ${field}: ${row[field]}`);
    features.push(value);
    names.push(field);
  }
  for (const binary of spec.binary || []) {
    const isPositive = binary.positiveValues.includes(String(row[binary.field]).toLowerCase());
    features.push(isPositive ? 1 : 0);
    names.push(binary.field);
  }
  for (const categorical of spec.categorical || []) {
    const levels = categorical.dropFirst ? categorical.levels.slice(1) : categorical.levels;
    for (const level of levels) {
      features.push(String(row[categorical.field]) === level ? 1 : 0);
      names.push(`${categorical.field}=${level}`);
    }
  }
  return { features, names };
}

function countPredictors(spec = DEFAULT_FEATURE_SPEC) {
  let count = (spec.ordinal?.length || 0) + (spec.numeric?.length || 0) + (spec.binary?.length || 0);
  for (const categorical of spec.categorical || []) {
    count += categorical.dropFirst ? categorical.levels.length - 1 : categorical.levels.length;
  }
  return count;
}

module.exports = { ORDINAL, DEFAULT_FEATURE_SPEC, encodeRow, countPredictors };
