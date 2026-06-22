# Modifier Rationale (Phase 6)

Last updated: 2026-06-21

Purpose: classify every modifier in the scaffold (`data/risk-model.json`) by how
well literature supports it, so no "magic multiplier" remains undocumented. The
machine-readable version lives in `risk-model.json → modifierEvidence` and is
enforced by `tests/validate-risk-model.cjs`.

## Classification scale

- **source_backed_coefficient** — multiplier equals an extracted OR / fitted
  coefficient. *(None yet.)*
- **direction_source_backed_magnitude_heuristic** — literature supports the
  direction and rough ordering, but the exact multiplier is not fitted.
- **source_backed_direction_only** — literature supports the direction
  qualitatively, but the evidence is too conditional/narrow to justify any
  numeric magnitude.
- **unsupported_heuristic** — neither direction nor magnitude is source-backed.
  *(None remain; all four modifiers reached at least direction support.)*

## Per-modifier verdict

| Modifier | Classification | Direction source-backed? | Magnitude fitted? | Sources |
|---|---|---|---|---|
| depth (T stage) | direction_source_backed_magnitude_heuristic | Yes (strong) | No | SR-TSTAGE-001, SR-MSG-001 |
| histology / differentiation | direction_source_backed_magnitude_heuristic | Yes | No | SR-MSG-001 |
| size | direction_source_backed_magnitude_heuristic | Yes | No | SR-MSG-001 |
| location | source_backed_direction_only | Yes (direction only) | No | SR-LOC-001, SR-LOGICA-001 |

### depth (T stage)
Strongest evidence. Whole-cohort prevalence rises monotonically with T stage in
SR-TSTAGE-001, and SR-MSG-001 gives multivariable **OR 10.57 (5.95–18.75)** for
T3 vs T1. **Use the descriptive T-stage layer** (`descriptive-prevalence.js`)
rather than the 0.55/0.85/1.15/1.55 multipliers when a numeric depth effect is
needed.

### histology / differentiation
SR-MSG-001: well 9.5% / moderate 17.7% / poorly 23.3%; **OR 2.88 (1.45–5.73)**
poorly vs well. Direction (worse differentiation → higher risk) is solid. The
0.85/1.12/1.28 multipliers are heuristic, and the scaffold's separate **signet**
bucket is not independently quantified in the source.

### size
SR-MSG-001: ≥4.1 cm 32.8% vs ≤4 cm 18.8%; **OR 2.10 (1.20–3.67)**. Direction
(larger → higher) is solid, but the source **dichotomises at 4 cm** — it does
not support the linear `0.7 + 0.1·sizeCm` per-cm formula. Replace with a fitted
or threshold effect once data exists.

### location
Per-station-by-location numbers exist (SR-LOC-001) and the directionality is
corroborated by Western LOGICA data, but the only numeric source is
**node-positive, distal-only**, with **no upper-third data**. Therefore only the
**direction** is source-backed; the per-station multipliers stay heuristic. See
`docs/location-evidence-summary.md` for the full reasoning.

## Decisions

1. **Keep all four modifiers**, but none is presented as calibrated. Each now
   carries `evidenceStatus`, `sourceRefs`, and a `decision` in
   `risk-model.json → modifierEvidence`.
2. **Prefer the descriptive layers** over multipliers wherever a real number
   exists (currently: T stage).
3. **Portfolio keeps location/size/histology controls disabled**; only the
   T-stage descriptive layer is shown to the professor.
4. **No multiplier may silence a station** (LOGICA: every station can be
   positive regardless of location).
5. Promotion to `source_backed_coefficient` requires fitted coefficients from
   patient-level data (`docs/calibration-plan.md`).
