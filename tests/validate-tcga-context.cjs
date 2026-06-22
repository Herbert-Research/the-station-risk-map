const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const {
  parseTcgaTsv,
  normalizeTStage,
  normalizeNStage,
  nodePositive,
  mapIcd10ToLocation,
  wilsonInterval,
  buildDistributionContext,
  buildNplusCrosscheck,
  PORTFOLIO_STATIONS,
} = require('../src/tcga-context.cjs');
const { parsePrevalenceCsv } = require('../src/descriptive-prevalence.cjs');

const root = path.join(__dirname, '..');
const tcgaPath = path.join(root, 'data', 'source', 'tcga_2018_clinical_data.tsv');
const csvPath = path.join(root, 'data', 'extracted', 'station_rates_by_t_stage_systematic_review.csv');

// --- normalization helpers ---
assert.equal(normalizeTStage('T1A'), 'T1');
assert.equal(normalizeTStage('T4B'), 'T4');
assert.equal(normalizeTStage('T3'), 'T3');
assert.equal(normalizeTStage('TX'), null);
assert.equal(normalizeTStage(''), null);

assert.equal(normalizeNStage('N0'), 'N0');
assert.equal(normalizeNStage('N3A'), 'N3');
assert.equal(normalizeNStage('NX'), null);
assert.equal(normalizeNStage('NA'), null);

assert.equal(nodePositive('N0'), false);
assert.equal(nodePositive('N2'), true);
assert.equal(nodePositive('N3'), true);
assert.equal(nodePositive(null), null);

assert.equal(mapIcd10ToLocation('C16.3'), 'Pyloric antrum');
assert.equal(mapIcd10ToLocation('C16.0'), 'Cardia');
assert.equal(mapIcd10ToLocation(''), 'Not reported');

// Wilson interval is ordered and bounded.
const wi = wilsonInterval(6, 22);
assert.ok(wi.lower >= 0 && wi.upper <= 100 && wi.lower < wi.upper);

// --- parse the in-repo source ---
const tcgaBuffer = fs.readFileSync(tcgaPath);
const records = parseTcgaTsv(tcgaBuffer.toString('utf8'));
assert.equal(records.length, 440, 'all TCGA records parsed');

// --- distribution context (Option A) ---
const ctx = buildDistributionContext(records);
const find = (dist, value) => dist.find((d) => d.value === value);

assert.equal(find(ctx.distributions.tStage, 'T3').n, 198);
assert.equal(find(ctx.distributions.tStage, 'T1').n, 23);
assert.equal(find(ctx.distributions.nStage, 'N0').n, 131);
assert.equal(find(ctx.distributions.tumorLocationIcd10, 'Pyloric antrum').n, 156);
assert.equal(find(ctx.distributions.tumorLocationIcd10, 'Cardia').n, 110);
assert.equal(find(ctx.distributions.histologyDetailed, 'Signet Ring Cell Carcinoma of the Stomach').n, 13);
assert.equal(find(ctx.distributions.grade, 'G3').n, 263);
assert.equal(find(ctx.distributions.sex, 'Male').n, 284);

// every distribution's percentages sum to ~100
for (const [name, dist] of Object.entries(ctx.distributions)) {
  const sum = dist.reduce((a, d) => a + d.percent, 0);
  assert.ok(Math.abs(sum - 100) <= 0.5, `${name} percentages should sum to ~100 (got ${sum})`);
}

// --- cross-check (Option B) ---
const prevalenceRows = parsePrevalenceCsv(fs.readFileSync(csvPath, 'utf8'));
const cc = buildNplusCrosscheck(records, prevalenceRows);
assert.equal(cc.perTStage.length, 4);

const byT = Object.fromEntries(cc.perTStage.map((r) => [r.tStage, r]));

// known TCGA pN+ counts
assert.equal(byT.T1.tcga.nodePositive, 6);
assert.equal(byT.T1.tcga.nWithKnownN, 22);
assert.equal(byT.T1.tcga.nodePositivePercent, 27.3);
assert.equal(byT.T2.tcga.nodePositivePercent, 55.7);
assert.equal(byT.T3.tcga.nodePositivePercent, 72.3);
assert.equal(byT.T4.tcga.nodePositive, 90);
assert.equal(byT.T4.tcga.nWithKnownN, 112);
assert.equal(byT.T4.tcga.nodePositivePercent, 80.4);

// honest verdicts: T1 sits above the literature band, T2-T4 within it
assert.equal(byT.T1.verdict, 'above_literature_band');
assert.equal(byT.T1.withinBand, false);
assert.equal(byT.T2.verdict, 'within_literature_band');
assert.equal(byT.T3.verdict, 'within_literature_band');
assert.equal(byT.T4.verdict, 'within_literature_band');

// pN+ rises monotonically with T stage (biological sanity)
const order = ['T1', 'T2', 'T3', 'T4'];
for (let i = 1; i < order.length; i += 1) {
  assert.ok(
    byT[order[i]].tcga.nodePositivePercent > byT[order[i - 1]].tcga.nodePositivePercent,
    `pN+ should rise from ${order[i - 1]} to ${order[i]}`
  );
}

// band invariant: maxSingleStation <= independenceModel <= unionUpperBound
for (const r of cc.perTStage) {
  const { maxSingleStationPercent, independenceModelPercent, unionUpperBoundPercent } = r.literatureReference;
  assert.ok(maxSingleStationPercent <= independenceModelPercent + 1e-9, `${r.tStage} max<=indep`);
  assert.ok(independenceModelPercent <= unionUpperBoundPercent + 1e-9, `${r.tStage} indep<=union`);
  assert.equal(r.literatureReference.maxSingleStation, '3', `station 3 dominant at ${r.tStage}`);
  assert.equal(r.literatureReference.stationsUsed.length, PORTFOLIO_STATIONS.length);
  assert.equal(r.literatureReference.usesProxyStations, true);
}

// --- generated artifacts exist and carry honest provenance ---
const expectedSha = crypto.createHash('sha256').update(tcgaBuffer).digest('hex');
for (const file of ['tcga_distribution_context.json', 'tcga_nplus_vs_review_crosscheck.json']) {
  const json = JSON.parse(fs.readFileSync(path.join(root, 'data', 'extracted', file), 'utf8'));
  assert.equal(json.provenance.sourceRecords, 440, `${file} provenance record count`);
  assert.equal(json.provenance.sourceSha256, expectedSha, `${file} provenance hash matches source`);
  assert.match(json.provenance.disclaimer, /no per-station/i, `${file} keeps the no-station-data disclaimer`);
}

console.log('validate-tcga-context: ok');
