import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectPrimaryBrowserLanguage,
  LANG_STORAGE_KEY,
  readSavedLanguage,
  resolveInitialLanguage,
  saveManualLanguage,
  type LanguageStorageLike,
} from './languageDetect';

function createMemoryStorage(initial: Record<string, string> = {}): LanguageStorageLike & {
  data: Record<string, string>;
  setCalls: number;
} {
  const data = { ...initial };
  const storage = {
    data,
    setCalls: 0,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key: string, value: string) {
      storage.setCalls += 1;
      data[key] = value;
    },
  };
  return storage;
}

test('detectPrimaryBrowserLanguage inspects only the primary browser language', () => {
  assert.equal(detectPrimaryBrowserLanguage({ language: 'vi-VN' }), 'vi');
  assert.equal(detectPrimaryBrowserLanguage({ language: 'vi' }), 'vi');
  assert.equal(detectPrimaryBrowserLanguage({ language: 'VI_vn' }), 'vi');
  assert.equal(detectPrimaryBrowserLanguage({ language: 'en-US' }), 'en');
  assert.equal(detectPrimaryBrowserLanguage({ language: 'ja-JP' }), 'en');
  assert.equal(detectPrimaryBrowserLanguage({ language: 'fr' }), 'en');

  // Strict primary-only rule: secondary 'vi-VN' does NOT override primary 'en-US'
  assert.equal(
    detectPrimaryBrowserLanguage({ languages: ['en-US', 'vi-VN'], language: 'vi-VN' }),
    'en',
  );
  assert.equal(
    detectPrimaryBrowserLanguage({ languages: ['vi-VN', 'en-US'], language: 'en-US' }),
    'vi',
  );

  // Gracefully handles empty / missing navigator
  assert.equal(detectPrimaryBrowserLanguage({ languages: ['  ', 'en-GB'] }), 'en');
  assert.equal(detectPrimaryBrowserLanguage(null), 'vi');
  assert.equal(detectPrimaryBrowserLanguage({}), 'vi');
});

test('resolveInitialLanguage auto-detects without writing to storage until manual selection', () => {
  const storage = createMemoryStorage();
  const initialEn = resolveInitialLanguage(storage, { languages: ['en-US'] });
  assert.deepEqual(initialEn, { lang: 'en', isManual: false });
  assert.equal(storage.setCalls, 0, 'Auto-detect must NOT persist to localStorage');
  assert.equal(readSavedLanguage(storage), null);

  // If browser primary language later changes before manual toggle, it still follows browser
  const laterVi = resolveInitialLanguage(storage, { languages: ['vi-VN'] });
  assert.deepEqual(laterVi, { lang: 'vi', isManual: false });
  assert.equal(storage.setCalls, 0);

  // Once user explicitly toggles VI/EN, manual preference wins forever over browser language
  saveManualLanguage('en', storage);
  assert.equal(storage.data[LANG_STORAGE_KEY], 'en');
  const afterManual = resolveInitialLanguage(storage, { languages: ['vi-VN'] });
  assert.deepEqual(afterManual, { lang: 'en', isManual: true });
});

test('language storage helpers tolerate corrupted values and restricted storage errors', () => {
  const corrupted = createMemoryStorage({ [LANG_STORAGE_KEY]: 'fr' });
  assert.equal(readSavedLanguage(corrupted), null);
  assert.deepEqual(resolveInitialLanguage(corrupted, { language: 'en-US' }), {
    lang: 'en',
    isManual: false,
  });

  const throwingStorage: LanguageStorageLike = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  assert.equal(readSavedLanguage(throwingStorage), null);
  assert.doesNotThrow(() => saveManualLanguage('en', throwingStorage));
  assert.deepEqual(resolveInitialLanguage(throwingStorage, { language: 'en-US' }), {
    lang: 'en',
    isManual: false,
  });
});
