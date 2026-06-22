# Research requirements for station-specific gastric lymph-node risk map

Status: first requirements audit, 2026-06-21.  
Purpose: define what is still needed to turn the current station-risk map from a transparent scaffold into a defensible research prototype.

> Current conclusion: the map should remain labelled **scaffold** until a station-level evidence table and calibration workflow exist. We do have enough literature to start a first evidence table, especially by T stage, but not yet enough to claim patient-level probabilities.

## 1. Current state of this repo

The current map uses:

```text
risk = baseRisk × locationModifier × depthModifier × histologyModifier × sizeModifier
sizeModifier = 0.7 + (sizeCm × 0.1)
risk capped to 2–44%
```

Current data file: `data/risk-model.json`.

Current stations:

| Station | Name | Current baseRisk | Current evidence status |
|---|---|---:|---|
| 1 | Right paracardial | 8 | scaffold |
| 2 | Left paracardial | 8 | scaffold |
| 3 | Lesser curvature | 14 | scaffold |
| 4 | Greater curvature | 12 | scaffold |
| 5 | Suprapyloric | 7 | scaffold |
| 6 | Infrapyloric | 16 | scaffold |
| 7 | Left gastric artery | 18 | scaffold |
| 8a | Common hepatic artery | 10 | scaffold |
| 9 | Celiac artery | 12 | scaffold |
| 11p | Proximal splenic artery | 7 | scaffold |
| 12a | Hepatoduodenal ligament | 5 | scaffold |

## 2. What we need before values become defensible

### A. Station-level evidence table

Minimum table needed:

```csv
source_id,station,t_stage,n_positive,n_examined,rate_percent,tumor_location,notes
```

Required fields:

- JGCA station ID, keeping substation mapping explicit (`8` vs `8a`, `11` vs `11p/11d`, `4` vs `4sa/4sb/4d`).
- T stage: T1/T2/T3/T4. Ideally separate T1a/T1b later.
- Numerator and denominator, not just percentages.
- Tumor location if reported: upper/proximal, middle, lower/distal; ideally lesser/greater curvature too.
- Surgery/LND extent: D1/D1+/D2/D2+ and total vs subtotal gastrectomy.
- Inclusion criteria: early-only, N+ only, distal-only, middle/high-body only, etc.
- Evidence quality flag: systematic review, cohort, single-center retrospective, high-volume Korean/Japanese center, Western cohort, etc.

### B. First primary numeric source: systematic review by T stage

The strongest immediate numeric source found is:

- **de Jong et al. / systematic review** — “Prevalence of nodal metastases in the individual lymph node stations for different T-stages in gastric cancer” (PMC9852106).

Why it matters:

- It directly reports per-station metastasis rates by T stage.
- It includes overall mean values across included studies.
- It gives numerator/denominator counts in table form.

Key extracted Table 5 rates relevant to our stations:

| Station | T1 | T2 | T3 | T4 |
|---|---:|---:|---:|---:|
| 1 | 17/2445 (0.7%) | 31/485 (6.4%) | 88/352 (25.0%) | 375/1573 (23.8%) |
| 2 | 3/1822 (0.2%) | 11/355 (3.1%) | 54/187 (28.9%) | 269/1494 (18.0%) |
| 3 | 135/2452 (5.5%) | 106/485 (21.9%) | 148/353 (41.9%) | 1118/1574 (71.0%) |
| 4 | 79/2452 (3.2%) | 69/485 (14.2%) | 70/353 (19.8%) | 686/1574 (43.6%) |
| 5 | 13/2429 (0.5%) | 19/478 (4.0%) | 37/349 (10.6%) | 155/1569 (9.9%) |
| 6 | 72/2452 (2.9%) | 89/485 (18.4%) | 78/353 (22.1%) | 540/1573 (34.3%) |
| 7 | 32/2451 (1.3%) | 47/483 (9.7%) | 76/353 (21.5%) | 565/1574 (35.9%) |
| 8 / 8a proxy | 19/2439 (0.8%) | 38/483 (7.9%) | 49/349 (14.0%) | 443/1573 (28.2%) |
| 9 | 11/2403 (0.5%) | 17/480 (3.5%) | 16/342 (4.7%) | 296/1567 (18.9%) |
| 11 / 11p proxy | 5/1237 (0.4%) | 12/474 (2.5%) | 17/335 (5.1%) | 223/1567 (14.2%) |
| 12 / 12a proxy | 3/440 (0.7%) | 15/463 (3.2%) | 14/326 (4.3%) | 134/1557 (8.6%) |

Immediate limitation:

- This table uses stations `8`, `11`, `12`, not always the exact portfolio labels `8a`, `11p`, `12a`. We must either map them explicitly as proxies or find source tables with the exact substations.

### C. Tumor-location modifier evidence

The current `locationModifier` table is directional but not yet calibrated. Literature supports directionality:

- Proximal tumors often involve stations 1, 2, 7, 9.
- Distal tumors often involve stations 5, 6, 8.
- Middle/lower-third studies show circular and longitudinal location matter, including lesser vs greater curvature.

Sources found:

- “Pattern of Distribution of Lymph Node Metastases in Individual Stations in Middle and Lower Gastric Carcinoma” (PMC10093249): distal GC, N+ cohort, D2, stations 1–12, location-related distributions.
- “Clinical Significance of the Pattern of Lymph Node Metastasis Depending on the Location of Gastric Cancer” (PMC3204485): location-dependent patterns and JGCA tier framing; fetch partly blocked but search snippets and title indicate relevance.
- LOGICA side-study (PMC9587950): pattern across stations 1–9, 11p/11d, 12a independent of tumor site; fetch currently blocked by recaptcha but search snippet indicates relevance.

Needed next:

```csv
source_id,station,tumor_location,sub_location,n_positive,n_examined,rate_percent,patient_subset
```

Especially:

- upper/proximal vs middle vs lower/distal
- lesser vs greater curvature
- anterior/posterior if available
- total vs subtotal gastrectomy context

### D. Histology / differentiation / size modifier evidence

Current modifiers:

- differentiated: 0.85
- undifferentiated: 1.12
- signet: 1.28
- size linear modifier: `0.7 + size_cm × 0.1`

These are not calibrated.

Evidence found:

- The Korean middle/high-body cohort (PMC7970333) found tumor size ≥4.1 cm and poor/signet differentiation associated with higher LN metastasis risk.
- The PubMed early-GC prediction model (PMID 31301150, DOI 10.1002/jso.25628) used age, sex, lymphatic invasion, depth, anatomical part, circumferential portion, gross type, differentiation, and tumor size to predict location of LNM at each LN station.
- The distal GC study (PMC10093249) found depth, diffuse/undifferentiated type, size, and tumor location correlated with LN burden and station distribution.

Needed next:

- Extract ORs / coefficients for size and histology if available.
- Decide whether the first model version should use size/histology modifiers at all or show T-stage-only evidence first.
- If keeping modifiers, document them as heuristic until coefficients exist.

### E. Exact station taxonomy and mapping

Current repo must add a station taxonomy file:

```json
{
  "station": "8a",
  "canonical_name": "Common hepatic artery, anterior group",
  "source_aliases": ["8", "8a", "common hepatic artery"],
  "proxy_allowed": true,
  "proxy_note": "Systematic review reports station 8; portfolio labels 8a. Treat as proxy until exact 8a source is extracted."
}
```

Need this for:

- 4 vs 4sa/4sb/4d
- 8 vs 8a
- 11 vs 11p/11d
- 12 vs 12a

### F. Model design decision needed

We should not jump straight to “validated model”. Recommended staged approach:

#### Version 0.2 — evidence-backed descriptive map

- Replace `baseRisk` with source-backed rates from systematic review by T stage.
- Use T stage as the only numeric driver initially.
- Keep location/histology/size as disabled or “directional overlay only”.
- UI wording: “published station-level prevalence by T stage”, not “patient-specific risk”.

#### Version 0.3 — literature-weighted heuristic map

- Add location modifiers from location-specific cohorts.
- Add size/histology modifiers only if extracted ORs are available.
- Keep “heuristic, not calibrated” label.

#### Version 1.0 — calibrated model

Requires patient-level station labels from KLASS/SNUH or another dataset:

```csv
patient_id,station_id,station_positive,t_stage,location,longitudinal_location,circumferential_location,size_cm,histology,differentiation,lymphovascular_invasion,clinical_n,surgery_type,lnd_extent
```

Then fit station-level logistic/multilevel model and validate calibration/discrimination.

## 3. Repository changes needed

Recommended files to add:

```text
data/extracted/station_rates_by_t_stage_systematic_review.csv
data/extracted/station_rates_by_location_*.csv
data/station-taxonomy.json
data/source-registry.json
models/descriptive_t_stage_model.json
notebooks/01_extract_literature_tables.md or .ipynb
notebooks/02_build_descriptive_model.md or .ipynb
docs/model-card.md
docs/evidence-grading.md
docs/calibration-plan.md
tests/test_source_registry.cjs
tests/test_station_taxonomy.cjs
tests/test_extracted_rates.cjs
```

Minimum immediate next implementation:

1. Add `data/source-registry.json` with the sources below.
2. Add `data/station-taxonomy.json` to handle exact/proxy station mapping.
3. Add `data/extracted/station_rates_by_t_stage_systematic_review.csv` from PMC9852106 Table 5.
4. Add a `descriptive_t_stage_model` that outputs station prevalence by selected T stage, without multiplying heuristic modifiers.
5. Keep the current scaffold model as `models/scaffold_heuristic_v0.json` or `data/risk-model.scaffold.json`.
6. Update README to distinguish:
   - scaffold heuristic
   - literature-extracted descriptive prevalence
   - future calibrated prediction model

## 4. Source registry — initial candidates

| ID | Source | Use | Status |
|---|---|---|---|
| SR-TSTAGE-001 | Prevalence of nodal metastases in individual LN stations for different T-stages, systematic review, PMC9852106 | Primary station-by-T-stage rates | Extract first |
| SR-LOC-001 | Pattern of Distribution of LN Metastases in Individual Stations in Middle and Lower Gastric Carcinoma, PMC10093249 | Location/differentiation/size/depth directionality for distal GC | Extract next |
| SR-MSG-001 | Assessment of LN Metastasis for Middle Segmental Gastrectomy, PMC7970333 | Station-level rates by clinical T/N for high/middle body GC; size/differentiation ORs | Extract next |
| SR-PRED-001 | Kim et al. 2019, J Surg Oncol, PMID 31301150, DOI 10.1002/jso.25628 | Shows station-location prediction feasible; variables for future model | Full text may be needed |
| SR-JGCA-001 | JGCA treatment guidelines / station classification | Anatomy, D1/D2 definitions, station taxonomy | Existing source notes; keep |
| SR-CTMAP-001 | CT-based vessel-guided mapping, PMC5522214 | Anatomical localization / map coordinates, not risk calibration | Fetch currently blocked; retry later |
| SR-LOGICA-001 | LOGICA side-study, PMC9587950 | Western/multicenter pattern data incl. stations 1–9, 11p/11d, 12a | Fetch blocked; retry later |

## 5. What we should not do yet

- Do not call current percentages “clinical risk”.
- Do not blend systematic-review rates with local heuristic modifiers without documenting math.
- Do not use the patient-level `f-r-PhD-calculator` as source for station-specific values.
- Do not treat station `8` as exactly `8a`, `11` as exactly `11p`, or `12` as exactly `12a` without proxy notes.
- Do not promise SNUH/KLASS calibration until patient-level station data access exists.

## 6. Recommended next concrete step

Build **v0.2 descriptive evidence layer**:

- Add Table 5 extraction from PMC9852106 as CSV.
- Add a second calculator function:

```js
getStationPrevalenceByTStage(stationId, tStage)
```

- Add tests verifying known values:
  - Station 3/T1 = 5.5%
  - Station 3/T4 = 71.0%
  - Station 8/T4 = 28.2%
  - Station 12/T4 = 8.6%

This gives us the first genuinely source-backed Risk Map layer while keeping all patient-specific modifiers separate and honest.
