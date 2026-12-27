/**
 * Header, compact KPI strip, and global hospital/specialty filter view.
 * Single Responsibility: top chrome controls and high-level metrics.
 */

import { SPECIALTY_OPTIONS } from '../../domain/config/clinicalConfig.js';
import { escapeHtml } from '../utils/formatters.js';

export class HeaderView {
  constructor({ elements, themeService, callbacks }) {
    this._el = elements;
    this._themeService = themeService;
    this._callbacks = callbacks;
  }

  init({ facilities, kpis, totalSignals }) {
    this._populateFacilities(facilities);
    this._populateSpecialties();
    this._renderStaticKpis(kpis, totalSignals);
    this._themeService.updateToggleButton(this._el.btnTheme);
    this._bindEvents();
  }

  updateQueueMetrics({ highPriorityCount, totalFiltered }) {
    if (this._el.kpiQueue) {
      this._el.kpiQueue.textContent = String(highPriorityCount);
    }
    if (this._el.kpiTotal && totalFiltered !== undefined) {
      this._el.kpiTotal.textContent = String(totalFiltered);
    }
  }

  _populateFacilities(facilities) {
    if (!this._el.filtHospital) return;
    const options = [
      '<option value="ALL">Todos los centros</option>',
      ...facilities.map(
        (f) => `<option value="${escapeHtml(f.facility_id)}">${escapeHtml(f.facility_name)}</option>`
      ),
    ];
    this._el.filtHospital.innerHTML = options.join('');
  }

  _populateSpecialties() {
    if (!this._el.filtSpecialty) return;
    this._el.filtSpecialty.innerHTML = SPECIALTY_OPTIONS.map(
      (s) => `<option value="${escapeHtml(s.key)}">${escapeHtml(s.label)}</option>`
    ).join('');
  }

  _renderStaticKpis(kpis, totalSignals) {
    if (this._el.kpiTotal) {
      this._el.kpiTotal.textContent = String(kpis.patients_monitored || totalSignals);
    }
    if (this._el.kpiConf) {
      this._el.kpiConf.textContent = `${kpis.signals_with_confounder_pct ?? 39.9}%`;
    }
    if (this._el.kpiEvid) {
      this._el.kpiEvid.textContent = String(kpis.evidences_per_signal_avg ?? '6.8');
    }
    if (this._el.kpiAlarmReduction) {
      this._el.kpiAlarmReduction.textContent = `${kpis.alarm_reduction_pct ?? 97.4}%`;
    }
    if (this._el.hdrVersion && kpis.model_version) {
      this._el.hdrVersion.title = kpis.model_version;
    }
  }

  _bindEvents() {
    if (this._el.filtHospital) {
      this._el.filtHospital.addEventListener('change', (e) => {
        this._callbacks.onHospitalChange(e.target.value);
      });
    }

    if (this._el.filtSpecialty) {
      this._el.filtSpecialty.addEventListener('change', (e) => {
        this._callbacks.onSpecialtyChange(e.target.value);
      });
    }

    if (this._el.btnTheme) {
      this._el.btnTheme.addEventListener('click', () => {
        this._callbacks.onThemeToggle();
        this._themeService.updateToggleButton(this._el.btnTheme);
      });
    }

    if (this._el.btnNewPat) {
      this._el.btnNewPat.addEventListener('click', () => this._callbacks.onOpenNewPatient());
    }

    if (this._el.btnOpenConsole) {
      this._el.btnOpenConsole.addEventListener('click', () => this._callbacks.onOpenConsoleTab());
    }

    if (this._el.btnReliability) {
      this._el.btnReliability.addEventListener('click', () => this._callbacks.onOpenReliability());
    }

    if (this._el.btnExport) {
      this._el.btnExport.addEventListener('click', () => this._callbacks.onOpenValidator());
    }
  }
}
