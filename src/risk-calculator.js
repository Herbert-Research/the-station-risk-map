/**
 * Station-specific gastric lymph-node risk scaffold calculator.
 *
 * IMPORTANT: This is a concept scaffold, not a validated clinical model.
 * It mirrors the interactive portfolio formula:
 * baseRisk × location × depth × histology × size, capped to 2–44%.
 */

export function calculateStationRisk(station, params, modifiers) {
  if (!station || !params || !modifiers) {
    throw new Error('station, params, and modifiers are required');
  }

  const stationId = String(station.id);
  const baseRisk = Number(station.baseRisk);
  const sizeCm = Number(params.sizeCm ?? params.size ?? 3);

  if (!Number.isFinite(baseRisk)) throw new Error(`Invalid baseRisk for station ${stationId}`);
  if (!Number.isFinite(sizeCm)) throw new Error('Invalid sizeCm');

  const locationModifier = modifiers.location?.[params.location]?.[stationId] ?? 1.0;
  const depthModifier = modifiers.depth?.[params.depth] ?? 1.0;
  const histologyModifier = modifiers.histology?.[params.histology] ?? 1.0;
  const sizeModifier = 0.7 + sizeCm * 0.1;

  const risk = baseRisk * locationModifier * depthModifier * histologyModifier * sizeModifier;
  return Math.max(2, Math.min(44, Math.round(risk)));
}

export function calculateAllStationRisks(riskModel, params) {
  if (!riskModel?.stations || !riskModel?.modifiers) {
    throw new Error('riskModel must include stations and modifiers');
  }

  return riskModel.stations.map((station) => ({
    id: station.id,
    label: station.label,
    name: station.name,
    riskPercent: calculateStationRisk(station, params, riskModel.modifiers),
    evidenceStatus: station.evidenceStatus,
  }));
}
