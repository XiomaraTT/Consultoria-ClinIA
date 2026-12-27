"""Thin CLI entrypoint: inspects patient physiological variables via ClinicalAuditService."""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "src"))

from healthsignal.application.audit_usecases import ClinicalAuditService  # noqa: E402
from healthsignal.infrastructure.json_dashboard_repository import JsonDashboardRepository  # noqa: E402


def main():
    patient_id = sys.argv[1] if len(sys.argv) > 1 else "PAT-0936"
    repo = JsonDashboardRepository(ROOT_DIR / "dashboard" / "data" / "healthsignal_db.json")
    info = ClinicalAuditService(repo).inspect_patient(patient_id)
    if not info:
        print(f"Paciente {patient_id} no encontrado.")
        sys.exit(1)

    print(f"=== REVISION DE VARIABLES: {info['patient_id']} ({info['hospital_name']}) ===")
    for v in info["variables"]:
        badge = v.get("verdict_badge")
        status_icon = "[OK]" if badge == "success" else ("[MED]" if badge == "info" else "[ALERT]")
        print(
            f"{status_icon:7s} {v['code']:4s} | Actual: {v['current_value']:5.1f} {v['unit']:4s} | "
            f"Basal: {v['baseline_value']:5.1f} | Rango: [{v['ref_low']}-{v['ref_high']} {v['unit']}] | "
            f"Badge: {badge:7s} | {v['verdict_label']}"
        )


if __name__ == "__main__":
    main()
