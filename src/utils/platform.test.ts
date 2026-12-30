import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildApiUrl,
  canUseAiQuizEndpoint,
  DYNAMIC_PALETTE_CACHE_KEY,
  getNativeDynamicThemeBundle,
  getNativeSafeAreaInsets,
  isCapacitorNative,
  isMaterialYouSupported,
  isTouchPrimaryDevice,
  normalizeApiBaseUrl,
  resolveEffectivePalette,
  shouldRegisterServiceWorker,
  syncNativeStatusBarStyle,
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

test('normalizeApiBaseUrl & buildApiUrl handle trailing slashes and invalid values safely', () => {
  assert.equal(normalizeApiBaseUrl(undefined), '');
  assert.equal(normalizeApiBaseUrl('   '), '');
  assert.equal(normalizeApiBaseUrl('not-a-url'), '');
  assert.equal(normalizeApiBaseUrl('https://api.chematlas.app///'), 'https://api.chematlas.app');

  assert.equal(buildApiUrl('/api/quiz/generate'), '/api/quiz/generate');
  assert.equal(buildApiUrl('api/quiz/generate', ''), '/api/quiz/generate');
  assert.equal(
    buildApiUrl('/api/quiz/generate', 'https://api.chematlas.app/'),
    'https://api.chematlas.app/api/quiz/generate',
  );
});

test('canUseAiQuizEndpoint enforces explicit remote API URL in native APK', () => {
  const webWin = { location: { protocol: 'https:', hostname: 'chematlas.app' } };
  const androidWin = { Capacitor: { isNativePlatform: () => true } };

  assert.equal(canUseAiQuizEndpoint(webWin, ''), true);
  assert.equal(canUseAiQuizEndpoint(androidWin, ''), false);
  assert.equal(canUseAiQuizEndpoint(androidWin, '   '), false);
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

test('Material You dynamic palette hides on Web and Android < 12 and activates on Android 12+ only', () => {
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
  let cachedKey = '';
  let cachedVal = '';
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
        cachedKey = k;
        cachedVal = v;
      },
    },
  };
  assert.equal(isMaterialYouSupported(android12), true);
  assert.equal(resolveEffectivePalette('dynamic', android12), 'dynamic');
  const bundle = getNativeDynamicThemeBundle(android12);
  assert.ok(bundle);
  assert.equal(cachedKey, DYNAMIC_PALETTE_CACHE_KEY);
  assert.equal(cachedVal, validPayload);
});
