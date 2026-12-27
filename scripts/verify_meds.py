"""Thin CLI entrypoint: verifies active medication cross-check via ClinicalAuditService."""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "src"))

from healthsignal.application.audit_usecases import ClinicalAuditService  # noqa: E402
from healthsignal.infrastructure.json_dashboard_repository import JsonDashboardRepository  # noqa: E402


def main():
    repo = JsonDashboardRepository(ROOT_DIR / "dashboard" / "data" / "healthsignal_db.json")
    report = ClinicalAuditService(repo).verify_medications(sample_size=8)

    print(
        f"Total pacientes con Medicamentos Activos en Cruce Tripartito: "
        f"{report['patients_with_active_meds']} / {report['total_signals']} ({report['coverage_pct']:.1f}%)"
    )
    print("\n--- MUESTRA DE PACIENTES Y MEDICAMENTOS ACTIVOS ---")
    for sample in report["samples"]:
        meds = sample["medications"]
        med_strs = [f"{m['name']} ({m['dose']} - {m['timing_status']})" for m in meds]
        print(
            f"[{sample['patient_id']}] {sample['hospital_name']} ({sample['service_name']}): "
            f"{len(meds)} medicamentos -> {', '.join(med_strs) if med_strs else 'Ninguno'}"
        )


if __name__ == "__main__":
    main()
