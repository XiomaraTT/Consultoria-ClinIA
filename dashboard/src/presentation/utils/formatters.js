/**
 * Pure formatting and HTML-escaping utilities.
 * Single Responsibility: stateless string/number/DOM-safe helpers.
 */

const ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch]);
}

export function formatScore(score, decimals = 3) {
  const num = Number(score);
  return Number.isFinite(num) ? num.toFixed(decimals) : '0.000';
}

export function splitDecisionDateTime(signal) {
  const dateStr =
    signal.decision_date ||
    (signal.decision_datetime ? String(signal.decision_datetime).split(/[ T]/)[0] : '—');
  const timeStr =
    signal.decision_time ||
    (signal.decision_datetime ? String(signal.decision_datetime).split(/[ T]/)[1] || '' : '');
  return { dateStr, timeStr };
}

export function shortenHospitalName(name) {
  if (!name) return 'Centro RISA';
  return name.replace(/^Hospital\s+/i, 'Hosp. ').replace(/^Cl[íi]nica\s+/i, 'Clín. ');
}

export function shortenServiceName(name) {
  if (!name) return 'General';
  return name.split('/')[0].trim();
}

export function formatSignedDelta(delta, unit = '') {
  const num = Number(delta);
  if (!Number.isFinite(num)) return `0 ${unit}`.trim();
  const sign = num > 0 ? '+' : '';
  return `${sign}${num} ${unit}`.trim();
}
