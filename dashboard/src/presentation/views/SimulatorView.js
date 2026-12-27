/**
 * Presentation View: SimulatorView.
 * Delegates all therapeutic actions and evaluations to TherapeuticSimulationUseCase (Application Layer).
 */

import { escapeHtml, formatScore } from '../utils/formatters.js';

export class SimulatorView {
  constructor({ elements, simulationUseCase }) {
    this._el = elements;
    this._simulationUseCase = simulationUseCase;
  }

  init() {
    this._bindEvents();
  }

  syncPatient(signal) {
    if (!signal) return;
    if (this._el.consolePid) {
      this._el.consolePid.textContent = `${signal.patient_id} · ${signal.hospital_name || 'Centro RISA'}`;
    }
    const vitals = this._simulationUseCase.getBaselineVitals(signal.patient_id);
    this._setSliderValues(vitals, true);
  }

  log(message, tag = 'SYS') {
    if (!this._el.terminal) return;
    const row = document.createElement('div');
    row.className = 'log-row';
    const timeStr = new Date().toLocaleTimeString([], { hour12: false });
    const cls = tag.toLowerCase();
    row.innerHTML = `
      <span class="log-ts">${escapeHtml(timeStr)}</span>
      <span class="log-tag tag-${escapeHtml(cls)}">${escapeHtml(tag)}</span>
      <span class="log-msg">${escapeHtml(message)}</span>
    `;
    this._el.terminal.appendChild(row);
    this._el.terminal.scrollTop = this._el.terminal.scrollHeight;
  }

  _readSliderVitals() {
    return {
      hr: Number(this._el.sHr?.value ?? 80),
      rr: Number(this._el.sRr?.value ?? 16),
      spo2: Number(this._el.sSpo2?.value ?? 97),
      temp: Number(this._el.sTemp?.value ?? 36.6),
    };
  }

  _setSliderValues(vitals, updateBaselines = false) {
    const pairs = [
      { input: this._el.sHr, cur: this._el.sHrV, base: this._el.sHrVal, val: vitals.hr },
      { input: this._el.sRr, cur: this._el.sRrV, base: this._el.sRrVal, val: vitals.rr },
      { input: this._el.sSpo2, cur: this._el.sSpo2V, base: this._el.sSpo2Val, val: vitals.spo2 },
      { input: this._el.sTemp, cur: this._el.sTempV, base: this._el.sTempVal, val: vitals.temp },
    ];
    for (const p of pairs) {
      if (p.input) p.input.value = p.val;
      if (p.cur) p.cur.textContent = p.val;
      if (updateBaselines && p.base) p.base.textContent = p.val;
    }
  }

  _bindEvents() {
    if (this._el.conActions) {
      this._el.conActions.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;

        if (action === 'reset-patient') {
          const baseline = this._simulationUseCase.reset();
          this._setSliderValues(baseline, true);
          this.log('Valores basales del paciente restablecidos.', 'SYS');
          return;
        }

        const result = this._simulationUseCase.applyIntervention(action, this._readSliderVitals());
        if (!result) return;

        this._setSliderValues(result.vitals, false);
        this.log(
          `${result.label} (${result.detail}) → Score ${formatScore(result.riskScore)} (${result.priorityLevel})`,
          'CDS'
        );
      });
    }

    const sliderDefs = [
      { el: this._el.sHr, out: this._el.sHrV, label: 'FC', unit: 'lpm' },
      { el: this._el.sRr, out: this._el.sRrV, label: 'FR', unit: 'rpm' },
      { el: this._el.sSpo2, out: this._el.sSpo2V, label: 'SpO2', unit: '%' },
      { el: this._el.sTemp, out: this._el.sTempV, label: 'Temp', unit: '°C' },
    ];

    for (const s of sliderDefs) {
      if (!s.el) continue;
      s.el.addEventListener('input', (e) => {
        if (s.out) s.out.textContent = e.target.value;
        const result = this._simulationUseCase.evaluateVitals(this._readSliderVitals());
        this.log(
          `Ajuste ${s.label} = ${e.target.value} ${s.unit} → Score ${formatScore(result.riskScore)}`,
          'CDS'
        );
      });
    }
  }
}
