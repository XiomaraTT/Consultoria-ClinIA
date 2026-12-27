/**
 * Domain Port (Interface): SignalRepositoryPort.
 * Dependency Inversion Principle: Domain and Application depend on this contract,
 * never on concrete storage (window global, REST API, IndexedDB, etc.).
 */

export class SignalRepositoryPort {
  getAll() {
    throw new Error('SignalRepositoryPort.getAll() must be implemented');
  }

  getByPatientId(_patientId) {
    throw new Error('SignalRepositoryPort.getByPatientId() must be implemented');
  }

  prepend(_signal) {
    throw new Error('SignalRepositoryPort.prepend() must be implemented');
  }

  getFacilities() {
    throw new Error('SignalRepositoryPort.getFacilities() must be implemented');
  }

  getKpis() {
    throw new Error('SignalRepositoryPort.getKpis() must be implemented');
  }

  getTimeSeries(_patientId) {
    throw new Error('SignalRepositoryPort.getTimeSeries() must be implemented');
  }
}
