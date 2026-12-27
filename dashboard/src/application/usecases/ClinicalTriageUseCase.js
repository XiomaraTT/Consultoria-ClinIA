/**
 * Application Use Case: ClinicalTriageUseCase.
 * Coordinates repository queries, filtering, sorting, pagination, and patient stepping.
 */

export class ClinicalTriageUseCase {
  constructor({ repository, filterService, store }) {
    this._repository = repository;
    this._filterService = filterService;
    this._store = store;
  }

  getInitialPatientId(preferredId = 'PAT-0004') {
    const preferred = this._repository.getByPatientId(preferredId);
    if (preferred) return preferred.patient_id;
    const first = this._repository.getAll()[0];
    return first ? first.patient_id : null;
  }

  getSnapshot() {
    return {
      facilities: this._repository.getFacilities(),
      kpis: this._repository.getKpis(),
      totalSignals: this._repository.getAll().length,
    };
  }

  getFilteredQueue(state) {
    const filtered = this._filterService.filter(this._repository.getAll(), {
      hospitalId: state.selectedHospital,
      specialtyKey: state.selectedSpecialty,
      priorityLevel: state.selectedPriority,
      searchQuery: state.searchQuery,
    });
    const sorted = this._filterService.sort(filtered, state.sortBy);
    const paged = this._filterService.paginate(sorted, state.currentPage, state.pageSize);

    return {
      allFiltered: sorted,
      paged,
      highPriorityCount: this._filterService.countHighPriority(filtered),
    };
  }

  getPatientCase(patientId) {
    const signal = this._repository.getByPatientId(patientId);
    if (!signal) return null;
    return {
      signal,
      timeSeries: this._repository.getTimeSeries(patientId),
    };
  }

  selectPatient(patientId) {
    this._store.setState({ selectedPatientId: patientId, simulatedRisk: null }, 'selection');
  }

  stepPatient(delta) {
    const state = this._store.getState();
    const { allFiltered } = this.getFilteredQueue(state);
    if (allFiltered.length === 0) return;

    const currentIdx = allFiltered.findIndex((s) => s.patient_id === state.selectedPatientId);
    const nextIdx =
      currentIdx === -1
        ? 0
        : Math.min(allFiltered.length - 1, Math.max(0, currentIdx + delta));
    const nextSignal = allFiltered[nextIdx];
    const targetPage = Math.floor(nextIdx / state.pageSize) + 1;

    this._store.setState(
      {
        selectedPatientId: nextSignal.patient_id,
        simulatedRisk: null,
        currentPage: targetPage,
      },
      targetPage !== state.currentPage ? 'step-page' : 'selection'
    );
  }

  updateFilters(filterPatch) {
    this._store.setState({ ...filterPatch, currentPage: 1 }, 'filter');
  }

  setSort(sortBy) {
    this._store.setState({ sortBy, currentPage: 1 }, 'filter');
  }

  setPage(page) {
    this._store.setState({ currentPage: page }, 'page');
  }
}
