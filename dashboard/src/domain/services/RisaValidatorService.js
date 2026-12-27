/**
 * Official RISA V1.0 submission validator and RFC-4180 CSV exporter.
 * Single Responsibility: schema validation, anti-leakage verification, CSV serialization.
 */

import { EVIDENCE_ROLES, MODEL_VERSION_DEFAULT, PRIORITY_LEVELS } from '../config/clinicalConfig.js';

const REQUIRED_SIGNAL_FIELDS = [
  'signal_id',
  'patient_id',
  'decision_datetime',
  'risk_score',
  'priority_level',
  'evidence_start',
  'evidence_end',
  'explanation',
  'model_version',
];

const PRIORITY_SET = new Set(PRIORITY_LEVELS);
const ROLE_SET = new Set(EVIDENCE_ROLES);

export class RisaValidatorService {
  validateAll(signals) {
    const signalResult = this.validateSignals(signals);
    const evidenceResult = this.validateEvidence(signals);
    const errors = [...signalResult.errors, ...evidenceResult.errors];
    const passes = [...signalResult.passes, ...evidenceResult.passes];
    const isValid = signalResult.isValid && evidenceResult.isValid;

    return {
      isValid,
      errors,
      passes,
      signalCount: signalResult.count,
      evidenceCount: evidenceResult.count,
      summary: isValid
        ? `VALID SUBMISSION FORMAT — ${signalResult.count} señales y ${evidenceResult.count} evidencias certificadas (0 errores)`
        : `INVALID FORMAT — ${errors.length} error(es) encontrado(s)`,
    };
  }

  validateSignals(signals) {
    const errors = [];
    const passes = [];
    const seenIds = new Set();

    signals.forEach((signal, idx) => {
      const row = idx + 1;
      for (const field of REQUIRED_SIGNAL_FIELDS) {
        if (signal[field] === undefined || signal[field] === null || signal[field] === '') {
          errors.push(`Fila ${row}: campo obligatorio faltante '${field}'`);
        }
      }

      if (seenIds.has(signal.signal_id)) {
        errors.push(`Fila ${row}: signal_id duplicado '${signal.signal_id}'`);
      }
      seenIds.add(signal.signal_id);

      if (typeof signal.risk_score !== 'number' || signal.risk_score < 0 || signal.risk_score > 1) {
        errors.push(`Fila ${row}: risk_score fuera de rango [0, 1] (${signal.risk_score})`);
      }

      if (!PRIORITY_SET.has(String(signal.priority_level || '').toUpperCase())) {
        errors.push(`Fila ${row}: priority_level inválido '${signal.priority_level}'`);
      }

      const evStart = new Date(signal.evidence_start);
      const evEnd = new Date(signal.evidence_end);
      const decision = new Date(signal.decision_datetime);
      if (!Number.isNaN(evStart.getTime()) && !Number.isNaN(evEnd.getTime()) && !Number.isNaN(decision.getTime())) {
        if (!(evStart <= evEnd && evEnd <= decision)) {
          errors.push(`Fila ${row} (${signal.signal_id}): violación anti-leakage (evidence_start <= evidence_end <= decision_datetime)`);
        }
      }
    });

    if (errors.length === 0) {
      passes.push(`signals.csv: ${signals.length} señales válidas con esquema y causalidad temporal conformes`);
    }

    return { isValid: errors.length === 0, errors, passes, count: signals.length };
  }

  validateEvidence(signals) {
    const errors = [];
    const passes = [];
    let totalRows = 0;

    signals.forEach((signal) => {
      const items = Array.isArray(signal.evidence_items) ? signal.evidence_items : [];
      const decision = new Date(signal.decision_datetime);

      if (items.length < 1) {
        errors.push(`Señal '${signal.signal_id}' no tiene registros de evidencia vinculados`);
        return;
      }

      items.forEach((ev, idx) => {
        totalRows += 1;
        const label = `Señal ${signal.signal_id}, evidencia ${idx + 1}`;
        const role = String(ev.evidence_role || '').toUpperCase();

        if (!ROLE_SET.has(role)) {
          errors.push(`${label}: evidence_role inválido '${ev.evidence_role}'`);
        }
        if (!ev.source_file) errors.push(`${label}: source_file es requerido`);
        if (!ev.record_id) errors.push(`${label}: record_id es requerido`);

        const available = new Date(ev.available_datetime);
        if (!Number.isNaN(available.getTime()) && !Number.isNaN(decision.getTime()) && available > decision) {
          errors.push(`${label}: fuga temporal detectada (available_datetime > decision_datetime)`);
        }
      });
    });

    if (errors.length === 0) {
      passes.push(`evidence.csv: ${totalRows} registros vinculados sin violaciones anti-leakage`);
    }

    return { isValid: errors.length === 0, errors, passes, count: totalRows };
  }

  exportSignalsCSV(signals) {
    const header = [
      'signal_id',
      'patient_id',
      'decision_datetime',
      'risk_score',
      'priority_level',
      'confidence_score',
      'evidence_start',
      'evidence_end',
      'explanation',
      'model_version',
    ];
    const rows = [header.join(',')];

    for (const s of signals) {
      rows.push([
        this._csvCell(s.signal_id),
        this._csvCell(s.patient_id),
        this._csvCell(s.decision_datetime),
        (typeof s.risk_score === 'number' ? s.risk_score : 0.5).toFixed(4),
        this._csvCell(s.priority_level),
        (typeof s.confidence_score === 'number' ? s.confidence_score : 0.98).toFixed(4),
        this._csvCell(s.evidence_start || s.decision_datetime),
        this._csvCell(s.evidence_end || s.decision_datetime),
        this._csvCell(s.explanation || ''),
        this._csvCell(s.model_version || MODEL_VERSION_DEFAULT),
      ].join(','));
    }

    return rows.join('\n');
  }

  exportEvidenceCSV(signals) {
    const header = [
      'signal_id',
      'source_file',
      'record_id',
      'event_datetime',
      'available_datetime',
      'evidence_role',
      'contribution',
    ];
    const rows = [header.join(',')];

    for (const s of signals) {
      const items = Array.isArray(s.evidence_items) ? s.evidence_items : [];
      for (const ev of items) {
        rows.push([
          this._csvCell(s.signal_id),
          this._csvCell(ev.source_file),
          this._csvCell(ev.record_id),
          this._csvCell(ev.event_datetime),
          this._csvCell(ev.available_datetime),
          this._csvCell(ev.evidence_role || 'SUPPORTING'),
          typeof ev.contribution === 'number' ? ev.contribution.toFixed(4) : '1.0000',
        ].join(','));
      }
    }

    return rows.join('\n');
  }

  _csvCell(value) {
    const text = String(value ?? '');
    return `"${text.replace(/"/g, '""')}"`;
  }
}
