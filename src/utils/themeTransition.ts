import { flushSync } from 'react-dom';
import { DEFAULT_PALETTE_ID, MATERIAL_PALETTES } from '../data/palettes';
import type { PaletteId } from '../types/chemistry';
import {
  DYNAMIC_CSS_TOKEN_KEYS,
  type DynamicCssTokenMap,
} from './dynamicTheme';
import {
  getNativeDynamicThemeBundle,
  syncNativeStatusBarStyle,
  syncNativeWindowSurface,
} from './platform';
import {
  resolveColorSchemeValue,
  resolveThemeColorMeta,
  resolveThemeTransitionOrigin,
  shouldUseCircularThemeTransition,
  THEME_TRANSITION_DURATION_MS,
  THEME_TRANSITION_EASING,
  type ThemeTransitionTrigger,
} from './theme';

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition?: () => void;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void | Promise<void>) => ViewTransitionLike;
};

let activeTransition: ViewTransitionLike | null = null;
let activeTransitionSeq = 0;
let activeSafetyTimer: number | null = null;

function clearSafetyTimer(): void {
  if (activeSafetyTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeSafetyTimer);
    activeSafetyTimer = null;
  }
}

function finishTransitionCleanup(seq: number, root: HTMLElement): void {
  if (activeTransitionSeq !== seq) return;
  clearSafetyTimer();
  activeTransition = null;
  root.removeAttribute('data-theme-switching');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('chematlas:theme-sync'));
  }
}

function applyDynamicCssTokens(root: HTMLElement, tokens: DynamicCssTokenMap): void {
  for (const key of DYNAMIC_CSS_TOKEN_KEYS) {
    root.style.setProperty(key, tokens[key]);
  }
}

function clearDynamicCssTokens(root: HTMLElement): void {
  for (const key of DYNAMIC_CSS_TOKEN_KEYS) {
    root.style.removeProperty(key);
  }
}

export function applyThemeDomState(palette: PaletteId, isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const scheme = resolveColorSchemeValue(isDark);
  const dynamicBundle = palette === 'dynamic' ? getNativeDynamicThemeBundle() : null;
  const effectivePalette: PaletteId =
    palette === 'dynamic' && !dynamicBundle ? DEFAULT_PALETTE_ID : palette;

  root.classList.toggle('dark', isDark);
  root.setAttribute('data-palette', effectivePalette);
  root.style.colorScheme = scheme;

  if (effectivePalette === 'dynamic' && dynamicBundle) {
    applyDynamicCssTokens(root, isDark ? dynamicBundle.darkTokens : dynamicBundle.lightTokens);
  } else {
    clearDynamicCssTokens(root);
  }

  const staticMeta =
    MATERIAL_PALETTES.find((p) => p.id === effectivePalette) ?? MATERIAL_PALETTES[0];
  const activeCanvasHex =
    effectivePalette === 'dynamic' && dynamicBundle
      ? isDark
        ? dynamicBundle.canvasDark
        : dynamicBundle.canvasLight
      : isDark
        ? staticMeta.canvasDark
        : staticMeta.canvasLight;

  const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  if (metaColorScheme) {
    metaColorScheme.setAttribute('content', scheme);
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      resolveThemeColorMeta(effectivePalette, isDark, dynamicBundle?.meta),
    );
  }

  syncNativeStatusBarStyle(isDark);
  syncNativeWindowSurface(activeCanvasHex, isDark);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('chematlas:theme-sync'));
  }
}

export function runCircularThemeTransition(options: {
  trigger?: ThemeTransitionTrigger;
  visualChange: boolean;
  nextPalette: PaletteId;
  nextIsDark: boolean;
  applyReactState: () => void;
}): void {
  const { trigger, visualChange, nextPalette, nextIsDark, applyReactState } = options;

  if (!visualChange) {
    applyReactState();
    return;
  }

  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyReactState();
    return;
  }

  const root = document.documentElement;
  const doc = document as DocumentWithViewTransition;
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const useViewTransition = shouldUseCircularThemeTransition({
    hasStartViewTransition: typeof doc.startViewTransition === 'function',
    prefersReducedMotion,
    visualChange,
  });

  activeTransitionSeq += 1;
  const seq = activeTransitionSeq;
  clearSafetyTimer();

  if (activeTransition) {
    try {
      activeTransition.skipTransition?.();
    } catch {
      // Ignore already-finished transition
    }
    activeTransition = null;
  }

  // Suppress per-element CSS transitions so old & new GPU snapshots stay 100% atomic
  root.setAttribute('data-theme-switching', '1');

  if (!useViewTransition) {
    flushSync(() => {
      applyReactState();
    });
    applyThemeDomState(nextPalette, nextIsDark);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        finishTransitionCleanup(seq, root);
      });
    });
    return;
  }

  const origin = resolveThemeTransitionOrigin(
    trigger,
    window.innerWidth,
    window.innerHeight,
  );

  let transition: ViewTransitionLike;
  try {
    transition = doc.startViewTransition!(() => {
      flushSync(() => {
        applyReactState();
      });
      applyThemeDomState(nextPalette, nextIsDark);
    });
  } catch {
    flushSync(() => {
      applyReactState();
    });
    applyThemeDomState(nextPalette, nextIsDark);
    finishTransitionCleanup(seq, root);
    return;
  }

  activeTransition = transition;
  let revealAnimation: Animation | null = null;

  // Failsafe so data-theme-switching can never linger if a WebView stalls transition.finished
  activeSafetyTimer = window.setTimeout(() => {
    try {
      revealAnimation?.cancel();
    } catch {
      // Ignore animation cleanup failure
    }
    finishTransitionCleanup(seq, root);
  }, THEME_TRANSITION_DURATION_MS + 650);

  transition.ready
    .then(() => {
      if (activeTransitionSeq !== seq) return;
      revealAnimation = root.animate(
        {
          clipPath: [
            `circle(0px at ${origin.x}px ${origin.y}px)`,
            `circle(${origin.radius}px at ${origin.x}px ${origin.y}px)`,
          ],
        },
        {
          duration: THEME_TRANSITION_DURATION_MS,
          easing: THEME_TRANSITION_EASING,
          fill: 'both',
          pseudoElement: '::view-transition-new(root)',
        },
      );
    })
    .catch(() => {
      // Transition skipped or aborted
    });

  transition.finished
    .catch(() => {
      // Transition skipped or aborted
    })
    .finally(() => {
      try {
        revealAnimation?.cancel();
      } catch {
        // Ignore animation cleanup failure
      }
      finishTransitionCleanup(seq, root);
    });
}
