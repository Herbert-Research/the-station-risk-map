# Model Card — Station Risk Map

Last updated: 2026-06-21

> ⚠️ **Not clinically validated. Do not use for medical decisions.**
> This is a research scaffold and a descriptive evidence layer, not a medical
> device and not a patient-level predictor.

## Summary

| Field | Value |
|---|---|
| Repository | `f-r-PhD-station-risk-map` |
| Purpose | Transparent, source-auditable concept for a station-specific gastric lymph-node risk map, for a PhD application portfolio |
| Status | Two layers live: (1) heuristic scaffold, (2) source-backed descriptive prevalence by T stage |
| Clinical use | **No** |
| Patient-level calibration | **None yet** (see `docs/calibration-plan.md`) |

## Layers and their evidence status

### Layer 1 — Heuristic scaffold
- Files: `data/risk-model.json`, `src/risk-calculator.js`
- Formula: `risk = baseRisk × location × depth × histology × size`, capped to 2–44 %
- Evidence status: `literature_informed_scaffold_pending_KLASS_SNUH_calibration`
- The `baseRisk` values and all modifiers are **expert-intuition placeholders**.
  Literature supports the *anatomy*, *station taxonomy*, *dissection context*,
  and *broad risk-factor direction*, but **not** these exact numbers as
  patient-level probabilities.

### Layer 2 — Descriptive prevalence by T stage
- Files: `data/extracted/station_rates_by_t_stage_systematic_review.csv`,
  `src/descriptive-prevalence.js`, `data/models/descriptive_t_stage_model.json`
- Source: `SR-TSTAGE-001` — systematic review (PMC9852106), Table 5
- Every value traces to `n_positive / n_examined` for a station × T stage.
- This is **population-level descriptive** evidence, not individualized
  prediction.

### Layer 3 — Calibrated prediction
- **Pipeline implemented and tested on synthetic data; no real model yet.**
  Files: `src/calibration/` (per-station logistic regression + AUROC,
  calibration slope/intercept, Brier, ECE, events-per-variable floor), runnable
  via `npm run calibrate`.
- No calibrated model on real data exists, because no patient-level data is
  available. Requirements and the one remaining step are in
  `docs/calibration-plan.md`.

## Intended use
- Illustrate, transparently, what a station-specific decision-support concept
  could look like.
- Provide real, citable station prevalence numbers (Layer 2) for portfolio
  display.
- Define exactly what patient-level data access (KLASS/SNUH) would unlock.

## Out-of-scope / prohibited use
- Any clinical or treatment decision.
- Presenting any scaffold value (Layer 1) as a probability.
- Presenting descriptive prevalence (Layer 2) as an individualized prediction.

## Known limitations
- **Systematic-review heterogeneity.** Denominators vary widely across T stages
  within a station because different included studies reported different stages.
  As a result some stations show **non-monotonic** rates across T stage
  (e.g. station 2: T3 28.9 % vs T4 18.0 %). These reflect cohort composition,
  not a data error.
- **Station taxonomy mismatches.** Stations `8a`, `11p`, `12a` are populated
  from broader source stations `8`, `11`, `12` (proxy). Station `4` aggregates
  `4sa/4sb/4d`.
- **Older T-stage definitions** may differ across included studies.
- **Surgical / pathology variability** in extent of lymphadenectomy.
- **Eastern vs Western cohorts** are mixed in the source.
- **No patient-level calibration** has been performed.

## Evidence grading

Per-source layer and strength grading, plus the rules for how each value may be
presented, are in `docs/evidence-grading.md`.

## Maintenance
- Tests (`npm test`) enforce that scaffold values keep their disclaimer/evidence
  metadata, that descriptive values match the source, and that data files stay
  internally consistent.
- Any change to extracted data must keep `n_positive / n_examined ≈ rate_percent`
  and preserve proxy notes — both are checked in `tests/validate-data-integrity.cjs`.
