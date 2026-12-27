/**
 * Application Use Case: TherapeuticSimulationUseCase.
 * Orchestrates therapeutic interventions, slider evaluations, and baseline resets.
 */

export class TherapeuticSimulationUseCase {
  constructor({ repository, simulationService, store }) {
    this._repository = repository;
    this._simulationService = simulationService;
    this._store = store;
  }

  getBaselineVitals(patientId) {
    const signal = this._repository.getByPatientId(patientId);
    return this._simulationService.extractBaselineVitals(signal);
  }

  applyIntervention(actionKey, currentVitals) {
    const result = this._simulationService.applyIntervention(actionKey, currentVitals);
    if (!result) return null;
    this._store.setState({ simulatedRisk: result }, 'simulation');
    return result;
  }

  evaluateVitals(vitals) {
    const result = this._simulationService.evaluate(vitals);
    this._store.setState({ simulatedRisk: result }, 'simulation');
    return result;
  }

  reset() {
    this._store.setState({ simulatedRisk: null }, 'simulation');
    const { selectedPatientId } = this._store.getState();
    return this.getBaselineVitals(selectedPatientId);
  }
}
