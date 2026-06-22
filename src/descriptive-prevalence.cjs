function parseCsv(csvText) {
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]);
  return lines.slice(1).filter(Boolean).map((line) => {
    const values = splitCsvLine(line);
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
  });
}

function parsePrevalenceCsv(csvText) {
  return parseCsv(csvText).map(normalizeRow);
}

function getStationPrevalenceByTStage(rows, stationId, tStage) {
  const canonicalStation = String(stationId);
  const normalizedTStage = String(tStage).toUpperCase();
  const match = rows.find((row) => row.stationCanonical === canonicalStation && row.tStage === normalizedTStage);
  if (!match) {
    throw new Error(`No prevalence row for station ${canonicalStation} and ${normalizedTStage}`);
  }
  return match;
}

function getAllStationPrevalenceByTStage(rows, tStage, stationIds = null) {
  const normalizedTStage = String(tStage).toUpperCase();
  const allowed = stationIds ? new Set(stationIds.map(String)) : null;
  const matches = rows.filter((row) => row.tStage === normalizedTStage && (!allowed || allowed.has(row.stationCanonical)));
  if (matches.length === 0) throw new Error(`No prevalence rows for ${normalizedTStage}`);
  return matches;
}

function normalizeRow(row) {
  return {
    sourceId: row.source_id,
    stationReported: row.station_reported,
    stationCanonical: row.station_canonical,
    tStage: row.t_stage,
    nPositive: Number(row.n_positive),
    nExamined: Number(row.n_examined),
    prevalencePercent: Number(row.rate_percent),
    isProxy: row.is_proxy === 'true',
    proxyNote: row.proxy_note || '',
    evidenceLevel: row.evidence_level,
  };
}

function splitCsvLine(line) {
  const out = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    const next = line[i + 1];
    if (char === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      out.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  out.push(current);
  return out;
}

module.exports = { parseCsv, parsePrevalenceCsv, getStationPrevalenceByTStage, getAllStationPrevalenceByTStage };
