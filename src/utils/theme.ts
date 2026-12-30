import { MATERIAL_PALETTES, type PaletteMeta } from '../data/palettes';
import type {
  ElectronBlock,
  ElementCategory,
  ElementOrigin,
  ElementState,
  PaletteId,
} from '../types/chemistry';
import { getElectronegativityRatio } from './chemistry';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
  radius: number;
}

export interface ThemeTransitionTrigger {
  clientX?: number;
  clientY?: number;
  rect?: { left: number; top: number; width: number; height: number } | null;
}

export const THEME_TRANSITION_DURATION_MS = 250;
export const THEME_TRANSITION_EASING = 'cubic-bezier(0.25, 0.46, 0.45, 0.94)';

/**
 * Resolves the circular reveal center (x, y) and max corner radius covering the viewport.
 * Falls back from pointer coordinates to trigger element center (for keyboard activation)
 * and finally to viewport center.
 */
export function resolveThemeTransitionOrigin(
  trigger: ThemeTransitionTrigger | undefined,
  viewportWidth: number,
  viewportHeight: number,
): ThemeTransitionOrigin {
  const safeW = Math.max(1, Number.isFinite(viewportWidth) ? viewportWidth : 0);
  const safeH = Math.max(1, Number.isFinite(viewportHeight) ? viewportHeight : 0);

  let x = safeW * 0.5;
  let y = safeH * 0.5;

  const hasPointerCoords =
    typeof trigger?.clientX === 'number' &&
    typeof trigger?.clientY === 'number' &&
    Number.isFinite(trigger.clientX) &&
    Number.isFinite(trigger.clientY) &&
    !(trigger.clientX === 0 && trigger.clientY === 0 && Boolean(trigger.rect));

  if (hasPointerCoords) {
    x = Math.min(safeW, Math.max(0, trigger!.clientX!));
    y = Math.min(safeH, Math.max(0, trigger!.clientY!));
  } else if (trigger?.rect) {
    const { left, top, width, height } = trigger.rect;
    if (
      Number.isFinite(left) &&
      Number.isFinite(top) &&
      Number.isFinite(width) &&
      Number.isFinite(height)
    ) {
      x = Math.min(safeW, Math.max(0, left + width * 0.5));
      y = Math.min(safeH, Math.max(0, top + height * 0.5));
    }
  }

  const radius = Math.ceil(
    Math.hypot(Math.max(x, safeW - x), Math.max(y, safeH - y)),
  );

  return { x, y, radius };
}

export function extractThemeTransitionTrigger(
  ev?: {
    clientX?: number;
    clientY?: number;
    currentTarget?: { getBoundingClientRect?: () => DOMRect } | null;
  } | null,
): ThemeTransitionTrigger | undefined {
  if (!ev) return undefined;
  const rect = ev.currentTarget?.getBoundingClientRect?.() ?? null;
  return {
    clientX: ev.clientX,
    clientY: ev.clientY,
    rect: rect
      ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
      : null,
  };
}

export function shouldUseCircularThemeTransition(options: {
  hasStartViewTransition: boolean;
  prefersReducedMotion: boolean;
  visualChange: boolean;
}): boolean {
  return (
    options.visualChange &&
    options.hasStartViewTransition &&
    !options.prefersReducedMotion
  );
}

/**
 * Returns the CSS `color-scheme` value that keeps Light mode immune to
 * mobile browser Auto-Dark / Force-Dark inversion (`only light`), while
 * declaring native `dark` support when Dark mode is active.
 */
export function resolveColorSchemeValue(isDark: boolean): 'dark' | 'only light' {
  return isDark ? 'dark' : 'only light';
}

export function resolveThemeColorMeta(
  palette: PaletteId,
  isDark: boolean,
  dynamicMeta?: PaletteMeta | null,
): string {
  if (palette === 'dynamic' && dynamicMeta) {
    return isDark ? dynamicMeta.canvasDark : dynamicMeta.swatchLight;
  }
  const paletteMeta = MATERIAL_PALETTES.find((p) => p.id === palette) ?? MATERIAL_PALETTES[0];
  return isDark ? paletteMeta.canvasDark : paletteMeta.swatchLight;
}

// Harmonious Material You × Liquid Glass category tones (Light & Dark calibrated)
export const CATEGORY_STYLES: Record<
  ElementCategory,
  { tile: string; swatch: string; accent: string; softBg: string }
> = {
  am: {
    tile: 'bg-rose-100/85 hover:bg-rose-200/90 border-rose-300/80 text-rose-950 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 dark:border-rose-400/35 dark:text-rose-100',
    swatch: 'bg-rose-300 dark:bg-rose-400',
    accent: '#e11d48',
    softBg: 'bg-rose-50/90 dark:bg-rose-950/45',
  },
  ae: {
    tile: 'bg-orange-100/85 hover:bg-orange-200/90 border-orange-300/80 text-orange-950 dark:bg-orange-500/20 dark:hover:bg-orange-500/30 dark:border-orange-400/35 dark:text-orange-100',
    swatch: 'bg-orange-300 dark:bg-orange-400',
    accent: '#ea580c',
    softBg: 'bg-orange-50/90 dark:bg-orange-950/45',
  },
  tm: {
    tile: 'bg-amber-100/85 hover:bg-amber-200/90 border-amber-300/80 text-amber-950 dark:bg-amber-400/18 dark:hover:bg-amber-400/28 dark:border-amber-300/35 dark:text-amber-100',
    swatch: 'bg-amber-300 dark:bg-amber-400',
    accent: '#d97706',
    softBg: 'bg-amber-50/90 dark:bg-amber-950/45',
  },
  pt: {
    tile: 'bg-emerald-100/85 hover:bg-emerald-200/90 border-emerald-300/80 text-emerald-950 dark:bg-emerald-500/20 dark:hover:bg-emerald-500/30 dark:border-emerald-400/35 dark:text-emerald-100',
    swatch: 'bg-emerald-300 dark:bg-emerald-400',
    accent: '#059669',
    softBg: 'bg-emerald-50/90 dark:bg-emerald-950/45',
  },
  md: {
    tile: 'bg-teal-100/85 hover:bg-teal-200/90 border-teal-300/80 text-teal-950 dark:bg-teal-500/20 dark:hover:bg-teal-500/30 dark:border-teal-400/35 dark:text-teal-100',
    swatch: 'bg-teal-300 dark:bg-teal-400',
    accent: '#0d9488',
    softBg: 'bg-teal-50/90 dark:bg-teal-950/45',
  },
  nm: {
    tile: 'bg-sky-100/85 hover:bg-sky-200/90 border-sky-300/80 text-sky-950 dark:bg-sky-500/22 dark:hover:bg-sky-500/32 dark:border-sky-400/35 dark:text-sky-100',
    swatch: 'bg-sky-300 dark:bg-sky-400',
    accent: '#0284c7',
    softBg: 'bg-sky-50/90 dark:bg-sky-950/45',
  },
  ha: {
    tile: 'bg-indigo-100/85 hover:bg-indigo-200/90 border-indigo-300/80 text-indigo-950 dark:bg-indigo-500/22 dark:hover:bg-indigo-500/32 dark:border-indigo-400/35 dark:text-indigo-100',
    swatch: 'bg-indigo-300 dark:bg-indigo-400',
    accent: '#4f46e5',
    softBg: 'bg-indigo-50/90 dark:bg-indigo-950/45',
  },
  ng: {
    tile: 'bg-violet-100/85 hover:bg-violet-200/90 border-violet-300/80 text-violet-950 dark:bg-violet-500/22 dark:hover:bg-violet-500/32 dark:border-violet-400/35 dark:text-violet-100',
    swatch: 'bg-violet-300 dark:bg-violet-400',
    accent: '#7c3aed',
    softBg: 'bg-violet-50/90 dark:bg-violet-950/45',
  },
  la: {
    tile: 'bg-pink-100/85 hover:bg-pink-200/90 border-pink-300/80 text-pink-950 dark:bg-pink-500/20 dark:hover:bg-pink-500/30 dark:border-pink-400/35 dark:text-pink-100',
    swatch: 'bg-pink-300 dark:bg-pink-400',
    accent: '#db2777',
    softBg: 'bg-pink-50/90 dark:bg-pink-950/45',
  },
  ac: {
    tile: 'bg-fuchsia-100/85 hover:bg-fuchsia-200/90 border-fuchsia-300/80 text-fuchsia-950 dark:bg-fuchsia-500/20 dark:hover:bg-fuchsia-500/30 dark:border-fuchsia-400/35 dark:text-fuchsia-100',
    swatch: 'bg-fuchsia-300 dark:bg-fuchsia-400',
    accent: '#c026d3',
    softBg: 'bg-fuchsia-50/90 dark:bg-fuchsia-950/45',
  },
};

export const BLOCK_STYLES: Record<ElectronBlock, string> = {
  s: 'bg-rose-100/90 border-rose-300/90 text-rose-950 dark:bg-rose-500/24 dark:border-rose-400/40 dark:text-rose-100',
  p: 'bg-sky-100/90 border-sky-300/90 text-sky-950 dark:bg-sky-500/24 dark:border-sky-400/40 dark:text-sky-100',
  d: 'bg-amber-100/90 border-amber-300/90 text-amber-950 dark:bg-amber-400/22 dark:border-amber-300/40 dark:text-amber-100',
  f: 'bg-fuchsia-100/90 border-fuchsia-300/90 text-fuchsia-950 dark:bg-fuchsia-500/24 dark:border-fuchsia-400/40 dark:text-fuchsia-100',
};

export const STATE_TILE_STYLES: Record<ElementState, string> = {
  r: 'bg-slate-100/95 border-slate-300/90 text-slate-900 dark:bg-slate-700/55 dark:border-slate-500/50 dark:text-slate-100',
  l: 'bg-blue-100/95 border-blue-400/90 text-blue-950 dark:bg-blue-500/28 dark:border-blue-400/55 dark:text-blue-100',
  k: 'bg-rose-100/95 border-rose-300/90 text-rose-950 dark:bg-rose-500/25 dark:border-rose-400/50 dark:text-rose-100',
  '?': 'bg-slate-100/50 border-dashed border-slate-300 text-slate-500 dark:bg-slate-800/40 dark:border-slate-600 dark:text-slate-400',
};

export const STATE_TEXT_COLORS: Record<ElementState, string> = {
  r: 'text-slate-900 dark:text-slate-100',
  l: 'text-blue-700 dark:text-blue-300',
  k: 'text-rose-700 dark:text-rose-300',
  '?': 'text-slate-500 dark:text-slate-400',
};

export const ORIGIN_TILE_STYLES: Record<ElementOrigin, string> = {
  tn: 'bg-emerald-100/90 border-emerald-300/85 text-emerald-950 dark:bg-emerald-500/22 dark:border-emerald-400/40 dark:text-emerald-100',
  pr: 'bg-amber-100/90 border-amber-300/85 text-amber-950 dark:bg-amber-400/20 dark:border-amber-300/40 dark:text-amber-100',
  nt: 'bg-violet-100/90 border-violet-300/85 text-violet-950 dark:bg-violet-500/22 dark:border-violet-400/40 dark:text-violet-100',
};

// Returns inline HSL background/border strictly for continuous Pauling electronegativity heatmap
export function getEnHeatStyle(
  enNum: number | null,
  isDark: boolean,
): { backgroundColor: string; borderColor: string } | undefined {
  const ratio = getElectronegativityRatio(enNum);
  if (ratio === null) return undefined;
  // Cool sky-teal (205°) → warm amber (38°) → deep coral-rose (352°)
  const hue = 205 - ratio * 195;
  const normalizedHue = hue < 0 ? hue + 360 : hue;
  if (isDark) {
    return {
      backgroundColor: `hsla(${normalizedHue.toFixed(0)}, 72%, 38%, 0.42)`,
      borderColor: `hsla(${normalizedHue.toFixed(0)}, 78%, 62%, 0.50)`,
    };
  }
  return {
    backgroundColor: `hsla(${normalizedHue.toFixed(0)}, 82%, 86%, 0.92)`,
    borderColor: `hsla(${normalizedHue.toFixed(0)}, 64%, 62%, 0.72)`,
  };
}
