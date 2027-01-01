import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectDesktopOS,
  formatPrimaryShortcut,
  getQuickSearchShortcut,
  type DesktopOSWindowLike,
} from './desktopOs';

test('detectDesktopOS prioritizes modern navigator.userAgentData.platform', () => {
  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: 'Windows', mobile: false },
        platform: 'MacIntel', // stale/spoofed legacy field should be overridden by Client Hints
      },
    }),
    'windows',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: 'macOS', mobile: false },
      },
    }),
    'macos',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: 'Linux', mobile: false },
      },
    }),
    'linux',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: 'Chrome OS', mobile: false },
      },
    }),
    'chromeos',
  );
});

test('detectDesktopOS detects Windows, macOS, Linux, and ChromeOS via navigator.platform and userAgent', () => {
  assert.equal(
    detectDesktopOS({
      navigator: {
        platform: 'Win32',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        maxTouchPoints: 0,
      },
    }),
    'windows',
  );

  // Windows touchscreen laptop still has platform Win32 and should be detected as Windows
  assert.equal(
    detectDesktopOS({
      navigator: {
        platform: 'Win32',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        maxTouchPoints: 10,
      },
    }),
    'windows',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        platform: 'MacIntel',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        maxTouchPoints: 0,
      },
    }),
    'macos',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        platform: 'Linux x86_64',
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Gecko/20100101 Firefox/135.0',
        maxTouchPoints: 0,
      },
    }),
    'linux',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        platform: '',
        userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36',
        maxTouchPoints: 0,
      },
    }),
    'chromeos',
  );
});

test('detectDesktopOS excludes iPadOS, Android, iOS, and Capacitor native apps', () => {
  // iPadOS 13+ Safari spoofs MacIntel + Macintosh UA but has maxTouchPoints > 1
  assert.equal(
    detectDesktopOS({
      navigator: {
        platform: 'MacIntel',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
        maxTouchPoints: 5,
      },
    }),
    'unknown',
  );

  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: 'Android', mobile: true },
        platform: 'Linux armv8l',
        userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile',
      },
    }),
    'unknown',
  );

  // Android tablet requesting desktop site still has Android in UA or Client Hints
  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: 'Android', mobile: false },
        platform: 'Linux armv81',
      },
    }),
    'unknown',
  );

  const capacitorWin: DesktopOSWindowLike = {
    Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
    navigator: { platform: 'Linux x86_64' },
  };
  assert.equal(detectDesktopOS(capacitorWin), 'unknown');
});

test('detectDesktopOS returns unknown when browser hides or omits OS info', () => {
  assert.equal(detectDesktopOS(null), 'unknown');
  assert.equal(detectDesktopOS({}), 'unknown');
  assert.equal(
    detectDesktopOS({
      navigator: {
        userAgentData: { platform: '', mobile: false },
        platform: '',
        userAgent: 'Mozilla/5.0',
      },
    }),
    'unknown',
  );
});

test('formatPrimaryShortcut & getQuickSearchShortcut match confirmed OS formats', () => {
  assert.equal(formatPrimaryShortcut('k', 'windows'), 'Ctrl+K');
  assert.equal(formatPrimaryShortcut('k', 'linux'), 'Ctrl+K');
  assert.equal(formatPrimaryShortcut('k', 'chromeos'), 'Ctrl+K');
  assert.equal(formatPrimaryShortcut('k', 'macos'), '⌘K');
  assert.equal(formatPrimaryShortcut('k', 'unknown'), 'Ctrl / ⌘K');

  assert.equal(
    getQuickSearchShortcut({
      navigator: { userAgentData: { platform: 'Windows', mobile: false } },
    }),
    'Ctrl+K',
  );
  assert.equal(
    getQuickSearchShortcut({
      navigator: { userAgentData: { platform: 'macOS', mobile: false } },
    }),
    '⌘K',
  );
  assert.equal(
    getQuickSearchShortcut({
      navigator: { platform: '', userAgent: '' },
    }),
    'Ctrl / ⌘K',
  );
});
