import { isCapacitorNative, type PlatformWindowLike } from './platform';

export type DesktopOS = 'windows' | 'macos' | 'linux' | 'chromeos' | 'unknown';

export interface DesktopOSNavigatorLike {
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
  };
  platform?: string;
  userAgent?: string;
  maxTouchPoints?: number;
}

export interface DesktopOSWindowLike extends PlatformWindowLike {
  navigator?: DesktopOSNavigatorLike;
}

function getDefaultWindow(): DesktopOSWindowLike | null {
  if (typeof window === 'undefined') return null;
  return window as unknown as DesktopOSWindowLike;
}

/**
 * Detects the desktop operating system for web shortcut presentation.
 *
 * Priority order:
 * 1. User-Agent Client Hints (`navigator.userAgentData.platform`) — modern Chromium browsers
 * 2. Mobile / iPadOS touch exclusion (prevents iPadOS `MacIntel` from reporting as macOS)
 * 3. `navigator.platform` — Safari, Firefox, legacy browsers
 * 4. `navigator.userAgent` — fallback when `platform` is empty/generic
 *
 * Returns `'unknown'` when OS details are unavailable, spoofed/hidden, or on mobile/native apps.
 */
export function detectDesktopOS(
  win: DesktopOSWindowLike | null | undefined = getDefaultWindow(),
): DesktopOS {
  if (!win || isCapacitorNative(win)) return 'unknown';

  const nav = win.navigator;
  if (!nav) return 'unknown';

  // 1. Modern User-Agent Client Hints (Chrome, Edge, Brave, Opera, Arc)
  if (nav.userAgentData) {
    if (nav.userAgentData.mobile === true) return 'unknown';
    const hintPlatform = (nav.userAgentData.platform ?? '').trim().toLowerCase();
    if (hintPlatform) {
      if (hintPlatform === 'windows' || hintPlatform.startsWith('win')) return 'windows';
      if (hintPlatform === 'macos' || hintPlatform === 'mac os x' || hintPlatform === 'macintosh') {
        return 'macos';
      }
      if (hintPlatform === 'chrome os' || hintPlatform === 'chromeos' || hintPlatform === 'cros') {
        return 'chromeos';
      }
      if (hintPlatform === 'linux') return 'linux';
      if (hintPlatform === 'android' || hintPlatform === 'ios') return 'unknown';
    }
  }

  const platform = (nav.platform ?? '').trim().toLowerCase();
  const ua = (nav.userAgent ?? '').trim().toLowerCase();
  const maxTouchPoints = typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0;

  // 2. Exclude mobile browsers & iPadOS desktop-class Safari (reports MacIntel + multi-touch)
  if (
    /android|iphone|ipod|ipad|iemobile|windows phone|blackberry|mobile/.test(ua) ||
    /android|iphone|ipod|ipad/.test(platform)
  ) {
    return 'unknown';
  }
  if ((platform === 'macintel' || /macintosh/.test(ua)) && maxTouchPoints > 1) {
    return 'unknown';
  }

  // 3. Classic navigator.platform
  if (platform) {
    if (/^win/.test(platform)) return 'windows';
    if (/^mac/.test(platform)) return 'macos';
    if (/cros/.test(platform)) return 'chromeos';
    if (/linux|x11|freebsd|openbsd|netbsd/.test(platform)) return 'linux';
  }

  // 4. Fallback navigator.userAgent
  if (ua) {
    if (/windows|win32|win64|wow64/.test(ua)) return 'windows';
    if (/cros/.test(ua)) return 'chromeos';
    if (/macintosh|mac os x|macos/.test(ua)) return 'macos';
    if (/linux|x11|freebsd|openbsd|netbsd/.test(ua)) return 'linux';
  }

  return 'unknown';
}

/**
 * Formats a primary modifier + key shortcut for the detected desktop OS:
 * - macOS: `⌘K`
 * - Windows / Linux / ChromeOS: `Ctrl+K`
 * - Unknown / hidden OS: `Ctrl / ⌘K`
 */
export function formatPrimaryShortcut(
  key: string,
  os: DesktopOS = detectDesktopOS(),
): string {
  const normalizedKey = key.trim().toUpperCase();
  if (os === 'macos') {
    return `⌘${normalizedKey}`;
  }
  if (os === 'windows' || os === 'linux' || os === 'chromeos') {
    return `Ctrl+${normalizedKey}`;
  }
  return `Ctrl / ⌘${normalizedKey}`;
}

export function getQuickSearchShortcut(
  win: DesktopOSWindowLike | null | undefined = getDefaultWindow(),
): string {
  return formatPrimaryShortcut('K', detectDesktopOS(win));
}
