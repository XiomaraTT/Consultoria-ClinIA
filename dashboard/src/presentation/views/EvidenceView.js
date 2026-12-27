/**
 * Evidence Audit Table View.
 * Single Responsibility: renders traceable anti-leakage evidence rows cleanly.
 */

import { escapeHtml } from '../utils/formatters.js';

export class EvidenceView {
  constructor({ countEl, pidEl, tbodyEl }) {
    this._countEl = countEl;
    this._pidEl = pidEl;
    this._tbodyEl = tbodyEl;
  }

  render(signal) {
    if (!this._tbodyEl || !signal) return;
    const evidences = signal.evidence_items || signal.evidences || [];

    if (this._countEl) this._countEl.textContent = String(evidences.length);
    if (this._pidEl) this._pidEl.textContent = `${signal.patient_id} · ${signal.signal_id || ''}`;

    if (evidences.length === 0) {
      this._tbodyEl.innerHTML =
        '<tr><td colspan="7" class="table-empty">No hay registros de evidencia asociados a esta ventana.</td></tr>';
      return;
    }

    this._tbodyEl.innerHTML = evidences
      .map((ev) => {
        const role = String(ev.evidence_role || ev.role || 'PRIMARY').toUpperCase();
        const roleCls = role.toLowerCase();
        const contribPct =
          ev.contribution !== undefined
            ? `${(Number(ev.contribution) * 100).toFixed(0)}%`
            : `${ev.contribution_pct ?? 25}%`;
        const signedContrib = String(contribPct).startsWith('-') ? contribPct : `+${contribPct}`;

        return `
          <tr>
            <td><span class="role-tag role-${escapeHtml(roleCls)}">${escapeHtml(role)}</span></td>
            <td class="mono">${escapeHtml(ev.record_id || '—')}</td>
            <td class="mono text-subtle">${escapeHtml(ev.source_file || 'vital_signs.csv')}</td>
            <td><strong>${escapeHtml(ev.variable || ev.variable_name || ev.variable_code || 'Signo')}</strong></td>
            <td class="mono text-subtle">${escapeHtml(ev.event_datetime || '—')}</td>
            <td class="mono text-subtle">${escapeHtml(ev.available_datetime || '—')}</td>
            <td class="mono"><strong>${escapeHtml(signedContrib)}</strong></td>
          </tr>
        `;
      })
      .join('');
  }
}
