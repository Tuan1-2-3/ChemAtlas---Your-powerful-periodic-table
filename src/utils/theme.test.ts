import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PALETTE_ID, MATERIAL_PALETTES, isValidPaletteId } from '../data/palettes';
import {
  contrastRatio,
  deriveDynamicThemeBundle,
  DYNAMIC_CSS_TOKEN_KEYS,
  parseNativeMaterialYouPayload,
} from './dynamicTheme';
import {
  extractThemeTransitionTrigger,
  resolveColorSchemeValue,
  resolveThemeColorMeta,
  resolveThemeTransitionOrigin,
  shouldUseCircularThemeTransition,
  THEME_TRANSITION_DURATION_MS,
} from './theme';

test('resolveColorSchemeValue opts Light mode out of browser auto-darkening', () => {
  assert.equal(resolveColorSchemeValue(false), 'only light');
  assert.equal(resolveColorSchemeValue(true), 'dark');
});

test('resolveThemeColorMeta returns palette-specific canvasDark in Dark mode and swatchLight in Light mode', () => {
  const darkColors = new Set<string>();
  const lightColors = new Set<string>();

  for (const palette of MATERIAL_PALETTES) {
    const darkHex = resolveThemeColorMeta(palette.id, true);
    const lightHex = resolveThemeColorMeta(palette.id, false);

    assert.match(darkHex, /^#[0-9a-f]{6}$/i);
    assert.match(lightHex, /^#[0-9a-f]{6}$/i);
    assert.equal(darkHex, palette.canvasDark);
    assert.equal(lightHex, palette.swatchLight);

    darkColors.add(darkHex);
    lightColors.add(lightHex);
  }

  // Every palette must have a distinct dark canvas color (not stuck on Ocean Blue)
  assert.equal(darkColors.size, MATERIAL_PALETTES.length);
  assert.equal(lightColors.size, MATERIAL_PALETTES.length);
});

test('MATERIAL_PALETTES includes all 8 palettes and isValidPaletteId validates them', () => {
  assert.equal(MATERIAL_PALETTES.length, 8);
  assert.equal(DEFAULT_PALETTE_ID, 'ocean');
  assert.equal(isValidPaletteId('teal'), true);
  assert.equal(isValidPaletteId('rose'), true);
  assert.equal(isValidPaletteId('unknown'), false);
  assert.equal(isValidPaletteId(null), false);

  for (const palette of MATERIAL_PALETTES) {
    assert.notEqual(
      palette.swatchLight.toLowerCase(),
      palette.swatchSecondary.toLowerCase(),
      `${palette.id} light swatch must have two distinct tones`,
    );
    assert.notEqual(
      palette.swatchDark.toLowerCase(),
      palette.swatchSecondary.toLowerCase(),
      `${palette.id} dark swatch must have two distinct tones`,
    );
  }
});

test('resolveThemeTransitionOrigin computes pointer origin, keyboard rect fallback, and max corner radius', () => {
  // Pointer click at (300, 200) inside 390x844 mobile viewport -> farthest corner is (0, 844)
  const mobileTap = resolveThemeTransitionOrigin({ clientX: 300, clientY: 200 }, 390, 844);
  assert.equal(mobileTap.x, 300);
  assert.equal(mobileTap.y, 200);
  assert.equal(mobileTap.radius, Math.ceil(Math.hypot(300, 644)));

  // Keyboard Enter/Space sends clientX=0, clientY=0 -> uses button rect center
  const keyboardTrigger = resolveThemeTransitionOrigin(
    { clientX: 0, clientY: 0, rect: { left: 100, top: 300, width: 80, height: 32 } },
    1440,
    900,
  );
  assert.equal(keyboardTrigger.x, 140);
  assert.equal(keyboardTrigger.y, 316);
  assert.equal(keyboardTrigger.radius, Math.ceil(Math.hypot(1300, 584)));

  // Missing trigger falls back to viewport center
  const centered = resolveThemeTransitionOrigin(undefined, 1000, 800);
  assert.equal(centered.x, 500);
  assert.equal(centered.y, 400);
  assert.equal(centered.radius, Math.ceil(Math.hypot(500, 400)));
});

test('extractThemeTransitionTrigger and shouldUseCircularThemeTransition gate 250ms transitions properly', () => {
  assert.equal(THEME_TRANSITION_DURATION_MS, 250);

  const extracted = extractThemeTransitionTrigger({
    clientX: 180,
    clientY: 260,
    currentTarget: {
      getBoundingClientRect: () => ({
        left: 140,
        top: 240,
        width: 90,
        height: 36,
        right: 230,
        bottom: 276,
        x: 140,
        y: 240,
        toJSON: () => ({}),
      }),
    },
  });
  assert.deepEqual(extracted, {
    clientX: 180,
    clientY: 260,
    rect: { left: 140, top: 240, width: 90, height: 36 },
  });

  assert.equal(
    shouldUseCircularThemeTransition({
      hasStartViewTransition: true,
      prefersReducedMotion: false,
      visualChange: true,
    }),
    true,
  );
  assert.equal(
    shouldUseCircularThemeTransition({
      hasStartViewTransition: true,
      prefersReducedMotion: true,
      visualChange: true,
    }),
    false,
  );
  assert.equal(
    shouldUseCircularThemeTransition({
      hasStartViewTransition: false,
      prefersReducedMotion: false,
      visualChange: true,
    }),
    false,
  );
  assert.equal(
    shouldUseCircularThemeTransition({
      hasStartViewTransition: true,
      prefersReducedMotion: false,
      visualChange: false,
    }),
    false,
  );
});

test('dynamic palette validates cleanly and resolves theme-color metadata', () => {
  assert.equal(isValidPaletteId('dynamic'), true);
  const payload = parseNativeMaterialYouPayload(
    JSON.stringify({
      a1_100: '#d7e3ff',
      a1_200: '#acc7ff',
      a1_500: '#356be2',
      a1_600: '#1f54c7',
      a1_700: '#123ea3',
      a1_900: '#041b4e',
      a2_100: '#dce2f9',
      a2_200: '#c0c7df',
      a2_500: '#656c81',
      a2_700: '#41475b',
      a3_200: '#e2bdf2',
      a3_400: '#a985b7',
      n1_10: '#fcfcff',
      n1_50: '#f5f6fb',
      n1_100: '#eaecf1',
      n1_900: '#181a1f',
      n1_1000: '#0b0d12',
      n2_50: '#f1f2f8',
      n2_100: '#e4e6ee',
      n2_700: '#4b4e57',
      n2_800: '#2d3038',
      n2_900: '#1a1d24',
    }),
  );
  assert.ok(payload);
  const bundle = deriveDynamicThemeBundle(payload);
  assert.equal(resolveThemeColorMeta('dynamic', false, bundle.meta), bundle.meta.swatchLight);
  assert.equal(resolveThemeColorMeta('dynamic', true, bundle.meta), bundle.meta.canvasDark);

  for (const key of DYNAMIC_CSS_TOKEN_KEYS) {
    assert.ok(bundle.lightTokens[key].length > 0, `missing light token ${key}`);
    assert.ok(bundle.darkTokens[key].length > 0, `missing dark token ${key}`);
  }
});

test('parseNativeMaterialYouPayload rejects invalid JSON and deriveDynamicThemeBundle enforces WCAG contrast', () => {
  assert.equal(parseNativeMaterialYouPayload(null), null);
  assert.equal(parseNativeMaterialYouPayload(''), null);
  assert.equal(parseNativeMaterialYouPayload('{not-json'), null);
  assert.equal(parseNativeMaterialYouPayload(JSON.stringify({ n1_50: '#ffffff' })), null);

  // Extreme bright yellow wallpaper test: accent ink must stay accessible (>= 4.5:1)
  const brightPayload = parseNativeMaterialYouPayload(
    JSON.stringify({
      a1_200: '#fef08a',
      a1_500: '#facc15',
      a1_600: '#eab308',
      a1_700: '#ca8a04',
      a1_900: '#713f12',
    }),
  );
  assert.ok(brightPayload);
  const bundle = deriveDynamicThemeBundle(brightPayload);

  assert.ok(
    contrastRatio(bundle.lightTokens['--accent-primary'], bundle.lightTokens['--accent-on-primary']) >= 4.5,
  );
  assert.ok(
    contrastRatio(bundle.darkTokens['--accent-primary'], bundle.darkTokens['--accent-on-primary']) >= 4.5,
  );
  assert.ok(
    contrastRatio(bundle.lightTokens['--accent-text'], bundle.lightTokens['--surface-stage']) >= 4.5,
  );
});

