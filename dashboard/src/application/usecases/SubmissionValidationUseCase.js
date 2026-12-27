/**
 * Application Use Case: SubmissionValidationUseCase.
 * Runs official RISA V1.0 validation and delegates CSV download to the file exporter adapter.
 */

export class SubmissionValidationUseCase {
  constructor({ repository, validatorService, fileExporter }) {
    this._repository = repository;
    this._validatorService = validatorService;
    this._fileExporter = fileExporter;
  }

  validate() {
    return this._validatorService.validateAll(this._repository.getAll());
  }

  exportSignals() {
    const csv = this._validatorService.exportSignalsCSV(this._repository.getAll());
    this._fileExporter.download(csv, 'signals.csv');
  }

  exportEvidence() {
    const csv = this._validatorService.exportEvidenceCSV(this._repository.getAll());
    this._fileExporter.download(csv, 'evidence.csv');
  }
}
