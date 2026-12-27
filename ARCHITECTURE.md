# Arquitectura de Software — Monolito Modular por Capas

HealthSignal LATAM (**Vigilante RISA 2.5**) adopta una arquitectura de **Monolito Modular por Capas (Clean / Hexagonal + SOLID)** de forma simétrica tanto en el **Frontend Web** (`dashboard/src/`) como en el **Backend / CLI en Python** (`src/healthsignal/`).

## Regla de Dependencias

Las dependencias apuntan siempre hacia el interior (**Capa de Dominio**). El dominio no conoce el DOM, ni `localStorage`, ni el sistema de archivos, ni el transporte HTTP:

```mermaid
flowchart LR
  P[Presentation Layer\nVistas UI / HTTP / CLI] --> A[Application Layer\nCasos de Uso & Estado]
  A --> D[Domain Layer\nReglas Clínicas, Servicios y Puertos]
  I[Infrastructure Layer\nRepositorios JSON / InMemory / LocalStorage / Export] -. implementa puertos .-> D
  CR[Composition Root\nmain.js / serve.py] --> P
  CR --> A
  CR --> I
```

---

## 1. Frontend Web (`dashboard/src/`)

| Capa | Ruta | Responsabilidad |
|---|---|---|
| **Domain** | `dashboard/src/domain/` | Reglas clínicas puras (`RiskScoringService`, `SignalFilterService`, `SimulationService`, `RisaValidatorService`), configuración (`clinicalConfig.js`) y puerto abstracto (`SignalRepositoryPort`). |
| **Application** | `dashboard/src/application/` | Estado reactivo (`DashboardStore`) y casos de uso (`ClinicalTriageUseCase`, `PatientIntakeUseCase`, `TherapeuticSimulationUseCase`, `SubmissionValidationUseCase`). |
| **Infrastructure** | `dashboard/src/infrastructure/` | Adaptadores concretos de datos y navegador (`InMemorySignalRepository`, `LocalStorageThemeAdapter`, `BrowserFileExporter`). |
| **Presentation** | `dashboard/src/presentation/` | Vistas desacopladas estilo expediente clínico (`views/`), servicio de tema (`theme/`), utilidades puras (`utils/`) y hojas de estilo modulares (`styles/`). |
| **Composition Root** | `dashboard/src/main.js` | Único punto donde se instancian adaptadores e inyectan dependencias en casos de uso y vistas. |

---

## 2. Backend / CLI Python (`src/healthsignal/`)

| Capa | Ruta | Responsabilidad |
|---|---|---|
| **Domain** | `src/healthsignal/domain/` | Reglas puras de auditoría clínica (`audit_rules.py`) y contrato abstracto `DashboardRepositoryPort` (`ports.py`). |
| **Application** | `src/healthsignal/application/` | Servicio de casos de uso `ClinicalAuditService` (`audit_usecases.py`). |
| **Infrastructure** | `src/healthsignal/infrastructure/` | Adaptador `JsonDashboardRepository` sobre `dashboard/data/healthsignal_db.json`. |
| **Presentation** | `src/healthsignal/presentation/` | Servidor HTTP multihilo (`http_server.py`) que sirve el dashboard y expone endpoints REST de solo lectura (`/api/health`, `/api/kpis`, `/api/audit/facilities`, `/api/audit/medications`). |
| **Entrypoints Ligeros** | `dashboard/serve.py`, `scripts/audit_facilities.py`, `scripts/verify_meds.py`, `scripts/verify_pat_variables.py` | Adaptadores CLI / arranque sin lógica de negocio duplicada. |

---

## 3. Aplicación de Principios SOLID

- **SRP:** Cada módulo tiene una única razón de cambio (p. ej. `RiskScoringService` calcula riesgo; `QueueView` solo renderiza la cola).
- **OCP:** Nuevas intervenciones terapéuticas (`SimulationService`), reglas de signos vitales (`RiskScoringService`) o presets (`clinicalConfig.js`) se extienden sin modificar condicionales existentes.
- **LSP:** Cualquier implementación de `SignalRepositoryPort` o `DashboardRepositoryPort` (ej. un futuro adaptador REST/FHIR o PostgreSQL) sustituye sin cambios a los adaptadores actuales.
- **ISP:** Cada vista y caso de uso recibe únicamente los colaboradores mínimos que necesita.
- **DIP:** Las capas internas dependen de puertos/abstracciones y reciben sus implementaciones desde la raíz de composición.
