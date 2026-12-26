import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildApiUrl,
  canUseAiQuizEndpoint,
  isCapacitorNative,
  normalizeApiBaseUrl,
  shouldRegisterServiceWorker,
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
