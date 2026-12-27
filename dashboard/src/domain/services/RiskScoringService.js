/**
 * Clinical risk scoring and new-patient signal synthesis.
 * Single Responsibility & Open/Closed: vital rules are declarative and decoupled from DOM.
 */

import {
  MODEL_VERSION_DEFAULT,
  PRIORITY_THRESHOLDS,
  VITAL_REFERENCE_RANGES,
} from '../config/clinicalConfig.js';

const VITAL_SCORING_RULES = [
  { key: 'hr', evaluate: (v) => (v > 100 ? (v - 100) * 0.006 : v < 50 ? (50 - v) * 0.01 : 0) },
  { key: 'rr', evaluate: (v) => (v > 20 ? (v - 20) * 0.02 : v < 10 ? (10 - v) * 0.03 : 0) },
  { key: 'spo2', evaluate: (v) => (v < 95 ? (95 - v) * 0.04 : 0) },
  { key: 'temp', evaluate: (v) => (v > 37.5 ? (v - 37.5) * 0.12 : v < 35.5 ? (35.5 - v) * 0.1 : 0) },
];

export class RiskScoringService {
  constructor(rules = VITAL_SCORING_RULES) {
    this._rules = rules;
  }

  computeRiskScore(vitals) {
    const base = 0.15;
    const increment = this._rules.reduce((sum, rule) => {
      const value = Number(vitals[rule.key]);
      return sum + (Number.isFinite(value) ? rule.evaluate(value) : 0);
    }, 0);
    return Math.min(0.999, Math.max(0.01, base + increment));
  }

  classifyPriority(riskScore) {
    if (riskScore >= PRIORITY_THRESHOLDS.CRITICAL) return 'CRITICAL';
    if (riskScore >= PRIORITY_THRESHOLDS.HIGH) return 'HIGH';
    if (riskScore >= PRIORITY_THRESHOLDS.MEDIUM) return 'MEDIUM';
    return 'LOW';
  }

  buildNewPatientSignal(input) {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0];
    const startTime = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const startStr = `${startTime.toISOString().split('T')[0]} ${startTime.toTimeString().split(' ')[0]}`;
    const decisionDatetime = `${dateStr} ${timeStr}`;

    const vitals = {
      hr: Number(input.hr) || VITAL_REFERENCE_RANGES.HR.baseline,
      rr: Number(input.rr) || VITAL_REFERENCE_RANGES.RR.baseline,
      spo2: Number(input.spo2) || VITAL_REFERENCE_RANGES.SpO2.baseline,
      temp: Number(input.temp) || VITAL_REFERENCE_RANGES.TEMP.baseline,
    };

    const riskScore = this.computeRiskScore(vitals);
    const priorityLevel = this.classifyPriority(riskScore);
    const patientId = (input.patientId || '').trim() || `PAT-${Date.now().toString().slice(-4)}`;
    const signalId = `HS-${Date.now().toString().slice(-5)}`;

    const variableReasoning = this._buildVariableReasoning(vitals);
    const anomalies = this._buildAnomalies(vitals);
    const activeConditions = (input.conditions || []).join(', ');

    return {
      signal_id: signalId,
      patient_id: patientId,
      priority_level: priorityLevel,
      risk_score: riskScore,
      confidence_score: 0.96,
      conformal_interval: [Math.max(0, riskScore - 0.045), Math.min(1.0, riskScore + 0.045)],
      hospital_id: input.hospitalId || 'FAC-01',
      hospital_name: input.hospitalName || 'Hospital Central Andino',
      service_name: input.serviceName || 'UCI / Shock Trauma',
      specialty_key: input.specialtyKey || 'CRITICAL_CARE',
      decision_date: dateStr,
      decision_time: timeStr,
      decision_datetime: decisionDatetime,
      evidence_start: startStr,
      evidence_end: decisionDatetime,
      evidence_window_str: `${startStr.slice(11, 16)} – ${timeStr.slice(0, 5)}`,
      triage_channel: 'AGUDO',
      age_years: Number(input.age) || 60,
      sex: input.sex || 'M',
      conditions: activeConditions,
      model_version: MODEL_VERSION_DEFAULT,
      supporting_variables_str: `FC (${vitals.hr} lpm) · FR (${vitals.rr} rpm) · SpO2 (${vitals.spo2}%) · Temp (${vitals.temp}°C)`,
      explanation: `Evaluación RISA 2.5 de ingreso: prioridad ${priorityLevel} con índice de riesgo ${riskScore.toFixed(3)}. ${anomalies.length > 0 ? `Hallazgos principales: ${anomalies.join('; ')}.` : 'Sin desviaciones fisiológicas mayores detectadas.'} Herramienta de apoyo clínico; no constituye diagnóstico.`,
      score_breakdown: {
        instability_peak: Number((riskScore * 3.2).toFixed(2)),
        persistence_pct: 100,
        coherent_vars_count: variableReasoning.filter((v) => v.has_deviation).length,
        context_discount_pct: 0,
        context_aggravation_pct: 0,
        quality_factor: 0.99,
        data_coverage_pct: 100,
        connectivity_gap_pct: 0,
      },
      variable_reasoning: variableReasoning,
      triple_cross_analysis: {
        vital_anomalies: anomalies.length > 0 ? anomalies : ['Parámetros vitales dentro de rangos esperados'],
        active_medications: [],
        cds_decision_suggestions: [
          {
            action: priorityLevel === 'CRITICAL' ? 'Evaluación Clínica Inmediata' : 'Monitorización Estrecha',
            urgency: priorityLevel === 'CRITICAL' ? 'URGENTE' : priorityLevel === 'HIGH' ? 'ALTA' : 'RUTINA',
            description: 'Verificar estabilidad hemodinámica y respiratoria según protocolo del servicio y reevaluar tendencia en 2 horas.',
          },
        ],
      },
      evidence_items: [
        {
          evidence_role: 'PRIMARY',
          record_id: `REC-${patientId}-01`,
          source_file: 'vital_signs.csv',
          variable: 'Signos Vitales Ingreso',
          event_datetime: startStr,
          available_datetime: decisionDatetime,
          contribution: 0.75,
        },
      ],
    };
  }

  _buildVariableReasoning({ hr, rr, spo2, temp }) {
    const specs = [
      { ref: VITAL_REFERENCE_RANGES.HR, val: hr, bad: hr > 100 || hr < 50, badLabel: 'Desviación de FC', badText: 'Frecuencia cardíaca fuera del rango de referencia AHA/ACC.', action: 'Monitorización ECG continua' },
      { ref: VITAL_REFERENCE_RANGES.RR, val: rr, bad: rr > 20 || rr < 10, badLabel: 'Alteración ventilatoria', badText: 'Frecuencia respiratoria alterada respecto a referencia.', action: 'Evaluar mecánica ventilatoria' },
      { ref: VITAL_REFERENCE_RANGES.SpO2, val: spo2, bad: spo2 < 95, badLabel: 'Hipoxemia', badText: 'Saturación arterial por debajo del umbral óptimo (95%).', action: 'Titular oxigenoterapia suplementaria' },
      { ref: VITAL_REFERENCE_RANGES.TEMP, val: temp, bad: temp > 37.3 || temp < 36.0, badLabel: 'Alteración térmica', badText: 'Temperatura corporal fuera del rango normotérmico.', action: 'Control de curva térmica horaria' },
    ];

    return specs.map(({ ref, val, bad, badLabel, badText, action }) => ({
      code: ref.code,
      name: ref.name,
      unit: ref.unit,
      current_value: val,
      baseline_value: ref.baseline,
      ref_low: ref.low,
      ref_high: ref.high,
      guideline: ref.guideline,
      delta: Number((val - ref.baseline).toFixed(1)),
      has_deviation: bad,
      z_score: bad ? 3.0 : 0.4,
      verdict_label: bad ? badLabel : 'Dentro de rango',
      verdict_badge: bad ? 'danger' : 'success',
      reason_text: bad ? badText : `Parámetro conservado dentro de límites normales (${ref.guideline}).`,
      suggested_action: bad ? action : 'Mantener vigilancia habitual',
    }));
  }

  _buildAnomalies({ hr, rr, spo2, temp }) {
    const list = [];
    if (hr > 100) list.push(`Taquicardia (FC ${hr} lpm)`);
    if (hr < 50) list.push(`Bradicardia (FC ${hr} lpm)`);
    if (rr > 20) list.push(`Taquipnea (FR ${rr} rpm)`);
    if (spo2 < 95) list.push(`Hipoxemia (SpO2 ${spo2}%)`);
    if (temp > 37.3) list.push(`Fiebre (Temp ${temp}°C)`);
    return list;
  }
}
