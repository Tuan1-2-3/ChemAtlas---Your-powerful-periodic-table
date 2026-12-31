import { DEFAULT_PALETTE_ID } from '../data/palettes';
import type { PaletteId } from '../types/chemistry';
import {
  deriveDynamicThemeBundle,
  parseNativeMaterialYouPayload,
  type DynamicThemeBundle,
} from './dynamicTheme';

export const DYNAMIC_PALETTE_CACHE_KEY = 'pt-dynamic-palette-cache';
export const DYNAMIC_TOKENS_CACHE_KEY = 'pt-dynamic-tokens-v1';
export const NATIVE_PALETTE_CHANGE_EVENT = 'chematlas:native-palette-change';
export const DEFAULT_NATIVE_API_BASE_URL = 'https://chematlas.ai.studio';

export interface MediaQueryListLike {
  matches: boolean;
  addEventListener?: (type: 'change', listener: (ev: MediaQueryListEvent) => void) => void;
  removeEventListener?: (type: 'change', listener: (ev: MediaQueryListEvent) => void) => void;
}

export interface PlatformWindowLike {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
  location?: {
    protocol?: string;
    hostname?: string;
  };
  localStorage?: {
    getItem?: (key: string) => string | null;
    setItem?: (key: string, value: string) => void;
    removeItem?: (key: string) => void;
  };
  matchMedia?: (query: string) => MediaQueryListLike;
  navigator?: {
    maxTouchPoints?: number;
  };
  AndroidPrint?: {
    print?: () => void;
  };
  AndroidSystemUI?: {
    setStatusBarStyle?: (isDark: boolean) => void;
    setWindowBackgroundColor?: (hexColor: string, isDark: boolean) => void;
    getSafeAreaTopDp?: () => number;
    getSafeAreaBottomDp?: () => number;
    isMaterialYouSupported?: () => boolean;
    getMaterialYouColorsJson?: () => string;
  };
  print?: () => void;
}

function getDefaultWindow(): PlatformWindowLike | null {
  if (typeof window === 'undefined') return null;
  return window as unknown as PlatformWindowLike;
}

export function isCapacitorNative(win: PlatformWindowLike | null | undefined = getDefaultWindow()): boolean {
  if (!win) return false;

  if (typeof win.Capacitor?.isNativePlatform === 'function') {
    return Boolean(win.Capacitor.isNativePlatform());
  }

  if (typeof win.Capacitor?.getPlatform === 'function') {
    const platform = win.Capacitor.getPlatform();
    if (platform && platform !== 'web') return true;
  }

  const protocol = win.location?.protocol?.toLowerCase();
  if (protocol === 'capacitor:' || protocol === 'file:') {
    return true;
  }

  return false;
}

export function shouldRegisterServiceWorker(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): boolean {
  return !isCapacitorNative(win);
}

export function normalizeApiBaseUrl(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

export function getEffectiveApiBaseUrl(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
  apiBaseUrl?: string | null,
): string {
  const configured = normalizeApiBaseUrl(apiBaseUrl);
  if (configured) return configured;
  return isCapacitorNative(win) ? DEFAULT_NATIVE_API_BASE_URL : '';
}

export function buildApiUrl(path: string, apiBaseUrl?: string | null): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const base = normalizeApiBaseUrl(apiBaseUrl);
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export function canUseAiQuizEndpoint(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
  apiBaseUrl?: string | null,
): boolean {
  if (!isCapacitorNative(win)) return true;
  return getEffectiveApiBaseUrl(win, apiBaseUrl).length > 0;
}

export function triggerPrint(win: PlatformWindowLike | null | undefined = getDefaultWindow()): void {
  if (!win) return;
  if (typeof win.AndroidPrint?.print === 'function') {
    win.AndroidPrint.print();
    return;
  }
  if (typeof win.print === 'function') {
    win.print();
  }
}

export function isTouchPrimaryDevice(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): boolean {
  if (!win) return false;
  if (isCapacitorNative(win)) return true;

  if (typeof win.matchMedia === 'function') {
    const noHover = Boolean(win.matchMedia('(hover: none)')?.matches);
    const coarsePointer = Boolean(win.matchMedia('(pointer: coarse)')?.matches);
    const fineHover =
      Boolean(win.matchMedia('(hover: hover)')?.matches) &&
      Boolean(win.matchMedia('(pointer: fine)')?.matches);

    if (noHover && coarsePointer) return true;
    if (fineHover) return false;
    if (noHover || coarsePointer) return true;
  }

  return false;
}

export function syncNativeStatusBarStyle(
  isDark: boolean,
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): boolean {
  if (!win || typeof win.AndroidSystemUI?.setStatusBarStyle !== 'function') {
    return false;
  }
  win.AndroidSystemUI.setStatusBarStyle(isDark);
  return true;
}

export function syncNativeWindowSurface(
  canvasHex: string,
  isDark: boolean,
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): boolean {
  if (!win || typeof win.AndroidSystemUI?.setWindowBackgroundColor !== 'function') {
    return false;
  }
  if (!/^#[0-9a-f]{6}$/i.test(canvasHex)) {
    return false;
  }
  win.AndroidSystemUI.setWindowBackgroundColor(canvasHex, isDark);
  return true;
}

export function getNativeSafeAreaInsets(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): { topDp: number; bottomDp: number } | null {
  if (!win || !win.AndroidSystemUI) return null;
  const rawTop = win.AndroidSystemUI.getSafeAreaTopDp?.();
  const rawBottom = win.AndroidSystemUI.getSafeAreaBottomDp?.();
  const topDp = typeof rawTop === 'number' && Number.isFinite(rawTop) && rawTop >= 0 ? Math.round(rawTop) : 0;
  const bottomDp =
    typeof rawBottom === 'number' && Number.isFinite(rawBottom) && rawBottom >= 0 ? Math.round(rawBottom) : 0;
  if (rawTop === undefined && rawBottom === undefined) return null;
  return { topDp, bottomDp };
}

export function getNativeDynamicThemeBundle(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): DynamicThemeBundle | null {
  if (!win?.AndroidSystemUI) return null;
  try {
    if (typeof win.AndroidSystemUI.isMaterialYouSupported !== 'function') {
      return null;
    }
    if (!win.AndroidSystemUI.isMaterialYouSupported()) {
      return null;
    }
    if (typeof win.AndroidSystemUI.getMaterialYouColorsJson !== 'function') {
      return null;
    }
    const rawJson = win.AndroidSystemUI.getMaterialYouColorsJson();
    const payload = parseNativeMaterialYouPayload(rawJson);
    if (!payload) return null;

    const bundle = deriveDynamicThemeBundle(payload);

    if (typeof rawJson === 'string' && rawJson.trim()) {
      try {
        win.localStorage?.setItem?.(DYNAMIC_PALETTE_CACHE_KEY, rawJson);
        win.localStorage?.setItem?.(
          DYNAMIC_TOKENS_CACHE_KEY,
          JSON.stringify({
            raw: rawJson,
            canvasLight: bundle.canvasLight,
            canvasDark: bundle.canvasDark,
            swatchLight: bundle.meta.swatchLight,
            lightTokens: bundle.lightTokens,
            darkTokens: bundle.darkTokens,
          }),
        );
      } catch {
        // Ignore storage errors
      }
    }

    return bundle;
  } catch {
    return null;
  }
}

export function isMaterialYouSupported(
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): boolean {
  return getNativeDynamicThemeBundle(win) !== null;
}

export function resolveEffectivePalette(
  palette: PaletteId,
  win: PlatformWindowLike | null | undefined = getDefaultWindow(),
): PaletteId {
  if (palette === 'dynamic' && !isMaterialYouSupported(win)) {
    return DEFAULT_PALETTE_ID;
  }
  return palette;
}
