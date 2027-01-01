export const ONBOARDING_STORAGE_KEY = 'pt-onboarding-v1';

export interface OnboardingStorageLike {
  getItem: (key: string) => string | null;
  setItem?: (key: string, value: string) => void;
}

export interface AnchorRectLike {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
}

export interface CoachmarkLayoutInput {
  anchorRect: AnchorRectLike;
  viewportWidth: number;
  viewportHeight: number;
  maxWidth?: number;
  edgePadding?: number;
  gap?: number;
  arrowInset?: number;
}

export interface CoachmarkLayout {
  left: number;
  top: number;
  width: number;
  /** Horizontal center offset of the upward pointer arrow relative to the box left edge (px). */
  arrowLeft: number;
}

/**
 * Returns true only on the very first visit (before the onboarding coachmark has been dismissed).
 * Fails closed (false) if storage is inaccessible so users are never nagged on every reload.
 */
export function shouldShowOnboarding(storage?: OnboardingStorageLike | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ONBOARDING_STORAGE_KEY) !== '1';
  } catch {
    return false;
  }
}

export function markOnboardingSeen(storage?: OnboardingStorageLike | null): void {
  if (!storage?.setItem) return;
  try {
    storage.setItem(ONBOARDING_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

/**
 * Computes clamped floating box coordinates and exact upward pointer arrow offset
 * targeting the center of the [VI/EN · Theme · Guide] utility cluster.
 */
export function computeCoachmarkLayout({
  anchorRect,
  viewportWidth,
  viewportHeight,
  maxWidth = 344,
  edgePadding = 12,
  gap = 12,
  arrowInset = 24,
}: CoachmarkLayoutInput): CoachmarkLayout {
  const safeViewportW = Math.max(280, viewportWidth);
  const safeViewportH = Math.max(320, viewportHeight);
  const width = Math.min(maxWidth, Math.max(240, safeViewportW - edgePadding * 2));

  const anchorCenterX = anchorRect.left + anchorRect.width / 2;
  const maxLeft = Math.max(edgePadding, safeViewportW - width - edgePadding);
  const left = Math.round(Math.max(edgePadding, Math.min(anchorCenterX - width / 2, maxLeft)));

  const maxTop = Math.max(edgePadding, safeViewportH - 220);
  const top = Math.round(Math.max(edgePadding, Math.min(anchorRect.bottom + gap, maxTop)));

  const minArrow = Math.min(arrowInset, width / 2);
  const maxArrow = Math.max(minArrow, width - arrowInset);
  const arrowLeft = Math.round(Math.max(minArrow, Math.min(anchorCenterX - left, maxArrow)));

  return { left, top, width, arrowLeft };
}
