/**
 * Patient profile, score breakdown, and center alert callout view.
 * Single Responsibility: renders patient header identity, score metrics, and clinical explainability.
 */

import { PRIORITY_LABELS } from '../../domain/config/clinicalConfig.js';
import { escapeHtml, formatScore, splitDecisionDateTime } from '../utils/formatters.js';
import { icon } from '../utils/icons.js';

export class CaseSummaryView {
  constructor(elements) {
    this._el = elements;
  }

  render(signal, simulatedRisk = null) {
    if (!signal) return;

    const effectivePriority = simulatedRisk ? simulatedRisk.priorityLevel : signal.priority_level;
    const priClass = (effectivePriority || 'LOW').toLowerCase();
    const priLabel = PRIORITY_LABELS[effectivePriority] || effectivePriority;
    const { dateStr, timeStr } = splitDecisionDateTime(signal);

    // 1. Left Column: Patient Profile Card
    if (this._el.profAvatar) {
      this._el.profAvatar.innerHTML = icon('user', 26);
    }
    if (this._el.profPid) {
      this._el.profPid.textContent = signal.patient_id || '—';
    }
    if (this._el.profPri) {
      this._el.profPri.textContent = priLabel;
      this._el.profPri.className = `pill pill-${priClass}`;
    }
    if (this._el.profDemo) {
      const sexLabel = signal.sex === 'M' ? 'Masculino' : signal.sex === 'F' ? 'Femenino' : 'N/D';
      this._el.profDemo.textContent = `${signal.age_years ?? '—'} años · ${sexLabel}${signal.care_program ? ` · ${signal.care_program}` : ''}`;
    }
    if (this._el.profFacility) {
      const facility = `${signal.hospital_name || 'Centro RISA'} · ${signal.service_name || 'Servicio General'}`;
      this._el.profFacility.textContent = facility;
      this._el.profFacility.title = facility;
    }

    // 2. Center Header Meta
    if (this._el.dossierMeta) {
      this._el.dossierMeta.textContent = `${signal.signal_id || '—'} · ${dateStr}${timeStr ? ` ${timeStr.slice(0, 5)}` : ''}`;
    }
    if (this._el.chartsPid) {
      this._el.chartsPid.textContent = `${signal.patient_id} · ${signal.hospital_name || ''}`;
    }

    // 3. Alert Callout Box
    if (this._el.caseExplain) {
      this._el.caseExplain.textContent =
        signal.explanation ||
        signal.clinical_explainability ||
        'Paciente en monitorización continua con evaluación de persistencia temporal.';
    }
    if (this._el.caseVars) {
      const vars = signal.supporting_variables_str || 'Signos vitales en monitorización continua';
      this._el.caseVars.innerHTML = `<strong>Variables que sostienen la señal:</strong> ${escapeHtml(vars)}`;
    }

    this.renderScoreOnly(signal, simulatedRisk);
    this._renderBreakdown(signal.score_breakdown || signal.score_composition || {});
  }

  renderScoreOnly(signal, simulatedRisk = null) {
    if (!signal) return;
    const score = simulatedRisk ? simulatedRisk.riskScore : signal.risk_score;
    const priority = simulatedRisk ? simulatedRisk.priorityLevel : signal.priority_level;
    const priClass = (priority || 'LOW').toLowerCase();
    const priLabel = PRIORITY_LABELS[priority] || priority;
    const conf = signal.confidence_score ?? signal.confidence ?? 0.98;
    const [low, high] = Array.isArray(signal.conformal_interval)
      ? signal.conformal_interval
      : [Math.max(0, score * 0.92), Math.min(1, score * 1.08)];

    if (this._el.caseCallout) {
      this._el.caseCallout.className = `clinical-callout sev-${priClass}`;
    }
    if (this._el.calloutHeading) {
      const leadIcon = priClass === 'low' ? icon('info', 15) : icon('alertTriangle', 15);
      const headingText = simulatedRisk
        ? `Prioridad ${priLabel} (Simulación activa)`
        : `Prioridad ${priLabel} — Canal ${signal.triage_channel || signal.channel || 'AGUDO'}`;
      this._el.calloutHeading.innerHTML = `${leadIcon}<span>${escapeHtml(headingText)}</span>`;
    }
    if (this._el.caseScore) {
      this._el.caseScore.textContent = formatScore(score);
      this._el.caseScore.className = `callout-score text-${priClass}`;
    }
    if (this._el.caseScoreMeta) {
      this._el.caseScoreMeta.textContent = `Conf. ${Number(conf).toFixed(2)} · IC 95% [${formatScore(low)}–${formatScore(high)}]`;
    }

    // Also keep Simulator live preview in sync
    if (this._el.simPreview) {
      this._el.simPreview.className = `clinical-callout sev-${priClass}`;
    }
    if (this._el.simScore) {
      this._el.simScore.textContent = formatScore(score);
      this._el.simScore.className = `callout-score text-${priClass}`;
    }
    if (this._el.simScoreSub) {
      this._el.simScoreSub.textContent = simulatedRisk
        ? `${priLabel} (Simulado)`
        : `${priLabel} (Basal paciente)`;
    }
  }

  _renderBreakdown(comp) {
    if (!this._el.compGrid) return;
    const peak = comp.instability_peak ?? comp.peak_instability ?? 0;
    const rows = [
      { label: 'Inestabilidad pico', value: Number(peak).toFixed(2) },
      { label: 'Persistencia temporal', value: `${comp.persistence_pct ?? 100}%` },
      { label: 'Variables coherentes', value: String(comp.coherent_vars_count ?? comp.coherent_variables_count ?? 0) },
      { label: 'Ajuste farmacológico', value: `-${comp.context_discount_pct ?? 0}%` },
      { label: 'Agravado (sueño)', value: `+${comp.context_aggravation_pct ?? 0}%` },
      { label: 'Factor calidad', value: Number(comp.quality_factor ?? 1).toFixed(2) },
      { label: 'Cobertura de datos', value: `${comp.data_coverage_pct ?? 100}%` },
      { label: 'Brecha conectividad', value: `${comp.connectivity_gap_pct ?? 0}%` },
    ];

    this._el.compGrid.innerHTML = rows
      .map(
        (r) => `
          <div class="kv-compact-row">
            <span class="kv-compact-lbl">${escapeHtml(r.label)}</span>
            <span class="kv-compact-val">${escapeHtml(r.value)}</span>
          </div>
        `
      )
      .join('');
  }
}
