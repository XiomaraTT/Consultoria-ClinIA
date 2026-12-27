/**
 * Application Layer: Reactive central state store (pub/sub).
 * Single Responsibility: owns UI state transitions and notifies subscribed presenters.
 */

export class DashboardStore {
  constructor(initialState = {}) {
    this._state = {
      selectedHospital: 'ALL',
      selectedSpecialty: 'ALL',
      selectedPriority: 'ALL',
      searchQuery: '',
      selectedPatientId: null,
      activeTab: 'expediente',
      simulatedRisk: null,
      theme: 'light',
      currentPage: 1,
      pageSize: 10,
      sortBy: 'risk',
      ...initialState,
    };
    this._listeners = new Set();
  }

  getState() {
    return { ...this._state };
  }

  setState(patch, reason = 'state') {
    const prev = this._state;
    this._state = { ...prev, ...patch };
    for (const listener of this._listeners) {
      listener(this._state, prev, reason);
    }
  }

  subscribe(listener) {
    this._listeners.add(listener);
    return () => this._listeners.delete(listener);
  }
}
