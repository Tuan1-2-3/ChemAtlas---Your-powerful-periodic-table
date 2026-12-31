import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, FlaskConical, Search, Star, X } from 'lucide-react';
import { ION_ITEMS } from '../data/appendix';
import { ELEMENTS } from '../data/elements';
import { CHEMISTRY_FORMULAS } from '../data/formulas';
import { getCategoryLabel } from '../i18n/appendixEn';
import { getLocalizedFormula } from '../i18n/formulasEn';
import { useI18n } from '../i18n/I18nContext';
import type { AppView, ChemicalElement } from '../types/chemistry';
import { filterElements, stripVietnameseDiacritics } from '../utils/chemistry';
import {
  formatFormulaSubscripts,
  loadCompoundFavorites,
  loadCompoundHistory,
  searchLocalCompounds,
  type CompoundFavoriteItem,
  type CompoundHistoryItem,
  type LocalCompoundMatch,
} from '../utils/compoundHelpers';
import { CATEGORY_STYLES } from '../utils/theme';
import { MathTex } from './MathTex';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectElement: (z: number) => void;
  onNavigateView: (view: AppView) => void;
  onSelectIon?: (ionName: string) => void;
  onSelectFormula?: (query: string) => void;
  onSelectCompound?: (query: string, cid?: number) => void;
}

export type QuickSearchEnterAction =
  | { kind: 'element'; z: number }
  | { kind: 'compound'; query: string; cid?: number }
  | { kind: 'ion'; name: string }
  | { kind: 'formula'; title: string }
  | { kind: 'pubchem-fallback'; query: string }
  | null;

export function resolveQuickSearchEnterAction(params: {
  query: string;
  elementMatches: readonly ChemicalElement[];
  compoundMatches: readonly LocalCompoundMatch[];
  ionMatches: ReadonlyArray<{ name: string }>;
  formulaMatches: ReadonlyArray<{ title: string }>;
}): QuickSearchEnterAction {
  const trimmed = params.query.trim();
  if (!trimmed) {
    if (params.elementMatches.length > 0) {
      return { kind: 'element', z: params.elementMatches[0].z };
    }
    return null;
  }
  if (params.elementMatches.length > 0) {
    return { kind: 'element', z: params.elementMatches[0].z };
  }
  if (params.compoundMatches.length > 0) {
    const first = params.compoundMatches[0];
    return { kind: 'compound', query: first.query, cid: first.cid };
  }
  if (params.ionMatches.length > 0) {
    return { kind: 'ion', name: params.ionMatches[0].name };
  }
  if (params.formulaMatches.length > 0) {
    return { kind: 'formula', title: params.formulaMatches[0].title };
  }
  if (trimmed.length >= 2) {
    return { kind: 'pubchem-fallback', query: trimmed };
  }
  return null;
}

export function QuickSearchModal({
  open,
  onClose,
  onSelectElement,
  onNavigateView,
  onSelectIon,
  onSelectFormula,
  onSelectCompound,
}: QuickSearchModalProps) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState<CompoundFavoriteItem[]>([]);
  const [recentCompounds, setRecentCompounds] = useState<CompoundHistoryItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Only reset query and refresh saved compound stores when modal genuinely transitions closed -> open
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setFavorites(loadCompoundFavorites());
    setRecentCompounds(loadCompoundHistory());
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.stopPropagation();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const elementMatches = useMemo<ChemicalElement[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) return ELEMENTS.slice(0, 6);
    const filtered = filterElements(ELEMENTS, { query: trimmed });
    return filtered.slice(0, 8);
  }, [query]);

  const compoundMatches = useMemo<LocalCompoundMatch[]>(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return favorites.slice(0, 3).map((fav) => ({
        query: fav.query || fav.title,
        label: fav.title,
        formula: fav.molecularFormula,
        cid: fav.cid,
        source: 'favorite' as const,
      }));
    }
    return searchLocalCompounds(trimmed, favorites, recentCompounds, lang, 5);
  }, [query, favorites, recentCompounds, lang]);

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

  const trimmedQuery = query.trim();
  const showPubChemFallback = trimmedQuery.length >= 2 && Boolean(onSelectCompound);

  const handleOpenCompound = (compoundQuery: string, cid?: number) => {
    if (onSelectCompound) {
      onSelectCompound(compoundQuery, cid);
    } else {
      onNavigateView('compounds');
    }
    onClose();
  };

  const handleEnter = () => {
    const action = resolveQuickSearchEnterAction({
      query,
      elementMatches,
      compoundMatches,
      ionMatches,
      formulaMatches,
    });
    if (!action) return;
    if (action.kind === 'element') {
      onSelectElement(action.z);
      onClose();
    } else if (action.kind === 'compound') {
      handleOpenCompound(action.query, action.cid);
    } else if (action.kind === 'ion') {
      if (onSelectIon) onSelectIon(action.name);
      else onNavigateView('appendix');
      onClose();
    } else if (action.kind === 'formula') {
      if (onSelectFormula) onSelectFormula(action.title);
      else onNavigateView('formulas');
      onClose();
    } else if (action.kind === 'pubchem-fallback') {
      handleOpenCompound(action.query);
    }
  };

  if (!open) return null;

  return (
    <div
      className="safe-modal-pad-top fixed inset-0 z-[60] flex items-start justify-center bg-slate-950/42 px-3 backdrop-blur-[2px] sm:px-4"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Tìm kiếm nhanh nguyên tố, hợp chất, ion và công thức', 'Quick search elements, compounds, ions & formulas')}
        className="glass-strong safe-modal-card flex w-full max-w-xl flex-col overflow-hidden rounded-2xl text-slate-900 dark:text-slate-100"
      >
        <div className="flex items-center gap-3 border-b border-slate-900/10 px-4 py-3.5 sm:px-5 dark:border-white/10">
          <Search className="h-4.5 w-4.5 shrink-0 text-slate-500 dark:text-slate-400" />
          <label htmlFor="quick-search-input" className="sr-only">
            {t('Tìm nguyên tố, hợp chất, gốc acid hoặc công thức', 'Search element, compound, ion, or formula')}
          </label>
          <input
            ref={inputRef}
            id="quick-search-input"
            type="text"
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') {
                ev.preventDefault();
                handleEnter();
              }
            }}
            placeholder={t(
              'Tìm: Fe, aspirin, H₂SO₄, nitrate, nồng độ...',
              'Search: Fe, aspirin, H₂SO₄, nitrate, yield...',
            )}
            className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng hộp tìm kiếm', 'Close search')}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 sm:h-8 sm:w-8 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="soft-scroll max-h-[62dvh] overflow-y-auto p-3">
          {elementMatches.length === 0 &&
          compoundMatches.length === 0 &&
          ionMatches.length === 0 &&
          formulaMatches.length === 0 &&
          !showPubChemFallback ? (
            <p className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t(`Không tìm thấy kết quả phù hợp với “${query}”.`, `No matches found for “${query}”.`)}
            </p>
          ) : (
            <div className="space-y-4">
              {/* Elements */}
              {elementMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    {trimmedQuery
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
                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg border text-xs font-extrabold ${st.tile}`}
                            >
                              <span className="font-mono text-[8px] leading-none opacity-75">
                                {el.z}
                              </span>
                              <span className="leading-none">{el.symbol}</span>
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-bold text-slate-950 dark:text-white">
                                {el.iupac}{' '}
                                {lang === 'vi' && (
                                  <span className="font-normal text-slate-500 dark:text-slate-400">
                                    · {el.vnName}
                                  </span>
                                )}
                              </div>
                              <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {getCategoryLabel(el.category, lang)} · Aᵣ {el.mass}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                            {t('CK', 'P')} {el.period}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compounds (Favorites, History, Presets, Aliases) */}
              {compoundMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    {trimmedQuery
                      ? t(`Hợp chất 2D/3D (${compoundMatches.length})`, `Compounds 2D/3D (${compoundMatches.length})`)
                      : t('Hợp chất đã lưu', 'Saved compounds')}
                  </div>
                  <div className="space-y-1">
                    {compoundMatches.map((item) => (
                      <button
                        key={`${item.source}-${item.cid ?? item.query}`}
                        type="button"
                        onClick={() => handleOpenCompound(item.query, item.cid)}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="accent-soft flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border">
                            {item.source === 'favorite' ? (
                              <Star className="h-4 w-4 fill-current" />
                            ) : item.source === 'history' ? (
                              <Clock className="h-4 w-4" />
                            ) : (
                              <FlaskConical className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-slate-950 dark:text-white">
                              {item.label}
                            </div>
                            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {item.source === 'favorite'
                                ? t('Đã lưu ngoại tuyến', 'Saved offline')
                                : item.source === 'history'
                                  ? t('Tra gần đây', 'Recent lookup')
                                  : t('Mở cấu trúc 2D/3D', 'Open 2D/3D structure')}
                            </div>
                          </div>
                        </div>
                        {item.formula && (
                          <span className="shrink-0 font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                            {formatFormulaSubscripts(item.formula)}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Polyatomic Ions */}
              {ionMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    {t('Gốc acid & Ion đa nguyên tử', 'Polyatomic ions & acid radicals')}
                  </div>
                  <div className="space-y-1">
                    {ionMatches.map((ion) => (
                      <button
                        key={ion.formula}
                        type="button"
                        onClick={() => {
                          if (onSelectIon) onSelectIon(ion.name);
                          else onNavigateView('appendix');
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-sm font-bold text-slate-950 dark:text-white">
                            {ion.formula}
                          </span>{' '}
                          <span className="text-sm text-slate-600 dark:text-slate-300">
                            · {ion.name}
                          </span>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {t(`Hóa trị ${ion.valence}`, `Valence ${ion.valence}`)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chemistry Formulas */}
              {formulaMatches.length > 0 && (
                <div>
                  <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
                    {t('Công thức hóa học', 'Chemistry formulas')}
                  </div>
                  <div className="space-y-1">
                    {formulaMatches.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          if (onSelectFormula) onSelectFormula(f.title);
                          else onNavigateView('formulas');
                          onClose();
                        }}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-slate-900/5 dark:hover:bg-white/10"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-950 dark:text-white">
                            {f.title}
                          </div>
                          <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                            <MathTex tex={f.latex} />
                          </div>
                        </div>
                        <span className="accent-text shrink-0 text-xs font-semibold">
                          {t('Công thức', 'Formulas')} →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Always-available 1-tap PubChem 2D/3D lookup fallback */}
              {showPubChemFallback && (
                <div className="border-t border-slate-900/8 pt-2.5 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => handleOpenCompound(trimmedQuery)}
                    className="accent-soft flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-opacity hover:opacity-90"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FlaskConical className="h-4 w-4 shrink-0" />
                      <span className="truncate text-sm font-semibold">
                        {t(
                          `Tra cứu “${trimmedQuery}” trên PubChem (2D/3D)`,
                          `Look up “${trimmedQuery}” on PubChem (2D/3D)`,
                        )}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold">2D/3D →</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
