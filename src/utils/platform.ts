export interface PlatformWindowLike {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
  location?: {
    protocol?: string;
    hostname?: string;
  };
  AndroidPrint?: {
    print?: () => void;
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
  if (/^https?:\/\/[^/\s]+/i.test(trimmed)) {
    return trimmed;
  }
  return '';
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
  return normalizeApiBaseUrl(apiBaseUrl).length > 0;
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
