export type AppLanguage = 'vi' | 'en';

export const LANG_STORAGE_KEY = 'pt-lang';

export interface BrowserNavigatorLike {
  language?: string | null;
  languages?: ReadonlyArray<string> | null;
}

export interface LanguageStorageLike {
  getItem: (key: string) => string | null;
  setItem?: (key: string, value: string) => void;
}

/**
 * Reads an explicitly saved user language preference from storage.
 * Returns null if the user has never manually chosen VI/EN (or storage fails).
 */
export function readSavedLanguage(storage?: LanguageStorageLike | null): AppLanguage | null {
  if (!storage) return null;
  try {
    const saved = storage.getItem(LANG_STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors (private mode / restricted WebView)
  }
  return null;
}

/**
 * Persists an explicit manual user choice so future visits skip auto-detection.
 */
export function saveManualLanguage(
  lang: AppLanguage,
  storage?: LanguageStorageLike | null,
): void {
  if (!storage?.setItem) return;
  try {
    storage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
}

/**
 * Detects language strictly from the browser/OS primary language:
 * - Primary tag starting with "vi" (e.g., "vi", "vi-VN") -> 'vi'
 * - Any other non-empty primary language (e.g., "en-US", "fr", "ja") -> 'en'
 * - Missing/unavailable navigator -> fallback 'vi'
 */
export function detectPrimaryBrowserLanguage(
  nav?: BrowserNavigatorLike | null,
): AppLanguage {
  if (!nav) return 'vi';

  const firstFromList =
    Array.isArray(nav.languages) && nav.languages.length > 0
      ? nav.languages.find((entry) => typeof entry === 'string' && entry.trim().length > 0)
      : undefined;

  const primary = (firstFromList ?? (typeof nav.language === 'string' ? nav.language : '')).trim();
  if (!primary) return 'vi';

  const normalized = primary.toLowerCase();
  if (normalized === 'vi' || normalized.startsWith('vi-') || normalized.startsWith('vi_')) {
    return 'vi';
  }
  return 'en';
}

/**
 * Resolves the initial UI language without mutating storage:
 * 1. Explicit manual choice in storage always wins (never auto-detects again).
 * 2. Otherwise silently auto-detects from primary browser language.
 */
export function resolveInitialLanguage(
  storage?: LanguageStorageLike | null,
  nav?: BrowserNavigatorLike | null,
): { lang: AppLanguage; isManual: boolean } {
  const saved = readSavedLanguage(storage);
  if (saved) {
    return { lang: saved, isManual: true };
  }
  return {
    lang: detectPrimaryBrowserLanguage(nav),
    isManual: false,
  };
}
