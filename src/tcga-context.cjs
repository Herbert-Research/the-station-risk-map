/**
 * TCGA external-context layer for the station-risk map.
 *
 * IMPORTANT: TCGA gastric clinical data is a *real-world cohort context* source.
 * It has T stage, overall AJCC N stage, ICD-10 tumour sub-location, histology and
 * grade — but it has NO per-station lymph-node labels. It therefore cannot calibrate
 * the station model. This module only derives (A) population distributions and
 * (B) an overall node-positivity plausibility cross-check against the systematic
 * review. Both outputs are descriptive context, never station-level prediction.
 */

const COLUMNS = {
  patientId: 'Patient ID',
  sampleId: 'Sample ID',
  age: 'Diagnosis Age',
  sex: 'Sex',
  cancerTypeDetailed: 'Cancer Type Detailed',
  grade: 'Neoplasm Histologic Grade',
  icd10: 'ICD-10 Classification',
  tStage: 'American Joint Committee on Cancer Tumor Stage Code',
  nStage: 'Neoplasm Disease Lymph Node Stage American Joint Committee on Cancer Code',
};

// ICD-10 C16.x sub-sites of the stomach -> human-readable location.
const ICD10_LOCATION = {
  'C16.0': 'Cardia',
  'C16.1': 'Fundus',
  'C16.2': 'Body / corpus',
  'C16.3': 'Pyloric antrum',
  'C16.4': 'Pylorus',
  'C16.5': 'Lesser curvature',
  'C16.6': 'Greater curvature',
  'C16.8': 'Overlapping lesion',
  'C16.9': 'Stomach, unspecified',
};

// The 11 stations the portfolio map exposes. Used for the union/sum cross-check.
const PORTFOLIO_STATIONS = ['1', '2', '3', '4', '5', '6', '7', '8a', '9', '11p', '12a'];

function parseTcgaTsv(tsvText) {
  const lines = tsvText.replace(/^﻿/, '').trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = lines[0].split('\t');
  return lines.slice(1).filter(Boolean).map((line) => {
    const cells = line.split('\t');
    const raw = Object.fromEntries(headers.map((header, i) => [header, (cells[i] ?? '').trim()]));
    return {
      patientId: raw[COLUMNS.patientId] || '',
      sampleId: raw[COLUMNS.sampleId] || '',
      age: raw[COLUMNS.age] || '',
      sex: raw[COLUMNS.sex] || '',
      cancerTypeDetailed: raw[COLUMNS.cancerTypeDetailed] || '',
      grade: raw[COLUMNS.grade] || '',
      icd10: raw[COLUMNS.icd10] || '',
      tStageRaw: raw[COLUMNS.tStage] || '',
      nStageRaw: raw[COLUMNS.nStage] || '',
      tStage: normalizeTStage(raw[COLUMNS.tStage] || ''),
      nStage: normalizeNStage(raw[COLUMNS.nStage] || ''),
    };
  });
}

// T1A/T1B -> T1, T4A/T4B -> T4, TX/blank -> null.
function normalizeTStage(raw) {
  const m = String(raw).toUpperCase().match(/^T([1-4])/);
  return m ? `T${m[1]}` : null;
}

// N3A/N3B -> N3, NX/NA/blank -> null.
function normalizeNStage(raw) {
  const m = String(raw).toUpperCase().match(/^N([0-3])/);
  return m ? `N${m[1]}` : null;
}

// pN0 -> false, pN1-3 -> true, unknown -> null.
function nodePositive(nStage) {
  if (nStage === 'N0') return false;
  if (nStage === 'N1' || nStage === 'N2' || nStage === 'N3') return true;
  return null;
}

function mapIcd10ToLocation(code) {
  const key = String(code).toUpperCase().trim();
  return ICD10_LOCATION[key] || (key ? 'Other / unmapped' : 'Not reported');
}

function countBy(records, keyFn) {
  const counts = {};
  for (const r of records) {
    const key = keyFn(r);
    if (key === null || key === undefined || key === '') continue;
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function toDistribution(counts) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([value, n]) => ({ value, n, percent: total ? round1((100 * n) / total) : 0 }));
}

function round1(x) {
  return Math.round(x * 10) / 10;
}

// Wilson score interval for a binomial proportion (95% by default).
function wilsonInterval(positive, total, z = 1.96) {
  if (total === 0) return { lower: null, upper: null };
  const p = positive / total;
  const z2 = z * z;
  const denom = 1 + z2 / total;
  const center = p + z2 / (2 * total);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * total)) / total);
  return {
    lower: round1(100 * Math.max(0, (center - margin) / denom)),
    upper: round1(100 * Math.min(1, (center + margin) / denom)),
  };
}

/**
 * Option A — population distribution context.
 * Pure descriptive counts/percentages over the cohort.
 */
function buildDistributionContext(records) {
  const withTandN = records.filter((r) => r.tStage && r.nStage);
  return {
    layer: 'external_realworld_context',
    cohort: 'TCGA stomach adenocarcinoma (PanCancer Atlas 2018)',
    nRecords: records.length,
    nWithTandNStage: withTandN.length,
    caveat:
      'Descriptive cohort context only. TCGA has overall AJCC N stage but NO per-station lymph-node labels, so it cannot calibrate station-level risk. Do not blend into the station model.',
    distributions: {
      tStage: toDistribution(countBy(records, (r) => r.tStage)),
      tStageRaw: toDistribution(countBy(records, (r) => r.tStageRaw || null)),
      nStage: toDistribution(countBy(records, (r) => r.nStage)),
      tumorLocationIcd10: toDistribution(countBy(records, (r) => mapIcd10ToLocation(r.icd10))),
      histologyDetailed: toDistribution(countBy(records, (r) => r.cancerTypeDetailed || null)),
      grade: toDistribution(countBy(records, (r) => r.grade || null)),
      sex: toDistribution(countBy(records, (r) => r.sex || null)),
    },
  };
}

/**
 * Option B — overall node-positivity plausibility cross-check.
 *
 * Compares TCGA pN+ proportion per T stage against a heuristic band derived from
 * the systematic-review per-station rates for the 11 portfolio stations:
 *   - maxSingleStation : overall pN+ should be AT LEAST the most-involved station.
 *   - unionUpperBound  : capped sum of station rates (union bound), an upper limit.
 *   - independenceModel: 1 - prod(1 - p_i), the estimate if stations were independent.
 *
 * This is a sanity/plausibility check, NOT a strict equivalence test: TCGA pN is
 * count-based and the review pools per-station denominators across cohorts. A result
 * outside the band is reported honestly, not silently corrected.
 *
 * @param prevalenceRows rows from src/descriptive-prevalence parsePrevalenceCsv
 */
function buildNplusCrosscheck(records, prevalenceRows) {
  const tStages = ['T1', 'T2', 'T3', 'T4'];
  const byStation = (tStage) => {
    const rates = [];
    for (const station of PORTFOLIO_STATIONS) {
      const row = prevalenceRows.find(
        (r) => r.stationCanonical === station && r.tStage === tStage
      );
      if (row) rates.push({ station, p: row.prevalencePercent / 100, isProxy: row.isProxy });
    }
    return rates;
  };

  const perTStage = tStages.map((tStage) => {
    const cohort = records.filter((r) => r.tStage === tStage && r.nStage);
    const positive = cohort.filter((r) => nodePositive(r.nStage) === true).length;
    const total = cohort.length;
    const tcgaNplusPercent = total ? round1((100 * positive) / total) : null;
    const ci = wilsonInterval(positive, total);

    const rates = byStation(tStage);
    const usesProxy = rates.some((r) => r.isProxy);
    const maxStation = rates.reduce((m, r) => (r.p > m.p ? r : m), { p: 0, station: null });
    const maxSingleStationPercent = round1(100 * maxStation.p);
    const unionUpperBoundPercent = round1(100 * Math.min(1, rates.reduce((s, r) => s + r.p, 0)));
    const independenceModelPercent = round1(
      100 * (1 - rates.reduce((prod, r) => prod * (1 - r.p), 1))
    );

    let verdict;
    if (tcgaNplusPercent === null) {
      verdict = 'no_data';
    } else if (tcgaNplusPercent < maxSingleStationPercent) {
      verdict = 'below_literature_band';
    } else if (tcgaNplusPercent > unionUpperBoundPercent) {
      verdict = 'above_literature_band';
    } else {
      verdict = 'within_literature_band';
    }

    return {
      tStage,
      tcga: {
        nodePositive: positive,
        nWithKnownN: total,
        nodePositivePercent: tcgaNplusPercent,
        ci95: ci,
      },
      literatureReference: {
        stationsUsed: rates.map((r) => r.station),
        usesProxyStations: usesProxy,
        maxSingleStationPercent,
        maxSingleStation: maxStation.station,
        unionUpperBoundPercent,
        independenceModelPercent,
      },
      verdict,
      withinBand: verdict === 'within_literature_band',
    };
  });

  return {
    layer: 'plausibility_crosscheck',
    method:
      'TCGA pN+ proportion per T stage vs heuristic band [max single station, union-sum upper bound] from systematic-review per-station rates (portfolio stations).',
    caveat:
      'Plausibility check only. pN+ (count-based AJCC staging) and per-station prevalence (pooled per-station denominators across cohorts) are not the same quantity; the band is heuristic. Out-of-band results are reported, not corrected.',
    portfolioStations: PORTFOLIO_STATIONS,
    perTStage,
  };
}

module.exports = {
  COLUMNS,
  ICD10_LOCATION,
  PORTFOLIO_STATIONS,
  parseTcgaTsv,
  normalizeTStage,
  normalizeNStage,
  nodePositive,
  mapIcd10ToLocation,
  wilsonInterval,
  buildDistributionContext,
  buildNplusCrosscheck,
};
