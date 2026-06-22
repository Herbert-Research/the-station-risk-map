# the-station-risk-map

Station-specific gastric lymph-node risk-map **scaffold** for Maximilian Herbert Dressler's PhD application portfolio and future research work.

> ⚠️ **Not clinically validated. Do not use for medical decisions.**  
> This repository preserves and documents the current interactive risk-map concept so it can be improved transparently instead of living as unexplained frontend data inside the HTML portfolio.

## What this repository is

This repo is the new source-of-truth for the **interactive station-risk map prototype** used in the Prof. Lee / SNUH PhD HTML portfolio.

It contains:

- `data/risk-model.json` — current 11-station scaffold values, modifiers, evidence notes, and source notes
- `src/risk-calculator.js` — small JS implementation of the current scaffold formula
- `docs/source-notes.md` — provenance and literature-status notes
- `tests/validate-risk-model.cjs` — integrity checks to ensure the data stays explicitly scaffold-labelled

## What this repository is not

This is **not** the same as:

- [`the-gastric-cancer-risk-calculator`](https://github.com/Herbert-Research/the-gastric-cancer-risk-calculator) — patient-level recurrence/survival calculator using TNM/nodal-count/survival-style models
- [`the-medical-ai-validation`](https://github.com/Herbert-Research/the-medical-ai-validation) — validation/calibration workflows and synthetic station-level experiments
- [`the-gastric-cancer-staging-visualization`](https://github.com/Herbert-Research/the-gastric-cancer-staging-visualization) — TCGA/staging/survival visualisation package

The current map was originally a local frontend scaffold in `projects/phd-snuh/application-portfolio`, then imported into the PhD HTML portfolio. This repo exists because that provenance should be explicit and auditable.


## Evidence layers

This repository now intentionally supports three layers:

1. **Interactive scaffold layer** — the original concept formula remains available for exploring how a future interface could react to tumor location, T stage, size, and histology. It is not clinically validated.
2. **Descriptive evidence layer** — `data/extracted/station_rates_by_t_stage_systematic_review.csv` contains published station-level lymph-node metastasis prevalence by T stage from a systematic review. This layer is source-backed but still descriptive, not patient-specific prediction.
3. **External real-world context layer** — derived from the public TCGA gastric cohort (cohort distributions + an overall pN+ plausibility cross-check against the systematic review). It is descriptive context only and has **no per-station labels**, so it never feeds the station model. See [`docs/tcga-context.md`](docs/tcga-context.md). Regenerate with `npm run build:tcga-context`.

The professor-facing portfolio can remain interactive by using the descriptive layer as the numeric backbone and clearly separating any extra location/size/histology controls as concept modifiers until those modifiers are independently extracted and validated.

### Descriptive T-stage lookup

```js
import { parsePrevalenceCsv, getStationPrevalenceByTStage } from './src/descriptive-prevalence.js';

const rows = parsePrevalenceCsv(csvText);
const station3T4 = getStationPrevalenceByTStage(rows, '3', 'T4');
console.log(station3T4.prevalencePercent); // 71.0
```

Known proxy mappings are explicit:

- source station `8` → portfolio station `8a` with proxy warning
- source station `11` → portfolio station `11p` with proxy warning
- source station `12` → portfolio station `12a` with proxy warning

## Current formula

For each station:

```text
risk = baseRisk × locationModifier × depthModifier × histologyModifier × sizeModifier
sizeModifier = 0.7 + (sizeCm × 0.1)
risk is rounded and capped to 2–44%
```

This formula is an interaction-design scaffold. It encodes directional clinical intuition, not calibrated probabilities.

## Current evidence status

The current values are labelled:

```text
literature_informed_scaffold_pending_KLASS_SNUH_calibration
```

The literature supports:

- JGCA/Japanese station anatomy and lymphadenectomy definitions
- broad gastric lymph-node metastasis risk factors
- CT/anatomical station localization
- the rationale for station-specific modelling

The literature does **not** currently validate these exact station percentages or modifiers as patient-level probabilities.

## Intended future work

1. Replace scaffold `baseRisk` values with traceable station-level estimates from a directly applicable dataset or paper.
2. Replace heuristic modifiers with fitted coefficients from KLASS/SNUH or other validated registry/video-annotation data.
3. Add calibration notebooks and model cards.
4. Connect outputs to the validation repository once station-level labels are available.
5. Keep all UI-facing outputs marked as scaffold until validation is complete.

## Quick check

```bash
npm test
```

The test asserts that:

- all 11 stations exist
- all values remain explicitly scaffold-labelled
- source notes exist for every station
- calculated risks remain capped to the portfolio range

## Relationship to the HTML portfolio

The HTML portfolio should treat this repo as the provenance/source repository for the risk-map concept, not as a validated model. Portfolio wording should remain conservative:

> Interactive station-risk scaffold; canonical data and provenance maintained in `the-station-risk-map`; clinical calibration pending KLASS/SNUH data.

## Tooling Disclosure

AI-assisted tooling was used to support code review, test maintenance, documentation editing, and repository preparation. The research question, interpretation of results, and final project decisions remain the author's responsibility.
