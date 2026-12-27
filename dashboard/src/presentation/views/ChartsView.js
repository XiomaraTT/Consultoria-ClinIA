/**
 * Tab: Gráficos view (Chart.js temporal trends).
 * Single Responsibility: renders and tears down Chart.js instances with theme-aware palettes.
 */

import { CHART_SERIES_CONFIG } from '../../domain/config/clinicalConfig.js';

const FALLBACK_SERIES = {
  labels: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'],
  HR: [76, 80, 84, 92, 108, 114, 118],
  RR: [16, 17, 18, 20, 24, 25, 26],
  SpO2: [98, 97, 96, 95, 93, 92, 91],
  TEMP: [36.6, 36.7, 36.9, 37.2, 37.8, 38.0, 38.2],
};

export class ChartsView {
  constructor(themeService) {
    this._themeService = themeService;
    this._charts = new Map();
  }

  render(timeSeriesItems) {
    if (typeof window.Chart !== 'function') return;

    const palette = this._themeService.getChartPalette();
    const hasData = Array.isArray(timeSeriesItems) && timeSeriesItems.length > 0;
    const labels = hasData
      ? timeSeriesItems.map((d) => d.time_part || d.timestamp || '')
      : FALLBACK_SERIES.labels;

    for (const cfg of CHART_SERIES_CONFIG) {
      const canvas = document.getElementById(cfg.canvasId);
      if (!canvas) continue;

      const values = hasData
        ? timeSeriesItems.map((d) => d[cfg.field])
        : FALLBACK_SERIES[cfg.field];

      const strokeColor = palette.isDark ? cfg.colorDark : cfg.colorLight;
      const fillColor = this._withAlpha(strokeColor, palette.isDark ? 0.14 : 0.08);

      this._destroyChart(cfg.key);

      const chart = new window.Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: `${cfg.title} (${cfg.unit})`,
              data: values,
              borderColor: strokeColor,
              backgroundColor: fillColor,
              borderWidth: 2,
              tension: 0.25,
              fill: true,
              pointRadius: 2,
              pointHoverRadius: 4,
              spanGaps: true,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 220 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: palette.tooltipBg,
              titleColor: palette.tooltipTitle,
              bodyColor: palette.tooltipBody,
              borderColor: palette.tooltipBorder,
              borderWidth: 1,
              padding: 8,
            },
          },
          scales: {
            x: {
              grid: { color: palette.gridColor },
              ticks: { color: palette.tickColor, font: { size: 10 }, maxTicksLimit: 7 },
            },
            y: {
              grid: { color: palette.gridColor },
              ticks: { color: palette.tickColor, font: { size: 10 }, maxTicksLimit: 5 },
            },
          },
        },
      });

      this._charts.set(cfg.key, chart);
    }
  }

  destroy() {
    for (const key of this._charts.keys()) {
      this._destroyChart(key);
    }
  }

  _destroyChart(key) {
    const existing = this._charts.get(key);
    if (existing) {
      existing.destroy();
      this._charts.delete(key);
    }
  }

  _withAlpha(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
}
