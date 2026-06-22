const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parsePrevalenceCsv, parseCsv } = require('../src/descriptive-prevalence.cjs');

const dataDir = path.join(__dirname, '..', 'data');

const csv = fs.readFileSync(path.join(dataDir, 'extracted', 'station_rates_by_t_stage_systematic_review.csv'), 'utf8');
const rows = parsePrevalenceCsv(csv);
const taxonomy = JSON.parse(fs.readFileSync(path.join(dataDir, 'station-taxonomy.json'), 'utf8'));
const riskModel = JSON.parse(fs.readFileSync(path.join(dataDir, 'risk-model.json'), 'utf8'));
const descriptiveModel = JSON.parse(fs.readFileSync(path.join(dataDir, 'models', 'descriptive_t_stage_model.json'), 'utf8'));

// 1. Every extracted rate_percent must match its numerator/denominator (catches transcription errors).
for (const row of rows) {
  assert.ok(row.nExamined > 0, `nExamined must be positive: ${JSON.stringify(row)}`);
  const computed = Math.round((row.nPositive / row.nExamined) * 1000) / 10;
  assert.ok(
    Math.abs(computed - row.prevalencePercent) <= 0.15,
    `rate_percent inconsistent for station ${row.stationCanonical}/${row.tStage}: csv=${row.prevalencePercent} computed=${computed}`,
  );
  assert.ok(row.nPositive <= row.nExamined, `nPositive cannot exceed nExamined: ${JSON.stringify(row)}`);
  assert.ok(['T1', 'T2', 'T3', 'T4'].includes(row.tStage), `unexpected T stage: ${row.tStage}`);
}

// 2. Taxonomy schema is consistent: every station has the required fields.
const seenCanonical = new Set();
for (const station of taxonomy.stations) {
  assert.ok(station.canonicalId, 'taxonomy station needs canonicalId');
  assert.ok(!seenCanonical.has(station.canonicalId), `duplicate canonicalId ${station.canonicalId}`);
  seenCanonical.add(station.canonicalId);
  assert.ok(station.displayLabel, `displayLabel required for ${station.canonicalId}`);
  assert.ok(station.name, `name required for ${station.canonicalId}`);
  assert.ok(Array.isArray(station.aliases) && station.aliases.length > 0, `aliases required for ${station.canonicalId}`);
  assert.ok(
    ['none', 'low', 'moderate', 'high'].includes(station.proxySeverity),
    `proxySeverity required for ${station.canonicalId}`,
  );
  for (const sourceAlias of station.sourceAliases ?? []) {
    assert.ok(sourceAlias.alias, `sourceAlias needs alias for ${station.canonicalId}`);
    assert.ok(sourceAlias.proxyNote?.length > 20, `sourceAlias needs proxyNote for ${station.canonicalId}`);
  }
}

// 3. Every extracted canonical station must exist in the taxonomy.
for (const row of rows) {
  assert.ok(seenCanonical.has(row.stationCanonical), `taxonomy missing extracted station ${row.stationCanonical}`);
}

// 4. Every portfolio risk-model station must exist in the taxonomy (label is the canonical display id).
for (const station of riskModel.stations) {
  assert.ok(
    taxonomy.stations.some((item) => item.canonicalId === station.label),
    `taxonomy missing portfolio station label ${station.label}`,
  );
}

// 5. Descriptive model manifest must agree with the CSV.
assert.equal(descriptiveModel.sourceId, rows[0].sourceId, 'descriptive model sourceId must match CSV');
const csvTStages = new Set(rows.map((row) => row.tStage));
for (const tStage of descriptiveModel.supportedTStages) {
  assert.ok(csvTStages.has(tStage), `descriptive model claims unsupported T stage ${tStage}`);
}
for (const proxyStation of Object.keys(descriptiveModel.proxyStations)) {
  assert.ok(
    rows.some((row) => row.stationCanonical === proxyStation && row.isProxy),
    `descriptive model lists proxy station ${proxyStation} not flagged in CSV`,
  );
}

// 6. Location CSV (SR-LOC-001): rate consistency, subgroup sums, proxy + conditioning.
const locationCsv = fs.readFileSync(path.join(dataDir, 'extracted', 'station_rates_by_location_distal_gc.csv'), 'utf8');
const locationRows = parseCsv(locationCsv);
assert.ok(locationRows.length > 0, 'location CSV must have rows');

for (const row of locationRows) {
  const nPositive = Number(row.n_positive);
  const nExamined = Number(row.n_examined);
  const ratePercent = Number(row.rate_percent);
  assert.ok(nExamined > 0, `location nExamined must be positive: ${JSON.stringify(row)}`);
  assert.ok(nPositive <= nExamined, `location nPositive cannot exceed nExamined: ${JSON.stringify(row)}`);
  const computed = Math.round((nPositive / nExamined) * 1000) / 10;
  assert.ok(
    Math.abs(computed - ratePercent) <= 0.15,
    `location rate inconsistent for station ${row.station_canonical}/${row.location_group}: csv=${ratePercent} computed=${computed}`,
  );
  assert.ok(seenCanonical.has(row.station_canonical), `taxonomy missing location station ${row.station_canonical}`);
  assert.ok(row.cohort_conditioning, `cohort_conditioning required: ${JSON.stringify(row)}`);
  if (row.is_proxy === 'true') {
    assert.ok(row.proxy_note.length > 20, `location proxy row needs note: ${JSON.stringify(row)}`);
  }
}

// Subgroup counts on each axis must sum to the station's overall count.
const byStation = new Map();
for (const row of locationRows) {
  if (!byStation.has(row.station_canonical)) byStation.set(row.station_canonical, []);
  byStation.get(row.station_canonical).push(row);
}
for (const [station, rows_] of byStation) {
  const overall = rows_.find((r) => r.location_axis === 'overall');
  assert.ok(overall, `station ${station} missing overall row`);
  const overallPos = Number(overall.n_positive);
  for (const axis of ['circular', 'longitudinal']) {
    const axisRows = rows_.filter((r) => r.location_axis === axis);
    if (axisRows.length === 0) continue;
    const sum = axisRows.reduce((acc, r) => acc + Number(r.n_positive), 0);
    assert.equal(sum, overallPos, `station ${station} ${axis} subgroups (${sum}) must sum to overall (${overallPos})`);
  }
}

console.log('validate-data-integrity: ok');
