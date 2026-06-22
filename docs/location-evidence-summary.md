# Location Evidence Summary (Phase 5)

Last updated: 2026-06-21

Purpose: record what the literature actually supports about **tumor-location**
effects on station-level lymph-node metastasis, and decide whether that evidence
justifies numeric location modifiers or only qualitative/directional overlays.

## Sources extracted

| ID | Source | Cohort | Role |
|---|---|---|---|
| SR-LOC-001 | Pattern of LN metastases in individual stations in middle/lower GC (PMC10093249) | 162 **node-positive** patients, distal (middle/lower-third) GC, D2, Italy | Primary per-station-by-location numbers |
| SR-LOGICA-001 | LOGICA-trial side-study (PMC9587950) | 212 patients, Dutch multicenter (Western) | Directional corroboration only |
| SR-MSG-001 | MSG selection study (PMC7970333) | 701 patients, middle/high-body GC, Korea | Risk-factor direction (size/diff/depth), used in Phase 6 |

Extracted data file: `data/extracted/station_rates_by_location_distal_gc.csv`
(SR-LOC-001, 60 rows: 12 stations × {overall, circular middle/lower,
longitudinal greater/lesser}).

## What the data shows (SR-LOC-001, node-positive distal cohort)

Station positivity clearly shifts with location:

- **Circular (middle vs lower third):** stations 7, 8, 9, 10, 11 are markedly
  more involved in middle-third tumors (e.g. st 7: 24.0% vs 6.3%; st 9: 22.8% vs
  5.0%; st 11: 18.0% vs 2.5%). Station 6 trends higher in lower-third (8.8% vs
  3.6%).
- **Longitudinal (greater vs lesser curvature):** the split is strong and often
  opposite by station. Greater-curvature tumors drive stations 4 (78.3% vs
  26.5%), 5 (37.3% vs 2.5%), 6 (12.0% vs 0%), 10 (26.5% vs 2.5%), 11 (20.4% vs
  0%). Lesser-curvature tumors drive stations 1 (11.4% vs 0%), 7 (22.7% vs
  8.4%), 8 (46.8% vs 10.8%), 9 (17.7% vs 10.8%), 12 (32.9% vs 4.8%).

Western LOGICA data (SR-LOGICA-001) corroborate the **direction**: proximal
tumors favour stations 1/2/7, distal tumors favour 5/6/8.

## Critical limitations

1. **Conditional on N+.** Every SR-LOC-001 patient was node-positive, so these
   are *distribution-given-metastasis* rates, **not** whole-cohort station
   probabilities. They are not directly comparable to the T-stage descriptive
   layer (SR-TSTAGE-001), which is whole-cohort.
2. **Distal only.** Upper-third tumors are excluded; the scaffold's `upper`
   location column has **no** matching per-station source here.
3. **Proxy/aggregation.** Stations 8/11/12 are proxies for 8a/11p/12a; station 4
   is aggregated (4sa/4sb/4d).
4. **Denominators.** Percentages use group totals (83/79); stations 10/11 are
   not dissected in every patient, so their true denominators may be smaller.
5. **"No station is ever zero."** LOGICA shows every station 1–9/11/12a can be
   positive regardless of location — so any modifier must not drive a station to
   zero.

## Decision

**Location evidence supports a qualitative / directional overlay only — not
calibrated numeric multipliers.**

Reasons: the only per-station-by-location source is node-positive, distal-only,
and Western corroboration is directional. There is no source for the `upper`
location column, and the rates are conditional on N+. Deriving multipliers from
these numbers would reintroduce exactly the overclaiming this repo avoids.

Consequences carried into Phase 6 (`docs/modifier-rationale.md`):
- `location` modifier classified `source_backed_direction_only`.
- Portfolio keeps location controls **disabled**; the directional pattern can be
  shown as an informational overlay, not as a probability multiplier.
- A calibrated location effect requires whole-cohort, location-stratified,
  station-labelled patient data (see `docs/calibration-plan.md`).
