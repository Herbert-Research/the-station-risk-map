# TCGA external-context layer

Status: external real-world context, added 2026-06-21. **Not** a station-risk calibration source.

## Why this exists

The station-risk map needs patient-level data with the lymph-node status of **each JGCA
station (1–12)**. No such public dataset exists (confirmed by a literature/data search:
the available public sources are aggregated per-station rate tables, whole-slide pathology
image sets, or SEER, which has no station resolution). The only real patient-level data in
the surrounding `f-r-PhD-*` repos is the **TCGA stomach adenocarcinoma clinical dataset**
(`f-r-PhD-validation-`, `f-r-PhD-visualisation`).

TCGA has T stage, overall AJCC N stage, ICD-10 tumour sub-location, histology and grade —
but **no per-station node labels**. It therefore cannot calibrate the station model. It can
only serve as honest *external context*, which is exactly what this layer is.

## What it produces

A snapshot of the public source lives at `data/source/tcga_2018_clinical_data.tsv`
(cBioPortal `stad_tcga_pan_can_atlas_2018`, 440 patients) so the derived artifacts are
fully reproducible inside this repo. Regenerate with:

```bash
npm run build:tcga-context
```

### A. `data/extracted/tcga_distribution_context.json`

Real-world cohort distributions: T stage, N stage, tumour sub-location (via ICD-10 C16.x),
histology type, grade, sex. Use it to make the portfolio map realistic ("this is what an
actual gastric-cancer population looks like") — as a sidebar, **not** as station input.

### B. `data/extracted/tcga_nplus_vs_review_crosscheck.json`

A **plausibility cross-check**, not an equivalence test. For each T stage it compares the
TCGA overall node-positive proportion (pN+) against a heuristic band built from the
systematic-review per-station rates for the 11 portfolio stations:

- `maxSingleStationPercent` — overall pN+ should be **at least** the most-involved station.
- `unionUpperBoundPercent` — capped sum of station rates (union bound), an **upper** limit.
- `independenceModelPercent` — `1 − Π(1 − p_i)`, the estimate if stations were independent.

Verdict per T stage is `within_literature_band` / `above_literature_band` /
`below_literature_band`. Out-of-band results are **reported, not corrected**.

## Result and interpretation

| T stage | TCGA pN+ (95% CI) | Band [max single … union] | Verdict |
|---|---|---|---|
| T1 | 27.3% (13.2–48.2), n=22 | 5.5 … 16.7 | **above band** |
| T2 | 55.7% (45.3–65.6), n=88 | 21.9 … 94.8 | within band |
| T3 | 72.3% (65.6–78.1), n=195 | 41.9 … 100 | within band |
| T4 | 80.4% (72.0–86.7), n=112 | 71.0 … 100 | within band |

- **T2–T4 are consistent** with the literature: overall pN+ rises monotonically with T and
  sits between the most-involved single station and the union bound — the expected pattern.
- **T1 sits above the band.** This is an honest signal, not an error: TCGA is a resection
  cohort enriched for advanced disease, pN is count-based (pN1 = 1–2 nodes) rather than
  station-based, the T1 sample is small (n=22), and the systematic-review T1 rates come from
  early-GC-heavy Asian cohorts. It is a reminder that TCGA is not an early-GC reference.

## Honesty rules (consistent with research-requirements.md §5)

- This layer is descriptive/plausibility context only; never blend it into the station model.
- The "no per-station labels" disclaimer is carried in every generated file's `provenance`
  block and asserted by `tests/validate-tcga-context.cjs`.
- Station-level calibration (Version 1.0) still requires patient-level station data from
  KLASS/SNUH or an equivalent registry.

## Caveats

- pN+ (count-based AJCC staging) and per-station prevalence (per-station denominators pooled
  across cohorts) are not the same quantity, so the band is heuristic.
- Stations `8a`, `11p`, `12a` use the systematic-review proxies `8`, `11`, `12`
  (`usesProxyStations: true` in the cross-check).
