# Extraction Log

Audit trail for every numeric value extracted from literature into this repo.
Each entry records the source, what was extracted, and how it was verified.

## 2026-06-21 — SR-TSTAGE-001 (PMC9852106), Table 5 → T-stage prevalence

- File: `data/extracted/station_rates_by_t_stage_systematic_review.csv` (67 rows)
- Extracted: per-station LN metastasis prevalence by pathological T stage
  (T1–T4), as `n_positive / n_examined`, for all stations in Table 5.
- Proxy mapping: 8→8a, 11→11p, 12→12a (`is_proxy=true`); station 4 aggregated
  (`is_proxy=false` with aggregation note).
- Verification: `rate_percent` matches `n_positive/n_examined` for all rows
  (`tests/validate-data-integrity.cjs`); spot values confirmed against ROADMAP
  Phase 1 targets (st3/T1 5.5%, st3/T4 71.0%, st8/T4 28.2%, st12/T4 8.6%).

## 2026-06-21 — SR-LOC-001 (PMC10093249), Tables 5 & 6 → location prevalence

- File: `data/extracted/station_rates_by_location_distal_gc.csv` (60 rows)
- Cohort: 162 **node-positive** patients, distal (middle/lower-third) GC, D2,
  two Italian institutions. Group sizes: middle 83 / lower 79; greater 83 /
  lesser 79 (each partition sums to 162).
- Extracted: stations 1–12, for {overall, circular middle/lower, longitudinal
  greater/lesser}.
- **Extraction caution:** the first automated fetch was rejected — it returned
  station 3 as "30" in all four subgroups with reused denominators, a clear
  transcription error. A second, verbatim re-fetch was accepted only after the
  consistency check below passed.
- Verification: for **every** station the subgroup counts sum exactly to the
  station overall on **both** axes independently (middle+lower = overall and
  greater+lesser = overall), e.g. st4: 48+38=86 and 65+21=86. `rate_percent`
  matches `n_positive/n_examined` within rounding. Enforced in
  `tests/validate-data-integrity.cjs`.
- Proxy/aggregation: same mapping as SR-TSTAGE-001. `cohort_conditioning` column
  carries `node_positive_only` on every row so the conditioning cannot be lost.

## 2026-06-21 — SR-MSG-001 (PMC7970333) → risk-factor directions (no CSV)

- Used for Phase 6 modifier classification, not stored as a station CSV.
- Cohort: 701 patients, middle/high-body GC, Korea.
- Extracted (multivariable): size ≥4.1 cm 32.8% vs ≤4 cm 18.8%, OR 2.10
  (1.20–3.67); differentiation well 9.5%/mod 17.7%/poor 23.3%, OR 2.88
  (1.45–5.73) poor vs well; depth T3 vs T1 OR 10.57 (5.95–18.75).
- Caution: the automated fetch's prose first mislabelled the size direction
  ("lower risk"); the printed rates (32.8% vs 18.8%) and OR confirm **larger =
  higher risk**. Numbers were trusted over prose.
- Recorded in `data/source-registry.json` and `risk-model.json → modifierEvidence`.

## 2026-06-21 — SR-LOGICA-001 (PMC9587950) → qualitative only

- Cohort: 212 patients, Dutch multicenter (Western).
- Per-station numeric table is in figures/supplement and was **not** cleanly
  extractable as text. Used only as directional corroboration (proximal→1/2/7,
  distal→5/6/8; every station can be positive regardless of location). No
  numbers committed to any CSV.

## Method notes

- Automated web extraction uses a small model and **can produce incorrect table
  cells**. No extracted value enters a CSV unless it passes an internal
  consistency check (rate = n_positive/n_examined; subgroup counts sum to the
  whole). Values that cannot be verified are kept qualitative.
