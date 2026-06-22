'use strict';

/**
 * CLI entry point for the station-level calibration pipeline.
 *
 *   npm run calibrate                       # runs on the synthetic fixture
 *   npm run calibrate -- path/to/real.csv   # runs on real patient-level data
 *   npm run calibrate -- real.csv --out report.json --epv 10
 *
 * To COMPLETE Phase 7: drop a real patient-level CSV matching
 * data/patient-level/TEMPLATE.csv and run the command above. No code change
 * needed.
 */

const fs = require('node:fs');
const path = require('node:path');
const { parseCsv } = require('../descriptive-prevalence.cjs');
const { fitStationModels } = require('./station-models.cjs');

const DEFAULT_CSV = path.join(__dirname, '..', '..', 'data', 'patient-level', 'synthetic_fixture.csv');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--out') args.out = argv[(i += 1)];
    else if (token === '--epv') args.epv = Number(argv[(i += 1)]);
    else args._.push(token);
  }
  return args;
}

function pad(value, width) {
  return String(value).padEnd(width);
}

function printSummary(report, csvPath, synthetic) {
  console.log(`\nStation-level calibration report`);
  console.log(`source: ${csvPath}${synthetic ? '  (SYNTHETIC fixture — not real results)' : ''}`);
  console.log(`predictors: ${report.nPredictors} | EPV floor: ${report.epvFloor} | min events/class: ${report.minEventsRequired} | CV folds: ${report.cvFolds}\n`);
  console.log(
    `${pad('station', 9)}${pad('status', 17)}${pad('n', 6)}${pad('prev%', 8)}${pad('AUROC', 8)}${pad('cal.slope', 11)}${pad('cal.int', 9)}${pad('Brier', 8)}${pad('ECE', 7)}`,
  );
  for (const s of report.stations) {
    if (s.status === 'modelled') {
      const cv = s.crossValidated;
      console.log(
        `${pad(s.station, 9)}${pad(s.status, 17)}${pad(s.nPatients, 6)}${pad(s.prevalencePercent, 8)}${pad(cv.auroc, 8)}${pad(cv.calibrationSlope, 11)}${pad(cv.calibrationIntercept, 9)}${pad(cv.brier, 8)}${pad(cv.expectedCalibrationError, 7)}`,
      );
    } else {
      console.log(`${pad(s.station, 9)}${pad(s.status, 17)}${pad(s.nPatients, 6)}${pad(s.prevalencePercent, 8)}${s.reason || ''}`);
    }
  }
  console.log('\nAUROC/Brier/calibration are cross-validated. descriptive_only stations are below the events-per-variable floor and intentionally not modelled.\n');
}

function main(argv) {
  const args = parseArgs(argv);
  const csvPath = args._[0] ? path.resolve(args._[0]) : DEFAULT_CSV;
  const synthetic = csvPath === DEFAULT_CSV;
  const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
  const report = fitStationModels(rows, args.epv ? { epvFloor: args.epv } : {});
  if (args.out) {
    fs.writeFileSync(path.resolve(args.out), JSON.stringify(report, null, 2));
    console.log(`wrote ${args.out}`);
  }
  printSummary(report, csvPath, synthetic);
  return report;
}

if (require.main === module) {
  main(process.argv.slice(2));
}

module.exports = { main, parseArgs };
