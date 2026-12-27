"""Domain Layer: Pure clinical audit and verification rules (zero I/O)."""

from collections import Counter
from typing import Any, Dict, List, Optional


def evaluate_facility_coverage(db: Dict[str, Any]) -> Dict[str, Any]:
    """Compute per-facility patient distribution and field completeness."""
    facilities = db.get("facilities", [])
    signals = db.get("signals", [])
    hosp_counts = Counter(s.get("hospital_id") for s in signals)
    hosp_name_map = {f.get("facility_id"): f.get("facility_name") for f in facilities}

    unmatched_count = sum(1 for s in signals if s.get("hospital_id") not in hosp_name_map)
    per_facility: List[Dict[str, Any]] = []

    for fac in facilities:
        hid = fac.get("facility_id")
        h_signals = [s for s in signals if s.get("hospital_id") == hid]
        per_facility.append(
            {
                "facility_id": hid,
                "facility_name": fac.get("facility_name"),
                "facility_type": fac.get("facility_type"),
                "patient_count": hosp_counts.get(hid, 0),
                "with_triple_cross": sum(
                    1
                    for s in h_signals
                    if s.get("triple_cross_analysis")
                    and len(s["triple_cross_analysis"].get("vital_anomalies", [])) > 0
                ),
                "with_variables": sum(
                    1
                    for s in h_signals
                    if s.get("variable_reasoning") and len(s["variable_reasoning"]) >= 4
                ),
                "with_evidences": sum(
                    1
                    for s in h_signals
                    if s.get("evidence_items") and len(s["evidence_items"]) > 0
                ),
                "with_explanation": sum(1 for s in h_signals if s.get("explanation")),
            }
        )

    return {
        "total_facilities": len(facilities),
        "total_signals": len(signals),
        "unmatched_patients": unmatched_count,
        "facilities": per_facility,
    }


def evaluate_medication_crosscheck(db: Dict[str, Any], sample_size: int = 8) -> Dict[str, Any]:
    """Evaluate active medication coverage in triple cross analysis."""
    signals = db.get("signals", [])
    total = len(signals)
    with_meds = sum(
        1 for s in signals if s.get("triple_cross_analysis", {}).get("active_medications")
    )
    pct = (with_meds / total * 100.0) if total else 0.0

    samples = []
    for sig in signals[:sample_size]:
        meds = sig.get("triple_cross_analysis", {}).get("active_medications", [])
        samples.append(
            {
                "patient_id": sig.get("patient_id"),
                "hospital_name": sig.get("hospital_name"),
                "service_name": sig.get("service_name"),
                "medications": [
                    {
                        "name": m.get("name"),
                        "dose": m.get("dose"),
                        "timing_status": m.get("timing_status", ""),
                    }
                    for m in meds
                ],
            }
        )

    return {
        "total_signals": total,
        "patients_with_active_meds": with_meds,
        "coverage_pct": round(pct, 1),
        "samples": samples,
    }


def inspect_patient_variables(db: Dict[str, Any], patient_id: str) -> Optional[Dict[str, Any]]:
    """Return structured physiological variable reasoning for a given patient."""
    signals = db.get("signals", [])
    sig = next((s for s in signals if s.get("patient_id") == patient_id), None)
    if sig is None:
        return None

    return {
        "patient_id": sig.get("patient_id"),
        "hospital_name": sig.get("hospital_name"),
        "priority_level": sig.get("priority_level"),
        "risk_score": sig.get("risk_score"),
        "variables": sig.get("variable_reasoning", []),
    }
