import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Atom,
  BookOpen,
  Calculator,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FlaskConical,
  Loader2,
  Maximize2,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  CompoundLookupError,
  fetchCompoundAiSummary,
  fetchPubChemAutocomplete,
  fetchPubChemCidPreview,
  getCachedAiSummary,
  lookupCompound,
  parseDirectCidQuery,
  type CompoundCidPreview,
} from '../utils/compoundApi';
import {
  COMPOUND_PRESETS,
  favoriteToOfflineRecord,
  formatFormulaSubscripts,
  isCompoundFavorited,
  loadCompoundFavorites,
  loadCompoundHistory,
  localizePhysicalPhrase,
  mergeCompoundHistory,
  saveCompoundFavorites,
  saveCompoundHistory,
  toggleCompoundFavorite,
  type CompoundAiSummary,
  type CompoundFavoriteItem,
  type CompoundHistoryItem,
  type CompoundRecord,
} from '../utils/compoundHelpers';
import { AutoCroppedStructureImg } from './AutoCroppedStructureImg';
import { Molecule3DCanvas } from './Molecule3DCanvas';

interface CompoundsViewProps {
  appearanceControl?: React.ReactNode;
  initialCompoundRequest?: { query: string; cid?: number; nonce: number } | null;
  onCalculateFormula?: (formula: string) => void;
  onOverlayOpenChange?: (open: boolean) => void;
  closeOverlaySignal?: number;
}

type StructureTab = '2d' | '3d';
type AiStatus = 'idle' | 'loading' | 'ready' | 'unavailable';

function CompoundSkeleton() {
  return (
    <div aria-busy="true" className="glass-panel animate-pulse rounded-2xl p-5 sm:p-7">
      <div className="h-8 w-64 max-w-full rounded-lg bg-slate-900/10 dark:bg-white/10" />
      <div className="mt-2.5 h-4 w-80 max-w-full rounded-lg bg-slate-900/6 dark:bg-white/6" />
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="h-[300px] rounded-2xl bg-slate-900/6 dark:bg-white/6" />
        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-24 rounded-2xl bg-slate-900/6 dark:bg-white/6" />
          ))}
        </div>
      </div>
      <div className="mt-6 space-y-3">
        <div className="h-5 w-48 rounded-lg bg-slate-900/10 dark:bg-white/10" />
        <div className="h-4 w-full rounded-lg bg-slate-900/6 dark:bg-white/6" />
        <div className="h-4 w-5/6 rounded-lg bg-slate-900/6 dark:bg-white/6" />
      </div>
    </div>
  );
}

function MetricTile({
  label,
  value,
  unit,
  mono = true,
}: {
  label: string;
  value: string;
  unit?: string;
  mono?: boolean;
}) {
  return (
    <div className="glass-well min-w-0 rounded-2xl px-4 py-3.5">
      <div className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div
        className={`mt-1 text-[16px] leading-snug font-semibold text-slate-950 break-words sm:text-[18px] dark:text-white ${
          mono ? 'font-mono tabular-nums' : 'font-sans'
        }`}
      >
        <span>{value}</span>
        {unit && (
          <span className="ml-1 font-mono text-[11.5px] font-normal text-slate-500 dark:text-slate-400">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

export function CompoundsView({
  appearanceControl,
  initialCompoundRequest,
  onCalculateFormula,
  onOverlayOpenChange,
  closeOverlaySignal,
}: CompoundsViewProps) {
  const { lang, isEn, t } = useI18n();
  const [queryInput, setQueryInput] = useState<string>('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [cidPreview, setCidPreview] = useState<CompoundCidPreview | null>(null);
  const [suggestOpen, setSuggestOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastSubmittedQuery, setLastSubmittedQuery] = useState<string>('');
  const [record, setRecord] = useState<CompoundRecord | null>(null);
  const [isOfflineSnapshot, setIsOfflineSnapshot] = useState<boolean>(false);
  const [structureTab, setStructureTab] = useState<StructureTab>('2d');
  const [img2dFailed, setImg2dFailed] = useState<boolean>(false);
  const [img3dFailed, setImg3dFailed] = useState<boolean>(false);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [fullscreen3dOpen, setFullscreen3dOpen] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<'formula' | 'smiles' | null>(null);

  const [aiStatus, setAiStatus] = useState<AiStatus>('idle');
  const [aiSummary, setAiSummary] = useState<CompoundAiSummary | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);

  const [history, setHistory] = useState<CompoundHistoryItem[]>(() => loadCompoundHistory());
  const [favorites, setFavorites] = useState<CompoundFavoriteItem[]>(() => loadCompoundFavorites());

  const lookupAbortRef = useRef<AbortController | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lastAppliedNonceRef = useRef<number>(0);

  // Sync modal overlay status up to App shell for Android/Browser Back stack
  const anyOverlayOpen = zoomOpen || fullscreen3dOpen;
  useEffect(() => {
    onOverlayOpenChange?.(anyOverlayOpen);
  }, [anyOverlayOpen, onOverlayOpenChange]);

  useEffect(() => {
    return () => {
      onOverlayOpenChange?.(false);
    };
  }, [onOverlayOpenChange]);

  useEffect(() => {
    if (!closeOverlaySignal) return;
    setZoomOpen(false);
    setFullscreen3dOpen(false);
  }, [closeOverlaySignal]);

  // Close autocomplete when clicking outside
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Close 2D / 3D modals on Escape
  useEffect(() => {
    if (!zoomOpen && !fullscreen3dOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
        setFullscreen3dOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen, fullscreen3dOpen]);

  // Debounced PubChem autocomplete (or direct CID preview for numeric/CID queries)
  const parsedInputCid = parseDirectCidQuery(queryInput);
  useEffect(() => {
    const trimmed = queryInput.trim();
    if (!suggestOpen || trimmed.length < 1) {
      setSuggestions([]);
      setCidPreview(null);
      return;
    }
    const directCid = parseDirectCidQuery(trimmed);
    if (directCid !== null) {
      setSuggestions([]);
      const controller = new AbortController();
      const timer = setTimeout(async () => {
        try {
          const preview = await fetchPubChemCidPreview(directCid, controller.signal);
          if (!controller.signal.aborted) {
            setCidPreview(preview);
          }
        } catch {
          // Ignore aborted preview requests
        }
      }, 220);
      return () => {
        clearTimeout(timer);
        controller.abort();
      };
    }

    setCidPreview(null);
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const items = await fetchPubChemAutocomplete(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setSuggestions(items);
        }
      } catch {
        // Ignore aborted autocomplete requests
      }
    }, 260);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [queryInput, suggestOpen]);

  // Fetch / update AI summary dynamically whenever record or VI/EN language changes
  useEffect(() => {
    if (!record) {
      setAiStatus('idle');
      setAiSummary(null);
      setAiNote(null);
      return;
    }

    const cached = getCachedAiSummary(record.cid, lang);
    if (cached) {
      setAiSummary(cached);
      setAiStatus('ready');
      setAiNote(null);
      return;
    }

    aiAbortRef.current?.abort();
    const controller = new AbortController();
    aiAbortRef.current = controller;
    setAiSummary(null);
    setAiNote(null);
    setAiStatus('loading');

    fetchCompoundAiSummary(record, lang, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res.status === 'ready' && res.summary) {
          setAiSummary(res.summary);
          setAiStatus('ready');
          setAiNote(null);
        } else {
          setAiSummary(null);
          setAiStatus('unavailable');
          setAiNote(res.errorMessage ?? null);
        }
      })
      .catch(() => {
        // Aborted
      });

    return () => controller.abort();
  }, [record, lang]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      lookupAbortRef.current?.abort();
      aiAbortRef.current?.abort();
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const runSearch = useCallback(
    async (rawTerm: string, options?: { backgroundRefresh?: boolean }) => {
      const term = rawTerm.trim();
      if (!term) return;
      const isBg = Boolean(options?.backgroundRefresh);
      if (!isBg) {
        setSuggestOpen(false);
        setQueryInput(term);
        setLastSubmittedQuery(term);
        setErrorMsg(null);
        setLoading(true);
        setIsOfflineSnapshot(false);
        setImg2dFailed(false);
        setImg3dFailed(false);
        setStructureTab('2d');
      }

      lookupAbortRef.current?.abort();
      const controller = new AbortController();
      lookupAbortRef.current = controller;

      try {
        const result = await lookupCompound(term, lang, controller.signal);
        if (controller.signal.aborted) return;
        setRecord(result);
        setIsOfflineSnapshot(false);
        setHistory((prev) => {
          const next = mergeCompoundHistory(prev, {
            cid: result.cid,
            title: result.title,
            formula: result.molecularFormula,
            query: term,
          });
          saveCompoundHistory(next);
          return next;
        });
      } catch (err) {
        if (controller.signal.aborted) return;
        if (!isBg) {
          setRecord(null);
          if (err instanceof CompoundLookupError) {
            setErrorMsg(err.message);
          } else {
            setErrorMsg(
              lang === 'en'
                ? 'Something went wrong while looking up this compound. Please try again.'
                : 'Đã xảy ra lỗi khi tra cứu hợp chất. Vui lòng thử lại.',
            );
          }
        }
      } finally {
        if (!controller.signal.aborted && !isBg) setLoading(false);
      }
    },
    [lang],
  );

  const openSavedFavorite = useCallback(
    (fav: CompoundFavoriteItem) => {
      setSuggestOpen(false);
      setQueryInput(fav.title);
      setLastSubmittedQuery(fav.query || fav.title);
      setErrorMsg(null);
      setLoading(false);
      setImg2dFailed(false);
      setImg3dFailed(false);
      setStructureTab('2d');
      setRecord(favoriteToOfflineRecord(fav));
      setIsOfflineSnapshot(true);

      // Silently refresh full PubChem + 3D data when online
      if (typeof navigator === 'undefined' || navigator.onLine !== false) {
        void runSearch(`CID ${fav.cid}`, { backgroundRefresh: true });
      }
    },
    [runSearch],
  );

  // Trigger compound lookup when navigated from Quick Search or Guide
  useEffect(() => {
    if (!initialCompoundRequest) return;
    if (initialCompoundRequest.nonce === lastAppliedNonceRef.current) return;
    lastAppliedNonceRef.current = initialCompoundRequest.nonce;

    if (initialCompoundRequest.cid) {
      const matchedFav = favorites.find((f) => f.cid === initialCompoundRequest.cid);
      if (matchedFav) {
        openSavedFavorite(matchedFav);
        return;
      }
      void runSearch(`CID ${initialCompoundRequest.cid}`);
      return;
    }
    void runSearch(initialCompoundRequest.query);
  }, [initialCompoundRequest, favorites, openSavedFavorite, runSearch]);

  const handleToggleFavorite = () => {
    if (!record) return;
    const displayName = aiSummary && aiSummary.lang === lang ? aiSummary.displayName : undefined;
    setFavorites((prev) => {
      const { items } = toggleCompoundFavorite(prev, record, displayName);
      saveCompoundFavorites(items);
      return items;
    });
  };

  const handleRemoveFavorite = (cid: number) => {
    setFavorites((prev) => {
      const next = prev.filter((item) => item.cid !== cid);
      saveCompoundFavorites(next);
      return next;
    });
  };

  const handleCopy = async (key: 'formula' | 'smiles', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(
        () => setCopiedKey((prev) => (prev === key ? null : prev)),
        1800,
      );
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  const handleRemoveHistory = (cid: number) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.cid !== cid);
      saveCompoundHistory(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    saveCompoundHistory([]);
  };

  // Language-matched Wikipedia extract fallback
  const primaryWiki = record
    ? isEn
      ? record.wikiEn ?? record.wikiVi
      : record.wikiVi ?? record.wikiEn
    : null;

  const activeAi = aiSummary && aiSummary.lang === lang ? aiSummary : null;
  const formattedFormula = record ? formatFormulaSubscripts(record.molecularFormula) : '';
  const notAvailable = t('Chưa có dữ liệu', 'N/A');
  const isFavorited = record ? isCompoundFavorited(favorites, record.cid) : false;

  return (
    <div className="space-y-4">
      {/* Search Header Card */}
      <section className="glass-panel relative z-20 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-950 text-balance sm:text-2xl dark:text-white">
              {t('Tra cứu chất & Cấu trúc phân tử', 'Compound Lookup & Molecular Structures')}
            </h1>
            <p className="mt-1 text-[13px] text-slate-600 sm:text-sm dark:text-slate-300">
              {t(
                'Nhập tên chất (Anh/Việt), công thức, CID hoặc số CAS để xem cấu trúc 2D/3D, thông số, ứng dụng và an toàn.',
                'Enter any compound name, formula, CID, or CAS number for 2D/3D structures, properties, uses, and safety.',
              )}
            </p>
          </div>
          {appearanceControl && <div className="shrink-0">{appearanceControl}</div>}
        </div>

        {/* Search Input + Autocomplete */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(queryInput);
          }}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <div ref={searchWrapRef} className="relative z-30 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              role="searchbox"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={queryInput}
              onFocus={() => setSuggestOpen(true)}
              onChange={(e) => {
                setQueryInput(e.target.value);
                setSuggestOpen(true);
              }}
              placeholder={t(
                'VD: aspirin, H₂SO₄, glucose, CID 2244...',
                'e.g. aspirin, H₂SO₄, glucose, CID 2244...',
              )}
              aria-label={t('Tên chất, công thức hoặc số CAS', 'Compound name, formula, or CAS number')}
              className="h-11 w-full appearance-none rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-stage)] pr-10 pl-10 text-sm text-slate-950 outline-none transition-[border-color,box-shadow] placeholder:text-slate-400 focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-ring)] focus:outline-none focus-visible:outline-none dark:text-white dark:placeholder:text-slate-500"
            />
            {queryInput && (
              <button
                type="button"
                onClick={() => {
                  setQueryInput('');
                  setSuggestions([]);
                  setCidPreview(null);
                }}
                aria-label={t('Xóa từ khóa', 'Clear query')}
                className="absolute top-1/2 right-2.5 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-900/8 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {suggestOpen && (parsedInputCid !== null || suggestions.length > 0) && (
              <ul
                role="listbox"
                aria-label={t('Gợi ý hợp chất từ PubChem', 'PubChem compound suggestions')}
                className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] py-1.5 shadow-xl"
              >
                {parsedInputCid !== null ? (
                  <li>
                    <button
                      type="button"
                      onClick={() => void runSearch(`CID ${parsedInputCid}`)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200/70 dark:text-slate-100 dark:hover:bg-white/10"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <FlaskConical className="accent-text h-3.5 w-3.5 shrink-0" />
                        <span className="truncate font-semibold">
                          {cidPreview && cidPreview.cid === parsedInputCid
                            ? cidPreview.title
                            : `PubChem CID ${parsedInputCid}`}
                        </span>
                        {cidPreview && cidPreview.cid === parsedInputCid && cidPreview.molecularFormula && (
                          <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
                            {formatFormulaSubscripts(cidPreview.molecularFormula)}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {cidPreview && cidPreview.cid === parsedInputCid
                          ? `CID ${parsedInputCid}`
                          : t('Tra cứu trực tiếp', 'Direct lookup')}
                      </span>
                    </button>
                  </li>
                ) : (
                  suggestions.map((item) => (
                    <li key={item}>
                      <button
                        type="button"
                        onClick={() => void runSearch(item)}
                        className="flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 active:bg-slate-200/70 dark:text-slate-100 dark:hover:bg-white/10"
                      >
                        <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate">{item}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !queryInput.trim()}
            className="accent-btn inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-sm whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FlaskConical className="h-4 w-4" />}
            <span>{loading ? t('Đang tra cứu...', 'Searching...') : t('Tra cứu', 'Look up')}</span>
          </button>
        </form>

        {/* Quick presets row */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            {t('Thử nhanh:', 'Try:')}
          </span>
          {COMPOUND_PRESETS.map((preset) => (
            <button
              key={preset.query}
              type="button"
              onClick={() => void runSearch(preset.query)}
              className="glass-control inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium text-slate-700 transition-colors hover:text-slate-950 whitespace-nowrap shrink-0 dark:text-slate-200 dark:hover:text-white"
            >
              <span>{isEn ? preset.labelEn : preset.labelVi}</span>
              <span className="font-mono text-[10.5px] text-slate-400 dark:text-slate-400">
                {formatFormulaSubscripts(preset.formula)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Loading skeleton */}
      {loading && <CompoundSkeleton />}

      {/* Error state */}
      {!loading && errorMsg && (
        <div role="alert" className="glass-panel space-y-3 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                  {t('Không tìm thấy hoặc gặp lỗi kết nối', 'Lookup error')}
                </h2>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{errorMsg}</p>
              </div>
            </div>
            {lastSubmittedQuery && (
              <button
                type="button"
                onClick={() => void runSearch(lastSubmittedQuery)}
                className="accent-btn inline-flex h-9 cursor-pointer items-center rounded-xl px-4 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                {t('Thử lại', 'Retry')}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compound Knowledge Card */}
      {!loading && record && (
        <article className="glass-panel overflow-x-clip rounded-2xl p-4 sm:p-7">
          {/* Card Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-900/8 pb-4 dark:border-white/10">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-bold tracking-tight text-slate-950 text-balance sm:text-3xl dark:text-white">
                  {activeAi?.displayName || record.title}
                </h2>
                {isOfflineSnapshot && (
                  <span className="glass-well rounded-md px-2 py-0.5 font-mono text-[10.5px] font-semibold text-slate-600 dark:text-slate-300">
                    {t('Bản lưu offline', 'Saved offline')}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 sm:text-[13px] dark:text-slate-300">
                {record.iupacName && (
                  <>
                    <span className="break-all">{record.iupacName}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                {record.experimental.cas && (
                  <>
                    <span className="font-mono tabular-nums">CAS {record.experimental.cas}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span className="font-mono tabular-nums">PubChem CID {record.cid}</span>
              </div>
            </div>

            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={isFavorited}
                onClick={handleToggleFavorite}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isFavorited
                    ? 'border-amber-400/60 bg-amber-100/85 text-amber-900 dark:border-amber-400/45 dark:bg-amber-500/20 dark:text-amber-200'
                    : 'glass-control text-slate-800 dark:text-slate-100'
                }`}
              >
                <Star className={`h-3.5 w-3.5 ${isFavorited ? 'fill-amber-500 text-amber-500' : ''}`} />
                <span>{isFavorited ? t('Đã lưu', 'Saved') : t('Lưu chất', 'Save')}</span>
              </button>

              {record.molecularFormula && onCalculateFormula && (
                <button
                  type="button"
                  onClick={() => onCalculateFormula(record.molecularFormula)}
                  className="accent-soft inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  <span>{t('Tính M & %m', 'Calc M & %m')}</span>
                </button>
              )}

              {record.molecularFormula && (
                <button
                  type="button"
                  onClick={() => void handleCopy('formula', formattedFormula)}
                  className="glass-control inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 dark:text-slate-100"
                >
                  {copiedKey === 'formula' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {copiedKey === 'formula'
                      ? t('Đã sao chép', 'Copied')
                      : t('Chép công thức', 'Copy formula')}
                  </span>
                </button>
              )}
              <a
                href={record.pubchemUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-control inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 dark:text-slate-100"
              >
                <span>PubChem</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {primaryWiki && (
                <a
                  href={primaryWiki.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-control inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0 dark:text-slate-100"
                >
                  <span>Wikipedia ({primaryWiki.lang.toUpperCase()})</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          {/* Two-Zone Hero Stage: Structure (left) + Metrics (right) */}
          <div className="mt-5 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            {/* Structure Stage (adapts cleanly to Light & Dark Mode while keeping CPK colors true) */}
            <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-stage)] p-3.5 text-slate-900 shadow-xs dark:text-slate-100">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label={t('Chế độ xem cấu trúc', 'Structure view mode')}
                  className="glass-rail"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={structureTab === '2d'}
                    onClick={() => setStructureTab('2d')}
                    className={`glass-rail-item h-7 px-3 text-xs ${
                      structureTab === '2d' ? 'glass-rail-item--active' : ''
                    }`}
                  >
                    {t('Cấu trúc 2D', '2D Structure')}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={structureTab === '3d'}
                    onClick={() => setStructureTab('3d')}
                    className={`glass-rail-item h-7 px-3 text-xs ${
                      structureTab === '3d' ? 'glass-rail-item--active' : ''
                    }`}
                  >
                    {t('Mô hình 3D', '3D Model')}
                  </button>
                </div>

                {structureTab === '2d' && !img2dFailed && (
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label={t('Phóng to ảnh cấu trúc 2D', 'Zoom 2D structure image')}
                    title={t('Phóng to', 'Zoom')}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stage-muted)] text-slate-600 transition-colors hover:brightness-95 hover:text-slate-950 dark:text-slate-300 dark:hover:brightness-110 dark:hover:text-white"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-1 items-center justify-center">
                {structureTab === '2d' ? (
                  img2dFailed ? (
                    <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-xl bg-[var(--surface-stage-muted)] px-4 text-center text-slate-500 dark:text-slate-400">
                      <Atom className="h-10 w-10 text-slate-400 dark:text-slate-500" />
                      <p className="mt-2 text-sm font-medium">
                        {t('Không tải được ảnh cấu trúc 2D', '2D structure image unavailable')}
                      </p>
                      <p className="mt-0.5 font-mono text-xs">{formattedFormula}</p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      className="flex min-h-[190px] w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-xl bg-transparent p-3 sm:min-h-[250px] sm:p-4"
                    >
                      <AutoCroppedStructureImg
                        src={record.image2dUrl}
                        alt={t(
                          `Công thức cấu tạo 2D của ${record.title}`,
                          `2D skeletal structure of ${record.title}`,
                        )}
                        onError={() => setImg2dFailed(true)}
                        className="max-h-[230px] w-full max-w-[92%] object-contain brightness-[1.04] contrast-[1.04] mix-blend-multiply dark:brightness-100 dark:contrast-100 dark:invert dark:hue-rotate-180 dark:mix-blend-lighten sm:max-h-[260px]"
                      />
                    </button>
                  )
                ) : record.molecule3d ? (
                  <Molecule3DCanvas
                    data={record.molecule3d}
                    compoundTitle={record.title}
                    onOpenFullscreen={() => setFullscreen3dOpen(true)}
                  />
                ) : !img3dFailed ? (
                  <div className="flex min-h-[260px] w-full items-center justify-center rounded-xl bg-[var(--surface-stage)] p-2 sm:min-h-[300px]">
                    <img
                      src={record.image3dFallbackUrl}
                      alt={t(
                        `Hình ảnh 3D của ${record.title}`,
                        `3D depiction of ${record.title}`,
                      )}
                      referrerPolicy="no-referrer"
                      onError={() => setImg3dFailed(true)}
                      className="max-h-[280px] w-auto max-w-full object-contain brightness-[1.04] contrast-[1.06] mix-blend-multiply dark:brightness-[1.08] dark:contrast-[1.1] dark:invert dark:hue-rotate-180 dark:mix-blend-lighten"
                    />
                  </div>
                ) : (
                  <div className="flex min-h-[260px] w-full flex-col items-center justify-center rounded-xl bg-[var(--surface-stage-muted)] px-4 text-center text-slate-500 dark:text-slate-400">
                    <Atom className="h-10 w-10 text-slate-400 dark:text-slate-500" />
                    <p className="mt-2 text-sm font-medium">
                      {t(
                        'PubChem chưa có tọa độ 3D cho chất này.',
                        'No 3D conformer is available on PubChem for this compound.',
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Key Properties Grid */}
            <div className="flex min-w-0 flex-col justify-between gap-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <MetricTile
                  label={t('Công thức phân tử', 'Molecular formula')}
                  value={formattedFormula || notAvailable}
                />
                <MetricTile
                  label={t('Phân tử khối', 'Molar mass')}
                  value={record.molecularWeight || notAvailable}
                  unit={record.molecularWeight ? 'g/mol' : undefined}
                />
                <MetricTile
                  label={t('Nhiệt độ sôi', 'Boiling point')}
                  value={localizePhysicalPhrase(record.experimental.boilingPoint, lang) || notAvailable}
                  mono={Boolean(record.experimental.boilingPoint)}
                />
                <MetricTile
                  label={t('Nhiệt độ nóng chảy', 'Melting point')}
                  value={localizePhysicalPhrase(record.experimental.meltingPoint, lang) || notAvailable}
                  mono={Boolean(record.experimental.meltingPoint)}
                />
                <MetricTile
                  label={t('Khối lượng riêng', 'Density')}
                  value={localizePhysicalPhrase(record.experimental.density, lang) || notAvailable}
                  mono={Boolean(record.experimental.density)}
                />
                <MetricTile
                  label={t('Số CAS', 'CAS number')}
                  value={record.experimental.cas || notAvailable}
                />
              </div>

              {/* SMILES + extra physicochemical strip */}
              <div className="glass-well min-w-0 rounded-2xl px-4 py-3">
                {record.smiles && (
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        SMILES
                      </span>
                      <p className="truncate font-mono text-xs text-slate-900 dark:text-slate-100">
                        {record.smiles}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy('smiles', record.smiles!)}
                      className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stage)] px-2.5 text-[11.5px] font-semibold text-slate-700 hover:border-[var(--accent-border)] whitespace-nowrap shrink-0 dark:text-slate-200"
                    >
                      {copiedKey === 'smiles' ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedKey === 'smiles' ? t('Đã chép', 'Copied') : t('Chép', 'Copy')}</span>
                    </button>
                  </div>
                )}

                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-600 font-mono tabular-nums dark:text-slate-300">
                  {record.xLogP !== undefined && <span>XLogP {record.xLogP}</span>}
                  {record.tpsa !== undefined && <span>TPSA {record.tpsa} Å²</span>}
                  {record.hBondDonor !== undefined && (
                    <span>{t('Cho liên kết H', 'H-bond donors')}: {record.hBondDonor}</span>
                  )}
                  {record.hBondAcceptor !== undefined && (
                    <span>{t('Nhận liên kết H', 'H-bond acceptors')}: {record.hBondAcceptor}</span>
                  )}
                  {record.exactMass && <span>{t('Khối lượng chính xác', 'Exact mass')}: {record.exactMass} Da</span>}
                </div>
              </div>
            </div>
          </div>

          {/* 3 Structured Editorial Sections separated by hairline dividers */}
          <div className="mt-7 space-y-6 border-t border-slate-900/8 pt-6 dark:border-white/10">
            {/* 1. Overview & Characteristics */}
            <section>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                  {t('Tổng quan & Đặc điểm', 'Overview & Characteristics')}
                </h3>
                <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                  {aiStatus === 'loading' ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>
                        {t('Đang tổng hợp tóm tắt tiếng Việt...', 'Preparing English AI summary...')}
                      </span>
                    </>
                  ) : activeAi ? (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {t('Tóm tắt AI (VI) từ dữ liệu gốc', 'AI summary (EN) from verified sources')}
                      </span>
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>
                        {primaryWiki
                          ? `Wikipedia (${primaryWiki.lang.toUpperCase()})`
                          : 'PubChem'}
                      </span>
                    </>
                  )}
                </span>
              </div>

              {aiStatus === 'loading' && !primaryWiki ? (
                <div className="mt-3 space-y-2 animate-pulse">
                  <div className="h-4 w-full rounded bg-slate-900/8 dark:bg-white/10" />
                  <div className="h-4 w-11/12 rounded bg-slate-900/8 dark:bg-white/10" />
                  <div className="h-4 w-4/5 rounded bg-slate-900/8 dark:bg-white/10" />
                </div>
              ) : (
                <div className="mt-2.5 max-w-3xl space-y-3 text-[14.5px] leading-relaxed text-slate-700 dark:text-slate-200">
                  <p>
                    {activeAi?.overview ||
                      primaryWiki?.extract ||
                      t(
                        'Chưa có đoạn mô tả chi tiết cho hợp chất này từ Wikipedia hoặc AI.',
                        'No detailed overview is currently available from Wikipedia or AI.',
                      )}
                  </p>

                  {(activeAi?.appearance ||
                    record.experimental.appearance ||
                    activeAi?.solubility ||
                    record.experimental.solubility) && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-600 dark:text-slate-300">
                      {(activeAi?.appearance || record.experimental.appearance) && (
                        <span>
                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                            {t('Ngoại quan:', 'Appearance:')}{' '}
                          </strong>
                          {activeAi?.appearance ||
                            localizePhysicalPhrase(record.experimental.appearance, lang)}
                        </span>
                      )}
                      {(activeAi?.solubility || record.experimental.solubility) && (
                        <span>
                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                            {t('Độ tan:', 'Solubility:')}{' '}
                          </strong>
                          {activeAi?.solubility ||
                            localizePhysicalPhrase(record.experimental.solubility, lang)}
                        </span>
                      )}
                    </div>
                  )}

                  {activeAi && activeAi.functionalGroups.length > 0 && (
                    <div className="text-[13px] text-slate-600 dark:text-slate-300">
                      <strong className="font-semibold text-slate-800 dark:text-slate-100">
                        {t('Nhóm chức / Phân loại:', 'Functional groups / Class:')}{' '}
                      </strong>
                      <span>{activeAi.functionalGroups.join(' · ')}</span>
                    </div>
                  )}

                  {activeAi && activeAi.characteristics.length > 0 && (
                    <ul className="list-disc space-y-1.5 pl-5 text-[14px] text-slate-700 dark:text-slate-200">
                      {activeAi.characteristics.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}

                  {aiStatus === 'unavailable' && aiNote && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {aiNote}
                    </p>
                  )}
                </div>
              )}
            </section>

            {/* 2. Applications & 3. Safety in balanced 2-column grid on desktop */}
            <div className="grid gap-6 border-t border-slate-900/8 pt-6 md:grid-cols-2 dark:border-white/10">
              <section>
                <h3 className="font-display text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                  {t('Ứng dụng & Vai trò', 'Applications & Roles')}
                </h3>
                {activeAi && activeAi.applications.length > 0 ? (
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-700 dark:text-slate-200">
                    {activeAi.applications.map((use, idx) => (
                      <li key={idx}>{use}</li>
                    ))}
                  </ul>
                ) : aiStatus === 'loading' ? (
                  <div className="mt-3 space-y-2 animate-pulse">
                    <div className="h-4 w-5/6 rounded bg-slate-900/8 dark:bg-white/10" />
                    <div className="h-4 w-4/5 rounded bg-slate-900/8 dark:bg-white/10" />
                    <div className="h-4 w-3/4 rounded bg-slate-900/8 dark:bg-white/10" />
                  </div>
                ) : record.experimental.uses && record.experimental.uses.length > 0 ? (
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-slate-700 dark:text-slate-200">
                    {record.experimental.uses.map((use, idx) => (
                      <li key={idx}>{localizePhysicalPhrase(use, lang)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">
                    {t(
                      'Chưa có mục ứng dụng riêng từ PubChem/AI. Bạn có thể mở liên kết Wikipedia hoặc PubChem ở trên để xem đầy đủ.',
                      'No dedicated application list returned by PubChem or AI yet. Use the Wikipedia or PubChem links above for full details.',
                    )}
                  </p>
                )}
              </section>

              <section>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-slate-950 sm:text-lg dark:text-white">
                    {t('An toàn & Cảnh báo (GHS)', 'Safety & GHS Hazards')}
                  </h3>
                  {(record.experimental.ghsSignalWord || activeAi?.ghsTags.length) && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>
                        {localizePhysicalPhrase(record.experimental.ghsSignalWord, lang) ||
                          t('Lưu ý an toàn', 'Safety note')}
                      </span>
                    </span>
                  )}
                </div>

                <div className="mt-2.5 space-y-2.5 text-[14px] leading-relaxed text-slate-700 dark:text-slate-200">
                  {activeAi?.safetySummary ? (
                    <p>{activeAi.safetySummary}</p>
                  ) : aiStatus === 'loading' ? (
                    <div className="space-y-2 animate-pulse">
                      <div className="h-4 w-full rounded bg-slate-900/8 dark:bg-white/10" />
                      <div className="h-4 w-2/3 rounded bg-slate-900/8 dark:bg-white/10" />
                    </div>
                  ) : null}

                  {activeAi && activeAi.ghsTags.length > 0 && (
                    <div className="text-[13px] font-medium text-amber-800 dark:text-amber-200">
                      {activeAi.ghsTags.join(' · ')}
                    </div>
                  )}

                  {!activeAi && record.experimental.ghsHazards.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-[13px] text-slate-600 dark:text-slate-300">
                      {record.experimental.ghsHazards.slice(0, 4).map((stmt, idx) => (
                        <li key={idx}>{stmt}</li>
                      ))}
                    </ul>
                  )}

                  {activeAi?.storageNote && (
                    <p className="text-[13px] text-slate-600 dark:text-slate-300">
                      <strong className="font-semibold text-slate-800 dark:text-slate-100">
                        {t('Bảo quản:', 'Storage:')}{' '}
                      </strong>
                      {activeAi.storageNote}
                    </p>
                  )}

                  {!activeAi && record.experimental.ghsHazards.length === 0 && aiStatus !== 'loading' && (
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {t(
                        'Chưa có cảnh báo GHS riêng từ PubChem. Luôn tuân thủ quy tắc an toàn phòng thí nghiệm khi thao tác hóa chất.',
                        'No specific GHS hazard statements returned by PubChem. Always follow standard lab safety procedures.',
                      )}
                    </p>
                  )}
                </div>
              </section>
            </div>

            {/* Source Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 pt-4 text-[12px] text-slate-500 dark:border-white/10 dark:text-slate-400">
              <span>
                {t('Nguồn dữ liệu:', 'Data sources:')} PubChem
                {primaryWiki ? ` · Wikipedia (${primaryWiki.lang.toUpperCase()})` : ''}
                {activeAi ? ` · ${t('Biên tập AI', 'AI summary')} (${activeAi.lang.toUpperCase()})` : ''}
              </span>
              <span className="font-mono tabular-nums">CID {record.cid}</span>
            </footer>
          </div>
        </article>
      )}

      {/* Zero-state */}
      {!loading && !record && !errorMsg && (
        <section className="glass-panel rounded-2xl p-5 sm:p-7">
          <div className="flex flex-col items-center py-4 text-center sm:py-6">
            <FlaskConical className="accent-text h-10 w-10" />
            <h2 className="mt-3 font-display text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
              {t('Sẵn sàng tra cứu mọi hợp chất', 'Ready to explore any compound')}
            </h2>
            <p className="mt-1.5 max-w-lg text-sm text-slate-600 dark:text-slate-300">
              {t(
                'Chọn một ví dụ ở trên hoặc nhập tên bất kỳ như ethyl cyanoacetate, caffeine, H₂SO₄ để xem công thức cấu tạo 2D, xoay mô hình 3D và lưu vào thư viện offline trên máy.',
                'Pick an example above or type any compound name such as ethyl cyanoacetate, caffeine, or H₂SO₄ to inspect its 2D structure, rotatable 3D model, and save locally offline.',
              )}
            </p>
          </div>
        </section>
      )}

      {/* Saved Offline Favorites Shelf */}
      {favorites.length > 0 && (
        <section className="glass-panel rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              <span>
                {t('Đã lưu (Yêu thích)', 'Saved favorites')}
              </span>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                ({favorites.length})
              </span>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('Lưu cục bộ · Xem lại cả khi offline', 'Saved locally · Available offline')}
            </span>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((fav) => (
              <div
                key={fav.cid}
                className="glass-well flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors hover:border-[var(--accent-border)]"
              >
                <button
                  type="button"
                  onClick={() => openSavedFavorite(fav)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                    {fav.title}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatFormulaSubscripts(fav.molecularFormula)}
                    {fav.molecularWeight ? ` · ${fav.molecularWeight} g/mol` : ` · CID ${fav.cid}`}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveFavorite(fav.cid)}
                  aria-label={t(`Bỏ lưu ${fav.title}`, `Remove ${fav.title} from favorites`)}
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-amber-500 hover:bg-slate-900/8 dark:hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent history list (always accessible when non-empty) */}
      {history.length > 0 && (
        <section className="glass-panel rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Clock className="h-4 w-4 text-slate-400" />
              <span>{t('Tra cứu gần đây', 'Recent lookups')}</span>
            </div>
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-900/6 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t('Xóa lịch sử', 'Clear')}</span>
            </button>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((item) => (
              <div
                key={item.cid}
                className="glass-well flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors hover:border-[var(--accent-border)]"
              >
                <button
                  type="button"
                  onClick={() => void runSearch(item.query || item.title)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="truncate text-[13px] font-semibold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {formatFormulaSubscripts(item.formula)} · CID {item.cid}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveHistory(item.cid)}
                  aria-label={t(`Xóa ${item.title}`, `Remove ${item.title}`)}
                  className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 hover:bg-slate-900/8 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2D Zoom Modal with Android safe-area padding */}
      {zoomOpen && record && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(`Phóng to cấu trúc 2D của ${record.title}`, `Zoomed 2D structure of ${record.title}`)}
          onClick={() => setZoomOpen(false)}
          className="safe-modal-pad fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="safe-modal-card flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-stage)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate font-display text-base font-bold text-slate-950 dark:text-white">
                  {activeAi?.displayName || record.title}
                </h3>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{formattedFormula}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label={t('Đóng', 'Close')}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-stage-muted)] text-slate-700 hover:brightness-95 dark:text-slate-200 dark:hover:brightness-110"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-auto bg-[var(--surface-stage)] p-5 sm:p-7">
              <AutoCroppedStructureImg
                src={record.image2dUrl}
                alt={t(`Công thức cấu tạo 2D của ${record.title}`, `2D skeletal structure of ${record.title}`)}
                className="max-h-[65vh] w-full max-w-[94%] object-contain brightness-[1.04] contrast-[1.04] mix-blend-multiply dark:brightness-100 dark:contrast-100 dark:invert dark:hue-rotate-180 dark:mix-blend-lighten"
              />
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen 3D Molecular Viewer Modal */}
      {fullscreen3dOpen && record?.molecule3d && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t(`Mô hình 3D toàn màn hình của ${record.title}`, `Fullscreen 3D model of ${record.title}`)}
          onClick={() => setFullscreen3dOpen(false)}
          className="safe-modal-pad fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="safe-modal-card flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-stage)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-3.5">
              <div className="min-w-0">
                <h3 className="truncate font-display text-base font-bold text-slate-950 dark:text-white">
                  {activeAi?.displayName || record.title} · 3D
                </h3>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {formattedFormula} · CID {record.cid}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen3dOpen(false)}
                aria-label={t('Đóng mô hình 3D toàn màn hình', 'Close fullscreen 3D model')}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-stage-muted)] text-slate-700 hover:brightness-95 dark:text-slate-200 dark:hover:brightness-110"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 p-4 sm:p-5">
              <Molecule3DCanvas data={record.molecule3d} compoundTitle={record.title} fullscreen />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
