/**
 * Clinical domain configuration, reference ranges, presets, and design mappings.
 * Open/Closed Principle: extend clinical rules or presets here without altering services.
 */

export const MODEL_VERSION_DEFAULT = 'HEALTHSIGNAL-VIGILANTE-2.5.0-CLINICAL-CAUSALITY';

export const PRIORITY_LEVELS = Object.freeze(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']);

export const PRIORITY_LABELS = Object.freeze({
  ALL: 'Todos',
  CRITICAL: 'Crítico',
  HIGH: 'Alto',
  MEDIUM: 'Medio',
  LOW: 'Bajo',
});

export const EVIDENCE_ROLES = Object.freeze(['PRIMARY', 'SUPPORTING', 'CONTEXT', 'QUALITY']);

export const SPECIALTY_OPTIONS = Object.freeze([
  { key: 'ALL', label: 'Todos los servicios' },
  { key: 'CRITICAL_CARE', label: 'UCI / Shock Trauma' },
  { key: 'CARDIOLOGY', label: 'Cardiología' },
  { key: 'PULMONOLOGY', label: 'Neumología' },
  { key: 'NEPHROLOGY', label: 'Nefrología' },
  { key: 'INTERNAL_MEDICINE', label: 'Medicina Interna' },
  { key: 'GERIATRICS', label: 'Geriatría' },
]);

export const PRIORITY_THRESHOLDS = Object.freeze({
  CRITICAL: 0.70,
  HIGH: 0.40,
  MEDIUM: 0.20,
});

export const VITAL_REFERENCE_RANGES = Object.freeze({
  HR: { code: 'HR', name: 'Frecuencia Cardíaca', unit: 'lpm', baseline: 75, low: 60, high: 100, guideline: '60 – 100 lpm' },
  RR: { code: 'RR', name: 'Frecuencia Respiratoria', unit: 'rpm', baseline: 16, low: 12, high: 20, guideline: '12 – 20 rpm' },
  SpO2: { code: 'SpO2', name: 'Saturación de Oxígeno', unit: '%', baseline: 98, low: 95, high: 100, guideline: '95 – 100 %' },
  TEMP: { code: 'TEMP', name: 'Temperatura Axilar', unit: '°C', baseline: 36.6, low: 36.0, high: 37.3, guideline: '36.0 – 37.3 °C' },
});

export const CLINICAL_PRESETS = Object.freeze({
  asthma: {
    label: 'Crisis Asmática',
    hr: 115,
    rr: 28,
    spo2: 90,
    temp: 36.7,
    specialty: 'PULMONOLOGY',
    conditions: { resp: true, cardio: false, renal: false, metab: false },
  },
  infarct: {
    label: 'Shock Cardiogénico',
    hr: 125,
    rr: 24,
    spo2: 92,
    temp: 37.0,
    specialty: 'CARDIOLOGY',
    conditions: { resp: false, cardio: true, renal: false, metab: false },
  },
  sepsis: {
    label: 'Sepsis UCI',
    hr: 130,
    rr: 30,
    spo2: 89,
    temp: 39.1,
    specialty: 'CRITICAL_CARE',
    conditions: { resp: true, cardio: true, renal: true, metab: false },
  },
  artifact: {
    label: 'Falso Positivo / Artefacto',
    hr: 104,
    rr: 17,
    spo2: 97,
    temp: 36.6,
    specialty: 'INTERNAL_MEDICINE',
    conditions: { resp: false, cardio: false, renal: false, metab: false },
  },
  stable: {
    label: 'Estable Normal',
    hr: 72,
    rr: 15,
    spo2: 98,
    temp: 36.5,
    specialty: 'INTERNAL_MEDICINE',
    conditions: { resp: false, cardio: false, renal: false, metab: false },
  },
});

export const CHART_SERIES_CONFIG = Object.freeze([
  { key: 'hr', canvasId: 'ch-hr', field: 'HR', title: 'Frecuencia Cardíaca', unit: 'lpm', colorLight: '#DC2626', colorDark: '#F87171' },
  { key: 'rr', canvasId: 'ch-rr', field: 'RR', title: 'Frecuencia Respiratoria', unit: 'rpm', colorLight: '#D97706', colorDark: '#FBBF24' },
  { key: 'spo2', canvasId: 'ch-spo2', field: 'SpO2', title: 'Saturación de Oxígeno', unit: '%', colorLight: '#0284C7', colorDark: '#38BDF8' },
  { key: 'temp', canvasId: 'ch-temp', field: 'TEMP', title: 'Temperatura', unit: '°C', colorLight: '#059669', colorDark: '#34D399' },
]);
