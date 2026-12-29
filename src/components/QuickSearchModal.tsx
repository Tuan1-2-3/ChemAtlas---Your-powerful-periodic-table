import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { ION_ITEMS } from '../data/appendix';
import { ELEMENTS } from '../data/elements';
import { CHEMISTRY_FORMULAS } from '../data/formulas';
import { getCategoryLabel } from '../i18n/appendixEn';
import { getLocalizedFormula } from '../i18n/formulasEn';
import { useI18n } from '../i18n/I18nContext';
import type { AppView, ChemicalElement } from '../types/chemistry';
import { filterElements, stripVietnameseDiacritics } from '../utils/chemistry';
import { CATEGORY_STYLES } from '../utils/theme';
import { MathTex } from './MathTex';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectElement: (z: number) => void;
  onNavigateView: (view: AppView) => void;
  onSelectIon?: (ionName: string) => void;
  onSelectFormula?: (query: string) => void;
}

export function QuickSearchModal({
  open,
  onClose,
  onSelectElement,
  onNavigateView,
  onSelectIon,
  onSelectFormula,
}: QuickSearchModalProps) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = setTimeout(() => inputRef.current?.focus(), 30);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const elementMatches = useMemo<ChemicalElement[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return ELEMENTS.slice(0, 8);
    const filtered = filterElements(ELEMENTS, { query: trimmed });
    return filtered.slice(0, 10);
  }, [query]);

  const ionMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const norm = stripVietnameseDiacritics(trimmed);
    return ION_ITEMS.filter(
      (ion) =>
        stripVietnameseDiacritics(ion.name).includes(norm) ||
        stripVietnameseDiacritics(ion.formula).includes(norm),
    ).slice(0, 5);
  }, [query]);

  const formulaMatches = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const norm = stripVietnameseDiacritics(trimmed);
    const lower = trimmed.toLowerCase();
    return CHEMISTRY_FORMULAS.map((f) => getLocalizedFormula(f, lang))
      .filter((f) => {
        const hay = [f.title, f.equation, ...(f.keywords ?? [])].join(' ');
        return (
          hay.toLowerCase().includes(lower) ||
          stripVietnameseDiacritics(hay).includes(norm)
        );
      })
      .slice(0, 4);
  }, [query, lang]);

  if (!open) return null;

  return (
    <div
      className="safe-modal-pad-top fixed inset-0 z-[60] flex items-start justify-center bg-slate-950/38 px-4"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Tìm kiếm nhanh nguyên tố và ion', 'Quick search elements, ions & formulas')}
        className="glass-strong safe-modal-card flex w-full max-w-xl flex-col overflow-hidden rounded-3xl text-slate-900 dark:text-slate-100"
      >
        <div className="flex items-center gap-3 border-b border-slate-900/10 px-5 py-3.5 dark:border-white/10">
          <Search className="h-4.5 w-4.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <label htmlFor="quick-search-input" className="sr-only">
            {t('Tìm nguyên tố, số hiệu Z hoặc gốc acid', 'Search element, atomic number Z, ion, or formula')}
          </label>
          <input
            ref={inputRef}
            id="quick-search-input"
            type="text"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter' && elementMatches.length > 0) {
                onSelectElement(elementMatches[0].z);
                onClose();
              }
            }}
            placeholder={t(
              'Tìm: Fe, Sắt, Iron, 26, nitrate, SO4...',
              'Search: Fe, Iron, 26, nitrate, SO4, yield...',
            )}
            className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng hộp tìm kiếm', 'Close search')}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="soft-scroll max-h-[60dvh] overflow-y-auto p-3">
          {elementMatches.length === 0 && ionMatches.length === 0 && formulaMatches.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(`Không tìm thấy kết quả phù hợp với “${query}”.`, `No matches found for “${query}”.`)}
            </p>
          ) : (
            <div className="space-y-4">
              {elementMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {query.trim()
                      ? t(`Nguyên tố (${elementMatches.length})`, `Elements (${elementMatches.length})`)
                      : t('Nguyên tố tiêu biểu', 'Featured elements')}
                  </div>
                  <div className="space-y-1">
                    {elementMatches.map((el) => {
                      const st = CATEGORY_STYLES[el.category];
                      return (
                        <button
                          key={el.z}
                          type="button"
                          onClick={() => {
                            onSelectElement(el.z);
                            onClose();
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-bold text-sm ${st.tile}`}
                            >
                              {el.symbol}
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold">
                                {el.iupac}{' '}
                                {lang === 'vi' && (
                                  <span className="font-normal text-slate-500 dark:text-slate-400">
                                    · {el.vnName}
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {getCategoryLabel(el.category, lang)} · {t('CK', 'Period')} {el.period} ·{' '}
                                {t('Hóa trị', 'Valence')} {el.valencePlain}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                            Z = {el.z}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {ionMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t('Gốc acid & ion đa nguyên tử', 'Acid radicals & polyatomic ions')}
                  </div>
                  <div className="space-y-1">
                    {ionMatches.map((ion) => (
                      <button
                        key={`${ion.formula}-${ion.name}`}
                        type="button"
                        onClick={() => {
                          if (onSelectIon) {
                            onSelectIon(ion.name);
                          } else {
                            onNavigateView('appendix');
                          }
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-2xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <div className="text-sm font-semibold">
                          <span className="accent-text font-mono">
                            {ion.formula}
                          </span>{' '}
                          <span className="font-normal text-slate-600 dark:text-slate-300">
                            · {ion.name}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {t('Hóa trị', 'Valence')} {ion.valence} ({ion.charge})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {formulaMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t('Công thức hóa học', 'Chemistry formulas')}
                  </div>
                  <div className="space-y-1">
                    {formulaMatches.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          if (onSelectFormula) {
                            onSelectFormula(f.title);
                          } else {
                            onNavigateView('formulas');
                          }
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold">{f.title}</div>
                          <div className="accent-text mt-0.5 truncate text-xs">
                            <MathTex tex={f.latex} label={f.equation} />
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          {t('Công thức →', 'Formula →')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
