/**
 * Infrastructure Adapter: LocalStorageThemeAdapter.
 * Isolates browser localStorage access from presentation/domain logic.
 */

export class LocalStorageThemeAdapter {
  constructor(storageKey = 'risa_dashboard_theme') {
    this._key = storageKey;
  }

  read() {
    try {
      return window.localStorage.getItem(this._key);
    } catch {
      return null;
    }
  }

  write(theme) {
    try {
      window.localStorage.setItem(this._key, theme);
    } catch {
      // Storage unavailable (private mode or blocked)
    }
  }
}
