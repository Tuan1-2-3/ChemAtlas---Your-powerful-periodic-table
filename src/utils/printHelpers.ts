import { formatConfigParts, parseEmphasisTokens } from './chemistry';

export type PrintLayoutMode = 'standard' | 'detailed' | 'handbook';
export type PrintInkMode = 'color' | 'bw';

export interface PrintPreferences {
  layout: PrintLayoutMode;
  ink: PrintInkMode;
}

export const PRINT_STORAGE_KEY = 'pt-print-prefs-v1';

export const DEFAULT_PRINT_PREFS: PrintPreferences = {
  layout: 'standard',
  ink: 'color',
};

// 5 master table pages: 24 + 24 + 24 + 24 + 22 = 118 elements
export const MASTER_PAGE_CHUNKS: ReadonlyArray<[number, number]> = [
  [0, 24],
  [24, 48],
  [48, 72],
  [72, 96],
  [96, 118],
];

export function getPrintGridCol(col: number): number {
  return col + 1;
}

export function getPrintGridRow(row: number): number {
  return row <= 7 ? row + 1 : row + 2;
}

export function localizePredictedText(text: string, lang: 'vi' | 'en'): string {
  if (lang === 'vi') return text;
  return text.replace(/\(dự đoán\b/gi, '(predicted');
}

export function getPrintEmphasisTokens(text: string, lang: 'vi' | 'en' = 'vi') {
  return parseEmphasisTokens(localizePredictedText(text, lang));
}

export function getPrintConfigParts(config: string, compact: boolean) {
  return formatConfigParts(config, compact);
}

export function loadPrintPreferences(): PrintPreferences {
  try {
    if (typeof window === 'undefined') return DEFAULT_PRINT_PREFS;
    const raw = window.localStorage.getItem(PRINT_STORAGE_KEY);
    if (!raw) return DEFAULT_PRINT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PrintPreferences>;
    const layout: PrintLayoutMode =
      parsed.layout === 'standard' || parsed.layout === 'detailed' || parsed.layout === 'handbook'
        ? parsed.layout
        : DEFAULT_PRINT_PREFS.layout;
    const ink: PrintInkMode =
      parsed.ink === 'color' || parsed.ink === 'bw'
        ? parsed.ink
        : DEFAULT_PRINT_PREFS.ink;
    return { layout, ink };
  } catch {
    return DEFAULT_PRINT_PREFS;
  }
}

export function savePrintPreferences(prefs: PrintPreferences): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(PRINT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
