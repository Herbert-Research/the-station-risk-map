const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { calculateAllStationRisks } = require('../src/risk-calculator.cjs');

const riskModel = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'risk-model.json'), 'utf8'));

assert.equal(riskModel.meta.evidenceStatus, 'literature_informed_scaffold_pending_KLASS_SNUH_calibration');
assert.equal(riskModel.stations.length, 11);

for (const station of riskModel.stations) {
  assert.ok(station.id, 'station id required');
  assert.ok(station.name, 'station name required');
  assert.ok(station.label, 'station label required');
  assert.ok(Number.isFinite(station.baseRisk), `baseRisk required for ${station.name}`);
  assert.ok(station.evidenceStatus?.includes('scaffold'), `scaffold status required for ${station.name}`);
  assert.ok(station.sourceNote?.length > 40, `sourceNote required for ${station.name}`);
  assert.ok(Array.isArray(station.sourceRefs) && station.sourceRefs.length >= 3, `sourceRefs required for ${station.name}`);
}

const scenarios = [
  { location: 'lower', depth: 'T1', sizeCm: 3, histology: 'differentiated' },
  { location: 'middle', depth: 'T3', sizeCm: 4.5, histology: 'undifferentiated' },
  { location: 'upper', depth: 'T4', sizeCm: 5, histology: 'signet' },
];

for (const scenario of scenarios) {
  const risks = calculateAllStationRisks(riskModel, scenario);
  assert.equal(risks.length, 11);
  for (const risk of risks) {
    assert.ok(risk.riskPercent >= 2 && risk.riskPercent <= 44, `risk cap violated: ${JSON.stringify(risk)}`);
    assert.ok(risk.evidenceStatus.includes('scaffold'), 'risk must remain scaffold-labelled');
  }
}

// Phase 6: every modifier group must have an evidence classification with sources.
const sourceRegistry = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'source-registry.json'), 'utf8'));
const knownSourceIds = new Set(sourceRegistry.sources.map((source) => source.id));
const modifierEvidence = riskModel.modifierEvidence;
assert.ok(modifierEvidence, 'risk model must include modifierEvidence');

for (const modifierName of ['location', 'depth', 'histology', 'size']) {
  assert.ok(riskModel.modifiers[modifierName], `modifier ${modifierName} must exist`);
  const evidence = modifierEvidence[modifierName];
  assert.ok(evidence, `modifierEvidence missing for ${modifierName}`);
  assert.ok(evidence.classification, `classification required for ${modifierName}`);
  assert.ok(evidence.evidenceStatus, `evidenceStatus required for ${modifierName}`);
  assert.ok(evidence.rationale?.length > 40, `rationale required for ${modifierName}`);
  assert.ok(Array.isArray(evidence.sourceRefs) && evidence.sourceRefs.length >= 1, `sourceRefs required for ${modifierName}`);
  for (const sourceRef of evidence.sourceRefs) {
    assert.ok(knownSourceIds.has(sourceRef), `modifier ${modifierName} cites unknown source ${sourceRef}`);
  }
}

console.log('validate-risk-model: ok');
