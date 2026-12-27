/**
 * Pure filtering, sorting, and pagination service.
 * Single Responsibility & Open/Closed: stateless collection operations over clinical signals.
 */

export class SignalFilterService {
  filter(signals, criteria) {
    const query = (criteria.searchQuery || '').trim().toLowerCase();

    return signals.filter((signal) => {
      if (criteria.hospitalId && criteria.hospitalId !== 'ALL' && signal.hospital_id !== criteria.hospitalId) {
        return false;
      }
      if (criteria.specialtyKey && criteria.specialtyKey !== 'ALL' && signal.specialty_key !== criteria.specialtyKey) {
        return false;
      }
      if (criteria.priorityLevel && criteria.priorityLevel !== 'ALL' && signal.priority_level !== criteria.priorityLevel) {
        return false;
      }
      if (query) {
        return this._matchesQuery(signal, query);
      }
      return true;
    });
  }

  sort(signals, sortBy = 'risk') {
    const copy = [...signals];
    if (sortBy === 'id') {
      return copy.sort((a, b) => String(a.patient_id || '').localeCompare(String(b.patient_id || '')));
    }
    if (sortBy === 'date') {
      return copy.sort((a, b) => String(b.decision_datetime || '').localeCompare(String(a.decision_datetime || '')));
    }
    return copy.sort((a, b) => (Number(b.risk_score) || 0) - (Number(a.risk_score) || 0));
  }

  paginate(signals, page = 1, pageSize = 10) {
    const totalItems = signals.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const currentPage = Math.min(Math.max(1, page), totalPages);
    const startIdx = (currentPage - 1) * pageSize;
    const endIdx = Math.min(startIdx + pageSize, totalItems);

    return {
      items: signals.slice(startIdx, endIdx),
      currentPage,
      totalPages,
      totalItems,
      startIndex: totalItems === 0 ? 0 : startIdx + 1,
      endIndex: endIdx,
    };
  }

  countHighPriority(signals) {
    return signals.filter(
      (s) => s.priority_level === 'CRITICAL' || s.priority_level === 'HIGH'
    ).length;
  }

  _matchesQuery(signal, query) {
    const searchable = [
      signal.patient_id,
      signal.signal_id,
      signal.hospital_name,
      signal.service_name,
      signal.conditions,
      signal.supporting_variables_str,
    ];
    return searchable.some((field) => String(field || '').toLowerCase().includes(query));
  }
}
