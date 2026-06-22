#!/usr/bin/env node
/**
 * Generator for the TCGA external-context layer.
 *
 * Reads the public TCGA gastric clinical TSV plus the systematic-review prevalence
 * CSV, then writes two derived JSON artifacts into data/extracted/:
 *   - tcga_distribution_context.json        (Option A: cohort distributions)
 *   - tcga_nplus_vs_review_crosscheck.json  (Option B: pN+ plausibility cross-check)
 *
 * Usage:
 *   node src/build-tcga-context.cjs                 # uses data/source/tcga_2018_clinical_data.tsv
 *   node src/build-tcga-context.cjs --tcga <path>   # override source TSV
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { parsePrevalenceCsv } = require('./descriptive-prevalence.cjs');
const { parseTcgaTsv, buildDistributionContext, buildNplusCrosscheck } = require('./tcga-context.cjs');

const ROOT = path.join(__dirname, '..');
const DEFAULT_TCGA = path.join(ROOT, 'data', 'source', 'tcga_2018_clinical_data.tsv');
const PREVALENCE_CSV = path.join(
  ROOT,
  'data',
  'extracted',
  'station_rates_by_t_stage_systematic_review.csv'
);
const OUT_DIR = path.join(ROOT, 'data', 'extracted');

function resolveTcgaPath(argv) {
  const i = argv.indexOf('--tcga');
  if (i !== -1 && argv[i + 1]) return path.resolve(argv[i + 1]);
  return DEFAULT_TCGA;
}

function sha256(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function provenance(tcgaPath, tcgaBuffer, nRecords) {
  return {
    generatedAtUtc: new Date().toISOString(),
    generator: 'src/build-tcga-context.cjs',
    sourceFile: path.relative(ROOT, tcgaPath).split(path.sep).join('/'),
    sourceDataset: 'cBioPortal stad_tcga_pan_can_atlas_2018 (Stomach Adenocarcinoma, TCGA PanCancer Atlas)',
    sourceSha256: sha256(tcgaBuffer),
    sourceRecords: nRecords,
    sourceRegistryId: 'DC-TCGA-001',
    disclaimer:
      'External real-world cohort context only. TCGA has no per-station lymph-node labels and is not a station-risk calibration source. Not for clinical use.',
  };
}

function writeJson(file, data) {
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(`wrote ${path.relative(ROOT, file).split(path.sep).join('/')}`);
}

function main() {
  const tcgaPath = resolveTcgaPath(process.argv.slice(2));
  if (!fs.existsSync(tcgaPath)) {
    console.error(`TCGA source not found: ${tcgaPath}`);
    console.error('Pass --tcga <path> or place it at data/source/tcga_2018_clinical_data.tsv');
    process.exit(1);
  }

  const tcgaBuffer = fs.readFileSync(tcgaPath);
  const records = parseTcgaTsv(tcgaBuffer.toString('utf8'));
  const prevalenceRows = parsePrevalenceCsv(fs.readFileSync(PREVALENCE_CSV, 'utf8'));

  const meta = provenance(tcgaPath, tcgaBuffer, records.length);

  writeJson(path.join(OUT_DIR, 'tcga_distribution_context.json'), {
    provenance: meta,
    ...buildDistributionContext(records),
  });
  writeJson(path.join(OUT_DIR, 'tcga_nplus_vs_review_crosscheck.json'), {
    provenance: meta,
    ...buildNplusCrosscheck(records, prevalenceRows),
  });

  console.log(`done: ${records.length} TCGA records processed`);
}

main();
