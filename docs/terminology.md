# Terminology

This project deliberately separates several concepts that are easy to conflate.
Using these terms precisely is what keeps the repository honest about what is
evidence and what is concept.

## scaffold
An interaction-design placeholder. A scaffold value encodes directional
clinical intuition (e.g. "this station matters more for upper-third tumors")
so an interface can be built and explored. **A scaffold value is not a
probability and must never be displayed as one.** In this repo the scaffold
lives in `data/risk-model.json` and `src/risk-calculator.js`.

## descriptive prevalence
A published, source-traced rate of lymph-node metastasis in a station, taken
directly from a cohort or systematic review (numerator / denominator). It is
real evidence, but it describes *populations*, not an individual patient. In
this repo the descriptive layer lives in
`data/extracted/station_rates_by_t_stage_systematic_review.csv` and
`src/descriptive-prevalence.js`.

Descriptive prevalence answers: *"Across these cohorts, how often was this
station positive at this T stage?"* It does **not** answer: *"What is the
probability that this station is positive in the patient in front of me?"*

## heuristic modifier
A multiplier applied to a base value to express a directional effect of
location, depth, histology, or size (e.g. `histology.signet = 1.28`). In the
current scaffold these multipliers are **not** fitted to data — they are
expert-intuition placeholders. A heuristic modifier becomes defensible only
once it is replaced by an extracted odds ratio / relative risk or a fitted
coefficient (see `docs/model-card.md`, Phase 6 in `ROADMAP.md`).

## calibrated prediction
A model whose outputs have been checked against held-out patient-level outcomes
for both discrimination (e.g. AUROC) and calibration (slope/intercept, Brier
score). **This repository contains no calibrated prediction yet.** What such a
model would require is defined in `docs/calibration-plan.md`.

## station proxy
When a source reports a *broader* nodal station than the one the portfolio
displays, the source value is used as a stand-in (proxy) and flagged. Examples:
station `8` used as a proxy for `8a`, `11` for `11p`, `12` for `12a`. A proxy
is always marked with `is_proxy = true` and a `proxy_note` in the extracted
data, and must surface as a warning in any UI. See `data/station-taxonomy.json`.

## aggregation (vs proxy)
Distinct from a proxy: some sources report a canonical station (e.g. `4`) but
aggregate its substations (`4sa/4sb/4d`) without separating them. This is the
*correct* canonical station, just coarser than the substation split — so it is
**not** a proxy (`is_proxy = false`), but the aggregation is noted for
transparency.
