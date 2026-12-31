import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildApiUrl,
  canUseAiQuizEndpoint,
  DEFAULT_NATIVE_API_BASE_URL,
  DYNAMIC_PALETTE_CACHE_KEY,
  DYNAMIC_TOKENS_CACHE_KEY,
  getEffectiveApiBaseUrl,
  getNativeDynamicThemeBundle,
  getNativeSafeAreaInsets,
  isCapacitorNative,
  isMaterialYouSupported,
  isTouchPrimaryDevice,
  normalizeApiBaseUrl,
  resolveEffectivePalette,
  shouldRegisterServiceWorker,
  syncNativeStatusBarStyle,
  syncNativeWindowSurface,
  triggerPrint,
} from './platform';

test('isCapacitorNative detects Capacitor web vs native shells accurately', () => {
  assert.equal(isCapacitorNative(null), false);
  assert.equal(isCapacitorNative({ location: { protocol: 'https:', hostname: 'chematlas.app' } }), false);
  assert.equal(
    isCapacitorNative({
      Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
      location: { protocol: 'https:' },
    }),
    false,
  );
  assert.equal(
    isCapacitorNative({
      Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
      location: { protocol: 'https:', hostname: 'localhost' },
    }),
    true,
  );
  assert.equal(
    isCapacitorNative({
      Capacitor: { getPlatform: () => 'android' },
    }),
    true,
  );
  assert.equal(
    isCapacitorNative({
      location: { protocol: 'capacitor:' },
    }),
    true,
  );
});

test('shouldRegisterServiceWorker disables SW inside native Capacitor and keeps it on web', () => {
  assert.equal(shouldRegisterServiceWorker({ location: { protocol: 'https:' } }), true);
  assert.equal(
    shouldRegisterServiceWorker({
      Capacitor: { isNativePlatform: () => true },
    }),
    false,
  );
});

test('normalizeApiBaseUrl & buildApiUrl handle trailing slashes, paths, and invalid values safely', () => {
  assert.equal(normalizeApiBaseUrl(undefined), '');
  assert.equal(normalizeApiBaseUrl('   '), '');
  assert.equal(normalizeApiBaseUrl('not-a-url'), '');
  assert.equal(normalizeApiBaseUrl('javascript:alert(1)'), '');
  assert.equal(normalizeApiBaseUrl('ftp://chematlas.app'), '');
  assert.equal(normalizeApiBaseUrl('https://api.chematlas.app///'), 'https://api.chematlas.app');
  assert.equal(
    normalizeApiBaseUrl('https://chematlas-demo.run.app/compounds?q=aspirin'),
    'https://chematlas-demo.run.app',
  );

  assert.equal(buildApiUrl('/api/quiz/generate'), '/api/quiz/generate');
  assert.equal(buildApiUrl('api/quiz/generate', ''), '/api/quiz/generate');
  assert.equal(
    buildApiUrl('/api/quiz/generate', 'https://api.chematlas.app/'),
    'https://api.chematlas.app/api/quiz/generate',
  );
});

test('getEffectiveApiBaseUrl defaults native APK to https://chematlas.ai.studio and keeps Web relative', () => {
  const webWin = { location: { protocol: 'https:', hostname: 'chematlas.app' } };
  const androidWin = {
    Capacitor: { isNativePlatform: () => true },
  };

  assert.equal(DEFAULT_NATIVE_API_BASE_URL, 'https://chematlas.ai.studio');
  assert.equal(getEffectiveApiBaseUrl(webWin, ''), '');
  assert.equal(canUseAiQuizEndpoint(webWin, ''), true);

  assert.equal(getEffectiveApiBaseUrl(androidWin, ''), 'https://chematlas.ai.studio');
  assert.equal(getEffectiveApiBaseUrl(androidWin, '   '), 'https://chematlas.ai.studio');
  assert.equal(canUseAiQuizEndpoint(androidWin, ''), true);

  assert.equal(
    getEffectiveApiBaseUrl(androidWin, 'https://api.chematlas.app/custom/path'),
    'https://api.chematlas.app',
  );
  assert.equal(canUseAiQuizEndpoint(androidWin, 'https://api.chematlas.app'), true);
});

test('triggerPrint prefers native AndroidPrint bridge when available and falls back to window.print', () => {
  let androidCalled = 0;
  let webCalled = 0;

  triggerPrint({
    AndroidPrint: {
      print: () => {
        androidCalled += 1;
      },
    },
    print: () => {
      webCalled += 1;
    },
  });
  assert.equal(androidCalled, 1);
  assert.equal(webCalled, 0);

  triggerPrint({
    print: () => {
      webCalled += 1;
    },
  });
  assert.equal(webCalled, 1);
});

function makeMediaWindow(matchedQueries: string[], extra: Record<string, unknown> = {}) {
  const matched = new Set(matchedQueries);
  return {
    matchMedia: (query: string) => ({ matches: matched.has(query) }),
    ...extra,
  };
}

test('isTouchPrimaryDevice distinguishes touch phones/APK from pointer desktops', () => {
  assert.equal(isTouchPrimaryDevice(null), false);

  // Desktop mouse / trackpad
  assert.equal(
    isTouchPrimaryDevice(makeMediaWindow(['(hover: hover)', '(pointer: fine)'])),
    false,
  );

  // Touchscreen laptop with primary mouse/trackpad
  assert.equal(
    isTouchPrimaryDevice(
      makeMediaWindow(['(hover: hover)', '(pointer: fine)'], {
        navigator: { maxTouchPoints: 10 },
      }),
    ),
    false,
  );

  // Mobile / tablet touch-first browser
  assert.equal(
    isTouchPrimaryDevice(makeMediaWindow(['(hover: none)', '(pointer: coarse)'])),
    true,
  );

  // Android Capacitor APK always uses touch-first experience even if WebView misreports hover
  assert.equal(
    isTouchPrimaryDevice(
      makeMediaWindow(['(hover: hover)', '(pointer: fine)'], {
        Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android' },
      }),
    ),
    true,
  );

  // Coarse pointer without explicit fine hover
  assert.equal(isTouchPrimaryDevice(makeMediaWindow(['(pointer: coarse)'])), true);
});

test('syncNativeStatusBarStyle and getNativeSafeAreaInsets call AndroidSystemUI safely', () => {
  let receivedDark: boolean | null = null;
  assert.equal(syncNativeStatusBarStyle(true, {}), false);

  const ok = syncNativeStatusBarStyle(true, {
    AndroidSystemUI: {
      setStatusBarStyle: (isDark) => {
        receivedDark = isDark;
      },
    },
  });
  assert.equal(ok, true);
  assert.equal(receivedDark, true);

  assert.equal(getNativeSafeAreaInsets({}), null);
  assert.deepEqual(
    getNativeSafeAreaInsets({
      AndroidSystemUI: {
        getSafeAreaTopDp: () => 34.6,
        getSafeAreaBottomDp: () => 16.2,
      },
    }),
    { topDp: 35, bottomDp: 16 },
  );
  assert.deepEqual(
    getNativeSafeAreaInsets({
      AndroidSystemUI: {
        getSafeAreaTopDp: () => -5,
        getSafeAreaBottomDp: () => Number.NaN,
      },
    }),
    { topDp: 0, bottomDp: 0 },
  );
});

test('syncNativeWindowSurface forwards valid canvas hex and dark mode flag to AndroidSystemUI', () => {
  let receivedHex = '';
  let receivedDark: boolean | null = null;
  assert.equal(syncNativeWindowSurface('#f6f1e9', false, {}), false);
  assert.equal(
    syncNativeWindowSurface('invalid', false, {
      AndroidSystemUI: {
        setWindowBackgroundColor: (hex, isDark) => {
          receivedHex = hex;
          receivedDark = isDark;
        },
      },
    }),
    false,
  );
  const ok = syncNativeWindowSurface('#f6f1e9', false, {
    AndroidSystemUI: {
      setWindowBackgroundColor: (hex, isDark) => {
        receivedHex = hex;
        receivedDark = isDark;
      },
    },
  });
  assert.equal(ok, true);
  assert.equal(receivedHex, '#f6f1e9');
  assert.equal(receivedDark, false);
});

test('Material You dynamic palette hides on Web and Android < 12 and caches tokens on Android 12+', () => {
  // Web browser (no AndroidSystemUI)
  assert.equal(isMaterialYouSupported({}), false);
  assert.equal(getNativeDynamicThemeBundle({}), null);
  assert.equal(resolveEffectivePalette('dynamic', {}), 'ocean');
  assert.equal(resolveEffectivePalette('emerald', {}), 'emerald');

  // Android < 12 (API < 31)
  const android11 = {
    AndroidSystemUI: {
      isMaterialYouSupported: () => false,
      getMaterialYouColorsJson: () => '',
    },
  };
  assert.equal(isMaterialYouSupported(android11), false);
  assert.equal(resolveEffectivePalette('dynamic', android11), 'ocean');

  // Android 12+ with malformed/empty payload falls back safely
  const brokenAndroid12 = {
    AndroidSystemUI: {
      isMaterialYouSupported: () => true,
      getMaterialYouColorsJson: () => '{}',
    },
  };
  assert.equal(isMaterialYouSupported(brokenAndroid12), false);
  assert.equal(resolveEffectivePalette('dynamic', brokenAndroid12), 'ocean');

  // Valid Android 12+ (API 31+)
  const stored = new Map<string, string>();
  const validPayload = JSON.stringify({
    a1_200: '#93c5fd',
    a1_600: '#1d4ed8',
    a2_200: '#bfdbfe',
    n1_50: '#f4f7fc',
    n1_1000: '#090e17',
  });
  const android12 = {
    AndroidSystemUI: {
      isMaterialYouSupported: () => true,
      getMaterialYouColorsJson: () => validPayload,
    },
    localStorage: {
      setItem: (k: string, v: string) => {
        stored.set(k, v);
      },
    },
  };
  assert.equal(isMaterialYouSupported(android12), true);
  assert.equal(resolveEffectivePalette('dynamic', android12), 'dynamic');
  const bundle = getNativeDynamicThemeBundle(android12);
  assert.ok(bundle);
  assert.equal(stored.get(DYNAMIC_PALETTE_CACHE_KEY), validPayload);
  const cachedTokensRaw = stored.get(DYNAMIC_TOKENS_CACHE_KEY);
  assert.ok(cachedTokensRaw);
  const cachedTokens = JSON.parse(cachedTokensRaw);
  assert.equal(cachedTokens.raw, validPayload);
  assert.equal(cachedTokens.canvasLight, bundle.canvasLight);
  assert.equal(cachedTokens.canvasDark, bundle.canvasDark);
  assert.equal(cachedTokens.lightTokens['--bg-canvas'], bundle.canvasLight);
  assert.equal(cachedTokens.darkTokens['--bg-canvas'], bundle.canvasDark);
});
