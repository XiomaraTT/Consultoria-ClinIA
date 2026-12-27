/**
 * Interactive therapeutic simulation strategies.
 * Open/Closed Principle: new clinical interventions are registered via strategy map.
 */

const DEFAULT_INTERVENTIONS = {
  'admin-salbutamol': {
    label: 'Salbutamol inhalado 5 mg',
    detail: 'FR -6 rpm, SpO2 +4%',
    apply: (v) => ({
      ...v,
      rr: Math.max(12, Math.round(v.rr - 6)),
      spo2: Math.min(100, Math.round(v.spo2 + 4)),
    }),
  },
  'admin-fluid': {
    label: 'Bolo cristaloides 500 mL',
    detail: 'FC -15 lpm',
    apply: (v) => ({ ...v, hr: Math.max(60, Math.round(v.hr - 15)) }),
  },
  'admin-paracetamol': {
    label: 'Paracetamol IV 1 g',
    detail: 'Temp → 36.8 °C',
    apply: (v) => ({ ...v, temp: 36.8 }),
  },
  'admin-betablock': {
    label: 'Ajuste beta-bloqueante',
    detail: 'FC -20 lpm (efecto farmacológico)',
    apply: (v) => ({ ...v, hr: Math.max(55, Math.round(v.hr - 20)) }),
  },
  'simulate-desat': {
    label: 'Simular desaturación aguda',
    detail: 'SpO2 88%, FR 28 rpm',
    apply: (v) => ({ ...v, spo2: 88, rr: 28 }),
  },
};

export class SimulationService {
  constructor(riskScoringService, interventions = DEFAULT_INTERVENTIONS) {
    this._riskScoringService = riskScoringService;
    this._interventions = new Map(Object.entries(interventions));
  }

  registerIntervention(key, strategy) {
    this._interventions.set(key, strategy);
  }

  extractBaselineVitals(signal) {
    const defaults = { hr: 80, rr: 16, spo2: 97, temp: 36.6 };
    if (!signal || !Array.isArray(signal.variable_reasoning)) return defaults;

    const findVal = (codes, fallback) => {
      const item = signal.variable_reasoning.find(
        (v) => codes.includes(v.code) || codes.includes(v.variable_key)
      );
      return item && Number.isFinite(Number(item.current_value)) ? Number(item.current_value) : fallback;
    };

    return {
      hr: findVal(['HR'], defaults.hr),
      rr: findVal(['RR'], defaults.rr),
      spo2: findVal(['SpO2', 'SPO2'], defaults.spo2),
      temp: findVal(['TEMP'], defaults.temp),
    };
  }

  applyIntervention(actionKey, currentVitals) {
    const strategy = this._interventions.get(actionKey);
    if (!strategy) return null;

    const nextVitals = strategy.apply(currentVitals);
    const result = this.evaluate(nextVitals);
    return { ...result, label: strategy.label, detail: strategy.detail };
  }

  evaluate(vitals) {
    const riskScore = this._riskScoringService.computeRiskScore(vitals);
    const priorityLevel = this._riskScoringService.classifyPriority(riskScore);
    return { vitals, riskScore, priorityLevel };
  }
}
