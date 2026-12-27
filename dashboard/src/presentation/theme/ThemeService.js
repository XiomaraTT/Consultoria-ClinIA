/**
 * Presentation Theme Service.
 * Uses an injected storage adapter (DIP) so theme persistence is decoupled from localStorage.
 */

import { icon } from '../utils/icons.js';

export class ThemeService {
  constructor(storageAdapter, defaultTheme = 'light') {
    this._storage = storageAdapter;
    const saved = this._storage?.read();
    this._theme = saved === 'dark' || saved === 'light' ? saved : defaultTheme;
    this._apply();
  }

  getTheme() {
    return this._theme;
  }

  toggle() {
    this._theme = this._theme === 'dark' ? 'light' : 'dark';
    this._storage?.write(this._theme);
    this._apply();
    return this._theme;
  }

  updateToggleButton(buttonEl) {
    if (!buttonEl) return;
    const isDark = this._theme === 'dark';
    buttonEl.innerHTML = icon(isDark ? 'sun' : 'moon', 17);
    buttonEl.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
    buttonEl.title = isDark ? 'Modo claro' : 'Modo oscuro';
  }

  getChartPalette() {
    const isDark = this._theme === 'dark';
    return {
      isDark,
      gridColor: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.06)',
      tickColor: isDark ? '#94A3B8' : '#64748B',
      tooltipBg: isDark ? '#0F172A' : '#FFFFFF',
      tooltipTitle: isDark ? '#F8FAFC' : '#0F172A',
      tooltipBody: isDark ? '#CBD5E1' : '#334155',
      tooltipBorder: isDark ? '#334155' : '#E2E8F0',
    };
  }

  _apply() {
    document.documentElement.dataset.theme = this._theme;
  }
}
