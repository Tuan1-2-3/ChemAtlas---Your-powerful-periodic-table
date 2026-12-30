import { memo, useCallback, useMemo, useState } from 'react';
import { Printer, RotateCcw } from 'lucide-react';
import {
  CATEGORIES,
  GROUPS_HEADER,
} from '../data/appendix';
import {
  getCategoryLabel,
  getCategoryShortLabel,
  getDisplayGroupLabel,
  getOriginLabel,
  getOriginShort,
  getStateLabel,
} from '../i18n/appendixEn';
import { useI18n } from '../i18n/I18nContext';
import { useIsTouchDevice } from '../hooks/useIsTouchDevice';
import { ELEMENTS } from '../data/elements';
import type {
  ChemicalElement,
  ElementCategory,
  TableOverlay,
  TemperatureUnit,
} from '../types/chemistry';
import {
  estimateBoilingPointC,
  filterElements,
  formatPressureAtm,
  formatTempRawInUnit,
  formatTempValue,
  getStateAtCondition,
} from '../utils/chemistry';
import {
  BLOCK_STYLES,
  CATEGORY_STYLES,
  getEnHeatStyle,
  ORIGIN_TILE_STYLES,
  STATE_TEXT_COLORS,
  STATE_TILE_STYLES,
} from '../utils/theme';
import { BohrAtom } from './BohrAtom';
import { ElectronConfigText, EmphasisChemText } from './ChemText';
import { TemperaturePressureDeck } from './TemperaturePressureDeck';

interface PeriodicTableViewProps {
  overlay: TableOverlay;
  onChangeOverlay: (overlay: TableOverlay) => void;
  temperatureC: number;
  onChangeTemperature: (t: number) => void;
  temperatureUnit: TemperatureUnit;
  onChangeTemperatureUnit: (unit: TemperatureUnit) => void;
  pressureAtm: number;
  onChangePressure: (p: number) => void;
  selectedCategory: ElementCategory | null;
  onSelectCategory: (cat: ElementCategory | null) => void;
  selectedPeriod: number | null;
  onSelectPeriod: (period: number | null) => void;
  exceptionsOnly: boolean;
  onToggleExceptions: () => void;
  isDark: boolean;
  compareList: number[];
  onOpenElement: (z: number) => void;
  onOpenPrint: () => void;
  appearanceControl?: React.ReactNode;
}

const OVERLAY_TABS: ReadonlyArray<{ id: TableOverlay; label: string; labelEn: string }> = [
  { id: 'category', label: 'Phân loại', labelEn: 'Category' },
  { id: 'block', label: 'Khối s/p/d/f', labelEn: 's/p/d/f Block' },
  { id: 'electronegativity', label: 'Độ âm điện', labelEn: 'Electroneg.' },
  { id: 'temperature', label: 'Nhiệt độ & Áp suất', labelEn: 'Temp & Pressure' },
  { id: 'origin', label: 'Nguồn gốc', labelEn: 'Origin' },
];

interface PeriodicTileProps {
  el: ChemicalElement;
  overlay: TableOverlay;
  lang: 'vi' | 'en';
  isEn: boolean;
  isDark: boolean;
  dimmed: boolean;
  isInCompare: boolean;
  stateNow: 'r' | 'l' | 'k' | '?';
  onHoverStart: (z: number) => void;
  onHoverEnd: (z: number) => void;
  onOpen: (z: number) => void;
}

const PeriodicTile = memo(function PeriodicTile({
  el,
  overlay,
  lang,
  isEn,
  isDark,
  dimmed,
  isInCompare,
  stateNow,
  onHoverStart,
  onHoverEnd,
  onOpen,
}: PeriodicTileProps) {
  let tileClass = CATEGORY_STYLES[el.category].tile;
  let inlineHeatStyle: React.CSSProperties | undefined;
  let bottomLabel: React.ReactNode = (
    <EmphasisChemText
      text={el.valence}
      accentClass="font-bold text-rose-800 dark:text-rose-200"
    />
  );

  if (overlay === 'block') {
    tileClass = BLOCK_STYLES[el.block];
    bottomLabel = (
      <span className="font-mono font-bold">
        {isEn ? `${el.block}-block` : `khối ${el.block}`}
      </span>
    );
  } else if (overlay === 'electronegativity') {
    const heat = getEnHeatStyle(el.enNum, isDark);
    if (heat) {
      tileClass = 'text-slate-950 dark:text-slate-50 border';
      inlineHeatStyle = heat;
    } else {
      tileClass =
        'bg-slate-200/50 border-slate-300/70 text-slate-500 dark:bg-slate-800/45 dark:border-slate-700 dark:text-slate-400';
    }
    bottomLabel = (
      <span className="font-mono font-semibold tabular-nums">
        {el.en === '—' ? '—' : `χ ${el.en}`}
      </span>
    );
  } else if (overlay === 'temperature') {
    tileClass = STATE_TILE_STYLES[stateNow];
    bottomLabel = <span className="font-semibold">{getStateLabel(stateNow, lang)}</span>;
  } else if (overlay === 'origin') {
    tileClass = ORIGIN_TILE_STYLES[el.origin];
    bottomLabel = <span className="font-mono font-bold">{getOriginShort(el.origin, lang)}</span>;
  }

  return (
    <button
      type="button"
      data-z={el.z}
      aria-label={
        isEn
          ? `${el.symbol} ${el.iupac}, Z=${el.z}, ${getStateLabel(stateNow, lang)}${el.isConfigException ? ', electron configuration exception' : ''}`
          : `${el.symbol} ${el.iupac} ${el.vnName}, Z=${el.z}, ${getStateLabel(stateNow, lang)}${el.isConfigException ? ', ngoại lệ cấu hình electron' : ''}`
      }
      onMouseEnter={() => onHoverStart(el.z)}
      onMouseLeave={() => onHoverEnd(el.z)}
      onFocus={() => onHoverStart(el.z)}
      onClick={() => onOpen(el.z)}
      style={{
        gridColumn: el.col + 1,
        gridRow: el.row <= 7 ? el.row + 1 : el.row + 2,
        ...inlineHeatStyle,
      }}
      className={`pt-tile relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[10px] border px-[4px] py-[3px] text-left ${tileClass} ${
        el.isPredicted ? 'border-dashed' : ''
      } ${dimmed ? 'opacity-18 grayscale-[0.5]' : 'opacity-100'} ${
        isInCompare ? 'accent-inset-ring' : ''
      }`}
    >
      <div className="flex w-full items-baseline justify-between gap-0.5 leading-none">
        <span className="font-mono text-[8.5px] font-bold tabular-nums opacity-85">
          {el.z}
        </span>
        <span className="font-mono text-[7.5px] tabular-nums opacity-70 truncate">
          {el.isConfigException ? '‡ ' : ''}
          {el.mass}
        </span>
      </div>

      <div
        className={`w-full text-center text-[15px] font-extrabold leading-none tracking-tight ${
          overlay === 'temperature' ? '' : STATE_TEXT_COLORS[el.state25]
        }`}
      >
        {el.symbol}
      </div>

      <div className="w-full truncate text-center text-[7.5px] font-medium leading-none opacity-85">
        {el.iupac}
      </div>

      <div className="w-full truncate border-t border-slate-900/10 pt-[2px] text-center text-[8px] leading-none dark:border-white/10">
        {bottomLabel}
      </div>
    </button>
  );
});

export function PeriodicTableView({
  overlay,
  onChangeOverlay,
  temperatureC,
  onChangeTemperature,
  temperatureUnit,
  onChangeTemperatureUnit,
  pressureAtm,
  onChangePressure,
  selectedCategory,
  onSelectCategory,
  selectedPeriod,
  onSelectPeriod,
  exceptionsOnly,
  onToggleExceptions,
  isDark,
  compareList,
  onOpenElement,
  onOpenPrint,
  appearanceControl,
}: PeriodicTableViewProps) {
  const { lang, isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();
  const [hoveredZ, setHoveredZ] = useState<number | null>(null);
  const isOneAtm = Math.abs(pressureAtm - 1) < 1e-4;

  const activeSet = useMemo(() => {
    const matched = filterElements(ELEMENTS, {
      category: selectedCategory,
      period: selectedPeriod,
      exceptionsOnly,
    });
    return new Set(matched.map((e) => e.z));
  }, [selectedCategory, selectedPeriod, exceptionsOnly]);

  const hasFilter = Boolean(selectedCategory || selectedPeriod || exceptionsOnly);

  const hoveredEl = useMemo<ChemicalElement | null>(() => {
    if (hoveredZ === null) return null;
    return ELEMENTS[hoveredZ - 1] ?? null;
  }, [hoveredZ]);

  const compareSet = useMemo(() => new Set(compareList), [compareList]);

  const handleHoverStart = useCallback((z: number) => {
    setHoveredZ(z);
  }, []);

  const handleHoverEnd = useCallback((z: number) => {
    setHoveredZ((curr) => (curr === z ? null : curr));
  }, []);

  const stateByZ = useMemo(() => {
    const map = new Map<number, 'r' | 'l' | 'k' | '?'>();
    for (const el of ELEMENTS) {
      map.set(el.z, getStateAtCondition(el, temperatureC, pressureAtm));
    }
    return map;
  }, [temperatureC, pressureAtm]);

  const stateCounts = useMemo(() => {
    const counts = { r: 0, l: 0, k: 0, '?': 0 };
    for (const s of stateByZ.values()) {
      counts[s]++;
    }
    return counts;
  }, [stateByZ]);

  const clearAll = () => {
    onSelectCategory(null);
    onSelectPeriod(null);
    if (exceptionsOnly) onToggleExceptions();
  };

  return (
    <div className="space-y-3">
      {/* Compact Liquid Glass workspace control strip */}
      <div className="glass-panel no-print flex flex-wrap items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5">
        <div
          role="tablist"
          aria-label={t('Chế độ hiển thị bảng tuần hoàn', 'Periodic table display mode')}
          className="glass-tonal flex flex-wrap items-center gap-0.5 rounded-xl p-1"
          onKeyDown={(ev) => {
            const idx = OVERLAY_TABS.findIndex((t) => t.id === overlay);
            if (idx === -1) return;
            if (ev.key === 'ArrowRight') {
              ev.preventDefault();
              const next = OVERLAY_TABS[(idx + 1) % OVERLAY_TABS.length];
              onChangeOverlay(next.id);
              const btn = ev.currentTarget.querySelector<HTMLButtonElement>(`[data-overlay="${next.id}"]`);
              btn?.focus();
            } else if (ev.key === 'ArrowLeft') {
              ev.preventDefault();
              const prev = OVERLAY_TABS[(idx - 1 + OVERLAY_TABS.length) % OVERLAY_TABS.length];
              onChangeOverlay(prev.id);
              const btn = ev.currentTarget.querySelector<HTMLButtonElement>(`[data-overlay="${prev.id}"]`);
              btn?.focus();
            }
          }}
        >
          {OVERLAY_TABS.map((tab) => {
            const active = overlay === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                data-overlay={tab.id}
                tabIndex={active ? 0 : -1}
                aria-selected={active}
                onClick={() => onChangeOverlay(tab.id)}
                className={`h-8 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {isEn ? tab.labelEn : tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={exceptionsOnly}
            onClick={onToggleExceptions}
            className={`h-8 cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              exceptionsOnly
                ? 'border-rose-400/70 bg-rose-100/90 text-rose-900 dark:border-rose-400/50 dark:bg-rose-500/25 dark:text-rose-100'
                : 'border-slate-900/10 bg-white/55 text-slate-700 hover:bg-white/90 dark:border-white/10 dark:bg-slate-800/55 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            {t('Ngoại lệ e⁻ (‡)', 'e⁻ Exceptions (‡)')}
          </button>

          {hasFilter && (
            <button
              type="button"
              onClick={clearAll}
              className="accent-soft inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold transition-opacity hover:opacity-85 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t(`Xóa lọc (${activeSet.size})`, `Clear (${activeSet.size})`)}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPrint}
            aria-label={t('In bảng tuần hoàn', 'Print periodic table')}
            title={t('In bảng tuần hoàn', 'Print periodic table')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/55 text-slate-700 transition-colors hover:bg-white/90 sm:h-8 sm:w-8 dark:border-white/10 dark:bg-slate-800/55 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          {appearanceControl}
        </div>
      </div>

      {/* Jitter-free Temperature & Pressure Control Deck */}
      {overlay === 'temperature' && (
        <TemperaturePressureDeck
          temperatureC={temperatureC}
          onChangeTemperature={onChangeTemperature}
          temperatureUnit={temperatureUnit}
          onChangeTemperatureUnit={onChangeTemperatureUnit}
          pressureAtm={pressureAtm}
          onChangePressure={onChangePressure}
          stateCounts={stateCounts}
        />
      )}

      {/* Main 18-column Periodic Table stage */}
      <div className="glass-panel rounded-3xl p-2.5 sm:p-4">
        <div className="soft-scroll overflow-x-auto pb-1">
          <div
            data-testid="periodic-grid"
            className="mx-auto grid min-w-[1040px] gap-[4px] xl:min-w-0 xl:gap-[5px]"
            style={{
              gridTemplateColumns: '28px repeat(18, minmax(0, 1fr))',
              gridTemplateRows: '26px repeat(7, minmax(60px, 68px)) 12px repeat(2, minmax(60px, 68px))',
            }}
          >
            {/* Corner */}
            <div className="flex items-center justify-center text-center text-[9px] font-semibold leading-tight text-slate-500 dark:text-slate-400">
              {t('CK', 'Per')}
            </div>

            {/* Group Headers (1..18) */}
            {GROUPS_HEADER.map((g, idx) => (
              <div
                key={g.number}
                style={{ gridColumn: idx + 2, gridRow: 1 }}
                className="flex flex-col items-center justify-center leading-tight"
              >
                <span className="text-[10.5px] font-bold text-slate-800 dark:text-slate-100">
                  {g.roman}
                </span>
                <span className="font-mono text-[9px] text-slate-500 tabular-nums dark:text-slate-400">
                  {g.number}
                </span>
              </div>
            ))}

            {/* Period Labels (1..7) — clickable filter */}
            {[1, 2, 3, 4, 5, 6, 7].map((p) => {
              const active = selectedPeriod === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSelectPeriod(active ? null : p)}
                  title={t(`Lọc Chu kì ${p}`, `Filter Period ${p}`)}
                  aria-label={t(`Lọc Chu kì ${p}`, `Filter Period ${p}`)}
                  aria-pressed={active}
                  style={{ gridColumn: 1, gridRow: p + 1 }}
                  className={`flex cursor-pointer items-center justify-center rounded-lg font-mono text-xs font-bold transition-colors ${
                    active
                      ? 'accent-btn shadow-sm'
                      : 'bg-slate-200/60 text-slate-700 hover:bg-slate-300/75 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700/80'
                  }`}
                >
                  {p}
                </button>
              );
            })}

            {/* Adaptive Center Liquid Glass Dock (Live Preview OR Interactive Legend) */}
            <div
              style={{ gridColumn: '4 / 14', gridRow: '2 / 5' }}
              className="glass-tonal mx-1.5 mb-1 flex flex-col justify-between overflow-hidden rounded-2xl px-4 py-3"
            >
              {hoveredEl ? (
                <div className="flex h-full items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <BohrAtom
                      symbol={hoveredEl.symbol}
                      shells={hoveredEl.shells}
                      accentColor={CATEGORY_STYLES[hoveredEl.category].accent}
                      size={108}
                      animate={false}
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                          Z={hoveredEl.z}
                        </span>
                        <h3 className="truncate text-lg font-bold text-slate-950 dark:text-white">
                          {hoveredEl.iupac}
                        </h3>
                        {!isEn && (
                          <span className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                            {hoveredEl.vnName}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {getCategoryLabel(hoveredEl.category, lang)} · {t('CK', 'Per')} {hoveredEl.period} ·{' '}
                        {getDisplayGroupLabel(hoveredEl.groupLabel, lang)} · {t('Khối', 'Block')} {hoveredEl.block}
                      </div>
                      <div className="accent-text font-mono text-xs font-semibold">
                        <ElectronConfigText config={hoveredEl.eConfig} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-700 tabular-nums dark:text-slate-200">
                        <span>
                          Aᵣ <b>{hoveredEl.mass}</b>
                        </span>
                        <span>
                          χ <b>{hoveredEl.en}</b>
                        </span>
                        <span>
                          {t('Hóa trị', 'Valence')} <EmphasisChemText text={hoveredEl.valence} />
                        </span>
                        <span
                          className={`font-semibold ${STATE_TEXT_COLORS[getStateAtCondition(hoveredEl, temperatureC, pressureAtm)]}`}
                        >
                          {getStateLabel(getStateAtCondition(hoveredEl, temperatureC, pressureAtm), lang)} ({formatTempValue(temperatureC, temperatureUnit)}
                          {isOneAtm ? '' : `, ${formatPressureAtm(pressureAtm)} atm`})
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="hidden shrink-0 text-right font-mono text-[11px] leading-relaxed text-slate-500 tabular-nums lg:block dark:text-slate-400">
                    <div>{t('T°nc', 'MP')}: {formatTempRawInUnit(hoveredEl.mpC, temperatureUnit)}</div>
                    <div>{t('T°sôi', 'BP')}: {formatTempRawInUnit(hoveredEl.bpC, temperatureUnit)}</div>
                    {!isOneAtm && hoveredEl.bpNum !== null && (
                      <div className="accent-text">
                        {t('Sôi', 'BP')}({formatPressureAtm(pressureAtm)}): ≈{' '}
                        {formatTempValue(estimateBoilingPointC(hoveredEl.bpNum, pressureAtm), temperatureUnit)}
                      </div>
                    )}
                    <div>
                      D: {hoveredEl.density}
                      {hoveredEl.densityUnit === 'g/cm³' ? ' g/cm³' : ''}
                    </div>
                    <div className="accent-text mt-1 font-sans text-[10px] font-medium">
                      {isTouch
                        ? t('Chạm ô để xem đầy đủ', 'Tap tile for full details')
                        : t('Bấm ô để xem đầy đủ', 'Click tile for full details')}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h1 className="text-base font-bold text-slate-950 xl:text-lg dark:text-white">
                        {t('Bảng Tuần Hoàn 118 Nguyên Tố', 'Periodic Table of 118 Elements')}
                      </h1>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        {isTouch
                          ? t(
                              'Chuẩn IUPAC / CIAAW 2024 · GDPT 2018 · Vuốt ngang để xem bảng, chạm ô để mở chi tiết',
                              'IUPAC / CIAAW 2024 · Swipe horizontally to explore, tap any tile for full details',
                            )
                          : t(
                              'Chuẩn IUPAC / CIAAW 2024 · GDPT 2018 · Di chuột để xem nhanh, bấm ô để mở chi tiết',
                              'IUPAC / CIAAW 2024 · Hover for quick preview, click any tile for full details',
                            )}
                      </p>
                    </div>
                    <div className="hidden items-center gap-2.5 text-[11px] font-semibold lg:flex">
                      <span className={STATE_TEXT_COLORS.r}>{getStateLabel('r', lang)}</span>
                      <span className={STATE_TEXT_COLORS.l}>{getStateLabel('l', lang)}</span>
                      <span className={STATE_TEXT_COLORS.k}>{getStateLabel('k', lang)}</span>
                      <span className={STATE_TEXT_COLORS['?']}>{getStateLabel('?', lang)}</span>
                    </div>
                  </div>

                  {/* Mode-specific interactive legend */}
                  {overlay === 'category' && (
                    <div className="grid grid-cols-5 gap-x-2 gap-y-1.5">
                      {CATEGORIES.map((c) => {
                        const active = selectedCategory === c.key;
                        return (
                          <button
                            key={c.key}
                            type="button"
                            onClick={() => onSelectCategory(active ? null : c.key)}
                            aria-pressed={active}
                            className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-[10.5px] font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? 'accent-border bg-white text-slate-950 shadow-sm border dark:bg-slate-800 dark:text-white'
                                : 'text-slate-700 hover:bg-white/60 dark:text-slate-200 dark:hover:bg-slate-800/55'
                            }`}
                          >
                            <span
                              className={`h-2.5 w-2.5 shrink-0 rounded-[4px] border border-slate-900/15 ${CATEGORY_STYLES[c.key].swatch}`}
                            />
                            <span className="truncate">{getCategoryShortLabel(c.key, lang)}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {overlay === 'block' && (
                    <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
                      {(['s', 'p', 'd', 'f'] as const).map((b) => (
                        <div key={b} className="flex items-center gap-2">
                          <span className={`h-3.5 w-3.5 rounded-md border ${BLOCK_STYLES[b]}`} />
                          <span>{isEn ? `${b}-block` : `Khối ${b}`}</span>
                        </div>
                      ))}
                      <span className="ml-auto text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        {t('Phân lớp đang điền electron cuối cùng', 'Subshell receiving the last electron')}
                      </span>
                    </div>
                  )}

                  {overlay === 'electronegativity' && (
                    <div className="space-y-1.5">
                      <div className="h-3 w-full rounded-full bg-gradient-to-r from-[#bfe3f7] via-[#f7e0a8] to-[#f4b6c2] ring-1 ring-slate-900/10 dark:from-[#1f4e6d] dark:via-[#6e5624] dark:to-[#6d2738]" />
                      <div className="flex items-center justify-between font-mono text-[10.5px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                        <span>{t('0.79 (Fr / Cs — thấp nhất)', '0.79 (Fr / Cs — lowest)')}</span>
                        <span>{t('Thang Pauling (χ)', 'Pauling scale (χ)')}</span>
                        <span>{t('3.98 (F — cao nhất)', '3.98 (F — highest)')}</span>
                      </div>
                    </div>
                  )}

                  {overlay === 'temperature' && (
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                      {(['r', 'l', 'k', '?'] as const).map((s) => (
                        <div key={s} className="flex items-center gap-2">
                          <span className={`h-3.5 w-3.5 rounded-md border ${STATE_TILE_STYLES[s]}`} />
                          <span>
                            {getStateLabel(s, lang)}: <span className="font-mono tabular-nums">{stateCounts[s]}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {overlay === 'origin' && (
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                      {(['tn', 'pr', 'nt'] as const).map((o) => (
                        <div key={o} className="flex items-center gap-2">
                          <span className={`h-3.5 w-3.5 rounded-md border ${ORIGIN_TILE_STYLES[o]}`} />
                          <span>
                            {getOriginLabel(o, lang)} ({getOriginShort(o, lang)})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                    <span>
                      <strong className="font-bold text-rose-700 dark:text-rose-300">‡</strong>{' '}
                      {t('Ngoại lệ e⁻', 'e⁻ exception')} ·{' '}
                      <strong className="font-bold text-slate-700 dark:text-slate-200">{t('[Số]', '[Mass]')}</strong>{' '}
                      {t('đồng vị bền nhất · viền nét đứt: dự đoán', 'longest-lived isotope · dashed: predicted')}
                    </span>
                    <span className="font-mono tabular-nums">{t('118 nguyên tố', '118 elements')}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Lanthanide / Actinide placeholders in main grid */}
            <button
              type="button"
              aria-pressed={selectedCategory === 'la'}
              aria-label={t('Lọc họ Lanthanide (Z = 57 đến 71)', 'Filter Lanthanides (Z = 57 to 71)')}
              onClick={() => onSelectCategory(selectedCategory === 'la' ? null : 'la')}
              style={{ gridColumn: 4, gridRow: 7 }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-pink-300/80 bg-pink-100/75 px-1 text-center leading-tight text-pink-950 transition-colors hover:bg-pink-200/80 dark:border-pink-400/35 dark:bg-pink-500/20 dark:text-pink-100"
            >
              <span className="font-mono text-[10px] font-bold">57–71</span>
              <span className="text-[8.5px] font-semibold">Lanthanide</span>
            </button>
            <button
              type="button"
              aria-pressed={selectedCategory === 'ac'}
              aria-label={t('Lọc họ Actinide (Z = 89 đến 103)', 'Filter Actinides (Z = 89 to 103)')}
              onClick={() => onSelectCategory(selectedCategory === 'ac' ? null : 'ac')}
              style={{ gridColumn: 4, gridRow: 8 }}
              className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-fuchsia-300/80 bg-fuchsia-100/75 px-1 text-center leading-tight text-fuchsia-950 transition-colors hover:bg-fuchsia-200/80 dark:border-fuchsia-400/35 dark:bg-fuchsia-500/20 dark:text-fuchsia-100"
            >
              <span className="font-mono text-[10px] font-bold">89–103</span>
              <span className="text-[8.5px] font-semibold">Actinide</span>
            </button>

            {/* f-block row labels */}
            <button
              type="button"
              aria-pressed={selectedCategory === 'la'}
              onClick={() => onSelectCategory(selectedCategory === 'la' ? null : 'la')}
              style={{ gridColumn: '1 / 5', gridRow: 10 }}
              className="flex cursor-pointer flex-col items-end justify-center pr-3 text-right leading-tight transition-opacity hover:opacity-80"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {t('Họ Lanthanide', 'Lanthanides')}
              </span>
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {t('CK 6 · Z = 57–71', 'Per 6 · Z = 57–71')}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={selectedCategory === 'ac'}
              onClick={() => onSelectCategory(selectedCategory === 'ac' ? null : 'ac')}
              style={{ gridColumn: '1 / 5', gridRow: 11 }}
              className="flex cursor-pointer flex-col items-end justify-center pr-3 text-right leading-tight transition-opacity hover:opacity-80"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {t('Họ Actinide', 'Actinides')}
              </span>
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {t('CK 7 · Z = 89–103', 'Per 7 · Z = 89–103')}
              </span>
            </button>

            {/* All 118 Element Tiles (memoized so hover preview never re-renders the grid) */}
            {ELEMENTS.map((el) => (
              <PeriodicTile
                key={el.z}
                el={el}
                overlay={overlay}
                lang={lang}
                isEn={isEn}
                isDark={isDark}
                dimmed={hasFilter && !activeSet.has(el.z)}
                isInCompare={compareSet.has(el.z)}
                stateNow={stateByZ.get(el.z) ?? el.state25}
                onHoverStart={handleHoverStart}
                onHoverEnd={handleHoverEnd}
                onOpen={onOpenElement}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
