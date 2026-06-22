# Calibration Plan

Status: **pipeline implemented and tested on synthetic data; awaiting real
patient-level data.** The modelling and evaluation code exists and is covered by
tests — the only thing missing is the data. Drop a real CSV matching
`data/patient-level/TEMPLATE.csv` and run `npm run calibrate -- <csv>` to
produce the report. No code change is required.

Purpose: state precisely what patient-level data unlocks the calibrated
station-level model, so the scope can be discussed concretely (e.g. with
Prof. Lee / SNUH) without overclaiming.

## What is already implemented

| Piece | Location |
|---|---|
| Feature encoding (schema → numeric) | `src/calibration/feature-encoding.cjs` |
| Station-level logistic regression (L2, pure JS) | `src/calibration/logistic-regression.cjs` |
| Metrics: AUROC, Brier, calibration slope/intercept, ECE | `src/calibration/metrics.cjs` |
| Per-station fitting + EPV floor + cross-validation | `src/calibration/station-models.cjs` |
| CLI runner | `src/calibration/run-calibration.cjs` (`npm run calibrate`) |
| Synthetic fixture + generator | `data/patient-level/synthetic_fixture.csv`, `scripts/generate-synthetic-fixture.cjs` |
| Tests (metric unit checks + end-to-end) | `tests/validate-calibration.cjs` |

On the synthetic fixture the pipeline recovers the planted signal
(cross-validated AUROC ≈ 0.73–0.81 on well-powered stations) and correctly
demotes the rare station (12a) to `descriptive_only` because it falls below the
events-per-variable floor — demonstrating the guardrail works.

### To complete Phase 7 (the only remaining step)

```bash
npm run calibrate -- data/patient-level/your_real_data.csv --out report.json
```

Real patient data is git-ignored (`data/patient-level/*.csv` except the template
and synthetic fixture) so it can never be committed by accident.

## Why this document exists

The repository has a heuristic scaffold (Layer 1) and a source-backed
descriptive prevalence layer (Layer 2). Neither is a patient-level predictor.
Moving to Layer 3 (calibrated prediction) is **not** a tuning exercise on the
existing numbers — it requires patient-level, station-labelled data that this
repository does not yet have. The pipeline below is built and tested; it simply
needs that data.

## Required patient-level schema

The minimum dataset to fit and honestly validate a station-level model:

```csv
patient_id,station_id,station_positive,t_stage,location,longitudinal_location,circumferential_location,size_cm,histology,differentiation,lymphovascular_invasion,clinical_n,surgery_type,lnd_extent,neoadjuvant_treatment
```

Notes:
- `station_positive` is the per-station label (0/1) — this is the key field the
  current public sources do not provide at the individual level.
- One row per patient × station (long format), so each patient contributes
  multiple rows.
- `lnd_extent` (D1/D1+/D2/D2+) and `surgery_type` (total/subtotal) are needed to
  avoid bias from stations that were not consistently dissected.
- `neoadjuvant_treatment` is required because downstaging changes nodal yield.

## Candidate models

1. **Station-level logistic regression** (primary). **Implemented**
   (`src/calibration/`). Interpretable, reports per station, directly comparable
   to the descriptive layer.
2. **Hierarchical / multilevel station model** (secondary, future). Shares
   strength across stations and across patients; handles sparse stations better.
3. **Calibrated gradient boosting** (exploratory only, future). Used to check
   whether non-linear interactions add discrimination; must be calibrated
   (e.g. isotonic / Platt) before any comparison.

## Evaluation metrics

- **Discrimination:** AUROC per station — only where the positive-event count is
  sufficient (see constraints below).
- **Calibration:** calibration slope and intercept; calibration plots.
- **Overall accuracy of probabilities:** Brier score; expected calibration error.
- **Clinical utility:** decision-curve analysis — only if a clinically
  meaningful threshold/decision is defined. Not reported otherwise.

## Minimum sample / event constraints

- Apply an events-per-variable floor (commonly ≥ 10 positive events per
  predictor) **per station model**. Stations that do not meet it are reported as
  *descriptive only*, not modelled.
- Pre-register which stations are expected to be too sparse (e.g. 13, 15, 16,
  19, 20 already show very low prevalence in the descriptive layer).

## Validation strategy

- Internal validation via repeated cross-validation or bootstrap optimism
  correction at minimum.
- External validation on a separate cohort before any clinical-sounding claim.
- Report calibration **drift** between development and validation cohorts.

## Synthetic fixtures (for tests, before real data exists)

- **Done.** `data/patient-level/synthetic_fixture.csv` conforms to the schema and
  is generated deterministically by `scripts/generate-synthetic-fixture.cjs`
  (`npm run generate-fixture`). It exercises the modelling and evaluation code
  in `tests/validate-calibration.cjs` without any real patient data.
- The fixture is clearly labelled synthetic and must never be presented as
  results.

## What we can and cannot say today

- **Can say:** "We have a transparent concept, a source-backed descriptive
  prevalence layer, and a precise specification of the data and methods needed
  to calibrate a station-level predictor."
- **Cannot say:** "We have a validated or calibrated station-level risk model."
