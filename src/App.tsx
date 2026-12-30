/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import type { CalculatorTabId } from './components/CalculatorView';
import { ElementInspector } from './components/ElementInspector';
import { OfflineBanner } from './components/OfflineBanner';
import { PeriodicTableView } from './components/PeriodicTableView';
import { ThemePopover } from './components/ThemePopover';
import { LanguageSwitch, useI18n } from './i18n/I18nContext';
import { ELEMENT_BY_Z } from './data/elements';
import { DEFAULT_PALETTE_ID, isValidPaletteId } from './data/palettes';
import type { FormulaActionTarget } from './data/formulas';
import {
  getNativeSafeAreaInsets,
  isMaterialYouSupported,
  NATIVE_PALETTE_CHANGE_EVENT,
  resolveEffectivePalette,
} from './utils/platform';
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

function ViewLoadingSkeleton() {
  return (
    <div
      aria-busy="true"
      className="glass-panel animate-pulse rounded-3xl p-5 sm:p-7"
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
  const [view, setView] = useState<AppView>('table');
  const [overlay, setOverlay] = useState<TableOverlay>('category');
  const [temperatureC, setTemperatureC] = useState<number>(25);
  const [temperatureUnit, setTemperatureUnit] = useState<TemperatureUnit>(getInitialTemperatureUnit);
  const [pressureAtm, setPressureAtm] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<ElementCategory | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
  const [exceptionsOnly, setExceptionsOnly] = useState<boolean>(false);
  const [activeZ, setActiveZ] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchArmed, setSearchArmed] = useState<boolean>(false);
  const [printOpen, setPrintOpen] = useState<boolean>(false);
  const [printArmed, setPrintArmed] = useState<boolean>(false);
  const [printPrefs, setPrintPrefs] = useState<PrintPreferences>(loadPrintPreferences);
  const [balancerReq, setBalancerReq] = useState<{ equation: string; nonce: number } | null>(null);
  const [ionReq, setIonReq] = useState<{ query: string; nonce: number } | null>(null);
  const [cellReq, setCellReq] = useState<{ anion: string; cation: string; nonce: number } | null>(null);
  const [calcTabReq, setCalcTabReq] = useState<{ tab: CalculatorTabId; nonce: number } | null>(null);
  const [formulaReq, setFormulaReq] = useState<{ query: string; nonce: number } | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(getInitialThemeMode);
  const [systemIsDark, setSystemIsDark] = useState<boolean>(getSystemDark);
  const [palette, setPalette] = useState<PaletteId>(getInitialPalette);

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

  useEffect(() => {
    applyThemeDomState(palette, isDark);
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

  // Clear inline critical boot background once stylesheet rules control canvas
  useEffect(() => {
    document.documentElement.style.backgroundColor = '';
  }, []);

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
    if (printOpen) setPrintArmed(true);
  }, [printOpen]);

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
    setView('table');
  };

  const handleFocusCategory = (category: ElementCategory) => {
    setSelectedCategory(category);
    setSelectedPeriod(null);
    setOverlay('category');
    setView('table');
  };

  const handleOpenTableOverlay = (nextOverlay: TableOverlay) => {
    setOverlay(nextOverlay);
    setView('table');
  };

  const handleTryTemperature = (tempC: number) => {
    setOverlay('temperature');
    setTemperatureC(tempC);
    setPressureAtm(1);
    setSelectedCategory(null);
    setSelectedPeriod(null);
    setView('table');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTryExceptions = () => {
    setOverlay('category');
    setSelectedCategory(null);
    setSelectedPeriod(null);
    setExceptionsOnly(true);
    setView('table');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTryComparePair = (pair: [number, number]) => {
    setCompareList((prev) => {
      const merged = [...prev];
      for (const z of pair) {
        if (!merged.includes(z) && merged.length < 4) merged.push(z);
      }
      return merged;
    });
    setView('compare');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTryBalancer = (equation: string) => {
    setBalancerReq({ equation, nonce: Date.now() });
    setView('balancer');
  };

  const handleTrySolubility = (anion: string, cation: string) => {
    setCellReq({ anion, cation, nonce: Date.now() });
    setView('appendix');
  };

  const handleSelectIon = (ionName: string) => {
    setIonReq({ query: ionName, nonce: Date.now() });
    setView('appendix');
  };

  const handleApplyFormula = (target: FormulaActionTarget) => {
    if (target === 'balancer') {
      setView('balancer');
    } else if (target === 'appendix') {
      setView('appendix');
    } else {
      setCalcTabReq({ tab: target, nonce: Date.now() });
      setView('calculator');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectFormula = (query: string) => {
    setFormulaReq({ query, nonce: Date.now() });
    setView('formulas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const appearanceControl = (
    <ThemePopover
      themeMode={themeMode}
      onChangeThemeMode={handleChangeThemeMode}
      systemIsDark={systemIsDark}
      isDark={isDark}
      palette={palette}
      onChangePalette={handleChangePalette}
    />
  );

  return (
    <>
      <div className="screen-only min-h-screen">
      {/* Full-bleed Liquid Glass Top Bar (fills seamlessly behind status bar) */}
      <header className="glass-header no-print sticky top-0 z-40 w-full safe-pt-header">
        <div className="mx-auto max-w-[1440px] px-3 pt-2.5 pb-2 sm:px-5 sm:py-2.5">
          <div className="flex items-center justify-between gap-2 sm:gap-8">
            {/* Zone 1: Periodic-tile brand emblem + ChemAtlas wordmark */}
            <button
              type="button"
              onClick={() => setView('table')}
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
              className="hidden items-center gap-2 xl:gap-3.5 lg:flex"
            >
              {NAV_ITEMS.map((item) => {
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setView(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative cursor-pointer py-1 text-[13px] xl:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

            {/* Zone 3: VI/EN Switch + Guide + Primary Search action */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <LanguageSwitch />
              <button
                type="button"
                onClick={() => setView('guide')}
                aria-current={view === 'guide' ? 'page' : undefined}
                aria-label={t('Hướng dẫn sử dụng trang web', 'User guide')}
                title={t('Hướng dẫn sử dụng', 'User guide')}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-2 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 sm:h-9 sm:px-2.5 xl:px-3 sm:text-xs ${
                  view === 'guide'
                    ? 'accent-btn border-transparent shadow-sm'
                    : 'border-slate-900/12 bg-white/70 text-slate-800 hover:bg-white dark:border-white/15 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline lg:hidden xl:inline">{t('Hướng dẫn', 'Guide')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label={t('Tìm kiếm nhanh nguyên tố', 'Quick search elements')}
                className="accent-btn inline-flex h-8 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-xs font-semibold shadow-sm whitespace-nowrap shrink-0 sm:h-9 sm:px-3 xl:px-3.5"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{t('Tìm kiếm', 'Search')}</span>
              </button>
            </div>
          </div>

          {/* Mobile/tablet 8-item single-line scrollable navigation bar */}
          <nav
            aria-label={t('Điều hướng di động', 'Mobile navigation')}
            className="no-scrollbar mt-1.5 flex items-center gap-1 overflow-x-auto border-t border-slate-900/8 pt-1 lg:hidden dark:border-white/10"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative cursor-pointer px-2.5 py-1.5 text-center text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
      </header>

      {/* Main Content Stage */}
      <main className="mx-auto max-w-[1440px] px-3 pt-3 safe-pb-main sm:px-5 sm:pt-4">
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
            appearanceControl={appearanceControl}
          />
        )}

        {view !== 'table' && (
          <Suspense fallback={<ViewLoadingSkeleton />}>
            {view === 'handbook' && (
              <HandbookView
                compareList={compareList}
                onToggleCompare={toggleCompare}
                onOpenElement={(z) => setActiveZ(z)}
                appearanceControl={appearanceControl}
              />
            )}

            {view === 'compare' && (
              <CompareView
                compareList={compareList}
                onToggleCompare={toggleCompare}
                onOpenElement={(z) => setActiveZ(z)}
                appearanceControl={appearanceControl}
              />
            )}

            {view === 'compounds' && (
              <CompoundsView appearanceControl={appearanceControl} />
            )}

            {view === 'balancer' && (
              <BalancerView
                history={eqHistory}
                onPushHistory={pushEqHistory}
                onClearHistory={() => setEqHistory([])}
                onOpenElement={(z) => setActiveZ(z)}
                toolbarTrailing={appearanceControl}
                initialEquationRequest={balancerReq}
              />
            )}

            {view === 'calculator' && (
              <CalculatorView
                onOpenElement={(z) => setActiveZ(z)}
                onNavigateView={(nextView) => {
                  setView(nextView);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                appearanceControl={appearanceControl}
                initialTabRequest={calcTabReq}
              />
            )}

            {view === 'formulas' && (
              <FormulasView
                onApplyFormula={handleApplyFormula}
                onOpenCalculator={() => {
                  setView('calculator');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                appearanceControl={appearanceControl}
                initialQueryRequest={formulaReq}
              />
            )}

            {view === 'practice' && (
              <PracticeView
                onOpenElement={(z) => setActiveZ(z)}
                appearanceControl={appearanceControl}
              />
            )}

            {view === 'appendix' && (
              <AppendixView
                onOpenElement={(z) => setActiveZ(z)}
                onOpenTableOverlay={handleOpenTableOverlay}
                appearanceControl={appearanceControl}
                initialIonQuery={ionReq}
                initialCellRequest={cellReq}
              />
            )}

            {view === 'guide' && (
              <GuideView
                onNavigateView={(nextView) => {
                  setView(nextView);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenSearch={() => setSearchOpen(true)}
                onTryTemperature={handleTryTemperature}
                onTryExceptions={handleTryExceptions}
                onTryElement={(z) => setActiveZ(z)}
                onTryComparePair={handleTryComparePair}
                onTryBalancer={handleTryBalancer}
                onTrySolubility={handleTrySolubility}
                appearanceControl={appearanceControl}
              />
            )}
          </Suspense>
        )}
      </main>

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
        blocked={searchOpen || printOpen}
      />

      {/* Quick Search Palette */}
      {(searchArmed || searchOpen) && (
        <Suspense fallback={null}>
          <QuickSearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectElement={(z) => setActiveZ(z)}
            onNavigateView={(nextView) => setView(nextView)}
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
            onClose={() => setPrintOpen(false)}
          />
        </Suspense>
      )}

      {/* Offline banner (shown only when disconnected) */}
      <OfflineBanner />
    </div>

    {/* Dedicated Print-Only Sheets (lazy-mounted on print intent or beforeprint) */}
    {(printArmed || printOpen) && (
      <Suspense fallback={null}>
        <PrintRoot layout={printPrefs.layout} ink={printPrefs.ink} />
      </Suspense>
    )}
  </>
  );
}
