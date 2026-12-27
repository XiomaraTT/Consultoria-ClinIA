/**
 * Presentation View: Compact Paginated Triage Queue (Column 3).
 * Single Responsibility: renders compact patient cards, pagination bar, sort, and keyboard stepping.
 */

import { PRIORITY_LABELS } from '../../domain/config/clinicalConfig.js';
import {
  escapeHtml,
  formatScore,
  shortenHospitalName,
  shortenServiceName,
  splitDecisionDateTime,
} from '../utils/formatters.js';

const MONTHS_ES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

export class QueueView {
  constructor({ elements, callbacks }) {
    this._el = elements;
    this._callbacks = callbacks;
    this._currentPage = 1;
    this._totalPages = 1;
  }

  init() {
    this._bindEvents();
  }

  render(paged, selectedPatientId) {
    this._currentPage = paged.currentPage;
    this._totalPages = paged.totalPages;

    if (this._el.qCount) {
      this._el.qCount.textContent =
        paged.totalItems > 0
          ? `${paged.startIndex}–${paged.endIndex} de ${paged.totalItems}`
          : '0 pacientes';
    }

    if (this._el.pageLabel) {
      this._el.pageLabel.textContent = `Pág. ${paged.currentPage} / ${paged.totalPages}`;
    }
    if (this._el.pagePrev) {
      this._el.pagePrev.disabled = paged.currentPage <= 1;
    }
    if (this._el.pageNext) {
      this._el.pageNext.disabled = paged.currentPage >= paged.totalPages;
    }

    if (!this._el.qList) return;

    if (paged.items.length === 0) {
      this._el.qList.innerHTML =
        '<div class="muted-empty" style="text-align:center;padding:24px 8px;">No se encontraron pacientes con los filtros actuales.</div>';
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const sig of paged.items) {
      fragment.appendChild(this._createCompactCard(sig, sig.patient_id === selectedPatientId));
    }

    this._el.qList.innerHTML = '';
    this._el.qList.appendChild(fragment);
    this._el.qList.scrollTop = 0;

    this._renderMobileResults(paged, selectedPatientId);
  }

  _renderMobileResults(paged, selectedPatientId) {
    if (!this._el.mobileResults || !this._el.mobileSearch) return;
    const query = this._el.mobileSearch.value.trim();
    if (!query) {
      this._el.mobileResults.hidden = true;
      return;
    }

    if (paged.items.length === 0) {
      this._el.mobileResults.innerHTML =
        '<div class="muted-empty" style="text-align:center;padding:12px;">Sin coincidencias para esa búsqueda.</div>';
      this._el.mobileResults.hidden = false;
      return;
    }

    const fragment = document.createDocumentFragment();
    const meta = document.createElement('div');
    meta.className = 'mobile-search-meta';
    meta.textContent = `${paged.totalItems} resultado(s) — toca un paciente para abrir su expediente`;
    fragment.appendChild(meta);

    for (const sig of paged.items.slice(0, 8)) {
      fragment.appendChild(this._createCompactCard(sig, sig.patient_id === selectedPatientId));
    }

    this._el.mobileResults.innerHTML = '';
    this._el.mobileResults.appendChild(fragment);
    this._el.mobileResults.hidden = false;
  }

  updateSelection(selectedPatientId) {
    if (!this._el.qList) return;
    this._el.qList.querySelectorAll('.feed-card').forEach((node) => {
      node.classList.toggle('is-selected', node.dataset.patientId === selectedPatientId);
    });
  }

  _createCompactCard(sig, isSelected) {
    const pri = (sig.priority_level || 'LOW').toLowerCase();
    const priLabel = PRIORITY_LABELS[sig.priority_level] || sig.priority_level;
    const { dateStr } = splitDecisionDateTime(sig);
    const shortDate = this._formatShortDate(dateStr);
    const hospital = shortenHospitalName(sig.hospital_name);
    const service = shortenServiceName(sig.service_name);
    const tooltip = `${sig.patient_id} · ${sig.hospital_name || ''} · ${sig.supporting_variables_str || ''}`;

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `feed-card sev-${pri}${isSelected ? ' is-selected' : ''}`;
    card.dataset.patientId = sig.patient_id;
    card.title = tooltip;

    card.innerHTML = `
      <div class="feed-card-left">
        <span class="feed-score text-${escapeHtml(pri)}">${formatScore(sig.risk_score)}</span>
        <span class="feed-date">${escapeHtml(shortDate)}</span>
      </div>
      <div class="feed-card-body">
        <div class="feed-title-row">
          <span class="feed-pid">${escapeHtml(sig.patient_id)}</span>
          <span class="pill pill-${escapeHtml(pri)}">${escapeHtml(priLabel)}</span>
        </div>
        <div class="feed-service">${escapeHtml(hospital)} · ${escapeHtml(service)}</div>
      </div>
    `;

    return card;
  }

  _formatShortDate(dateStr) {
    const parts = String(dateStr || '').split('-');
    if (parts.length === 3) {
      const monthIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
      return `${parts[2]} ${MONTHS_ES[monthIdx] || parts[1]}`;
    }
    return dateStr || '—';
  }

  _bindEvents() {
    this._el.qList?.addEventListener('click', (e) => {
      const card = e.target.closest('.feed-card');
      if (card?.dataset.patientId) {
        this._callbacks.onSelectPatient(card.dataset.patientId);
      }
    });

    this._el.priChips?.forEach((chip) => {
      chip.addEventListener('click', () => {
        this._el.priChips.forEach((c) => c.classList.remove('is-active'));
        chip.classList.add('is-active');
        this._callbacks.onPriorityChange(chip.dataset.pri);
      });
    });

    this._el.qSearch?.addEventListener('input', (e) => {
      const value = e.target.value.trim();
      if (this._el.qSearchClr) this._el.qSearchClr.hidden = !value;
      if (this._el.mobileSearch && this._el.mobileSearch.value !== e.target.value) {
        this._el.mobileSearch.value = e.target.value;
        if (this._el.mobileSearchClr) this._el.mobileSearchClr.hidden = !value;
      }
      this._callbacks.onSearchChange(value);
    });

    this._el.qSearchClr?.addEventListener('click', () => {
      if (this._el.qSearch) this._el.qSearch.value = '';
      if (this._el.qSearchClr) this._el.qSearchClr.hidden = true;
      if (this._el.mobileSearch) this._el.mobileSearch.value = '';
      if (this._el.mobileSearchClr) this._el.mobileSearchClr.hidden = true;
      if (this._el.mobileResults) this._el.mobileResults.hidden = true;
      this._callbacks.onSearchChange('');
    });

    this._el.mobileSearch?.addEventListener('focus', () => {
      if (this._el.mobileSearch.value.trim() && this._el.mobileResults) {
        this._el.mobileResults.hidden = false;
      }
    });

    this._el.mobileSearch?.addEventListener('input', (e) => {
      const value = e.target.value.trim();
      if (this._el.mobileSearchClr) this._el.mobileSearchClr.hidden = !value;
      if (this._el.qSearch && this._el.qSearch.value !== e.target.value) {
        this._el.qSearch.value = e.target.value;
        if (this._el.qSearchClr) this._el.qSearchClr.hidden = !value;
      }
      this._callbacks.onSearchChange(value);
    });

    this._el.mobileSearch?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const firstCard = this._el.mobileResults?.querySelector('.feed-card');
        if (firstCard?.dataset.patientId) {
          e.preventDefault();
          this._callbacks.onSelectPatient(firstCard.dataset.patientId);
          if (this._el.mobileResults) this._el.mobileResults.hidden = true;
          this._el.mobileSearch.blur();
        }
      } else if (e.key === 'Escape' && this._el.mobileResults) {
        this._el.mobileResults.hidden = true;
      }
    });

    this._el.mobileSearchClr?.addEventListener('click', () => {
      if (this._el.mobileSearch) this._el.mobileSearch.value = '';
      if (this._el.mobileSearchClr) this._el.mobileSearchClr.hidden = true;
      if (this._el.mobileResults) this._el.mobileResults.hidden = true;
      if (this._el.qSearch) this._el.qSearch.value = '';
      if (this._el.qSearchClr) this._el.qSearchClr.hidden = true;
      this._callbacks.onSearchChange('');
    });

    this._el.mobileResults?.addEventListener('click', (e) => {
      const card = e.target.closest('.feed-card');
      if (card?.dataset.patientId) {
        this._callbacks.onSelectPatient(card.dataset.patientId);
        this._el.mobileResults.hidden = true;
        this._el.mobileSearch?.blur();
      }
    });

    document.addEventListener('click', (e) => {
      if (
        this._el.mobileResults &&
        !this._el.mobileResults.hidden &&
        !e.target.closest('#mobile-search-bar')
      ) {
        this._el.mobileResults.hidden = true;
      }
    });

    this._el.qSort?.addEventListener('change', (e) => {
      this._callbacks.onSortChange(e.target.value);
    });

    this._el.stepPrev?.addEventListener('click', () => this._callbacks.onStepPatient(-1));
    this._el.stepNext?.addEventListener('click', () => this._callbacks.onStepPatient(1));

    this._el.pagePrev?.addEventListener('click', () => {
      if (this._currentPage > 1) this._callbacks.onPageChange(this._currentPage - 1);
    });

    this._el.pageNext?.addEventListener('click', () => {
      if (this._currentPage < this._totalPages) this._callbacks.onPageChange(this._currentPage + 1);
    });

    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      const inInput = ['input', 'textarea', 'select'].includes(tag);
      if (e.key === '/' && !inInput) {
        e.preventDefault();
        this._el.qSearch?.focus();
      } else if (e.key === 'ArrowDown' && !inInput) {
        e.preventDefault();
        this._callbacks.onStepPatient(1);
      } else if (e.key === 'ArrowUp' && !inInput) {
        e.preventDefault();
        this._callbacks.onStepPatient(-1);
      }
    });
  }
}
