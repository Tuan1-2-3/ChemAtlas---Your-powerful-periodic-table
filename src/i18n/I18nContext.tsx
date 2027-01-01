import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  detectPrimaryBrowserLanguage,
  readSavedLanguage,
  resolveInitialLanguage,
  saveManualLanguage,
  type AppLanguage,
} from '../utils/languageDetect';

export type Language = AppLanguage;

export const APP_TITLES: Record<Language, string> = {
  vi: 'ChemAtlas — Bảng Tuần Hoàn 118 Nguyên Tố, Tra Cứu Chất 2D/3D',
  en: 'ChemAtlas — Interactive Periodic Table & 2D/3D Molecules',
};

export const APP_DESCRIPTIONS: Record<Language, string> = {
  vi: 'Bảng tuần hoàn 118 nguyên tố chuẩn IUPAC/GDPT 2018: tra cứu chất 2D/3D, cân bằng phương trình, máy tính hóa học, phụ lục A–I và luyện tập miễn phí.',
  en: 'Interactive 118-element periodic table with 2D/3D compound lookup, equation balancer, stoichiometry calculator, appendices A–I, and free quizzes.',
};

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'vi';
  return resolveInitialLanguage(window.localStorage, window.navigator).lang;
}

interface I18nContextValue {
  lang: Language;
  isEn: boolean;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (vi: string, en: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'vi',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  t: (vi) => vi,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = APP_TITLES[lang];
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', APP_DESCRIPTIONS[lang]);
    const ogTitleEl = document.querySelector('meta[property="og:title"]');
    if (ogTitleEl) ogTitleEl.setAttribute('content', APP_TITLES[lang]);
    const ogDescEl = document.querySelector('meta[property="og:description"]');
    if (ogDescEl) ogDescEl.setAttribute('content', APP_DESCRIPTIONS[lang]);
    const twTitleEl = document.querySelector('meta[name="twitter:title"]');
    if (twTitleEl) twTitleEl.setAttribute('content', APP_TITLES[lang]);
    const twDescEl = document.querySelector('meta[name="twitter:description"]');
    if (twDescEl) twDescEl.setAttribute('content', APP_DESCRIPTIONS[lang]);
  }, [lang]);

  // Follow browser/OS primary language changes while the user has not manually chosen VI/EN
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLanguageChange = () => {
      if (readSavedLanguage(window.localStorage) !== null) return;
      setLangState(detectPrimaryBrowserLanguage(window.navigator));
    };
    window.addEventListener('languagechange', onLanguageChange);
    return () => window.removeEventListener('languagechange', onLanguageChange);
  }, []);

  const setLang = useCallback((next: Language) => {
    saveManualLanguage(next, typeof window !== 'undefined' ? window.localStorage : null);
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'vi' ? 'en' : 'vi';
      saveManualLanguage(next, typeof window !== 'undefined' ? window.localStorage : null);
      return next;
    });
  }, []);

  const t = useCallback((vi: string, en: string) => (lang === 'en' ? en : vi), [lang]);

  const value = useMemo<I18nContextValue>(
    () => ({
      lang,
      isEn: lang === 'en',
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}

interface LanguageSwitchProps {
  /** Render slightly larger variant inside menus/popovers */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Accessible VI / EN toggle switch (`role="switch"`) with smooth sliding knob.
 */
export function LanguageSwitch({ size = 'sm', className = '' }: LanguageSwitchProps) {
  const { isEn, toggleLang } = useI18n();

  const ariaLabel = isEn
    ? 'Switch language to Vietnamese (currently English)'
    : 'Chuyển sang tiếng Anh (hiện tại tiếng Việt)';

  const isSm = size === 'sm';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isEn}
      aria-label={ariaLabel}
      title={isEn ? 'English — Click to switch to Tiếng Việt' : 'Tiếng Việt — Nhấn để chuyển sang English'}
      onClick={toggleLang}
      className={`group relative inline-flex cursor-pointer items-center rounded-full border border-slate-900/12 bg-white/70 p-0.5 font-mono text-[10px] font-bold tracking-tight transition-colors select-none hover:bg-white dark:border-white/15 dark:bg-slate-800/75 dark:hover:bg-slate-800 shrink-0 ${
        isSm ? 'h-8 w-[64px] sm:h-9 sm:w-[68px]' : 'h-9 w-[72px]'
      } ${className}`}
    >
      {/* Sliding active thumb */}
      <span
        aria-hidden="true"
        className={`accent-bg pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full shadow-sm transition-transform duration-200 ease-out ${
          isEn ? 'translate-x-full' : 'translate-x-0'
        }`}
      />
      <span
        aria-hidden="true"
        className={`relative z-10 flex w-1/2 items-center justify-center transition-colors ${
          !isEn ? 'text-white dark:text-slate-950' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        VI
      </span>
      <span
        aria-hidden="true"
        className={`relative z-10 flex w-1/2 items-center justify-center transition-colors ${
          isEn ? 'text-white dark:text-slate-950' : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        EN
      </span>
    </button>
  );
}
