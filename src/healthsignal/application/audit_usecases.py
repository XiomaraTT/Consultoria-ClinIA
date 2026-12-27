"""Application Layer: Use cases for clinical audits and dashboard telemetry."""

from typing import Any, Dict, Optional

from healthsignal.domain.audit_rules import (
    evaluate_facility_coverage,
    evaluate_medication_crosscheck,
    inspect_patient_variables,
)
from healthsignal.domain.ports import DashboardRepositoryPort


class ClinicalAuditService:
    """Facade of application use cases backed by an injected DashboardRepositoryPort."""

    def __init__(self, repository: DashboardRepositoryPort):
        self._repository = repository

    def get_kpis(self) -> Dict[str, Any]:
        db = self._repository.load_database()
        return {
            "kpis": db.get("kpis", {}),
            "total_signals": len(db.get("signals", [])),
            "total_facilities": len(db.get("facilities", [])),
        }

    def audit_facilities(self) -> Dict[str, Any]:
        db = self._repository.load_database()
        return evaluate_facility_coverage(db)

    def verify_medications(self, sample_size: int = 8) -> Dict[str, Any]:
        db = self._repository.load_database()
        return evaluate_medication_crosscheck(db, sample_size=sample_size)

    def inspect_patient(self, patient_id: str) -> Optional[Dict[str, Any]]:
        db = self._repository.load_database()
        return inspect_patient_variables(db, patient_id)
