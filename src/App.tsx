/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, Search } from 'lucide-react';
import { useIsTouchDevice } from './hooks/useIsTouchDevice';
import type { CalculatorTabId } from './components/CalculatorView';
import { ElementInspector } from './components/ElementInspector';
import { OfflineBanner } from './components/OfflineBanner';
import { OnboardingCoachmark } from './components/OnboardingCoachmark';
import { PeriodicTableView } from './components/PeriodicTableView';
import { ThemePopover } from './components/ThemePopover';
import { LanguageSwitch, useI18n } from './i18n/I18nContext';
import { ELEMENT_BY_Z } from './data/elements';
import { DEFAULT_PALETTE_ID, isValidPaletteId } from './data/palettes';
import type { FormulaActionTarget } from './data/formulas';
import {
  computeNavEdgeFade,
  hasAnyOpenBackTarget,
  pushViewHistory,
  resolveBackAction,
  type BackStackSnapshot,
} from './utils/navigationBack';
import {
  getNativeSafeAreaInsets,
  isCapacitorNative,
  isMaterialYouSupported,
  isTouchPrimaryDevice,
  NATIVE_PALETTE_CHANGE_EVENT,
  resolveEffectivePalette,
} from './utils/platform';
import { getQuickSearchShortcut } from './utils/desktopOs';
import {
  shouldPreventLinkContextMenu,
  shouldPreventLinkDrag,
  type DragElementLike,
} from './utils/linkDragGuard';
import {
  markOnboardingSeen,
  shouldShowOnboarding,
} from './utils/onboardingCoachmark';
import {
  loadPrintPreferences,
  savePrintPreferences,
  type PrintPreferences,
} from './utils/printHelpers';
import type { ThemeTransitionTrigger } from './utils/theme';
import {
  applyThemeDomState,
  runCircularThemeTransition,
} from './utils/themeTransition';
import type {
  AppView,
  ElementCategory,
  PaletteId,
  TableOverlay,
  TemperatureUnit,
  ThemeMode,
} from './types/chemistry';

const HandbookView = lazy(() =>
  import('./components/HandbookView').then((m) => ({ default: m.HandbookView })),
);
const CompareView = lazy(() =>
  import('./components/CompareView').then((m) => ({ default: m.CompareView })),
);
const CompoundsView = lazy(() =>
  import('./components/CompoundsView').then((m) => ({ default: m.CompoundsView })),
);
const BalancerView = lazy(() =>
  import('./components/BalancerView').then((m) => ({ default: m.BalancerView })),
);
const CalculatorView = lazy(() =>
  import('./components/CalculatorView').then((m) => ({ default: m.CalculatorView })),
);
const FormulasView = lazy(() =>
  import('./components/FormulasView').then((m) => ({ default: m.FormulasView })),
);
const PracticeView = lazy(() =>
  import('./components/PracticeView').then((m) => ({ default: m.PracticeView })),
);
const AppendixView = lazy(() =>
  import('./components/AppendixView').then((m) => ({ default: m.AppendixView })),
);
const GuideView = lazy(() =>
  import('./components/GuideView').then((m) => ({ default: m.GuideView })),
);
const PrintModal = lazy(() =>
  import('./components/print/PrintModal').then((m) => ({ default: m.PrintModal })),
);
const PrintRoot = lazy(() =>
  import('./components/print/PrintRoot').then((m) => ({ default: m.PrintRoot })),
);
const QuickSearchModal = lazy(() =>
  import('./components/QuickSearchModal').then((m) => ({ default: m.QuickSearchModal })),
);

declare global {
  interface Window {
    __chematlasHandleBack?: () => boolean;
  }
}

function ViewLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      className="glass-panel animate-pulse rounded-2xl p-5 sm:p-7"
    >
      <div className="h-6 w-48 rounded-lg bg-slate-900/10 dark:bg-white/10" />
      <div className="mt-2.5 h-4 w-72 max-w-full rounded-lg bg-slate-900/6 dark:bg-white/6" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-28 rounded-2xl bg-slate-900/6 dark:bg-white/6" />
        <div className="h-28 rounded-2xl bg-slate-900/6 dark:bg-white/6" />
        <div className="hidden h-28 rounded-2xl bg-slate-900/6 sm:block dark:bg-white/6" />
      </div>
      <div className="mt-5 h-48 rounded-2xl bg-slate-900/5 dark:bg-white/5" />
    </div>
  );
}

const NAV_ITEMS: ReadonlyArray<{
  id: AppView;
  label: string;
  labelEn: string;
  shortLabel: string;
  shortLabelEn: string;
}> = [
  { id: 'table', label: 'Bảng tuần hoàn', labelEn: 'Table', shortLabel: 'Bảng', shortLabelEn: 'Table' },
  { id: 'handbook', label: 'Sổ tay', labelEn: 'Handbook', shortLabel: 'Sổ tay', shortLabelEn: 'Handbook' },
  { id: 'compare', label: 'So sánh', labelEn: 'Compare', shortLabel: 'So sánh', shortLabelEn: 'Compare' },
  { id: 'compounds', label: 'Tra cứu chất', labelEn: 'Compounds', shortLabel: 'Tra cứu', shortLabelEn: 'Lookup' },
  { id: 'balancer', label: 'Cân bằng', labelEn: 'Balancer', shortLabel: 'Cân bằng', shortLabelEn: 'Balancer' },
  { id: 'calculator', label: 'Máy tính', labelEn: 'Calculator', shortLabel: 'Máy tính', shortLabelEn: 'Calc' },
  { id: 'formulas', label: 'Công thức', labelEn: 'Formulas', shortLabel: 'Công thức', shortLabelEn: 'Formulas' },
  { id: 'practice', label: 'Luyện tập', labelEn: 'Practice', shortLabel: 'Luyện tập', shortLabelEn: 'Practice' },
  { id: 'appendix', label: 'Phụ lục', labelEn: 'Appendix', shortLabel: 'Phụ lục', shortLabelEn: 'Appendix' },
];

const DEFAULT_COMPARE: number[] = [];
const COMPARE_STORAGE_KEY = 'pt-compare-v2';
const GITHUB_REPO_URL = 'https://github.com/Tuan1-2-3/ChemAtlas---Your-powerful-periodic-table';

function getInitialThemeMode(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('pt-theme-mode');
    if (saved === 'auto' || saved === 'light' || saved === 'dark') return saved;
    const legacy = window.localStorage.getItem('pt-theme');
    if (legacy === 'dark' || legacy === 'light') return legacy;
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

function getInitialPalette(): PaletteId {
  try {
    const saved = window.localStorage.getItem('pt-palette');
    if (isValidPaletteId(saved)) {
      return resolveEffectivePalette(saved);
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PALETTE_ID;
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getInitialTemperatureUnit(): TemperatureUnit {
  try {
    const saved = window.localStorage.getItem('pt-temp-unit');
    if (saved === 'C' || saved === 'F' || saved === 'K') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'C';
}

export default function App() {
  const { isEn, t } = useI18n();
  const isTouchDevice = useIsTouchDevice();
  const quickSearchShortcut = useMemo(() => getQuickSearchShortcut(), []);
  const [view, setView] = useState<AppView>('table');
  const [viewHistory, setViewHistory] = useState<AppView[]>([]);
  const [overlay, setOverlay] = useState<TableOverlay>('category');
  const [temperatureC, setTemperatureC] = useState<number>(25);
  const [temperatureUnit, setTemperatureUnit] = useState<TemperatureUnit>(getInitialTemperatureUnit);
  const [pressureAtm, setPressureAtm] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<ElementCategory | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
  const [exceptionsOnly, setExceptionsOnly] = useState<boolean>(false);
  const [activeZ, setActiveZ] = useState<number | null>(null);
  const [themeOpen, setThemeOpen] = useState<boolean>(false);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchArmed, setSearchArmed] = useState<boolean>(false);
  const [printOpen, setPrintOpen] = useState<boolean>(false);
  const [printArmed, setPrintArmed] = useState<boolean>(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? shouldShowOnboarding(window.localStorage) : false,
  );
  const [compoundOverlayOpen, setCompoundOverlayOpen] = useState<boolean>(false);
  const [closeCompoundOverlaySignal, setCloseCompoundOverlaySignal] = useState<number>(0);
  const [printPrefs, setPrintPrefs] = useState<PrintPreferences>(loadPrintPreferences);

  const [balancerReq, setBalancerReq] = useState<{ equation: string; nonce: number } | null>(null);
  const [ionReq, setIonReq] = useState<{ query: string; nonce: number } | null>(null);
  const [cellReq, setCellReq] = useState<{ anion: string; cation: string; nonce: number } | null>(null);
  const [calcTabReq, setCalcTabReq] = useState<{ tab: CalculatorTabId; formula?: string; nonce: number } | null>(null);
  const [formulaReq, setFormulaReq] = useState<{ query: string; nonce: number } | null>(null);
  const [compoundReq, setCompoundReq] = useState<{ query: string; cid?: number; nonce: number } | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const [systemIsDark, setSystemIsDark] = useState<boolean>(getSystemDark);
  const [palette, setPalette] = useState<PaletteId>(getInitialPalette);

  const mobileNavRef = useRef<HTMLElement | null>(null);
  const mobileNavMaskRef = useRef<HTMLDivElement | null>(null);
  const onboardingClusterRef = useRef<HTMLDivElement | null>(null);

  const dismissOnboarding = useCallback(() => {
    markOnboardingSeen(typeof window !== 'undefined' ? window.localStorage : null);
    setOnboardingOpen(false);
  }, []);

  const isDark = themeMode === 'auto' ? systemIsDark : themeMode === 'dark';

  const [compareList, setCompareList] = useState<number[]>(() => {
    try {
      const saved = window.localStorage.getItem(COMPARE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed
            .filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 118)
            .slice(0, 4);
        }
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_COMPARE;
  });

  const [eqHistory, setEqHistory] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem('pt-eq-history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((s): s is string => typeof s === 'string').slice(0, 6);
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  // Centralized view switcher: records history & smoothly scrolls to top (fixes Bug #6)
  const navigateToView = useCallback((nextView: AppView, opts?: { skipScroll?: boolean }) => {
    setView((curr) => {
      if (curr === nextView) return curr;
      setViewHistory((prev) => pushViewHistory(prev, curr, nextView));
      return nextView;
    });
    if (!opts?.skipScroll) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Mobile nav continuous fade-edge calculation (zero re-renders) & active-tab auto-centering
  const updateMobileNavFade = useCallback(() => {
    const nav = mobileNavRef.current;
    const maskEl = mobileNavMaskRef.current;
    if (!nav || !maskEl) return;
    const fade = computeNavEdgeFade(nav.scrollLeft, nav.clientWidth, nav.scrollWidth);
    maskEl.style.setProperty('--nav-edge-l', String(fade.leftEdgeAlpha));
    maskEl.style.setProperty('--nav-mid-l', String(fade.leftMidAlpha));
    maskEl.style.setProperty('--nav-edge-r', String(fade.rightEdgeAlpha));
    maskEl.style.setProperty('--nav-mid-r', String(fade.rightMidAlpha));
  }, []);

  useEffect(() => {
    const nav = mobileNavRef.current;
    if (!nav) return;
    updateMobileNavFade();
    const activeBtn = nav.querySelector<HTMLButtonElement>('[aria-current="page"]');
    activeBtn?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    let rafId = 0;
    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateMobileNavFade();
      });
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleUpdate) : null;
    ro?.observe(nav);
    nav.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      nav.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [view, isEn, updateMobileNavFade]);

  // Unified Back stack snapshot ref for Android OnBackPressedCallback & browser popstate
  const backSnapshotRef = useRef<BackStackSnapshot>({
    compoundOverlayOpen: false,
    themeOpen: false,
    searchOpen: false,
    printOpen: false,
    onboardingOpen: false,
    elementInspectorOpen: false,
    currentView: 'table',
    viewHistory: [],
  });

  backSnapshotRef.current = {
    compoundOverlayOpen,
    themeOpen,
    searchOpen,
    printOpen,
    onboardingOpen,
    elementInspectorOpen: activeZ !== null,
    currentView: view,
    viewHistory,
  };

  const handleBackAction = useCallback((): boolean => {
    const resolution = resolveBackAction(backSnapshotRef.current);
    if (resolution.kind === 'exit') return false;

    switch (resolution.kind) {
      case 'close-search':
        setSearchOpen(false);
        break;
      case 'close-print':
        setPrintOpen(false);
        break;
      case 'close-theme':
        setThemeOpen(false);
        break;
      case 'close-onboarding':
        dismissOnboarding();
        break;
      case 'close-compound-overlay':
        setCloseCompoundOverlaySignal((n) => n + 1);
        setCompoundOverlayOpen(false);
        break;
      case 'close-element':
        setActiveZ(null);
        break;
      case 'navigate':
        setViewHistory(resolution.nextHistory);
        setView(resolution.nextView);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        break;
    }
    return true;
  }, [dismissOnboarding]);

  // Expose Android WebView bridge hook
  useEffect(() => {
    window.__chematlasHandleBack = handleBackAction;
    return () => {
      delete window.__chematlasHandleBack;
    };
  }, [handleBackAction]);

  // Browser history sentinel so mobile web Back closes modals / returns to previous tab cleanly
  const hasBackTarget = hasAnyOpenBackTarget(backSnapshotRef.current);
  const sentinelArmedRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.history?.pushState) return;
    if (hasBackTarget && !sentinelArmedRef.current) {
      try {
        window.history.pushState({ chematlasGuard: true }, '');
        sentinelArmedRef.current = true;
      } catch {
        // Ignore restricted history APIs
      }
    }
  }, [hasBackTarget]);

  useEffect(() => {
    const onPopState = () => {
      sentinelArmedRef.current = false;
      const handled = handleBackAction();
      if (handled && hasAnyOpenBackTarget(backSnapshotRef.current)) {
        try {
          window.history.pushState({ chematlasGuard: true }, '');
          sentinelArmedRef.current = true;
        } catch {
          // Ignore
        }
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleBackAction]);

  // Listen for live OS/device light-dark theme changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (ev: MediaQueryListEvent) => setSystemIsDark(ev.matches);
    setSystemIsDark(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const insets = getNativeSafeAreaInsets();
    if (!insets) return;
    if (insets.topDp > 0) {
      document.documentElement.style.setProperty('--native-safe-top', `${insets.topDp}px`);
    }
    if (insets.bottomDp > 0) {
      document.documentElement.style.setProperty('--native-safe-bottom', `${insets.bottomDp}px`);
    }
  }, []);

  // Device-aware link drag guard: blocks accidental long-press link/image drag on Android APK &
  // touch mobile browsers while preserving 100% native link dragging on desktop mice & text inputs.
  useEffect(() => {
    const nativeApp = isCapacitorNative();
    if (nativeApp) {
      document.documentElement.setAttribute('data-native-app', '1');
    }

    const resolveTarget = (raw: EventTarget | null): DragElementLike | null => {
      if (!raw) return null;
      if (raw instanceof Element) return raw;
      if (raw instanceof Node) return raw.parentElement;
      return null;
    };

    const onDragStart = (ev: DragEvent) => {
      if (
        shouldPreventLinkDrag({
          isNativeApp: nativeApp,
          isTouchPrimary: isTouchPrimaryDevice(),
          target: resolveTarget(ev.target),
        })
      ) {
        ev.preventDefault();
      }
    };

    const onContextMenu = (ev: MouseEvent) => {
      if (
        shouldPreventLinkContextMenu({
          isNativeApp: nativeApp,
          target: resolveTarget(ev.target),
        })
      ) {
        ev.preventDefault();
      }
    };

    document.addEventListener('dragstart', onDragStart, true);
    if (nativeApp) {
      document.addEventListener('contextmenu', onContextMenu, true);
    }
    return () => {
      document.removeEventListener('dragstart', onDragStart, true);
      if (nativeApp) {
        document.removeEventListener('contextmenu', onContextMenu, true);
      }
    };
  }, []);

  // Remove initial boot transition guard right after the first painted frame
  useEffect(() => {
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        document.documentElement.removeAttribute('data-booting');
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, []);

  useLayoutEffect(() => {
    applyThemeDomState(palette, isDark);
    document.documentElement.style.backgroundColor = '';
    try {
      window.localStorage.setItem('pt-theme-mode', themeMode);
      window.localStorage.setItem('pt-theme', isDark ? 'dark' : 'light');
      window.localStorage.setItem('pt-palette', palette);
    } catch {
      // Ignore storage errors
    }
  }, [isDark, themeMode, palette]);

  // Refresh dynamic wallpaper colors when Android resumes or wallpaper/configuration changes
  useEffect(() => {
    const onNativePaletteChange = () => {
      if (palette !== 'dynamic') return;
      if (!isMaterialYouSupported()) {
        setPalette(DEFAULT_PALETTE_ID);
        return;
      }
      applyThemeDomState('dynamic', isDark);
    };
    window.addEventListener(NATIVE_PALETTE_CHANGE_EVENT, onNativePaletteChange);
    return () => {
      window.removeEventListener(NATIVE_PALETTE_CHANGE_EVENT, onNativePaletteChange);
    };
  }, [palette, isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareList));
    } catch {
      // Ignore storage errors
    }
  }, [compareList]);

  useEffect(() => {
    try {
      window.localStorage.setItem('pt-eq-history', JSON.stringify(eqHistory));
    } catch {
      // Ignore storage errors
    }
  }, [eqHistory]);

  useEffect(() => {
    try {
      window.localStorage.setItem('pt-temp-unit', temperatureUnit);
    } catch {
      // Ignore storage errors
    }
  }, [temperatureUnit]);

  useEffect(() => {
    savePrintPreferences(printPrefs);
  }, [printPrefs]);

  useEffect(() => {
    if (searchOpen) setSearchArmed(true);
  }, [searchOpen]);

  useEffect(() => {
    if (!printOpen || printArmed) return;
    // Defer mounting the hidden 1–7 page PrintRoot until after the modal's opening frames settle
    const timer = window.setTimeout(() => {
      setPrintArmed(true);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [printOpen, printArmed]);

  useEffect(() => {
    const onBeforePrint = () => setPrintArmed(true);
    const onKeyDown = (ev: KeyboardEvent) => {
      if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        setSearchArmed(true);
        setSearchOpen(true);
      }
    };
    window.addEventListener('beforeprint', onBeforePrint);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const toggleCompare = (z: number) => {
    setCompareList((prev) => {
      if (prev.includes(z)) return prev.filter((item) => item !== z);
      if (prev.length >= 4) return prev;
      return [...prev, z];
    });
  };

  const pushEqHistory = (equation: string) => {
    setEqHistory((prev) => [equation, ...prev.filter((item) => item !== equation)].slice(0, 6));
  };

  const activeElement = activeZ !== null ? ELEMENT_BY_Z.get(activeZ) ?? null : null;

  const handleFocusPeriod = (period: number) => {
    setSelectedPeriod(period);
    setSelectedCategory(null);
    navigateToView('table');
  };

  const handleFocusCategory = (category: ElementCategory) => {
    setSelectedCategory(category);
    setSelectedPeriod(null);
    setOverlay('category');
    navigateToView('table');
  };

  const handleOpenTableOverlay = (nextOverlay: TableOverlay) => {
    setOverlay(nextOverlay);
    navigateToView('table');
  };

  const handleTryTemperature = (tempC: number) => {
    setOverlay('temperature');
    setTemperatureC(tempC);
    setPressureAtm(1);
    setSelectedCategory(null);
    setSelectedPeriod(null);
    navigateToView('table');
  };

  const handleTryExceptions = () => {
    setOverlay('category');
    setSelectedCategory(null);
    setSelectedPeriod(null);
    setExceptionsOnly(true);
    navigateToView('table');
  };

  const handleTryComparePair = (pair: [number, number]) => {
    setCompareList((prev) => {
      const merged = [...prev];
      for (const z of pair) {
        if (!merged.includes(z) && merged.length < 4) merged.push(z);
      }
      return merged;
    });
    navigateToView('compare');
  };

  const handleTryCompound = (query: string, cid?: number) => {
    setCompoundReq({ query, cid, nonce: Date.now() });
    navigateToView('compounds');
  };

  const handleCalculateFormula = (formula: string) => {
    setCalcTabReq({ tab: 'molar', formula, nonce: Date.now() });
    navigateToView('calculator');
  };

  const handleTryBalancer = (equation: string) => {
    setBalancerReq({ equation, nonce: Date.now() });
    navigateToView('balancer');
  };

  const handleTrySolubility = (anion: string, cation: string) => {
    setCellReq({ anion, cation, nonce: Date.now() });
    navigateToView('appendix');
  };

  const handleSelectIon = (ionName: string) => {
    setIonReq({ query: ionName, nonce: Date.now() });
    navigateToView('appendix');
  };

  const handleApplyFormula = (target: FormulaActionTarget) => {
    if (target === 'balancer') {
      navigateToView('balancer');
    } else if (target === 'appendix') {
      navigateToView('appendix');
    } else {
      setCalcTabReq({ tab: target, nonce: Date.now() });
      navigateToView('calculator');
    }
  };

  const handleSelectFormula = (query: string) => {
    setFormulaReq({ query, nonce: Date.now() });
    navigateToView('formulas');
  };

  const handleChangeThemeMode = (
    nextMode: ThemeMode,
    trigger?: ThemeTransitionTrigger,
  ) => {
    const nextIsDark = nextMode === 'auto' ? systemIsDark : nextMode === 'dark';
    runCircularThemeTransition({
      trigger,
      visualChange: nextIsDark !== isDark,
      nextPalette: palette,
      nextIsDark,
      applyReactState: () => setThemeMode(nextMode),
    });
  };

  const handleChangePalette = (
    nextPalette: PaletteId,
    trigger?: ThemeTransitionTrigger,
  ) => {
    const resolvedPalette = resolveEffectivePalette(nextPalette);
    runCircularThemeTransition({
      trigger,
      visualChange: resolvedPalette !== palette,
      nextPalette: resolvedPalette,
      nextIsDark: isDark,
      applyReactState: () => setPalette(resolvedPalette),
    });
  };

  return (
    <>
      <div className="screen-only flex min-h-screen flex-col">
      {/* Full-bleed Liquid Glass Top Bar (unified global chrome) */}
      <header className="glass-header no-print sticky top-0 z-40 w-full safe-pt-header">
        <div className="mx-auto max-w-[1440px] px-3 pt-2.5 pb-2 sm:px-5 sm:py-2.5">
          <div className="flex items-center justify-between gap-2 sm:gap-5">
            {/* Zone 1: Periodic-tile brand emblem + ChemAtlas wordmark */}
            <button
              type="button"
              onClick={() => navigateToView('table')}
              aria-label={t('ChemAtlas — Về Bảng tuần hoàn', 'ChemAtlas — Back to Periodic Table')}
              className="group inline-flex cursor-pointer items-center gap-2 font-display text-[15px] font-bold tracking-[-0.02em] text-slate-950 whitespace-nowrap shrink-0 sm:text-lg dark:text-white"
            >
              <span
                aria-hidden="true"
                className="accent-btn relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-xs transition-transform duration-150 group-hover:scale-105 sm:h-7.5 sm:w-7.5"
              >
                <span className="absolute top-[2.5px] left-[3.5px] font-mono text-[6.5px] leading-none font-bold opacity-85">
                  1
                </span>
                <span className="mt-1 font-mono text-[13px] leading-none font-bold sm:text-[14px]">
                  H
                </span>
              </span>
              <span>ChemAtlas</span>
            </button>

            {/* Zone 2 (desktop): 9 clean single-line nav links */}
            <nav
              aria-label={t('Điều hướng chính', 'Main navigation')}
              className="hidden items-center gap-2 xl:gap-3 lg:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToView(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative cursor-pointer py-1 text-[13px] xl:text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'accent-text'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {isEn ? item.labelEn : item.label}
                    {item.id === 'compare' && compareList.length > 0 && (
                      <span className="ml-1 font-mono text-[11px] opacity-75 tabular-nums">
                        ({compareList.length})
                      </span>
                    )}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="accent-bg absolute right-0 bottom-0 left-0 h-[2px] rounded-full"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Unified Global Utilities (VI/EN + Material You Theme + Guide + Command Search) */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <div
                ref={onboardingClusterRef}
                className={`flex items-center gap-1.5 sm:gap-2 rounded-2xl ring-2 ring-offset-2 ring-offset-transparent transition-[box-shadow] duration-[240ms] ease-out ${
                  onboardingOpen ? 'ring-[var(--accent-ring)]' : 'ring-transparent'
                }`}
              >
                <LanguageSwitch />
                <ThemePopover
                  themeMode={themeMode}
                  onChangeThemeMode={handleChangeThemeMode}
                  systemIsDark={systemIsDark}
                  isDark={isDark}
                  palette={palette}
                  onChangePalette={handleChangePalette}
                  compact
                  open={themeOpen}
                  onOpenChange={(nextOpen) => {
                    if (nextOpen && onboardingOpen) dismissOnboarding();
                    setThemeOpen(nextOpen);
                  }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (onboardingOpen) dismissOnboarding();
                    navigateToView('guide');
                  }}
                  aria-current={view === 'guide' ? 'page' : undefined}
                  aria-label={t('Hướng dẫn sử dụng trang web', 'User guide')}
                  title={t('Hướng dẫn sử dụng', 'User guide')}
                  className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 sm:h-9 sm:w-auto sm:px-2.5 sm:text-xs ${
                    view === 'guide'
                      ? 'accent-btn border-transparent shadow-sm'
                      : 'glass-control text-slate-800 dark:text-slate-100'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline lg:hidden 2xl:inline">{t('Hướng dẫn', 'Guide')}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={t('Tìm kiếm nhanh nguyên tố, hợp chất và công thức', 'Quick search elements, compounds, and formulas')}
                title={
                  isTouchDevice
                    ? t('Tìm kiếm nhanh', 'Quick search')
                    : t(`Tìm kiếm nhanh (${quickSearchShortcut})`, `Quick search (${quickSearchShortcut})`)
                }
                className="accent-btn inline-flex h-8 w-8 cursor-pointer items-center justify-center gap-2 rounded-xl text-xs font-semibold shadow-sm whitespace-nowrap shrink-0 sm:h-9 sm:w-auto sm:px-3 xl:px-3.5"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden xl:inline">{t('Tìm nhanh', 'Search')}</span>
                {!isTouchDevice && (
                  <kbd className="hidden rounded border border-white/25 bg-black/15 px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold tracking-tight xl:inline">
                    {quickSearchShortcut}
                  </kbd>
                )}
              </button>
            </div>
          </div>

          {/* Mobile/tablet 9-item single-line scrollable navigation bar with auto-centering & smooth edge dissolve */}
          <div className="mt-1.5 -mx-3 border-t border-slate-900/8 pt-1 sm:-mx-5 lg:hidden dark:border-white/10">
            <div ref={mobileNavMaskRef} className="nav-fade-mask">
              <nav
                ref={mobileNavRef}
                aria-label={t('Điều hướng di động', 'Mobile navigation')}
                className="no-scrollbar flex items-center gap-1 overflow-x-auto px-3 sm:px-5"
              >
                {NAV_ITEMS.map((item) => {
                  const active = view === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToView(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative cursor-pointer px-2.5 py-1.5 text-center text-[11.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'accent-text'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isEn ? item.shortLabelEn : item.shortLabel}
                      {item.id === 'compare' && compareList.length > 0 && (
                        <span className="ml-0.5 font-mono text-[9.5px] opacity-75 tabular-nums">
                          ({compareList.length})
                        </span>
                      )}
                      {active && (
                        <span
                          aria-hidden="true"
                          className="accent-bg absolute right-2 bottom-0 left-2 h-[2px] rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 pt-3 pb-6 sm:px-5 sm:pt-4 sm:pb-8">
        {view === 'table' && (
          <PeriodicTableView
            overlay={overlay}
            onChangeOverlay={setOverlay}
            temperatureC={temperatureC}
            onChangeTemperature={setTemperatureC}
            temperatureUnit={temperatureUnit}
            onChangeTemperatureUnit={setTemperatureUnit}
            pressureAtm={pressureAtm}
            onChangePressure={setPressureAtm}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            selectedPeriod={selectedPeriod}
            onSelectPeriod={setSelectedPeriod}
            exceptionsOnly={exceptionsOnly}
            onToggleExceptions={() => setExceptionsOnly((prev) => !prev)}
            isDark={isDark}
            compareList={compareList}
            onOpenElement={(z) => setActiveZ(z)}
            onOpenPrint={() => setPrintOpen(true)}
          />
        )}

        {view !== 'table' && (
          <Suspense fallback={<ViewLoadingSkeleton />}>
            {view === 'handbook' && (
              <HandbookView
                compareList={compareList}
                onToggleCompare={toggleCompare}
                onOpenElement={(z) => setActiveZ(z)}
              />
            )}

            {view === 'compare' && (
              <CompareView
                compareList={compareList}
                onToggleCompare={toggleCompare}
                onOpenElement={(z) => setActiveZ(z)}
              />
            )}

            {view === 'compounds' && (
              <CompoundsView
                initialCompoundRequest={compoundReq}
                onCalculateFormula={handleCalculateFormula}
                onOverlayOpenChange={setCompoundOverlayOpen}
                closeOverlaySignal={closeCompoundOverlaySignal}
              />
            )}

            {view === 'balancer' && (
              <BalancerView
                history={eqHistory}
                onPushHistory={pushEqHistory}
                onClearHistory={() => setEqHistory([])}
                onOpenElement={(z) => setActiveZ(z)}
                initialEquationRequest={balancerReq}
              />
            )}

            {view === 'calculator' && (
              <CalculatorView
                onOpenElement={(z) => setActiveZ(z)}
                onNavigateView={(nextView) => navigateToView(nextView)}
                initialTabRequest={calcTabReq}
              />
            )}

            {view === 'formulas' && (
              <FormulasView
                onApplyFormula={handleApplyFormula}
                onOpenCalculator={() => navigateToView('calculator')}
                initialQueryRequest={formulaReq}
              />
            )}

            {view === 'practice' && (
              <PracticeView
                onOpenElement={(z) => setActiveZ(z)}
              />
            )}

            {view === 'appendix' && (
              <AppendixView
                onOpenElement={(z) => setActiveZ(z)}
                onOpenTableOverlay={handleOpenTableOverlay}
                initialIonQuery={ionReq}
                initialCellRequest={cellReq}
              />
            )}

            {view === 'guide' && (
              <GuideView
                onNavigateView={(nextView) => navigateToView(nextView)}
                onOpenSearch={() => setSearchOpen(true)}
                onTryTemperature={handleTryTemperature}
                onTryExceptions={handleTryExceptions}
                onTryElement={(z) => setActiveZ(z)}
                onTryComparePair={handleTryComparePair}
                onTryCompound={handleTryCompound}
                onTryBalancer={handleTryBalancer}
                onTrySolubility={handleTrySolubility}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Minimal Global Footer */}
      <footer className="no-print mx-auto w-full max-w-[1440px] px-3 safe-pb-main sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-900/8 pt-4 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display font-semibold text-slate-700 dark:text-slate-200">
              ChemAtlas
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t('Chuẩn IUPAC / CIAAW 2024 & GDPT 2018', 'IUPAC / CIAAW 2024 Standard')}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">MIT License</span>
          </div>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t(
              'Xem mã nguồn mở ChemAtlas trên GitHub',
              'View ChemAtlas open-source repository on GitHub',
            )}
            className="inline-flex items-center gap-1.5 font-medium text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="h-4 w-4 shrink-0"
            >
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
            </svg>
            <span>{t('Mã nguồn mở trên GitHub', 'Open Source on GitHub')}</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
          </a>
        </div>
      </footer>

      {/* Element Inspector Slide-over */}
      <ElementInspector
        element={activeElement}
        temperatureC={temperatureC}
        temperatureUnit={temperatureUnit}
        pressureAtm={pressureAtm}
        compareList={compareList}
        onClose={() => setActiveZ(null)}
        onSelectZ={(z) => setActiveZ(z)}
        onToggleCompare={toggleCompare}
        onFocusPeriod={handleFocusPeriod}
        onFocusCategory={handleFocusCategory}
        blocked={searchOpen || printOpen || themeOpen}
      />

      {/* Quick Search Palette */}
      {(searchArmed || searchOpen) && (
        <Suspense fallback={null}>
          <QuickSearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectElement={(z) => setActiveZ(z)}
            onSelectCompound={handleTryCompound}
            onNavigateView={(nextView) => navigateToView(nextView)}
            onSelectIon={handleSelectIon}
            onSelectFormula={handleSelectFormula}
          />
        </Suspense>
      )}

      {/* Print Options & Scaled Preview Dialog */}
      {printOpen && (
        <Suspense fallback={null}>
          <PrintModal
            open={printOpen}
            layout={printPrefs.layout}
            ink={printPrefs.ink}
            onChangeLayout={(layout) => setPrintPrefs((prev) => ({ ...prev, layout }))}
            onChangeInk={(ink) => setPrintPrefs((prev) => ({ ...prev, ink }))}
            onPreparePrint={() => setPrintArmed(true)}
            onClose={() => setPrintOpen(false)}
          />
        </Suspense>
      )}

      {/* First-Visit Bilingual Toolbar Coachmark */}
      <OnboardingCoachmark
        open={onboardingOpen && !searchOpen && !printOpen && !themeOpen && activeZ === null}
        anchorRef={onboardingClusterRef}
        onDismiss={dismissOnboarding}
      />

      {/* Offline banner (shown only when disconnected) */}
      <OfflineBanner />
    </div>

    {/* Dedicated Print-Only Sheets (lazy-mounted on idle after modal opens, print intent, or beforeprint) */}
    {printArmed && (
      <Suspense fallback={null}>
        <PrintRoot layout={printPrefs.layout} ink={printPrefs.ink} />
      </Suspense>
    )}
  </>
  );
}
