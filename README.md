# Consultoria ClinIA — HealthSignal LATAM (RISA Data V1.0)
### Equipo ClinIA — Hackathon Internacional de Inteligencia Artificial UPADI 2026
*(Organizada por el Colegio de Ingenieros del Perú – CIP Lima y la Universidad Tecnológica de Pereira – UTP)*

Solución integral de vigilancia clínica temprana desarrollada por el **Equipo ClinIA** para la **Hackathon Internacional de Inteligencia Artificial – UPADI 2026** sobre el dataset **RISA Data V1.0**. Combina un pipeline explicable de razonamiento clínico cruzado (signos vitales + medicamentos + contexto conductual) con el panel web de expediente clínico **Consultoria ClinIA**, estructurado bajo arquitectura de **Monolito Modular por Capas (SOLID)** y desplegado en **Vercel**.

---

## Estructura del Repositorio

```text
DATA_entregable_final_dashboard/
├── 01_RISA_DATA_V1_0-20260826T213512Z-1-001/   # Dataset clínico crudo RISA Data V1.0
├── 02_KIT_ENTREGA/                             # Kit oficial de evaluación y resultados validados
│   └── 02_KIT_ENTREGA/
│       ├── results/
│       │   ├── signals.csv                     # 1,000 señales generadas y validadas
│       │   └── evidence.csv                    # 6,328 evidencias trazables anti-leakage
│       ├── validate_submission.py              # Validador oficial de formato
│       └── final-healthsignal-latam-risa.ipynb # Notebook completo del pipeline
│
├── dashboard/                                  # Panel Web Clínico (ES Modules, 4 capas SOLID)
│   ├── assets/
│   │   └── consultoria-clinia-logo.png         # Identidad visual de Consultoria ClinIA
│   ├── data/
│   │   ├── healthsignal_db.js                  # Base consolidada consumida por el navegador
│   │   └── healthsignal_db.json                # Base consolidada consumida por CLI/API local
│   ├── src/
│   │   ├── main.js                             # Composition Root (DIP)
│   │   ├── domain/                             # Capa 1: config/, ports/, services/ (lógica pura)
│   │   ├── application/                        # Capa 2: DashboardStore y usecases/
│   │   ├── infrastructure/                     # Capa 3: InMemorySignalRepository, LocalStorage, FileExporter
│   │   └── presentation/                       # Capa 4: views/, theme/, utils/, styles/
│   ├── index.html                              # Shell HTML semántico limpio
│   └── serve.py                                # Entrypoint ligero al servidor local
│
├── src/healthsignal/                           # Paquete Python (Monolito Modular por Capas)
│   ├── domain/                                 # Reglas puras de auditoría y DashboardRepositoryPort
│   ├── application/                            # Casos de uso (ClinicalAuditService)
│   ├── infrastructure/                         # Adaptador JsonDashboardRepository
│   └── presentation/                           # Servidor HTTP multihilo + API /api/*
│
├── scripts/                                    # Pipelines ML y CLIs de auditoría
│   ├── final-healthsignal-latam-risa.py        # Pipeline clínico completo (genera signals.csv y evidence.csv)
│   ├── build_dashboard_dataset.py              # Genera healthsignal_db.json y healthsignal_db.js
│   ├── audit_facilities.py                     # Auditoría de cobertura por centro médico
│   ├── verify_meds.py                          # Verificación del cruce de medicamentos activos
│   └── verify_pat_variables.py                 # Inspección fisiológica por paciente
│
├── vercel.json                                 # Configuración de despliegue estático en Vercel
├── .vercelignore                               # Excluye datasets crudos y herramientas locales del deploy
├── .gitignore                                  # Reglas de exclusión para Git
├── ARCHITECTURE.md                             # Detalle completo del Monolito Modular por Capas
└── README.md                                   # Esta guía
```

---

## Características Principales

### 1. Motor Clínico Explicable (`scripts/final-healthsignal-latam-risa.py`)
- **Interoperabilidad y calidad:** Consolida 2.52M observaciones heterogéneas (signos vitales + wearables), filtra outliers (MAD > 4.5) y garantiza causalidad estricta (`T_event ≤ T_available ≤ decision_datetime`).
- **Detección híbrida + razonamiento cruzado:** Combina reglas clínicas duras (guías AHA/ACC/ATS/CDC), persistencia temporal, `IsolationForest` + `RandomForest` + `SHAP`, y cruce contra medicamentos activos y contexto conductual.

### 2. Expediente Clínico Web — Consultoria ClinIA (`dashboard/`)
- **Interfaz clínica ordenada en 3 columnas:** Barra lateral oscura de navegación, perfil del paciente con lista expandible de últimos signos vitales, dossier central de alerta y cruce tripartito, y cola de triage compacta con paginación (`10/pág`), ordenamiento y navegación por teclado (`↑`/`↓` y `/`).
- **Módulos incluidos:** Expediente clínico, Gráficos temporales (Chart.js), Evidencia trazable, Simulador terapéutico en tiempo real, Ingreso de nuevos pacientes con presets clínicos, Confiabilidad y Validador oficial RISA con descarga CSV.
- **Arquitectura SOLID:** Documentada en [ARCHITECTURE.md](ARCHITECTURE.md).

---

## Ejecución Local

### Requisitos
- **Python 3.8+** (`pandas`, `numpy`, `scikit-learn`, `matplotlib`, `seaborn`, `shap` para re-ejecutar el pipeline).

### 1. Iniciar el Dashboard Web
```bash
python dashboard/serve.py
```
Abre **http://localhost:8085/** en tu navegador.
El servidor local también expone endpoints JSON de auditoría: `/api/health`, `/api/kpis`, `/api/audit/facilities` y `/api/audit/medications`.

### 2. Re-ejecutar el Pipeline y Validación Oficial
```bash
python scripts/final-healthsignal-latam-risa.py
python 02_KIT_ENTREGA/02_KIT_ENTREGA/validate_submission.py 02_KIT_ENTREGA/02_KIT_ENTREGA/results/ --risa 01_RISA_DATA_V1_0-20260826T213512Z-1-001/01_RISA_DATA_V1_0/
```

### 3. Scripts de Auditoría (CLIs sobre `src/healthsignal/`)
```bash
python scripts/audit_facilities.py
python scripts/verify_meds.py
python scripts/verify_pat_variables.py PAT-0936
```

---

## Despliegue en Vercel

- **Demo en producción:** https://consultoria-clinia.vercel.app

El proyecto incluye `vercel.json` (con `outputDirectory: "dashboard"`) y `.vercelignore` para publicar únicamente la aplicación web ligera sin subir los 250+ MB del dataset crudo.

```bash
npx vercel deploy --prod --project clinia
```

---

## Créditos
Participación del **Equipo ClinIA** en la **Hackathon Internacional de Inteligencia Artificial – UPADI 2026**, organizada por el **Colegio de Ingenieros del Perú – CIP Lima** y la **Universidad Tecnológica de Pereira – UTP**.
