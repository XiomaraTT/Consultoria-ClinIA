/**
 * Infrastructure Adapter: InMemorySignalRepository.
 * Implements SignalRepositoryPort over the embedded HEALTHSIGNAL_DB snapshot.
 * Can be swapped for an HttpSignalRepository without altering domain or UI layers.
 */

import { SignalRepositoryPort } from '../domain/ports/SignalRepositoryPort.js';

export class InMemorySignalRepository extends SignalRepositoryPort {
  constructor(rawDatabase = {}) {
    super();
    this._signals = Array.isArray(rawDatabase.signals) ? [...rawDatabase.signals] : [];
    this._facilities = Array.isArray(rawDatabase.facilities) ? [...rawDatabase.facilities] : [];
    this._timeSeries = rawDatabase.time_series ? { ...rawDatabase.time_series } : {};
    this._kpis = rawDatabase.kpis ? { ...rawDatabase.kpis } : {};
  }

  getAll() {
    return this._signals;
  }

  getByPatientId(patientId) {
    return this._signals.find((signal) => signal.patient_id === patientId) || null;
  }

  prepend(signal) {
    this._signals.unshift(signal);
    return signal;
  }

  getFacilities() {
    return this._facilities;
  }

  getKpis() {
    return this._kpis;
  }

  getTimeSeries(patientId) {
    return this._timeSeries[patientId] || null;
  }
}
