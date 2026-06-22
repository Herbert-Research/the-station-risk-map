const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  parsePrevalenceCsv,
  getStationPrevalenceByTStage,
  getAllStationPrevalenceByTStage,
} = require('../src/descriptive-prevalence.cjs');

const csv = fs.readFileSync(path.join(__dirname, '..', 'data', 'extracted', 'station_rates_by_t_stage_systematic_review.csv'), 'utf8');
const rows = parsePrevalenceCsv(csv);

assert.equal(rows.length, 67, 'all extracted rows should be parsed');

const station3T1 = getStationPrevalenceByTStage(rows, '3', 'T1');
assert.equal(station3T1.nPositive, 135);
assert.equal(station3T1.nExamined, 2452);
assert.equal(station3T1.prevalencePercent, 5.5);
assert.equal(station3T1.isProxy, false);

const station3T4 = getStationPrevalenceByTStage(rows, '3', 'T4');
assert.equal(station3T4.nPositive, 1118);
assert.equal(station3T4.nExamined, 1574);
assert.equal(station3T4.prevalencePercent, 71.0);

const station8aT4 = getStationPrevalenceByTStage(rows, '8a', 'T4');
assert.equal(station8aT4.stationReported, '8');
assert.equal(station8aT4.prevalencePercent, 28.2);
assert.equal(station8aT4.isProxy, true);
assert.match(station8aT4.proxyNote, /proxy/);

const station12aT4 = getStationPrevalenceByTStage(rows, '12a', 'T4');
assert.equal(station12aT4.nPositive, 134);
assert.equal(station12aT4.nExamined, 1557);
assert.equal(station12aT4.prevalencePercent, 8.6);
assert.equal(station12aT4.isProxy, true);

const portfolioStations = ['1', '2', '3', '4', '5', '6', '7', '8a', '9', '11p', '12a'];
const t4Map = getAllStationPrevalenceByTStage(rows, 'T4', portfolioStations);
assert.equal(t4Map.length, 11);
assert.ok(t4Map.every((row) => portfolioStations.includes(row.stationCanonical)));

assert.throws(() => getStationPrevalenceByTStage(rows, '8a', 'T9'), /No prevalence row/);
assert.throws(() => getStationPrevalenceByTStage(rows, '999', 'T1'), /No prevalence row/);

const taxonomy = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'station-taxonomy.json'), 'utf8'));
for (const row of rows) {
  if (row.isProxy) assert.ok(row.proxyNote.length > 20, `proxy row needs note: ${JSON.stringify(row)}`);
  const station = taxonomy.stations.find((item) => item.canonicalId === row.stationCanonical);
  assert.ok(station, `taxonomy missing ${row.stationCanonical}`);
}

console.log('validate-descriptive-prevalence: ok');
