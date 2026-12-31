import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeNavEdgeFade,
  hasAnyOpenBackTarget,
  pushViewHistory,
  resolveBackAction,
  type BackStackSnapshot,
} from './navigationBack.ts';

const BASE_STATE: BackStackSnapshot = {
  compoundOverlayOpen: false,
  themeOpen: false,
  searchOpen: false,
  printOpen: false,
  elementInspectorOpen: false,
  currentView: 'table',
  viewHistory: [],
};

describe('navigationBack', () => {
  it('closes topmost overlays in exact priority order before popping tabs', () => {
    assert.equal(
      resolveBackAction({
        ...BASE_STATE,
        compoundOverlayOpen: true,
        themeOpen: true,
        searchOpen: true,
        elementInspectorOpen: true,
      }).kind,
      'close-compound-overlay',
    );
    assert.equal(
      resolveBackAction({ ...BASE_STATE, themeOpen: true, searchOpen: true, printOpen: true }).kind,
      'close-theme',
    );
    assert.equal(
      resolveBackAction({ ...BASE_STATE, searchOpen: true, printOpen: true, elementInspectorOpen: true }).kind,
      'close-search',
    );
    assert.equal(
      resolveBackAction({ ...BASE_STATE, printOpen: true, elementInspectorOpen: true }).kind,
      'close-print',
    );
    assert.equal(
      resolveBackAction({ ...BASE_STATE, elementInspectorOpen: true, currentView: 'compounds' }).kind,
      'close-element',
    );
  });

  it('pops previous view from history, falls back to table, and exits on home table', () => {
    const step1 = resolveBackAction({
      ...BASE_STATE,
      currentView: 'calculator',
      viewHistory: ['table', 'compounds'],
    });
    assert.equal(step1.kind, 'navigate');
    if (step1.kind === 'navigate') {
      assert.equal(step1.nextView, 'compounds');
      assert.deepEqual(step1.nextHistory, ['table']);
    }

    const fallback = resolveBackAction({
      ...BASE_STATE,
      currentView: 'guide',
      viewHistory: [],
    });
    assert.equal(fallback.kind, 'navigate');
    if (fallback.kind === 'navigate') {
      assert.equal(fallback.nextView, 'table');
    }

    const home = resolveBackAction(BASE_STATE);
    assert.equal(home.kind, 'exit');
    assert.equal(hasAnyOpenBackTarget(BASE_STATE), false);
    assert.equal(hasAnyOpenBackTarget({ ...BASE_STATE, currentView: 'handbook' }), true);
  });

  it('pushes view history without consecutive duplicates and caps length at 16', () => {
    let hist = pushViewHistory([], 'table', 'table');
    assert.deepEqual(hist, []);
    hist = pushViewHistory(hist, 'table', 'compounds');
    assert.deepEqual(hist, ['table']);
    hist = pushViewHistory(hist, 'compounds', 'calculator');
    assert.deepEqual(hist, ['table', 'compounds']);

    let big: typeof hist = [];
    for (let i = 0; i < 24; i++) {
      big = pushViewHistory(big, i % 2 === 0 ? 'table' : 'handbook', i % 2 === 0 ? 'handbook' : 'table');
    }
    assert.equal(big.length, 16);
  });

  it('computes continuous fade-edge alpha masks across scroll positions without snapping', () => {
    // No overflow -> completely opaque on both edges
    assert.deepEqual(computeNavEdgeFade(0, 400, 400), {
      leftEdgeAlpha: 1,
      leftMidAlpha: 1,
      rightEdgeAlpha: 1,
      rightMidAlpha: 1,
    });

    // At left start (scrollLeft = 0): left is fully opaque, right is fully dissolved
    const atStart = computeNavEdgeFade(0, 390, 650, 36);
    assert.equal(atStart.leftEdgeAlpha, 1);
    assert.equal(atStart.rightEdgeAlpha, 0);

    // Partial scroll (18px = half ramp): left fades smoothly halfway instead of binary snapping
    const partial = computeNavEdgeFade(18, 390, 650, 36);
    assert.equal(partial.leftEdgeAlpha, 0.5);
    assert.ok(partial.leftMidAlpha > 0.7 && partial.leftMidAlpha < 0.85);
    assert.equal(partial.rightEdgeAlpha, 0);

    // Middle of scroll: both edges fully dissolved
    const middle = computeNavEdgeFade(120, 390, 650, 36);
    assert.equal(middle.leftEdgeAlpha, 0);
    assert.equal(middle.rightEdgeAlpha, 0);

    // At right end: right is fully opaque, left is fully dissolved
    const atEnd = computeNavEdgeFade(260, 390, 650, 36);
    assert.equal(atEnd.leftEdgeAlpha, 0);
    assert.equal(atEnd.rightEdgeAlpha, 1);
  });
});
