/**
 * Presentation Controller: ModalController.
 * Delegates intake and validation/export to Application Layer use cases.
 */

import { CLINICAL_PRESETS } from '../../domain/config/clinicalConfig.js';
import { escapeHtml } from '../utils/formatters.js';

export class ModalController {
  constructor({ elements, patientIntakeUseCase, submissionValidationUseCase, callbacks }) {
    this._el = elements;
    this._patientIntakeUseCase = patientIntakeUseCase;
    this._submissionValidationUseCase = submissionValidationUseCase;
    this._callbacks = callbacks;
  }

  init(facilities) {
    if (this._el.npHosp && facilities.length > 0) {
      this._el.npHosp.innerHTML = facilities
        .map((f) => `<option value="${escapeHtml(f.facility_id)}">${escapeHtml(f.facility_name)}</option>`)
        .join('');
    }
    this._bindEvents();
  }

  open(modalKey) {
    const map = {
      newPatient: this._el.modalNp,
      reliability: this._el.modalRel,
      validator: this._el.modalExp,
    };
    map[modalKey]?.classList.add('is-open');
  }

  closeAll() {
    [this._el.modalNp, this._el.modalRel, this._el.modalExp].forEach((m) => m?.classList.remove('is-open'));
  }

  _bindEvents() {
    [this._el.modalNp, this._el.modalRel, this._el.modalExp].forEach((modal) => {
      if (!modal) return;
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('[data-close-modal]')) {
          modal.classList.remove('is-open');
        }
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeAll();
    });

    document.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', () => this._applyPreset(btn.dataset.preset));
    });

    this._el.submitNp?.addEventListener('click', () => this._handleCreatePatient());
    this._el.runVal?.addEventListener('click', () => this._handleRunValidation());
    this._el.dlSignals?.addEventListener('click', () => this._submissionValidationUseCase.exportSignals());
    this._el.dlEvidence?.addEventListener('click', () => this._submissionValidationUseCase.exportEvidence());
  }

  _applyPreset(presetKey) {
    const preset = CLINICAL_PRESETS[presetKey];
    if (!preset) return;

    if (this._el.npHr) this._el.npHr.value = preset.hr;
    if (this._el.npRr) this._el.npRr.value = preset.rr;
    if (this._el.npSpo2) this._el.npSpo2.value = preset.spo2;
    if (this._el.npTemp) this._el.npTemp.value = preset.temp;
    if (this._el.npSpec) this._el.npSpec.value = preset.specialty;
    if (this._el.npResp) this._el.npResp.checked = Boolean(preset.conditions.resp);
    if (this._el.npCardio) this._el.npCardio.checked = Boolean(preset.conditions.cardio);
    if (this._el.npRenal) this._el.npRenal.checked = Boolean(preset.conditions.renal);
    if (this._el.npMetab) this._el.npMetab.checked = Boolean(preset.conditions.metab);
  }

  _handleCreatePatient() {
    const conditions = [];
    if (this._el.npResp?.checked) conditions.push('RESPIRATORY_HISTORY');
    if (this._el.npCardio?.checked) conditions.push('CARDIOVASCULAR_HISTORY');
    if (this._el.npRenal?.checked) conditions.push('RENAL_HISTORY');
    if (this._el.npMetab?.checked) conditions.push('METABOLIC_HISTORY');

    const hospitalSel = this._el.npHosp;
    const specSel = this._el.npSpec;

    const signal = this._patientIntakeUseCase.execute({
      patientId: this._el.npId?.value,
      hospitalId: hospitalSel?.value,
      hospitalName: hospitalSel?.options[hospitalSel.selectedIndex]?.text,
      specialtyKey: specSel?.value,
      serviceName: specSel?.options[specSel.selectedIndex]?.text,
      age: this._el.npAge?.value,
      sex: this._el.npSex?.value,
      hr: this._el.npHr?.value,
      rr: this._el.npRr?.value,
      spo2: this._el.npSpo2?.value,
      temp: this._el.npTemp?.value,
      conditions,
    });

    this.closeAll();
    this._callbacks.onPatientCreated(signal);
  }

  _handleRunValidation() {
    if (!this._el.valLog) return;
    const report = this._submissionValidationUseCase.validate();

    const lines = [
      `[VALIDATOR] Evaluando ${report.signalCount} señales y ${report.evidenceCount} evidencias (RISA V1.0)...`,
      ...report.passes.map((p) => `[PASS] ${p}`),
      ...report.errors.slice(0, 10).map((err) => `[ERROR] ${err}`),
      report.errors.length > 10 ? `[ERROR] ... y ${report.errors.length - 10} error(es) adicional(es)` : null,
      `[RESUMEN] ${report.summary}`,
    ].filter(Boolean);

    this._el.valLog.innerHTML = lines
      .map((line) => {
        const cls = line.startsWith('[ERROR]') ? 'val-err' : line.startsWith('[PASS]') ? 'val-pass' : '';
        return `<div class="${cls}">${escapeHtml(line)}</div>`;
      })
      .join('');
  }
}
