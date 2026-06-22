# Evidence Grading

Last updated: 2026-06-21

Purpose: give a reviewer a single page that grades every numeric source in this
repository and states exactly how each may be presented. This is the bridge
between the raw data (`data/`) and the honest claims a portfolio can make.

See also: `docs/terminology.md` (definitions), `docs/model-card.md` (status),
`docs/extraction-log.md` (how each value was extracted and verified).

## Grading scale

Each value is graded on two independent axes.

**Evidence layer** (what kind of quantity it is):

| Layer | Meaning | May be shown as |
|---|---|---|
| L1 — Scaffold | Interaction-design placeholder | Concept only, never a probability |
| L2 — Descriptive | Published cohort rate (`n_pos/n_exam`) | Population prevalence, not prediction |
| L3 — Calibrated | Patient-level, calibration-checked | Individualized estimate (pipeline built + tested; awaiting real data) |

**Strength** (how much trust the value carries within its layer):

| Strength | Criteria |
|---|---|
| A | Whole-cohort, directly applicable, internally verified numerator/denominator |
| B | Source-backed but conditional or narrow (e.g. node-positive-only, single region) |
| C | Directional only — supports an effect's direction, not its magnitude |
| D | Expert-intuition placeholder, no source for the number itself |

## Per-source grading

| Source ID | Source | Layer | Strength | Use here | Key caveat |
|---|---|---|---|---|---|
| SR-TSTAGE-001 | Systematic review, prevalence by T stage (PMC9852106) | L2 | **A** | T-stage descriptive backbone | Heterogeneous denominators; some stations proxy (8/11/12) |
| SR-LOC-001 | Distal-GC station-by-location (PMC10093249) | L2 | **B** | Location *directionality* | Node-positive + distal only; not whole-cohort |
| SR-MSG-001 | MSG selection risk factors (PMC7970333) | L2 | **B** | Size/diff/depth OR direction | Middle/high-body cohort; ORs, not per-cm coefficients |
| SR-LOGICA-001 | LOGICA side-study (PMC9587950) | L2 | **C** | Western corroboration of location | Per-station table not text-extractable; qualitative only |
| SR-JGCA-001 / SR-CTMAP-001 | JGCA + CT mapping | — | — | Anatomy / taxonomy only | Not probability sources |
| SR-PRED-001 | Early-GC prediction model (PMID 31301150) | — | — | Future-model feasibility | Full text needed; not extracted |

## Per-modifier grading (Layer 1 scaffold)

From `risk-model.json → modifierEvidence` and `docs/modifier-rationale.md`:

| Modifier | Layer | Strength | Direction source-backed? | Magnitude fitted? |
|---|---|---|---|---|
| depth (T stage) | L1 (prefer L2 layer) | C→ uses A-grade L2 layer | Yes (OR 10.57) | No |
| histology | L1 | C | Yes (OR 2.88) | No |
| size | L1 | C | Yes (OR 2.10) | No |
| location | L1 | C | Direction only | No |
| `baseRisk` per station | L1 | **D** | Anatomy/direction only | No |

## Presentation rules

1. **Never raise a value's altitude.** An L1 number is shown as a concept; an
   L2 number as population prevalence; nothing is shown as a calibrated
   prediction until L3 exists.
2. **Strength governs wording.** A-grade prevalence may be stated plainly with
   its cohort; B/C-grade values must carry their caveat (conditional cohort /
   direction only) inline.
3. **Always cite the source ID** from `data/source-registry.json` and surface
   proxy warnings for stations 8a/11p/12a.
4. **Prefer the descriptive layer over scaffold multipliers** wherever an
   A-grade L2 value exists (currently: T stage).
5. **No value with strength D** (the scaffold `baseRisk` and any unfitted
   multiplier) may be presented as a probability.

## What would raise a grade

- A station value moves to **L3** only via the patient-level pipeline in
  `docs/calibration-plan.md` (discrimination + calibration checked).
- A **B** location value becomes **A** with a whole-cohort, location-stratified,
  station-labelled dataset that includes upper-third tumors.
- A **C** modifier becomes a fitted coefficient (still L1→L3 depending on data)
  once an OR/coefficient is extracted and applied as the magnitude, not just the
  direction.
