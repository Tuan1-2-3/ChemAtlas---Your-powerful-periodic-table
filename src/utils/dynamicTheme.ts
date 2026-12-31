import { DYNAMIC_PALETTE_META, type PaletteMeta } from '../data/palettes';

export interface NativeMaterialYouPayload {
  a1_100?: string;
  a1_200?: string;
  a1_500?: string;
  a1_600: string;
  a1_700?: string;
  a1_900?: string;
  a2_100?: string;
  a2_200?: string;
  a2_500?: string;
  a2_700?: string;
  a3_200?: string;
  a3_400?: string;
  a3_600?: string;
  n1_10?: string;
  n1_50?: string;
  n1_100?: string;
  n1_200?: string;
  n1_800?: string;
  n1_900?: string;
  n1_1000?: string;
  n2_50?: string;
  n2_100?: string;
  n2_200?: string;
  n2_700?: string;
  n2_800?: string;
  n2_900?: string;
}

export const DYNAMIC_CSS_TOKEN_KEYS = [
  '--bg-canvas',
  '--bg-mesh-1',
  '--bg-mesh-2',
  '--bg-mesh-3',
  '--surface-glass',
  '--surface-glass-strong',
  '--surface-tonal',
  '--surface-stage',
  '--surface-stage-muted',
  '--stage-3d-inner',
  '--stage-3d-outer',
  '--stage-3d-bond',
  '--accent-primary',
  '--accent-primary-hover',
  '--accent-text',
  '--accent-tonal',
  '--accent-tonal-strong',
  '--accent-border',
  '--accent-ring',
  '--accent-on-primary',
] as const;

export type DynamicCssTokenKey = (typeof DYNAMIC_CSS_TOKEN_KEYS)[number];
export type DynamicCssTokenMap = Record<DynamicCssTokenKey, string>;

export interface DynamicThemeBundle {
  lightTokens: DynamicCssTokenMap;
  darkTokens: DynamicCssTokenMap;
  meta: PaletteMeta;
  canvasLight: string;
  canvasDark: string;
}

const HEX_COLOR_RE = /^#?([0-9a-f]{6})$/i;

export function normalizeHex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const match = HEX_COLOR_RE.exec(raw.trim());
  return match ? `#${match[1].toLowerCase()}` : null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.slice(1);
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const w = Math.max(0, Math.min(1, weightB));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * w,
    a.g + (b.g - a.g) * w,
    a.b + (b.b - a.b) * w,
  );
}

function toRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const roundedAlpha = Number(alpha.toFixed(2));
  return `rgba(${r}, ${g}, ${b}, ${roundedAlpha})`;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linear = [r, g, b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickAccessibleOnPrimary(bgHex: string): '#ffffff' | '#0b1220' {
  return contrastRatio(bgHex, '#ffffff') >= contrastRatio(bgHex, '#0b1220')
    ? '#ffffff'
    : '#0b1220';
}

function ensureAccessibleAccent(
  baseHex: string,
  targetSurfaceHex: string,
  fallbackHex: string,
  minContrast = 4.5,
): string {
  if (contrastRatio(baseHex, targetSurfaceHex) >= minContrast) {
    return baseHex;
  }
  for (let step = 1; step <= 10; step += 1) {
    const candidate = mixHex(baseHex, fallbackHex, step / 10);
    if (contrastRatio(candidate, targetSurfaceHex) >= minContrast) {
      return candidate;
    }
  }
  return fallbackHex;
}

export function parseNativeMaterialYouPayload(rawJson?: string | null): NativeMaterialYouPayload | null {
  if (typeof rawJson !== 'string' || !rawJson.trim()) return null;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return null;

    const a1_600 = normalizeHex(parsed.a1_600) ?? normalizeHex(parsed.a1_500);
    if (!a1_600) return null;

    return {
      a1_100: normalizeHex(parsed.a1_100) ?? mixHex(a1_600, '#ffffff', 0.72),
      a1_200: normalizeHex(parsed.a1_200) ?? mixHex(a1_600, '#ffffff', 0.48),
      a1_500: normalizeHex(parsed.a1_500) ?? a1_600,
      a1_600,
      a1_700: normalizeHex(parsed.a1_700) ?? mixHex(a1_600, '#0f172a', 0.22),
      a1_900: normalizeHex(parsed.a1_900) ?? mixHex(a1_600, '#090d16', 0.62),
      a2_100: normalizeHex(parsed.a2_100) ?? mixHex(a1_600, '#ffffff', 0.78),
      a2_200: normalizeHex(parsed.a2_200) ?? mixHex(a1_600, '#ffffff', 0.56),
      a2_500: normalizeHex(parsed.a2_500) ?? a1_600,
      a2_700: normalizeHex(parsed.a2_700) ?? mixHex(a1_600, '#0f172a', 0.34),
      a3_200: normalizeHex(parsed.a3_200) ?? normalizeHex(parsed.a2_200) ?? mixHex(a1_600, '#ffffff', 0.54),
      a3_400: normalizeHex(parsed.a3_400) ?? normalizeHex(parsed.a2_500) ?? a1_600,
      a3_600: normalizeHex(parsed.a3_600) ?? a1_600,
      n1_10: normalizeHex(parsed.n1_10) ?? '#fbfcfe',
      n1_50: normalizeHex(parsed.n1_50) ?? '#f3f5f8',
      n1_100: normalizeHex(parsed.n1_100) ?? '#e6eaf0',
      n1_200: normalizeHex(parsed.n1_200) ?? '#d3d9e2',
      n1_800: normalizeHex(parsed.n1_800) ?? '#262b33',
      n1_900: normalizeHex(parsed.n1_900) ?? '#141820',
      n1_1000: normalizeHex(parsed.n1_1000) ?? '#0a0d12',
      n2_50: normalizeHex(parsed.n2_50) ?? '#f0f3f7',
      n2_100: normalizeHex(parsed.n2_100) ?? '#e3e8ef',
      n2_200: normalizeHex(parsed.n2_200) ?? '#cfd6e0',
      n2_700: normalizeHex(parsed.n2_700) ?? '#444c58',
      n2_800: normalizeHex(parsed.n2_800) ?? '#2b313c',
      n2_900: normalizeHex(parsed.n2_900) ?? '#181c24',
    };
  } catch {
    return null;
  }
}

export function deriveDynamicThemeBundle(payload: NativeMaterialYouPayload): DynamicThemeBundle {
  const a1_100 = payload.a1_100 ?? '#dbeafe';
  const a1_200 = payload.a1_200 ?? '#93c5fd';
  const a1_500 = payload.a1_500 ?? payload.a1_600;
  const a1_600 = payload.a1_600;
  const a1_700 = payload.a1_700 ?? mixHex(a1_600, '#0f172a', 0.22);
  const a1_900 = payload.a1_900 ?? mixHex(a1_600, '#090d16', 0.62);
  const a2_100 = payload.a2_100 ?? mixHex(a1_100, '#f8fafc', 0.35);
  const a2_200 = payload.a2_200 ?? mixHex(a1_200, '#e2e8f0', 0.35);
  const a2_500 = payload.a2_500 ?? a1_500;
  const a2_700 = payload.a2_700 ?? a1_700;
  const a3_200 = payload.a3_200 ?? a2_200;
  const a3_400 = payload.a3_400 ?? a2_500;
  const n1_10 = payload.n1_10 ?? '#fbfcfe';
  const n1_50 = payload.n1_50 ?? '#f3f5f8';
  const n1_100 = payload.n1_100 ?? '#e6eaf0';
  const n1_900 = payload.n1_900 ?? '#141820';
  const n1_1000 = payload.n1_1000 ?? '#0a0d12';
  const n2_50 = payload.n2_50 ?? n1_50;
  const n2_100 = payload.n2_100 ?? n1_100;
  const n2_700 = payload.n2_700 ?? '#475569';
  const n2_800 = payload.n2_800 ?? '#27303d';
  const n2_900 = payload.n2_900 ?? '#171c26';

  // Light Mode: crisp atmospheric canvas, subtle tinted glass & high-contrast accent
  const canvasLight = mixHex(mixHex(n1_50, n2_50, 0.4), a2_100, 0.32);
  const surfaceStageLight = mixHex('#ffffff', n1_10, 0.35);
  const surfaceStageMutedLight = mixHex(canvasLight, a1_100, 0.25);
  const stage3dOuterLight = mixHex(n1_100, a2_100, 0.32);

  const lightPrimary = ensureAccessibleAccent(a1_600, '#ffffff', mixHex(a1_900, '#0f172a', 0.4), 4.5);
  const lightPrimaryHover = mixHex(lightPrimary, a1_900, 0.28);
  const lightAccentText = ensureAccessibleAccent(a1_700, surfaceStageLight, mixHex(a1_900, '#0f172a', 0.5), 4.6);

  const lightTokens: DynamicCssTokenMap = {
    '--bg-canvas': canvasLight,
    '--bg-mesh-1': toRgba(a1_500, 0.21),
    '--bg-mesh-2': toRgba(a2_500, 0.16),
    '--bg-mesh-3': toRgba(a3_400, 0.13),
    '--surface-glass': toRgba(mixHex('#ffffff', n1_10, 0.65), 0.72),
    '--surface-glass-strong': toRgba(mixHex('#ffffff', n1_10, 0.35), 0.98),
    '--surface-tonal': toRgba(mixHex(n2_100, a2_100, 0.34), 0.74),
    '--surface-stage': surfaceStageLight,
    '--surface-stage-muted': surfaceStageMutedLight,
    '--stage-3d-inner': '#ffffff',
    '--stage-3d-outer': stage3dOuterLight,
    '--stage-3d-bond': mixHex(n2_700, '#64748b', 0.45),
    '--accent-primary': lightPrimary,
    '--accent-primary-hover': lightPrimaryHover,
    '--accent-text': lightAccentText,
    '--accent-tonal': toRgba(lightPrimary, 0.10),
    '--accent-tonal-strong': toRgba(lightPrimary, 0.16),
    '--accent-border': toRgba(lightPrimary, 0.32),
    '--accent-ring': toRgba(lightPrimary, 0.42),
    '--accent-on-primary': pickAccessibleOnPrimary(lightPrimary),
  };

  // Dark Mode: deep OLED-friendly Monet canvas, harmonious translucent surfaces & luminous accent
  const darkBase = mixHex(n1_1000, n1_900, 0.45);
  const canvasDark = mixHex(darkBase, mixHex(n2_900, a2_700, 0.30), 0.35);
  const darkGlassBase = mixHex(n1_900, mixHex(n2_800, a2_700, 0.25), 0.42);
  const darkTonalBase = mixHex(n2_800, a2_700, 0.26);
  const surfaceStageDark = mixHex(n1_900, darkTonalBase, 0.35);
  const surfaceStageMutedDark = mixHex(darkTonalBase, a1_700, 0.20);
  const stage3dInnerDark = mixHex(darkTonalBase, a2_700, 0.24);

  const darkPrimary = ensureAccessibleAccent(a1_200, darkGlassBase, mixHex(a1_100, '#f8fafc', 0.45), 4.6);
  const darkPrimaryHover = mixHex(darkPrimary, a1_100, 0.42);
  const darkAccentText = ensureAccessibleAccent(mixHex(darkPrimary, a1_100, 0.35), canvasDark, '#f8fafc', 5.0);

  const darkTokens: DynamicCssTokenMap = {
    '--bg-canvas': canvasDark,
    '--bg-mesh-1': toRgba(a1_200, 0.17),
    '--bg-mesh-2': toRgba(a2_200, 0.14),
    '--bg-mesh-3': toRgba(a3_200, 0.10),
    '--surface-glass': toRgba(darkGlassBase, 0.65),
    '--surface-glass-strong': toRgba(mixHex(darkGlassBase, canvasDark, 0.22), 0.98),
    '--surface-tonal': toRgba(darkTonalBase, 0.66),
    '--surface-stage': surfaceStageDark,
    '--surface-stage-muted': surfaceStageMutedDark,
    '--stage-3d-inner': stage3dInnerDark,
    '--stage-3d-outer': canvasDark,
    '--stage-3d-bond': mixHex(a2_200, '#94a3b8', 0.55),
    '--accent-primary': darkPrimary,
    '--accent-primary-hover': darkPrimaryHover,
    '--accent-text': darkAccentText,
    '--accent-tonal': toRgba(darkPrimary, 0.16),
    '--accent-tonal-strong': toRgba(darkPrimary, 0.24),
    '--accent-border': toRgba(darkPrimary, 0.40),
    '--accent-ring': toRgba(darkPrimary, 0.50),
    '--accent-on-primary': pickAccessibleOnPrimary(darkPrimary),
  };

  return {
    lightTokens,
    darkTokens,
    canvasLight,
    canvasDark,
    meta: {
      ...DYNAMIC_PALETTE_META,
      swatchLight: lightPrimary,
      swatchSecondary: a2_200,
      swatchDark: darkPrimary,
      canvasLight,
      canvasDark,
    },
  };
}
