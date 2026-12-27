/**
 * Left Column: "Últimos signos vitales" compact expandable list (Nimbo pattern).
 * Single Responsibility: displays all physiological variables cleanly with inline expandable reasoning.
 */

import { escapeHtml, formatSignedDelta } from '../utils/formatters.js';
import { icon } from '../utils/icons.js';

const VITAL_ICON_MAP = {
  TEMP: { name: 'thermometer', cls: 'v-temp' },
  RR: { name: 'wind', cls: 'v-rr' },
  SPO2: { name: 'droplet', cls: 'v-spo2' },
  SBP: { name: 'activity', cls: 'v-sbp' },
  DBP: { name: 'activity', cls: 'v-dbp' },
  HR: { name: 'heart', cls: 'v-hr' },
};

export class VariablesView {
  constructor({ listEl, countEl }) {
    this._listEl = listEl;
    this._countEl = countEl;
    this._bindEvents();
  }

  render(signal) {
    if (!this._listEl || !signal) return;
    const vars = Array.isArray(signal.variable_reasoning) ? signal.variable_reasoning : [];

    if (this._countEl) {
      this._countEl.textContent = `${vars.length} vars`;
    }

    if (vars.length === 0) {
      this._listEl.innerHTML = '<div class="ehr-card-body"><p class="muted-empty">Sin signos vitales registrados.</p></div>';
      return;
    }

    this._listEl.innerHTML = vars.map((v, idx) => this._renderRow(v, idx)).join('');
  }

  _renderRow(v, idx) {
    const codeKey = String(v.code || v.variable_key || '').toUpperCase();
    const iconSpec = VITAL_ICON_MAP[codeKey] || { name: 'activity', cls: 'v-default' };
    const verdict = this._resolveVerdict(v);
    const val = v.current_value !== null && v.current_value !== undefined ? v.current_value : '—';
    const deltaStr = formatSignedDelta(v.delta ?? 0, v.unit || '');
    const guideline = v.guideline || `${v.ref_low ?? ''}–${v.ref_high ?? ''} ${v.unit || ''}`.trim();
    const openByDefault = verdict.isAnomaly && idx < 2;

    const showAction =
      v.suggested_action &&
      v.suggested_action !== 'Mantener vigilancia habitual' &&
      !verdict.isNormal;

    return `
      <div class="vital-item${openByDefault ? ' is-open' : ''}">
        <button type="button" class="vital-row-btn" aria-expanded="${openByDefault ? 'true' : 'false'}">
          <span class="vital-ico ${iconSpec.cls}">${icon(iconSpec.name, 16)}</span>
          <span class="vital-name" title="${escapeHtml(v.name || v.variable_name || codeKey)}">${escapeHtml(v.name || v.variable_name || codeKey)}</span>
          <span class="vital-value ${verdict.valClass}">${escapeHtml(val)}</span>
          <span class="vital-unit">${escapeHtml(v.unit || '')}</span>
          <span class="vital-chevron">${icon('chevronDown', 14)}</span>
        </button>
        <div class="vital-detail">
          <div class="vital-detail-meta">
            <span>Basal: ${escapeHtml(v.baseline_value ?? '—')} (${escapeHtml(deltaStr)})</span>
            <span>Ref: ${escapeHtml(guideline)}</span>
          </div>
          <div><span class="pill ${verdict.pillClass}">${escapeHtml(verdict.label)}</span></div>
          <div>${escapeHtml(v.reason_text || `Parámetro dentro de límites de referencia (${guideline}).`)}</div>
          ${showAction ? `<div class="vital-detail-action">Sugerencia: ${escapeHtml(v.suggested_action)}</div>` : ''}
        </div>
      </div>
    `;
  }

  _resolveVerdict(v) {
    if (v.verdict_badge === 'critical' || v.causality_verdict === 'ANOMALIA_CRITICA_NOCTURNA') {
      return { pillClass: 'pill-critical', valClass: 'is-alert', label: 'Anomalía crítica', isAnomaly: true, isNormal: false };
    }
    if (v.verdict_badge === 'danger' || v.causality_verdict === 'ANOMALIA_FISIOLOGICA_PRIMARIA') {
      return { pillClass: 'pill-high', valClass: 'is-alert', label: 'Anomalía primaria', isAnomaly: true, isNormal: false };
    }
    if (v.verdict_badge === 'info' || v.causality_verdict === 'EFECTO_FARMACOLOGICO_ESPERADO') {
      return { pillClass: 'pill-info', valClass: 'is-explained', label: 'Efecto farmacológico', isAnomaly: false, isNormal: false };
    }
    return { pillClass: 'pill-low', valClass: '', label: 'En rango normal', isAnomaly: false, isNormal: true };
  }

  _bindEvents() {
    if (!this._listEl) return;
    this._listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.vital-row-btn');
      if (!btn) return;
      const item = btn.closest('.vital-item');
      if (!item) return;
      const nextOpen = !item.classList.contains('is-open');
      item.classList.toggle('is-open', nextOpen);
      btn.setAttribute('aria-expanded', String(nextOpen));
    });
  }
}
