import type { AppView } from '../types/chemistry';

export interface BackStackSnapshot {
  compoundOverlayOpen: boolean;
  themeOpen: boolean;
  searchOpen: boolean;
  printOpen: boolean;
  onboardingOpen?: boolean;
  elementInspectorOpen: boolean;
  currentView: AppView;
  viewHistory: readonly AppView[];
}

export type BackResolution =
  | { kind: 'close-compound-overlay' }
  | { kind: 'close-theme' }
  | { kind: 'close-search' }
  | { kind: 'close-print' }
  | { kind: 'close-onboarding' }
  | { kind: 'close-element' }
  | { kind: 'navigate'; nextView: AppView; nextHistory: AppView[] }
  | { kind: 'exit' };

const MAX_VIEW_HISTORY = 16;

/**
 * Pure priority resolver for Android hardware/gesture Back and browser popstate.
 * Order: Topmost modal/overlay -> Previous tab in history -> Periodic Table ('table') -> Allow exit.
 */
export function resolveBackAction(state: BackStackSnapshot): BackResolution {
  if (state.compoundOverlayOpen) {
    return { kind: 'close-compound-overlay' };
  }
  if (state.themeOpen) {
    return { kind: 'close-theme' };
  }
  if (state.searchOpen) {
    return { kind: 'close-search' };
  }
  if (state.printOpen) {
    return { kind: 'close-print' };
  }
  if (state.onboardingOpen) {
    return { kind: 'close-onboarding' };
  }
  if (state.elementInspectorOpen) {
    return { kind: 'close-element' };
  }
  if (state.viewHistory.length > 0) {
    const nextHistory = state.viewHistory.slice(0, -1);
    const prevView = state.viewHistory[state.viewHistory.length - 1];
    if (prevView !== state.currentView) {
      return { kind: 'navigate', nextView: prevView, nextHistory };
    }
    return resolveBackAction({ ...state, viewHistory: nextHistory });
  }
  if (state.currentView !== 'table') {
    return { kind: 'navigate', nextView: 'table', nextHistory: [] };
  }
  return { kind: 'exit' };
}

export function pushViewHistory(
  history: readonly AppView[],
  fromView: AppView,
  toView: AppView,
): AppView[] {
  if (fromView === toView) return [...history];
  const filtered = history[history.length - 1] === fromView ? [...history] : [...history, fromView];
  return filtered.slice(-MAX_VIEW_HISTORY);
}

export function hasAnyOpenBackTarget(state: BackStackSnapshot): boolean {
  return resolveBackAction(state).kind !== 'exit';
}

export interface NavEdgeFade {
  leftEdgeAlpha: number;
  leftMidAlpha: number;
  rightEdgeAlpha: number;
  rightMidAlpha: number;
}

/**
 * Computes smooth continuous alpha mask stops for a horizontally scrollable
 * nav bar (1 = fully opaque / no fade, 0 = fully transparent fade at edge).
 * Smoothly ramps over `rampPx` so edges dissolve gradually instead of snapping.
 */
export function computeNavEdgeFade(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
  rampPx = 36,
): NavEdgeFade {
  const maxScroll = Math.max(0, scrollWidth - clientWidth);
  if (maxScroll <= 2 || rampPx <= 0) {
    return {
      leftEdgeAlpha: 1,
      leftMidAlpha: 1,
      rightEdgeAlpha: 1,
      rightMidAlpha: 1,
    };
  }
  const clampedScroll = Math.max(0, Math.min(maxScroll, scrollLeft));
  const leftProgress = Math.min(1, clampedScroll / rampPx);
  const rightProgress = Math.min(1, (maxScroll - clampedScroll) / rampPx);

  return {
    leftEdgeAlpha: Number((1 - leftProgress).toFixed(3)),
    leftMidAlpha: Number((1 - leftProgress * 0.45).toFixed(3)),
    rightEdgeAlpha: Number((1 - rightProgress).toFixed(3)),
    rightMidAlpha: Number((1 - rightProgress * 0.45).toFixed(3)),
  };
}
