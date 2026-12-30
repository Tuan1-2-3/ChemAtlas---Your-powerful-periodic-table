import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  Bookmark,
  Calculator,
  Check,
  Copy,
  Search,
  X,
} from 'lucide-react';
import {
  CHEMISTRY_CONSTANTS,
  CHEMISTRY_FORMULAS,
  FORMULA_CATEGORIES,
  type ChemistryFormulaItem,
  type FormulaActionTarget,
  type FormulaCategory,
  QUICK_FORMULA_CHIPS,
} from '../data/formulas';
import {
  FORMULA_CATEGORY_LABELS_EN,
  getLocalizedConstant,
  getLocalizedFormula,
  QUICK_FORMULA_CHIPS_EN,
} from '../i18n/formulasEn';
import { useI18n } from '../i18n/I18nContext';
import { useIsTouchDevice } from '../hooks/useIsTouchDevice';
import { stripVietnameseDiacritics } from '../utils/chemistry';
import { MathTex, RichMathText } from './MathTex';

const FAVORITES_KEY = 'pt-favorite-formulas-v1';

interface FormulasViewProps {
  onApplyFormula: (target: FormulaActionTarget) => void;
  onOpenCalculator: () => void;
  appearanceControl?: React.ReactNode;
  initialQueryRequest?: { query: string; nonce: number } | null;
}

type FilterTabId = 'all' | 'pinned' | FormulaCategory;

function loadFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === 'string');
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function formatCopyText(item: ChemistryFormulaItem): string {
  const lines = [`${item.title}: ${item.equation}`];
  if (item.variants && item.variants.length > 0) {
    lines.push(...item.variants.map((v) => `• ${v}`));
  }
  lines.push(item.variables);
  return lines.join('\n');
}

function FormulaCard({
  item,
  pinned,
  copied,
  isEn,
  onTogglePin,
  onCopy,
  onApply,
}: {
  item: ChemistryFormulaItem;
  pinned: boolean;
  copied: boolean;
  isEn: boolean;
  onTogglePin: (id: string) => void;
  onCopy: (item: ChemistryFormulaItem) => void;
  onApply: (target: FormulaActionTarget) => void;
}) {
  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-900/8 bg-white/65 p-4 transition-colors hover:bg-white/85 dark:border-white/9 dark:bg-slate-900/50 dark:hover:bg-slate-900/70">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[14.5px] font-bold leading-snug tracking-normal text-slate-950 dark:text-white">
            {item.title}
          </h3>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => onCopy(item)}
              aria-label={isEn ? `Copy formula ${item.title}` : `Sao chép công thức ${item.title}`}
              title={isEn ? 'Copy formula' : 'Sao chép công thức'}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-900/6 hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              aria-pressed={pinned}
              onClick={() => onTogglePin(item.id)}
              aria-label={
                pinned
                  ? isEn
                    ? `Unpin ${item.title}`
                    : `Bỏ ghim ${item.title}`
                  : isEn
                    ? `Pin ${item.title}`
                    : `Ghim ${item.title}`
              }
              title={
                pinned
                  ? isEn
                    ? 'Unpin'
                    : 'Bỏ ghim'
                  : isEn
                    ? 'Pin favorite formula'
                    : 'Ghim công thức hay dùng'
              }
              className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                pinned
                  ? 'accent-soft border'
                  : 'text-slate-400 hover:bg-slate-900/6 hover:text-slate-800 dark:hover:bg-white/10 dark:hover:text-white'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${pinned ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Main equation highlight — textbook KaTeX */}
        <div className="glass-tonal mt-2.5 overflow-x-auto no-scrollbar rounded-xl px-3.5 py-3 text-slate-950 dark:text-white">
          <MathTex tex={item.latex} displayMode label={item.equation} />
        </div>

        {/* Rearranged / derived variants */}
        {item.latexVariants && item.latexVariants.length > 0 && (
          <div className="mt-2.5 space-y-1.5">
            {item.latexVariants.map((variant, idx) => (
              <div
                key={idx}
                className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-slate-700 dark:text-slate-200"
              >
                <span className="text-slate-400 dark:text-slate-500">⇒</span>
                {variant.label && (
                  <RichMathText
                    text={variant.label}
                    className="font-medium text-slate-600 dark:text-slate-300"
                  />
                )}
                <MathTex tex={variant.tex} className="text-slate-900 dark:text-white" />
              </div>
            ))}
          </div>
        )}

        <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <RichMathText text={item.variablesRich} />
        </p>

        {item.tipRich && (
          <p className="mt-1.5 text-[11.5px] leading-relaxed font-medium text-amber-800 dark:text-amber-200">
            <span className="font-bold">{isEn ? 'Note: ' : 'Lưu ý: '}</span>
            <RichMathText text={item.tipRich} />
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 pt-2.5 dark:border-white/8">
        <p className="min-w-0 flex-1 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-200">
          <span className="font-semibold text-slate-500 dark:text-slate-400">
            {isEn ? 'Example: ' : 'Ví dụ: '}
          </span>
          <RichMathText text={item.exampleRich} />
        </p>
        {item.actionTarget && (
          <button
            type="button"
            onClick={() => onApply(item.actionTarget!)}
            className="accent-text inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11.5px] font-bold hover:underline whitespace-nowrap"
          >
            {item.actionLabel ?? (isEn ? 'Calculate' : 'Tính ngay')}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}

export function FormulasView({
  onApplyFormula,
  onOpenCalculator,
  appearanceControl,
  initialQueryRequest,
}: FormulasViewProps) {
  const { lang, isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();
  const [category, setCategory] = useState<FilterTabId>('all');
  const [query, setQuery] = useState<string>('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(loadFavorites);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(pinnedIds));
    } catch {
      // Ignore storage errors
    }
  }, [pinnedIds]);

  useEffect(() => {
    if (!initialQueryRequest) return;
    setCategory('all');
    setQuery(initialQueryRequest.query);
  }, [initialQueryRequest]);

  const pinnedSet = useMemo(() => new Set(pinnedIds), [pinnedIds]);

  const togglePin = (id: string) => {
    setPinnedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCopy = async (item: ChemistryFormulaItem) => {
    try {
      await navigator.clipboard.writeText(formatCopyText(item));
      setCopiedId(item.id);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const localizedFormulas = useMemo(
    () => CHEMISTRY_FORMULAS.map((f) => getLocalizedFormula(f, lang)),
    [lang],
  );

  const localizedConstants = useMemo(
    () => CHEMISTRY_CONSTANTS.map((c) => getLocalizedConstant(c, lang)),
    [lang],
  );

  const localizedCategories = useMemo(
    () =>
      FORMULA_CATEGORIES.map((c) => ({
        id: c.id,
        label: isEn ? FORMULA_CATEGORY_LABELS_EN[c.id] : c.label,
      })),
    [isEn],
  );

  const quickChips = isEn ? QUICK_FORMULA_CHIPS_EN : QUICK_FORMULA_CHIPS;

  const filteredFormulas = useMemo(() => {
    const rawQ = query.trim();
    const normQ = stripVietnameseDiacritics(rawQ);
    const lowerQ = rawQ.toLowerCase();

    return localizedFormulas.filter((item) => {
      if (category === 'pinned' && !pinnedSet.has(item.id)) return false;
      if (category !== 'all' && category !== 'pinned' && item.category !== category) {
        return false;
      }
      if (!rawQ) return true;

      const haystackRaw = [
        item.title,
        item.equation,
        ...(item.variants ?? []),
        item.variables,
        item.tip ?? '',
        item.example,
        ...(item.keywords ?? []),
      ].join(' ');

      return (
        haystackRaw.toLowerCase().includes(lowerQ) ||
        stripVietnameseDiacritics(haystackRaw).includes(normQ)
      );
    });
  }, [category, query, pinnedSet, localizedFormulas]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: localizedFormulas.length };
    for (const item of localizedFormulas) {
      counts[item.category] = (counts[item.category] ?? 0) + 1;
    }
    return counts;
  }, [localizedFormulas]);

  const showGrouped = category === 'all' && query.trim() === '';

  const groupedSections = useMemo(() => {
    if (!showGrouped) return [];
    return localizedCategories
      .filter((c) => c.id !== 'all')
      .map((cat) => ({
        id: cat.id as FormulaCategory,
        label: cat.label,
        items: filteredFormulas.filter((item) => item.category === cat.id),
      }))
      .filter((section) => section.items.length > 0);
  }, [showGrouped, filteredFormulas, localizedCategories]);

  return (
    <div className="space-y-4">
      {/* Header, Search & Category Filter */}
      <section className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <h1 className="inline-flex items-center gap-2 text-xl font-bold leading-[1.12] text-slate-950 sm:text-2xl dark:text-white">
              <BookMarked className="accent-text h-5 w-5 sm:h-6 sm:w-6" />
              {t('Công Thức Hóa Học Phổ Biến', 'Essential Chemistry Formulas')}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Quick reference for <strong className="font-semibold text-slate-900 dark:text-white">{CHEMISTRY_FORMULAS.length} core formulas</strong> (<RichMathText text="$C\%$, $C_M$, yield $H\%$, solubility $S$, pH, conservation, Faraday…" />) typeset in crisp textbook math with worked examples and calculator shortcuts.
                </>
              ) : (
                <>
                  Tra cứu nhanh <strong className="font-semibold text-slate-900 dark:text-white">{CHEMISTRY_FORMULAS.length} công thức</strong> tính toán thường gặp (<RichMathText text="$C\%$, $C_M$, hiệu suất $H\%$, độ tan $S$, pH, bảo toàn, Faraday…" />) định dạng toán học chuẩn SGK kèm ví dụ và nút mở máy tính tương ứng.
                </>
              )}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {appearanceControl}
            <button
              type="button"
              onClick={onOpenCalculator}
              className="accent-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold shadow-sm whitespace-nowrap shrink-0"
            >
              <Calculator className="h-3.5 w-3.5" />
              {t('Mở Máy tính', 'Open Calculator')}
            </button>
          </div>
        </div>

        {/* Search input & Quick chips */}
        <div className="mt-4 flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative w-full shrink-0 lg:w-80">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <label htmlFor="formulas-page-search" className="sr-only">
              {t('Tìm công thức hóa học', 'Search chemistry formulas')}
            </label>
            <input
              id="formulas-page-search"
              type="text"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder={t(
                'Tìm: C%, Cm, hiệu suất, độ tan, pH...',
                'Search: C%, molarity, yield, solubility, pH...',
              )}
              className="glass-tonal accent-focus h-10 w-full rounded-xl pr-9 pl-9 text-xs font-medium text-slate-950 placeholder:text-slate-400 sm:text-[13px] dark:text-white dark:placeholder:text-slate-500"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={t('Xóa từ khóa tìm kiếm', 'Clear search')}
                className="absolute top-1/2 right-2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700/70 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {quickChips.map((chip) => {
              const active = query.trim().toLowerCase() === chip.query.toLowerCase();
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setQuery(active ? '' : chip.query);
                  }}
                  className={`h-7 cursor-pointer rounded-lg border px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'accent-soft border font-bold'
                      : 'border-slate-900/10 bg-white/55 text-slate-700 hover:bg-white/90 dark:border-white/12 dark:bg-slate-800/55 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label={t('Nhóm công thức hóa học', 'Formula categories')}
          className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto border-t border-slate-900/8 pt-3 pb-0.5 dark:border-white/10"
        >
          {localizedCategories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setCategory(cat.id)}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'accent-btn shadow-xs'
                    : 'glass-tonal text-slate-700 hover:bg-white/80 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white'
                }`}
              >
                <span>{cat.label}</span>
                <span className="font-mono text-[10.5px] opacity-75 tabular-nums">
                  {categoryCounts[cat.id] ?? 0}
                </span>
              </button>
            );
          })}

          <button
            role="tab"
            type="button"
            aria-selected={category === 'pinned'}
            onClick={() => setCategory('pinned')}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              category === 'pinned'
                ? 'accent-btn shadow-xs'
                : 'glass-tonal text-slate-700 hover:bg-white/80 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${pinnedIds.length > 0 ? 'fill-current' : ''}`} />
            <span>{t('Đã ghim', 'Pinned')}</span>
            <span className="font-mono text-[10.5px] opacity-75 tabular-nums">
              {pinnedIds.length}
            </span>
          </button>
        </div>
      </section>

      {/* Formula Cards */}
      {filteredFormulas.length === 0 ? (
        <section className="glass-panel rounded-3xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            {category === 'pinned' && !query.trim()
              ? t('Bạn chưa ghim công thức nào.', 'No pinned formulas yet.')
              : t(
                  `Không tìm thấy công thức khớp từ khóa “${query}”.`,
                  `No formulas match “${query}”.`,
                )}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {category === 'pinned' && !query.trim()
              ? isTouch
                ? t(
                    'Chạm biểu tượng dấu trang ở góc phải mỗi thẻ để lưu lại công thức thường dùng.',
                    'Tap the bookmark icon on any card to save formulas you use often.',
                  )
                : t(
                    'Bấm biểu tượng dấu trang ở góc phải mỗi thẻ để lưu lại công thức thường dùng.',
                    'Click the bookmark icon on any card to save formulas you use often.',
                  )
              : t(
                  'Thử gõ không dấu (vd: hieu suat, nong do, do tan) hoặc chọn mục Tất cả.',
                  'Try searching for yield, molarity, dilution, pH, or select All.',
                )}
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setQuery('');
            }}
            className="accent-btn mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
          >
            {t(`Xem tất cả ${CHEMISTRY_FORMULAS.length} công thức`, `View all ${CHEMISTRY_FORMULAS.length} formulas`)}
          </button>
        </section>
      ) : showGrouped ? (
        <div className="space-y-4">
          {groupedSections.map((section) => (
            <section key={section.id} className="glass-panel rounded-3xl p-4 sm:p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-bold leading-[1.15] text-slate-950 sm:text-lg dark:text-white">
                  {section.label}
                </h2>
                <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                  {section.items.length} {t('công thức', section.items.length === 1 ? 'formula' : 'formulas')}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {section.items.map((item) => (
                  <FormulaCard
                    key={item.id}
                    item={item}
                    pinned={pinnedSet.has(item.id)}
                    copied={copiedId === item.id}
                    isEn={isEn}
                    onTogglePin={togglePin}
                    onCopy={handleCopy}
                    onApply={onApplyFormula}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="glass-panel rounded-3xl p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-bold leading-[1.15] text-slate-950 dark:text-white">
              {category === 'pinned'
                ? t('Công thức đã ghim', 'Pinned formulas')
                : localizedCategories.find((c) => c.id === category)?.label ?? t('Kết quả tìm kiếm', 'Search results')}
            </h2>
            <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
              {filteredFormulas.length} {t('kết quả', filteredFormulas.length === 1 ? 'result' : 'results')}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredFormulas.map((item) => (
              <FormulaCard
                key={item.id}
                item={item}
                pinned={pinnedSet.has(item.id)}
                copied={copiedId === item.id}
                isEn={isEn}
                onTogglePin={togglePin}
                onCopy={handleCopy}
                onApply={onApplyFormula}
              />
            ))}
          </div>
        </section>
      )}

      {/* Key Constants & ĐKC/ĐKTC Quick Reference */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold leading-[1.15] text-slate-950 dark:text-white">
            {t('Hằng số & quy ước thường dùng', 'Common constants & conventions')}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {t('Đối chiếu nhanh khi thế số vào công thức', 'Quick lookup when substituting values')}
          </span>
        </div>

        <div className="soft-scroll mt-3 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="py-2 pr-3">{t('Ký hiệu', 'Symbol')}</th>
                <th className="px-2 py-2">{t('Đại lượng', 'Quantity')}</th>
                <th className="px-2 py-2">{t('Giá trị', 'Value')}</th>
                <th className="py-2 pl-2">{t('Ghi chú', 'Notes')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/7 dark:divide-white/7">
              {localizedConstants.map((c) => (
                <tr key={c.symbol}>
                  <td className="accent-text py-2.5 pr-3 font-semibold whitespace-nowrap">
                    <MathTex tex={c.symbolLatex} label={c.symbol} />
                  </td>
                  <td className="px-2 py-2.5 font-semibold text-slate-900 dark:text-white">
                    {c.name}
                  </td>
                  <td className="px-2 py-2.5 font-semibold text-slate-950 whitespace-nowrap dark:text-white">
                    <MathTex tex={c.valueLatex} label={c.value} />
                  </td>
                  <td className="py-2.5 pl-2 text-slate-600 dark:text-slate-300">
                    {c.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
