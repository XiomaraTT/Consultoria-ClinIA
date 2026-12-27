/**
 * Center Column: Structured Clinical Antecedents & Triple Cross-Check (Nimbo row style).
 * Single Responsibility: renders antecedents, causality synthesis, vital anomalies, active meds, and CDS.
 */

import { escapeHtml } from '../utils/formatters.js';
import { icon } from '../utils/icons.js';

export class TripleCrossView {
  constructor(containerEl) {
    this._container = containerEl;
  }

  render(signal) {
    if (!this._container || !signal) return;

    const triple = signal.triple_cross_analysis || {};
    const anomalies = Array.isArray(triple.vital_anomalies) ? triple.vital_anomalies : [];
    const meds = Array.isArray(triple.active_medications) ? triple.active_medications : [];
    const cdsList = Array.isArray(triple.cds_decision_suggestions) ? triple.cds_decision_suggestions : [];
    const conditions = signal.conditions ? String(signal.conditions).split(',').map((c) => c.trim()).filter(Boolean) : [];
    const synthesis = triple.causality_synthesis || 'Sin ajuste adicional por confusores.';

    const rows = [
      this._row(
        'Antecedentes activos',
        conditions.length > 0 ? 'ok' : 'neutral',
        conditions.length > 0
          ? escapeHtml(conditions.join(' · '))
          : '<span class="text-subtle">Sin antecedentes patológicos registrados</span>'
      ),
      this._row(
        'Entorno asistencial',
        'ok',
        `${escapeHtml(signal.hospital_name || 'Centro RISA')} · ${escapeHtml(signal.service_name || 'General')} (${escapeHtml(signal.encounter_type || signal.care_setting || 'MONITOREO')})`
      ),
      this._row(
        'Ventana de evidencia',
        'ok',
        `<span class="mono">${escapeHtml(signal.evidence_window_str || `${signal.evidence_start || '—'} ↔ ${signal.evidence_end || '—'}`)}</span>`
      ),
      this._row(
        'Síntesis de causalidad',
        triple.causality_synthesis && triple.causality_synthesis.toLowerCase().includes('justificada') && !triple.causality_synthesis.toLowerCase().includes('no justificada') ? 'info' : 'ok',
        escapeHtml(synthesis)
      ),
      this._row(
        'Anomalías fisiológicas',
        anomalies.length > 0 ? 'alert' : 'ok',
        this._renderAnomalies(anomalies)
      ),
      this._row(
        'Medicamentos activos',
        meds.length > 0 ? 'info' : 'neutral',
        this._renderMedications(meds)
      ),
      this._row(
        'Sugerencias clínicas (CDS)',
        'ok',
        this._renderCds(cdsList)
      ),
    ];

    this._container.innerHTML = rows.join('');
  }

  _row(label, status, htmlValue) {
    const markMap = {
      ok: { cls: 'mark-ok', svg: icon('check', 14) },
      alert: { cls: 'mark-alert', svg: icon('x', 14) },
      info: { cls: 'mark-info', svg: icon('info', 14) },
      neutral: { cls: 'mark-neutral', svg: icon('x', 13) },
    };
    const mark = markMap[status] || markMap.neutral;

    return `
      <div class="clinical-row">
        <div class="clinical-row-label">${escapeHtml(label)}</div>
        <div class="clinical-row-mark ${mark.cls}" aria-hidden="true">${mark.svg}</div>
        <div class="clinical-row-value">${htmlValue}</div>
      </div>
    `;
  }

  _renderAnomalies(anomalies) {
    if (anomalies.length === 0) {
      return '<span class="text-subtle">Sin anomalías fisiológicas relevantes en la ventana.</span>';
    }

    return `<div class="inline-list">${anomalies
      .map((item) => {
        if (typeof item === 'string') {
          const lower = item.toLowerCase();
          const isAlert =
            lower.includes('hipoxemia') ||
            lower.includes('taquicardia') ||
            lower.includes('febril') ||
            lower.includes('fiebre') ||
            lower.includes('taquipnea') ||
            lower.includes('hipotensi') ||
            lower.includes('hipertensi');
          return `
            <div class="inline-entry-head">
              <span class="inline-entry-title">${escapeHtml(item)}</span>
              <span class="pill ${isAlert ? 'pill-critical' : 'pill-neutral'}">${isAlert ? 'Alerta' : 'Observación'}</span>
            </div>
          `;
        }
        return `
          <div class="inline-entry-head">
            <span class="inline-entry-title">${escapeHtml(item.variable || 'Signo')}: ${escapeHtml(item.value_str || '')}</span>
            <span class="pill pill-critical">${escapeHtml(item.label || 'Anomalía')}</span>
          </div>
        `;
      })
      .join('')}</div>`;
  }

  _renderMedications(meds) {
    if (meds.length === 0) {
      return '<span class="text-subtle">No se registraron fármacos administrados en la ventana de decisión.</span>';
    }

    return `<div class="inline-list">${meds
      .map((m) => {
        const timing = m.timing_status || (m.status === 'MAINTENANCE' ? 'Terapia de base' : 'Activo en ventana');
        const isActive = timing.toLowerCase().includes('ventana') || timing.toLowerCase().includes('activo');
        return `
          <div class="inline-entry">
            <div class="inline-entry-head">
              <span class="inline-entry-title">${escapeHtml(m.name || m.medication_name || 'Fármaco activo')}</span>
              <span class="pill ${isActive ? 'pill-info' : 'pill-neutral'}">${escapeHtml(timing)}</span>
            </div>
            <div class="inline-entry-sub">
              Dosis: ${escapeHtml(m.dose || 'Estándar')} · Vía ${escapeHtml(m.route || 'Oral/IV')}${m.generic || m.medication_class ? ` · ${escapeHtml(m.generic || m.medication_class)}` : ''}
            </div>
          </div>
        `;
      })
      .join('')}</div>`;
  }

  _renderCds(cdsList) {
    if (cdsList.length === 0) {
      return `
        <div class="inline-entry">
          <div class="inline-entry-head">
            <span class="inline-entry-title">Continuar monitorización estándar</span>
            <span class="pill pill-low">Rutina</span>
          </div>
          <div class="inline-entry-sub">Mantener vigilancia horaria y validar curva de signos vitales cada 2 a 4 horas.</div>
        </div>
      `;
    }

    return `<div class="inline-list">${cdsList
      .map((c) => {
        const urgency = String(c.urgency || 'RECOMENDADO').toUpperCase();
        const isUrgent = urgency === 'ALTA' || urgency === 'URGENTE';
        return `
          <div class="inline-entry">
            <div class="inline-entry-head">
              <span class="inline-entry-title">${escapeHtml(c.action || c.title || 'Recomendación clínica')}</span>
              <span class="pill ${isUrgent ? 'pill-critical' : 'pill-info'}">${escapeHtml(urgency)}</span>
            </div>
            <div class="inline-entry-sub">${escapeHtml(c.description || c.recommendation || '')}</div>
          </div>
        `;
      })
      .join('')}</div>`;
  }
}
