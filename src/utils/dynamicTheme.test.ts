import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  contrastRatio,
  deriveDynamicThemeBundle,
  DYNAMIC_CSS_TOKEN_KEYS,
  normalizeHex,
  parseNativeMaterialYouPayload,
  pickAccessibleOnPrimary,
} from './dynamicTheme.ts';

describe('dynamicTheme', () => {
  it('validates and normalizes 6-digit hex strings', () => {
    assert.equal(normalizeHex('#1D4ED8'), '#1d4ed8');
    assert.equal(normalizeHex('34d399'), '#34d399');
    assert.equal(normalizeHex('#fff'), null);
    assert.equal(normalizeHex('not-a-color'), null);
    assert.equal(normalizeHex(123), null);
  });

  it('parses Android 12+ native Monet payloads and fills missing tones safely', () => {
    assert.equal(parseNativeMaterialYouPayload(''), null);
    assert.equal(parseNativeMaterialYouPayload('{invalid'), null);
    assert.equal(parseNativeMaterialYouPayload(JSON.stringify({ n1_50: '#ffffff' })), null);

    const parsed = parseNativeMaterialYouPayload(JSON.stringify({ a1_600: '#2563eb' }));
    assert.ok(parsed);
    assert.equal(parsed.a1_600, '#2563eb');
    assert.ok(parsed.a1_200?.startsWith('#'));
    assert.ok(parsed.n1_900?.startsWith('#'));
  });

  it('derives complete light & dark token maps with accessible WCAG contrast', () => {
    const payload = parseNativeMaterialYouPayload(
      JSON.stringify({
        a1_100: '#dbeafe',
        a1_200: '#93c5fd',
        a1_500: '#3b82f6',
        a1_600: '#2563eb',
        a1_700: '#1d4ed8',
        a1_900: '#1e3a8a',
        n1_50: '#f8fafc',
        n1_900: '#0f172a',
        n1_1000: '#020617',
      }),
    );
    assert.ok(payload);
    const bundle = deriveDynamicThemeBundle(payload);

    for (const key of DYNAMIC_CSS_TOKEN_KEYS) {
      assert.ok(bundle.lightTokens[key], `Missing light token ${key}`);
      assert.ok(bundle.darkTokens[key], `Missing dark token ${key}`);
    }

    assert.ok(contrastRatio(bundle.lightTokens['--accent-primary'], '#ffffff') >= 4.5);
    assert.ok(contrastRatio(bundle.darkTokens['--accent-text'], bundle.canvasDark) >= 4.5);
    assert.equal(pickAccessibleOnPrimary('#1d4ed8'), '#ffffff');
    assert.equal(pickAccessibleOnPrimary('#fde68a'), '#0b1220');
  });

  it('handles low-contrast pastel or monochrome wallpapers by clamping accent contrast', () => {
    const pastel = parseNativeMaterialYouPayload(JSON.stringify({ a1_600: '#fef08a' }));
    assert.ok(pastel);
    const bundle = deriveDynamicThemeBundle(pastel);
    assert.ok(contrastRatio(bundle.lightTokens['--accent-primary'], '#ffffff') >= 4.5);
    assert.ok(bundle.meta.swatchLight !== bundle.meta.swatchSecondary);
  });
});
