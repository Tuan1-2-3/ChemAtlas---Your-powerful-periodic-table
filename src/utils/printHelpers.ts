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

// 285mm × 195mm in CSS pixels at 96dpi (1mm = 96 / 25.4 px)
export const SHEET_PX_WIDTH = 1077.17;
export const SHEET_PX_HEIGHT = 737.01;
export const MAX_PREVIEW_SCALE = 0.88;
export const MIN_PREVIEW_SCALE = 0.18;
export const SCALE_EPSILON = 0.004;

// 5 master table pages: 24 + 24 + 24 + 24 + 22 = 118 elements
export const MASTER_PAGE_CHUNKS: ReadonlyArray<[number, number]> = [
  [0, 24],
  [24, 48],
  [48, 72],
  [72, 96],
  [96, 118],
];

export function computePrintPreviewScale(params: {
  containerWidth: number;
  viewportWidth: number;
  viewportHeight: number;
  layout: PrintLayoutMode;
}): number {
  const { containerWidth, viewportWidth, viewportHeight, layout } = params;
  const availW = Math.max(200, containerWidth - 16);
  const isMobile = viewportWidth < 640;
  const chromeReserve = layout === 'handbook' ? 320 : 268;
  const maxFromHeight = isMobile
    ? MAX_PREVIEW_SCALE
    : Math.max(220, viewportHeight * 0.94 - chromeReserve) / SHEET_PX_HEIGHT;
  const raw = Math.min(MAX_PREVIEW_SCALE, availW / SHEET_PX_WIDTH, maxFromHeight);
  const clamped = Math.max(MIN_PREVIEW_SCALE, raw);
  return Math.round(clamped * 1000) / 1000;
}

export function estimateInitialPrintScale(params: {
  viewportWidth: number;
  viewportHeight: number;
  layout: PrintLayoutMode;
}): number {
  const { viewportWidth, viewportHeight, layout } = params;
  const isMobile = viewportWidth < 640;
  const outerPadX = isMobile ? 24 : 40; // .safe-modal-pad
  const bodyPadX = isMobile ? 32 : 48; // px-4 sm:px-6
  const cardWidth = Math.min(1040, Math.max(240, viewportWidth - outerPadX));
  const estHostWidth = Math.max(200, cardWidth - bodyPadX - 2);
  return computePrintPreviewScale({
    containerWidth: estHostWidth,
    viewportWidth,
    viewportHeight,
    layout,
  });
}

export function shouldUpdatePrintScale(prevScale: number, nextScale: number): boolean {
  return Math.abs(nextScale - prevScale) > SCALE_EPSILON;
}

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
