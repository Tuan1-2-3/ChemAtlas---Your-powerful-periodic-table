import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  GitCompareArrows,
  RotateCcw,
  Search,
} from 'lucide-react';
import { CATEGORIES } from '../data/appendix';
import { ELEMENTS } from '../data/elements';
import { useI18n } from '../i18n/I18nContext';
import {
  getCategoryLabel,
  getDisplayGroupLabel,
  getDisplayYear,
  getOriginShort,
  getStateLabel,
} from '../i18n/appendixEn';
import type {
  ElementCategory,
  SortDir,
  SortKey,
} from '../types/chemistry';
import {
  type ElectronBlockFilter,
  type ElementOriginFilter,
  filterElements,
  sortElements,
} from '../utils/chemistry';
import { CATEGORY_STYLES, STATE_TEXT_COLORS } from '../utils/theme';
import { ElectronConfigText, EmphasisChemText } from './ChemText';

interface HandbookViewProps {
  compareList: number[];
  onToggleCompare: (z: number) => void;
  onOpenElement: (z: number) => void;
  appearanceControl?: React.ReactNode;
}

export function HandbookView({
  compareList,
  onToggleCompare,
  onOpenElement,
  appearanceControl,
}: HandbookViewProps) {
  const { lang, isEn, t } = useI18n();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ElementCategory | 'all'>('all');
  const [block, setBlock] = useState<ElectronBlockFilter>('all');
  const [origin, setOrigin] = useState<ElementOriginFilter>('all');
  const [exceptionsOnly, setExceptionsOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('z');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const rows = useMemo(() => {
    const filtered = filterElements(ELEMENTS, {
      query,
      category: category === 'all' ? null : category,
      block,
      origin,
      exceptionsOnly,
    });
    return sortElements(filtered, sortKey, sortDir);
  }, [query, category, block, origin, exceptionsOnly, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'en' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-45" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="accent-text h-3 w-3" />
    ) : (
      <ArrowDown className="accent-text h-3 w-3" />
    );
  };

  const hasFilters =
    Boolean(query.trim()) ||
    category !== 'all' ||
    block !== 'all' ||
    origin !== 'all' ||
    exceptionsOnly;

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setBlock('all');
    setOrigin('all');
    setExceptionsOnly(false);
    setSortKey('z');
    setSortDir('asc');
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-950 sm:text-2xl dark:text-white">
              {t('Sổ Tay Tra Cứu 118 Nguyên Tố', '118 Elements Reference Handbook')}
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              {t('Hiển thị', 'Showing')}{' '}
              <strong className="font-mono tabular-nums">{rows.length}</strong> / 118{' '}
              {t('nguyên tố', 'elements')} · T° (°C, 1 atm) · D (g/cm³,{' '}
              {t('chất khí: g/L đktc', 'gases: g/L STP')})
            </p>
          </div>

          <div className="flex items-center gap-2">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="accent-soft inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-opacity hover:opacity-85"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('Đặt lại bộ lọc', 'Reset filters')}
              </button>
            )}
            {appearanceControl}
          </div>
        </div>

        {/* Filter toolbar */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <label htmlFor="handbook-search" className="sr-only">
              {t('Tìm nguyên tố trong sổ tay', 'Search elements in handbook')}
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="handbook-search"
              type="text"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              placeholder={t('Tìm: Fe, Sắt, Iron, 26...', 'Search: Fe, Iron, 26...')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl pr-3 pl-10 text-sm transition-shadow"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="handbook-category" className="sr-only">
              {t('Lọc theo nhóm nguyên tố', 'Filter by category')}
            </label>
            <select
              id="handbook-category"
              value={category}
              onChange={(ev) => setCategory(ev.target.value as ElementCategory | 'all')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 text-sm font-medium"
            >
              <option value="all">{t('Tất cả phân loại', 'All categories')}</option>
              {CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {getCategoryLabel(c.key, lang)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="handbook-block" className="sr-only">
              {t('Lọc theo khối electron', 'Filter by electron block')}
            </label>
            <select
              id="handbook-block"
              value={block}
              onChange={(ev) => setBlock(ev.target.value as ElectronBlockFilter)}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 text-sm font-medium"
            >
              <option value="all">{t('Mọi khối (s/p/d/f)', 'All blocks (s/p/d/f)')}</option>
              <option value="s">{t('Khối s', 's-block')}</option>
              <option value="p">{t('Khối p', 'p-block')}</option>
              <option value="d">{t('Khối d', 'd-block')}</option>
              <option value="f">{t('Khối f', 'f-block')}</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="handbook-origin" className="sr-only">
              {t('Lọc theo nguồn gốc', 'Filter by origin')}
            </label>
            <select
              id="handbook-origin"
              value={origin}
              onChange={(ev) => setOrigin(ev.target.value as ElementOriginFilter)}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 text-sm font-medium"
            >
              <option value="all">{t('Mọi nguồn gốc', 'All origins')}</option>
              <option value="tn">{t('Tự nhiên (TN)', 'Natural')}</option>
              <option value="pr">{t('Phân rã (PR)', 'Decay product')}</option>
              <option value="nt">{t('Nhân tạo (NT)', 'Synthetic')}</option>
            </select>
          </div>

          <div className="lg:col-span-1">
            <button
              type="button"
              aria-pressed={exceptionsOnly}
              onClick={() => setExceptionsOnly((prev) => !prev)}
              className={`h-10 w-full cursor-pointer rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                exceptionsOnly
                  ? 'border-rose-400/70 bg-rose-100 text-rose-900 dark:border-rose-400/50 dark:bg-rose-500/25 dark:text-rose-100'
                  : 'glass-tonal text-slate-700 hover:bg-white/70 dark:text-slate-200 dark:hover:bg-slate-800/70'
              }`}
              title={t('Chỉ hiện ngoại lệ cấu hình electron (‡)', 'Show electron configuration exceptions only (‡)')}
            >
              ‡ e⁻
            </button>
          </div>
        </div>
      </div>

      {/* Sortable Reference Table */}
      <div className="glass-panel overflow-hidden rounded-3xl">
        <div className="soft-scroll overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 bg-slate-200/55 text-[11px] font-bold text-slate-700 dark:border-white/10 dark:bg-slate-900/65 dark:text-slate-200">
                <th className="w-14 px-3 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleSort('z')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    Z {renderSortIcon('z')}
                  </button>
                </th>
                <th className="w-14 px-2 py-3 text-center">{t('KH', 'Sym')}</th>
                <th className="px-3 py-3">{t('Tên IUPAC · Tên Việt cũ', 'IUPAC Name')}</th>
                <th className="px-2 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('mass')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    Aᵣ {renderSortIcon('mass')}
                  </button>
                </th>
                <th className="px-2 py-3 text-center">{t('CK · Nhóm · Khối', 'Period · Group · Block')}</th>
                <th className="px-2 py-3 text-center">{t('Hóa trị', 'Valence')}</th>
                <th className="px-2 py-3">{t('Số oxi hóa', 'Oxidation')}</th>
                <th className="px-2 py-3">{t('Cấu hình e⁻', 'e⁻ Config')}</th>
                <th className="px-2 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleSort('en')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    χ {renderSortIcon('en')}
                  </button>
                </th>
                <th className="px-2 py-3 text-center">{t('Thể', 'Phase')}</th>
                <th className="px-2 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('mp')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    {t('T°nc', 'MP')} {renderSortIcon('mp')}
                  </button>
                </th>
                <th className="px-2 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('bp')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    {t('T°sôi', 'BP')} {renderSortIcon('bp')}
                  </button>
                </th>
                <th className="px-2 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('density')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    D {renderSortIcon('density')}
                  </button>
                </th>
                <th className="px-2 py-3 text-center">
                  <button
                    type="button"
                    onClick={() => toggleSort('year')}
                    className="inline-flex cursor-pointer items-center gap-1 hover:opacity-75"
                  >
                    {t('Năm', 'Year')} {renderSortIcon('year')}
                  </button>
                </th>
                <th className="w-12 px-2 py-3 text-center" aria-label={t('So sánh', 'Compare')}>
                  <GitCompareArrows className="mx-auto h-3.5 w-3.5 opacity-60" />
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={15} className="px-4 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    {t('Không tìm thấy nguyên tố nào khớp bộ lọc hiện tại.', 'No elements match the current filters.')}
                  </td>
                </tr>
              ) : (
                rows.map((el) => {
                  const inCompare = compareList.includes(el.z);
                  const compareDisabled = !inCompare && compareList.length >= 4;
                  const catStyle = CATEGORY_STYLES[el.category];
                  return (
                    <tr
                      key={el.z}
                      onClick={() => onOpenElement(el.z)}
                      className="cursor-pointer transition-colors hover:bg-slate-900/5 dark:hover:bg-white/7"
                    >
                      <td className="px-3 py-2 text-center font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
                        {el.z}
                      </td>
                      <td className="px-2 py-2 text-center">
                        <span
                          className={`inline-flex h-7 w-9 items-center justify-center rounded-lg border text-xs font-extrabold ${catStyle.tile}`}
                        >
                          {el.symbol}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-semibold text-slate-950 dark:text-white">
                          {el.iupac}
                        </span>
                        {!isEn && (
                          <>
                            {' '}
                            <span className="text-slate-500 dark:text-slate-400">· {el.vnName}</span>
                          </>
                        )}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">
                        {el.mass}
                      </td>
                      <td className="px-2 py-2 text-center font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {isEn ? `P${el.period}` : `CK${el.period}`} · {getDisplayGroupLabel(el.groupLabel, lang)} · <b>{el.block}</b>
                      </td>
                      <td className="px-2 py-2 text-center whitespace-nowrap">
                        <EmphasisChemText text={el.valence} />
                      </td>
                      <td className="max-w-[160px] px-2 py-2 font-mono text-[11px] leading-snug text-slate-700 dark:text-slate-300">
                        <EmphasisChemText
                          text={el.oxidation}
                          accentClass="font-bold text-slate-950 dark:text-white"
                        />
                      </td>
                      <td className="accent-text px-2 py-2 font-mono text-[11px] whitespace-nowrap">
                        <ElectronConfigText config={el.eConfig} />
                      </td>
                      <td className="px-2 py-2 text-center font-mono font-semibold tabular-nums">
                        {el.en}
                      </td>
                      <td className={`px-2 py-2 text-center font-semibold ${STATE_TEXT_COLORS[el.state25]}`}>
                        {getStateLabel(el.state25, lang)}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">
                        {el.mpC}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums">
                        {el.bpC}
                      </td>
                      <td className="px-2 py-2 text-right font-mono tabular-nums whitespace-nowrap">
                        {el.density}
                      </td>
                      <td className="px-2 py-2 text-center font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                        {getDisplayYear(el.year, lang)} · {getOriginShort(el.origin, lang)}
                      </td>
                      <td
                        className="px-2 py-2 text-center"
                        onClick={(ev) => ev.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={compareDisabled}
                          aria-label={
                            inCompare
                              ? t(`Bỏ ${el.symbol} khỏi so sánh`, `Remove ${el.symbol} from compare`)
                              : t(`Thêm ${el.symbol} vào so sánh`, `Add ${el.symbol} to compare`)
                          }
                          onClick={() => onToggleCompare(el.z)}
                          className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                            inCompare
                              ? 'accent-btn border-transparent'
                              : 'border-slate-900/10 bg-white/50 text-slate-500 hover:bg-white/90 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:border-white/10 dark:bg-slate-800/50 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <GitCompareArrows className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Concise footnote */}
      <p className="px-2 text-xs text-slate-500 dark:text-slate-400">
        {t(
          'TN: Tự nhiên · PR: Phân rã phóng xạ · NT: Nhân tạo · ‡: Ngoại lệ cấu hình electron · †: Thăng hoa (C, As) · [Số]: Đồng vị bền nhất · (...): Giá trị dự đoán.',
          'Nat.: Natural · Dec.: Decay product · Syn.: Synthetic · ‡: Electron configuration exception · †: Sublimes (C, As) · [Num]: Longest-lived isotope · (...): Predicted value.',
        )}
      </p>
    </div>
  );
}
