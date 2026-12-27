/**
 * Composition Root — Modular Layered Monolith (Frontend).
 * Dependency Flow: Presentation -> Application -> Domain <- Infrastructure.
 */

// Layer 3: Infrastructure Adapters
import { InMemorySignalRepository } from './infrastructure/InMemorySignalRepository.js';
import { LocalStorageThemeAdapter } from './infrastructure/LocalStorageThemeAdapter.js';
import { BrowserFileExporter } from './infrastructure/BrowserFileExporter.js';

// Layer 1: Pure Domain Services
import { SignalFilterService } from './domain/services/SignalFilterService.js';
import { RiskScoringService } from './domain/services/RiskScoringService.js';
import { RisaValidatorService } from './domain/services/RisaValidatorService.js';
import { SimulationService } from './domain/services/SimulationService.js';

// Layer 2: Application State & Use Cases
import { DashboardStore } from './application/DashboardStore.js';
import { ClinicalTriageUseCase } from './application/usecases/ClinicalTriageUseCase.js';
import { PatientIntakeUseCase } from './application/usecases/PatientIntakeUseCase.js';
import { TherapeuticSimulationUseCase } from './application/usecases/TherapeuticSimulationUseCase.js';
import { SubmissionValidationUseCase } from './application/usecases/SubmissionValidationUseCase.js';

// Layer 4: Presentation Views & Theme
import { ThemeService } from './presentation/theme/ThemeService.js';
import { HeaderView } from './presentation/views/HeaderView.js';
import { QueueView } from './presentation/views/QueueView.js';
import { CaseSummaryView } from './presentation/views/CaseSummaryView.js';
import { TripleCrossView } from './presentation/views/TripleCrossView.js';
import { VariablesView } from './presentation/views/VariablesView.js';
import { ChartsView } from './presentation/views/ChartsView.js';
import { EvidenceView } from './presentation/views/EvidenceView.js';
import { SimulatorView } from './presentation/views/SimulatorView.js';
import { ModalController } from './presentation/views/ModalController.js';
import { formatScore } from './presentation/utils/formatters.js';

function collectDomReferences() {
  const byId = (id) => document.getElementById(id);
  return {
    workspace: byId('ehr-workspace'),
    railButtons: document.querySelectorAll('.rail-btn[data-view]'),
    viewPanes: document.querySelectorAll('.view-pane'),

    kpiQueue: byId('kpi-queue'),
    kpiTotal: byId('kpi-total'),
    kpiConf: byId('kpi-conf'),
    kpiEvid: byId('kpi-evid'),
    kpiAlarmReduction: byId('kpi-alarm-reduction'),
    hdrVersion: byId('hdr-version'),
    filtHospital: byId('filt-hospital'),
    filtSpecialty: byId('filt-specialty'),
    btnTheme: byId('btn-theme'),
    btnNewPat: byId('btn-new-pat'),
    btnReliability: byId('btn-reliability'),
    btnExport: byId('btn-export'),
    btnMobileQueue: byId('btn-mobile-queue'),
    btnCloseQueue: byId('btn-close-queue'),
    queueDrawer: byId('queue-drawer'),
    queueDrawerBackdrop: byId('queue-drawer-backdrop'),

    linkCharts: byId('link-open-charts'),
    linkEvidence: byId('link-open-evidence'),
    linkSim: byId('link-open-sim'),

    profAvatar: byId('prof-avatar'),
    profPid: byId('prof-pid'),
    profPri: byId('prof-pri'),
    profDemo: byId('prof-demo'),
    profFacility: byId('prof-facility'),
    vitalsList: byId('vitals-list'),
    vitalsCount: byId('vitals-count'),
    compGrid: byId('comp-grid'),

    dossierMeta: byId('dossier-meta'),
    caseCallout: byId('case-callout'),
    calloutHeading: byId('callout-heading'),
    caseScore: byId('case-score'),
    caseScoreMeta: byId('case-score-meta'),
    caseExplain: byId('case-explain'),
    caseVars: byId('case-vars'),
    dossierRows: byId('dossier-rows'),
    chartsPid: byId('charts-pid'),
    evCount: byId('ev-count'),
    evPid: byId('ev-pid'),
    evTbody: byId('ev-tbody'),

    consolePid: byId('console-pid'),
    simPreview: byId('sim-preview'),
    simScore: byId('sim-score'),
    simScoreSub: byId('sim-score-sub'),
    conActions: byId('con-actions'),
    sHr: byId('s-hr'),
    sHrV: byId('s-hr-v'),
    sHrVal: byId('s-hr-val'),
    sRr: byId('s-rr'),
    sRrV: byId('s-rr-v'),
    sRrVal: byId('s-rr-val'),
    sSpo2: byId('s-spo2'),
    sSpo2V: byId('s-spo2-v'),
    sSpo2Val: byId('s-spo2-val'),
    sTemp: byId('s-temp'),
    sTempV: byId('s-temp-v'),
    sTempVal: byId('s-temp-val'),
    terminal: byId('terminal'),

    qSearch: byId('q-search'),
    qSearchClr: byId('q-search-clr'),
    mobileSearch: byId('mobile-q-search'),
    mobileSearchClr: byId('mobile-q-search-clr'),
    mobileResults: byId('mobile-search-results'),
    qSort: byId('q-sort'),
    stepPrev: byId('q-step-prev'),
    stepNext: byId('q-step-next'),
    pagePrev: byId('q-page-prev'),
    pageNext: byId('q-page-next'),
    pageLabel: byId('q-page-label'),
    priChips: document.querySelectorAll('.priority-chips .chip'),
    qCount: byId('q-count'),
    qList: byId('q-list'),

    modalNp: byId('modal-np'),
    submitNp: byId('submit-np'),
    npId: byId('np-id'),
    npHosp: byId('np-hosp'),
    npSpec: byId('np-spec'),
    npAge: byId('np-age'),
    npSex: byId('np-sex'),
    npHr: byId('np-hr'),
    npRr: byId('np-rr'),
    npSpo2: byId('np-spo2'),
    npTemp: byId('np-temp'),
    npResp: byId('np-resp'),
    npCardio: byId('np-cardio'),
    npRenal: byId('np-renal'),
    npMetab: byId('np-metab'),
    modalRel: byId('modal-rel'),
    modalExp: byId('modal-exp'),
    runVal: byId('run-val'),
    dlSignals: byId('dl-signals'),
    dlEvidence: byId('dl-evidence'),
    valLog: byId('val-log'),
  };
}

function bootstrap() {
  const dom = collectDomReferences();

  // 1. Infrastructure Layer
  const repository = new InMemorySignalRepository(window.HEALTHSIGNAL_DB || {});
  const themeStorage = new LocalStorageThemeAdapter();
  const fileExporter = new BrowserFileExporter();

  // 2. Domain Layer
  const filterService = new SignalFilterService();
  const riskScoringService = new RiskScoringService();
  const validatorService = new RisaValidatorService();
  const simulationService = new SimulationService(riskScoringService);

  // 3. Application Layer
  const themeService = new ThemeService(themeStorage, 'light');
  const store = new DashboardStore({
    activeTab: 'expediente',
    theme: themeService.getTheme(),
  });

  const triageUseCase = new ClinicalTriageUseCase({ repository, filterService, store });
  const patientIntakeUseCase = new PatientIntakeUseCase({ repository, riskScoringService, store });
  const simulationUseCase = new TherapeuticSimulationUseCase({ repository, simulationService, store });
  const submissionValidationUseCase = new SubmissionValidationUseCase({
    repository,
    validatorService,
    fileExporter,
  });

  store.setState({ selectedPatientId: triageUseCase.getInitialPatientId('PAT-0004') }, 'init');

  // 4. Presentation Layer
  const caseSummaryView = new CaseSummaryView(dom);
  const variablesView = new VariablesView({ listEl: dom.vitalsList, countEl: dom.vitalsCount });
  const tripleCrossView = new TripleCrossView(dom.dossierRows);
  const chartsView = new ChartsView(themeService);
  const evidenceView = new EvidenceView({ countEl: dom.evCount, pidEl: dom.evPid, tbodyEl: dom.evTbody });
  const simulatorView = new SimulatorView({ elements: dom, simulationUseCase });

  const modalController = new ModalController({
    elements: dom,
    patientIntakeUseCase,
    submissionValidationUseCase,
    callbacks: {
      onPatientCreated: (signal) => {
        activateView('expediente');
        simulatorView.log(
          `Nuevo paciente ${signal.patient_id} ingresado (${signal.priority_level}, score ${formatScore(signal.risk_score)}).`,
          'SYS'
        );
      },
    },
  });

  const headerView = new HeaderView({
    elements: dom,
    themeService,
    callbacks: {
      onHospitalChange: (selectedHospital) => triageUseCase.updateFilters({ selectedHospital }),
      onSpecialtyChange: (selectedSpecialty) => triageUseCase.updateFilters({ selectedSpecialty }),
      onThemeToggle: () => store.setState({ theme: themeService.toggle() }, 'theme'),
      onOpenNewPatient: () => {
        setQueueDrawerOpen(false);
        modalController.open('newPatient');
      },
      onOpenReliability: () => modalController.open('reliability'),
      onOpenValidator: () => modalController.open('validator'),
      onOpenConsoleTab: () => activateView('consola'),
    },
  });

  // Mobile Triage Queue Drawer Controller
  function setQueueDrawerOpen(open) {
    dom.queueDrawer?.classList.toggle('is-drawer-open', open);
    if (dom.queueDrawerBackdrop) dom.queueDrawerBackdrop.hidden = !open;
  }

  dom.btnMobileQueue?.addEventListener('click', () => setQueueDrawerOpen(true));
  dom.btnCloseQueue?.addEventListener('click', () => setQueueDrawerOpen(false));
  dom.queueDrawerBackdrop?.addEventListener('click', () => setQueueDrawerOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setQueueDrawerOpen(false);
  });

  const queueView = new QueueView({
    elements: dom,
    callbacks: {
      onSelectPatient: (patientId) => {
        triageUseCase.selectPatient(patientId);
        setQueueDrawerOpen(false);
      },
      onPriorityChange: (selectedPriority) => triageUseCase.updateFilters({ selectedPriority }),
      onSearchChange: (searchQuery) => triageUseCase.updateFilters({ searchQuery }),
      onSortChange: (sortBy) => triageUseCase.setSort(sortBy),
      onPageChange: (page) => triageUseCase.setPage(page),
      onStepPatient: (delta) => triageUseCase.stepPatient(delta),
    },
  });

  function activateView(viewName) {
    dom.railButtons.forEach((btn) => btn.classList.toggle('is-active', btn.dataset.view === viewName));
    dom.viewPanes.forEach((pane) => pane.classList.toggle('is-active', pane.id === `view-${viewName}`));
    dom.workspace?.classList.toggle('is-wide-center', viewName !== 'expediente');
    store.setState({ activeTab: viewName }, 'tab');
  }

  dom.railButtons.forEach((btn) => btn.addEventListener('click', () => activateView(btn.dataset.view)));
  dom.linkCharts?.addEventListener('click', () => activateView('graficos'));
  dom.linkEvidence?.addEventListener('click', () => activateView('evidencia'));
  dom.linkSim?.addEventListener('click', () => activateView('consola'));

  function renderQueue(state) {
    const { paged, highPriorityCount } = triageUseCase.getFilteredQueue(state);
    queueView.render(paged, state.selectedPatientId);
    headerView.updateQueueMetrics({ highPriorityCount });
  }

  function renderActiveCase(state) {
    queueView.updateSelection(state.selectedPatientId);
    const patientCase = triageUseCase.getPatientCase(state.selectedPatientId);
    if (!patientCase) return;

    const { signal, timeSeries } = patientCase;
    caseSummaryView.render(signal, state.simulatedRisk);
    variablesView.render(signal);
    tripleCrossView.render(signal);
    evidenceView.render(signal);
    simulatorView.syncPatient(signal);

    if (state.activeTab === 'graficos') {
      chartsView.render(timeSeries);
    }

    simulatorView.log(
      `Paciente ${signal.patient_id} cargado · ${signal.hospital_name || 'Centro RISA'} · Score ${formatScore(signal.risk_score)}`,
      'SYS'
    );
  }

  store.subscribe((state, _prev, reason) => {
    if (reason === 'filter' || reason === 'patient-created' || reason === 'page' || reason === 'step-page') {
      renderQueue(state);
    }
    if (reason === 'selection' || reason === 'patient-created' || reason === 'step-page') {
      renderActiveCase(state);
    }
    if (reason === 'simulation') {
      const patientCase = triageUseCase.getPatientCase(state.selectedPatientId);
      if (patientCase) caseSummaryView.renderScoreOnly(patientCase.signal, state.simulatedRisk);
    }
    if ((reason === 'tab' || reason === 'theme') && state.activeTab === 'graficos') {
      const patientCase = triageUseCase.getPatientCase(state.selectedPatientId);
      if (patientCase) requestAnimationFrame(() => chartsView.render(patientCase.timeSeries));
    }
  });

  // 5. Boot
  const snapshot = triageUseCase.getSnapshot();
  headerView.init(snapshot);
  queueView.init();
  simulatorView.init();
  modalController.init(snapshot.facilities);

  const state = store.getState();
  renderQueue(state);
  renderActiveCase(state);
  simulatorView.log(`Monolito Modular RISA 2.5 listo · ${snapshot.totalSignals} pacientes cargados.`, 'SYS');
}

document.addEventListener('DOMContentLoaded', bootstrap);
