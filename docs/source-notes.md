# Risk map source notes

Status: B3 literature-source hardening, not clinical calibration.

## Decision
The current `data/risk-model.json` percentages remain **scaffold values**. They are not presented as clinical probabilities because the available reviewed sources support anatomy, station boundaries, dissection context, and broad LNM risk factors, but do not directly validate this interactive formula as patient-level station-specific risk.

## Sources used

1. **Japanese Gastric Cancer Treatment Guidelines 2021 (6th edition)**  
   URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC9813208/  
   Use: D1/D1+/D2 lymphadenectomy context, regional station framework, guideline framing.

2. **Degiuli et al. Classification of nodal stations in gastric cancer**  
   URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5313280/  
   Use: JGCA station definitions and anatomical boundaries.

3. **Consistency mapping of 16 lymph node stations in gastric cancer by CT-based vessel-guided delineation**  
   URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC5522214/  
   Use: CT-based station localization and metastasis-density rationale.

4. **Lymph Node Metastasis of Gastric Cancer**  
   URL: https://pmc.ncbi.nlm.nih.gov/articles/PMC3757408/  
   Use: general LNM risk factors: depth, tumor size, histology, location; limitations of preoperative nodal imaging.

## UI rule
Every displayed percentage must remain visually marked as scaffold until replaced by either:

- KLASS/SNUH registry-calibrated station-level probabilities, or
- a directly applicable published station-level prediction model with reproducible inputs.

## B3 result
- Per-station `sourceNote` added to `data/risk-model.json`.
- UI station detail panel now shows source rationale after station selection.
- Global disclaimer changed from named-value implication to explicit "literature-informed scaffold" wording.
