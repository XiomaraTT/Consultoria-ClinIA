/**
 * Application Use Case: PatientIntakeUseCase.
 * Evaluates a new patient using RiskScoringService, persists via repository port, and selects it.
 */

export class PatientIntakeUseCase {
  constructor({ repository, riskScoringService, store }) {
    this._repository = repository;
    this._riskScoringService = riskScoringService;
    this._store = store;
  }

  execute(patientInput) {
    const signal = this._riskScoringService.buildNewPatientSignal(patientInput);
    this._repository.prepend(signal);
    this._store.setState(
      { selectedPatientId: signal.patient_id, simulatedRisk: null },
      'patient-created'
    );
    return signal;
  }
}
