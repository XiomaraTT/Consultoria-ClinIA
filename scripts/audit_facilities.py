"""Thin CLI entrypoint: audits facility coverage via ClinicalAuditService."""

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "src"))

from healthsignal.application.audit_usecases import ClinicalAuditService  # noqa: E402
from healthsignal.infrastructure.json_dashboard_repository import JsonDashboardRepository  # noqa: E402


def main():
    repo = JsonDashboardRepository(ROOT_DIR / "dashboard" / "data" / "healthsignal_db.json")
    report = ClinicalAuditService(repo).audit_facilities()

    print(f"=== TOTAL CENTROS REGISTRADOS: {report['total_facilities']} ===")
    for fac in report["facilities"]:
        print(f"ID: {fac['facility_id']} | Nombre: {fac['facility_name']} | Tipo: {fac['facility_type']}")

    print(f"\n=== TOTAL SEÑALES / PACIENTES: {report['total_signals']} ===")
    print("\n--- DISTRIBUCIÓN DE PACIENTES POR CENTRO ---")
    for fac in report["facilities"]:
        print(f"[{fac['facility_id']}] {fac['facility_name']:32s} -> {fac['patient_count']:4d} pacientes")

    print(f"\nPacientes sin hospital válido: {report['unmatched_patients']}")
    print("\n--- AUDITORÍA DE CAMPOS POR HOSPITAL ---")
    for fac in report["facilities"]:
        print(
            f"[{fac['facility_id']}] {fac['facility_name']:32s}: "
            f"Total={fac['patient_count']:3d} | Cruce Tripartito={fac['with_triple_cross']:3d} | "
            f"Variables={fac['with_variables']:3d} | Evidencias={fac['with_evidences']:3d} | "
            f"Explicabilidad={fac['with_explanation']:3d}"
        )

    print("\n=== AUDITORÍA FINALIZADA EXITOSAMENTE ===")


if __name__ == "__main__":
    main()
