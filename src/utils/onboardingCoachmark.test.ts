import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCoachmarkLayout,
  markOnboardingSeen,
  ONBOARDING_STORAGE_KEY,
  shouldShowOnboarding,
  type OnboardingStorageLike,
} from './onboardingCoachmark';
import { resolveBackAction } from './navigationBack';

function createStorage(initial: Record<string, string> = {}): OnboardingStorageLike & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key: string, value: string) {
      data[key] = value;
    },
  };
}

test('onboarding shows only on first visit and stays dismissed afterwards', () => {
  const storage = createStorage();
  assert.equal(shouldShowOnboarding(storage), true);

  markOnboardingSeen(storage);
  assert.equal(storage.data[ONBOARDING_STORAGE_KEY], '1');
  assert.equal(shouldShowOnboarding(storage), false);

  const throwing: OnboardingStorageLike = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };
  assert.equal(shouldShowOnboarding(throwing), false);
  assert.doesNotThrow(() => markOnboardingSeen(throwing));
});

test('computeCoachmarkLayout aligns arrow to cluster center and clamps inside viewport', () => {
  // Desktop 1440px: cluster sits near top-right beside Search button
  const desktop = computeCoachmarkLayout({
    anchorRect: { left: 1090, right: 1270, top: 10, bottom: 46, width: 180 },
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  assert.equal(desktop.width, 344);
  assert.ok(desktop.left >= 12 && desktop.left + desktop.width <= 1440 - 12);
  assert.equal(desktop.top, 58);
  // Arrow tip points straight at cluster center (1180px)
  assert.equal(desktop.left + desktop.arrowLeft, 1180);

  // Mobile 390px: cluster sits near right edge, box clamps cleanly to edgePadding
  const mobile = computeCoachmarkLayout({
    anchorRect: { left: 196, right: 338, top: 10, bottom: 42, width: 142 },
    viewportWidth: 390,
    viewportHeight: 844,
  });
  assert.equal(mobile.width, 344);
  assert.ok(mobile.left >= 12 && mobile.left + mobile.width <= 390 - 12);
  // Arrow center still hits cluster center (267px) accurately
  assert.equal(mobile.left + mobile.arrowLeft, 267);
});

test('resolveBackAction closes onboarding coachmark before falling through to exit', () => {
  const res = resolveBackAction({
    compoundOverlayOpen: false,
    themeOpen: false,
    searchOpen: false,
    printOpen: false,
    onboardingOpen: true,
    elementInspectorOpen: false,
    currentView: 'table',
    viewHistory: [],
  });
  assert.deepEqual(res, { kind: 'close-onboarding' });
});
