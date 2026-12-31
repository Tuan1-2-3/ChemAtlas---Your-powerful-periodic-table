import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GitCompareArrows,
  LocateFixed,
  X,
} from 'lucide-react';
import { SHELL_NAMES } from '../data/appendix';
import {
  getCategoryLabel,
  getDisplayGroupLabel,
  getDisplayYear,
  getOriginLabel,
  getStateLabel,
} from '../i18n/appendixEn';
import { useI18n } from '../i18n/I18nContext';
import type { ChemicalElement, TemperatureUnit } from '../types/chemistry';
import {
  estimateBoilingPointC,
  formatPressureAtm,
  formatTempRawInUnit,
  formatTempValue,
  getStateAtCondition,
} from '../utils/chemistry';
import { CATEGORY_STYLES, STATE_TEXT_COLORS } from '../utils/theme';
import { BohrAtom } from './BohrAtom';
import { ElectronConfigText, EmphasisChemText } from './ChemText';
import { OrbitalDiagram } from './OrbitalDiagram';

interface ElementInspectorProps {
  element: ChemicalElement | null;
  temperatureC: number;
  temperatureUnit?: TemperatureUnit;
  pressureAtm?: number;
  compareList: number[];
  onClose: () => void;
  onSelectZ: (z: number) => void;
  onToggleCompare: (z: number) => void;
  onFocusPeriod: (period: number) => void;
  onFocusCategory: (category: ChemicalElement['category']) => void;
  blocked?: boolean;
}

export function ElementInspector({
  element,
  temperatureC,
  temperatureUnit = 'C',
  pressureAtm = 1,
  compareList,
  onClose,
  onSelectZ,
  onToggleCompare,
  onFocusPeriod,
  onFocusCategory,
  blocked = false,
}: ElementInspectorProps) {
  const { lang, isEn, t } = useI18n();
  const [visualMode, setVisualMode] = useState<'bohr' | 'orbital'>('bohr');
  const bodyScrollRef = useRef<HTMLDivElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const callbacksRef = useRef({ onClose, onSelectZ });
  callbacksRef.current = { onClose, onSelectZ };

  const currentZ = element?.z ?? null;

  // Reset scroll position to top whenever user steps to another element (Z ± 1)
  useEffect(() => {
    if (currentZ !== null && bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [currentZ]);

  useEffect(() => {
    if (currentZ === null || blocked) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        callbacksRef.current.onClose();
        return;
      }
      const target = ev.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;

      if (ev.key === 'ArrowLeft') {
        callbacksRef.current.onSelectZ(currentZ <= 1 ? 118 : currentZ - 1);
      } else if (ev.key === 'ArrowRight') {
        callbacksRef.current.onSelectZ(currentZ >= 118 ? 1 : currentZ + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentZ, blocked]);

  if (!element) return null;

  const handleTouchStart = (ev: React.TouchEvent<HTMLDivElement>) => {
    if (ev.touches.length !== 1) {
      swipeStartRef.current = null;
      return;
    }
    const touch = ev.touches[0];
    swipeStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (ev: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || ev.changedTouches.length !== 1) return;
    const touch = ev.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Trigger Z±1 only on deliberate horizontal swipes so vertical scrolling stays untouched
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      if (dx < 0) {
        onSelectZ(element.z >= 118 ? 1 : element.z + 1);
      } else {
        onSelectZ(element.z <= 1 ? 118 : element.z - 1);
      }
    }
  };

  const catStyle = CATEGORY_STYLES[element.category];
  const isOneAtm = Math.abs(pressureAtm - 1) < 1e-4;
  const currentState = getStateAtCondition(element, temperatureC, pressureAtm);
  const estBpAtPressure =
    !isOneAtm && element.bpNum !== null
      ? estimateBoilingPointC(element.bpNum, pressureAtm)
      : null;
  const inCompare = compareList.includes(element.z);
  const compareFull = !inCompare && compareList.length >= 4;

  return (
    <div
      className="safe-modal-pad fixed inset-0 z-50 flex items-center justify-end bg-slate-950/38 backdrop-blur-[2px]"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(`Chi tiết nguyên tố ${element.iupac}`, `Element details: ${element.iupac}`)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="glass-strong soft-scroll safe-modal-card flex w-full max-w-[460px] flex-col overflow-hidden rounded-2xl text-slate-900 dark:text-slate-100"
      >
        {/* Top tinted header */}
        <div
          className={`flex items-start justify-between gap-4 border-b border-slate-900/10 px-5 py-4.5 sm:px-6 sm:py-5 dark:border-white/10 ${catStyle.softBg}`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-15 w-15 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-900/15 bg-white/85 shadow-xs dark:border-white/20 dark:bg-slate-900/75">
              <span className="font-mono text-[11px] font-semibold leading-none text-slate-500 tabular-nums dark:text-slate-400">
                {element.z}
              </span>
              <span
                className={`mt-0.5 text-2xl font-extrabold leading-none ${STATE_TEXT_COLORS[element.state25]}`}
              >
                {element.symbol}
              </span>
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold text-slate-950 dark:text-white">
                {element.iupac}
              </h2>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-600 dark:text-slate-300">
                {isEn
                  ? getCategoryLabel(element.category, lang)
                  : `${element.vnName} · ${getCategoryLabel(element.category, lang)}`}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {t('CK', 'Period')} {element.period} · {getDisplayGroupLabel(element.groupLabel, lang)} ·{' '}
                {isEn ? `${element.block}-block` : `Khối ${element.block}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng chi tiết nguyên tố', 'Close element details')}
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/80 text-slate-700 transition-colors hover:bg-white sm:h-9 sm:w-9 dark:border-white/15 dark:bg-slate-900/65 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div ref={bodyScrollRef} className="soft-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4.5 sm:px-6 sm:py-5">
          {/* Bohr visualizer / Orbital box diagram */}
          <div className="glass-well rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {visualMode === 'bohr'
                  ? t('Mô hình nguyên tử Bohr', 'Bohr atomic model')
                  : t('Sơ đồ ô lượng tử (obitan)', 'Orbital box diagram')}
              </span>
              <div className="inline-flex items-center gap-0.5 rounded-xl border border-slate-900/10 bg-white/60 p-0.5 dark:border-white/10 dark:bg-slate-900/50">
                <button
                  type="button"
                  aria-pressed={visualMode === 'bohr'}
                  onClick={() => setVisualMode('bohr')}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    visualMode === 'bohr'
                      ? 'accent-btn'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Bohr
                </button>
                <button
                  type="button"
                  aria-pressed={visualMode === 'orbital'}
                  onClick={() => setVisualMode('orbital')}
                  className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    visualMode === 'orbital'
                      ? 'accent-btn'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t('Ô lượng tử', 'Orbitals')}
                </button>
              </div>
            </div>

            {visualMode === 'bohr' ? (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <BohrAtom
                  symbol={element.symbol}
                  shells={element.shells}
                  accentColor={catStyle.accent}
                  size={128}
                />
                <div className="w-full min-w-0 flex-1 space-y-2">
                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t('Cấu hình electron rút gọn', 'Condensed electron config')}
                      {element.isConfigException ? t(' · ngoại lệ ‡', ' · exception ‡') : ''}
                    </div>
                    <div className="accent-text mt-0.5 font-mono text-sm font-semibold">
                      <ElectronConfigText config={element.eConfig} />
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t(`Phân bố lớp e⁻ (tổng = ${element.z})`, `Electron shells (total = ${element.z})`)}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {element.shells.map((cnt, idx) => (
                        <span key={idx}>
                          {SHELL_NAMES[idx]}={cnt}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <OrbitalDiagram fullConfig={element.fullConfig} accentColor={catStyle.accent} />
            )}
          </div>

          {/* Action strip directly integrated into table */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={compareFull}
              onClick={() => onToggleCompare(element.z)}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                inCompare
                  ? 'accent-btn'
                  : 'glass-tonal text-slate-800 hover:bg-slate-200/70 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-100 dark:hover:bg-slate-700/60'
              }`}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              {inCompare
                ? t('Đã thêm So sánh', 'Added to Compare')
                : compareFull
                  ? t('Tối đa 4 nguyên tố', 'Max 4 elements')
                  : t('Thêm vào So sánh', 'Add to Compare')}
            </button>
            <button
              type="button"
              onClick={() => {
                onFocusPeriod(element.period);
                onClose();
              }}
              className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70 whitespace-nowrap shrink-0 dark:text-slate-200 dark:hover:bg-slate-700/60"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              {t(`Lọc Chu kì ${element.period}`, `Filter Period ${element.period}`)}
            </button>
            <button
              type="button"
              onClick={() => {
                onFocusCategory(element.category);
                onClose();
              }}
              className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70 whitespace-nowrap shrink-0 dark:text-slate-200 dark:hover:bg-slate-700/60"
            >
              {t('Lọc cùng nhóm', 'Filter same category')}
            </button>
          </div>

          {/* Scannable data rows (2-column hairline grid, zero clutter) */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-900/10 pt-4 text-sm dark:border-white/10">
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Nguyên tử khối (Aᵣ)', 'Atomic mass (Aᵣ)')}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                {element.mass} <span className="text-xs font-normal text-slate-500">Da</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Độ âm điện (χ Pauling)', 'Electronegativity (χ)')}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold tabular-nums">{element.en}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Trạng thái ở 25°C', 'Phase at 25°C')}
              </dt>
              <dd className={`mt-0.5 font-semibold ${STATE_TEXT_COLORS[element.state25]}`}>
                {getStateLabel(element.state25, lang)}
              </dd>
            </div>
            <div>
              {temperatureC !== 25 || !isOneAtm ? (
                <>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">
                    {t('Trạng thái ở', 'Phase at')} {formatTempValue(temperatureC, temperatureUnit)}
                    {!isOneAtm ? ` · ${formatPressureAtm(pressureAtm)} atm` : ''}
                  </dt>
                  <dd className={`mt-0.5 font-semibold ${STATE_TEXT_COLORS[currentState]}`}>
                    {getStateLabel(currentState, lang)}
                  </dd>
                </>
              ) : (
                <>
                  <dt className="text-xs text-slate-500 dark:text-slate-400">
                    {t('Số lớp electron', 'Electron shells')}
                  </dt>
                  <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                    {element.shells.length} {t('lớp', element.shells.length === 1 ? 'shell' : 'shells')}
                  </dd>
                </>
              )}
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Hóa trị phổ biến', 'Common valence')}
              </dt>
              <dd className="mt-0.5 font-semibold">
                <EmphasisChemText text={element.valence} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Khối lượng riêng', 'Density')}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                {element.density}
                {element.densityUnit === 'g/L'
                  ? t(' (ĐKTC · 0°C, 1 atm)', ' (STP · 0°C, 1 atm)')
                  : element.densityUnit === 'g/cm³'
                    ? ' g/cm³'
                    : ''}
              </dd>
              {element.densityUnit === 'g/L' && (
                <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                  {t(
                    'Đo ở ĐKTC (Vₘ = 22,4 L/mol); ở ĐKC (25°C, 1 bar) mật độ nhỏ hơn ~9%.',
                    'Measured at STP (22.4 L/mol); ~9% lower at SATP (25°C, 1 bar).',
                  )}
                </div>
              )}
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('T° nóng chảy / sôi (1 atm)', 'Melting / Boiling pt (1 atm)')}
              </dt>
              <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                {formatTempRawInUnit(element.mpC, temperatureUnit)} /{' '}
                {formatTempRawInUnit(element.bpC, temperatureUnit)}
              </dd>
              {estBpAtPressure !== null && (
                <div className="accent-text mt-0.5 font-mono text-[11px] tabular-nums">
                  {t('Sôi ở', 'BP at')} {formatPressureAtm(pressureAtm)} atm: ≈{' '}
                  {formatTempValue(estBpAtPressure, temperatureUnit)}
                </div>
              )}
            </div>
            <div>
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Năm · Nguồn gốc', 'Discovery · Origin')}
              </dt>
              <dd className="mt-0.5 font-medium">
                {getDisplayYear(element.year, lang)} · {getOriginLabel(element.origin, lang)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Số oxi hóa (in đậm là phổ biến nhất)', 'Oxidation states (bold = most common)')}
              </dt>
              <dd className="mt-0.5 font-mono text-sm">
                <EmphasisChemText
                  text={element.oxidation}
                  accentClass="font-bold text-slate-950 dark:text-white underline accent-underline underline-offset-2"
                />
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500 dark:text-slate-400">
                {t('Cấu hình electron đầy đủ', 'Full electron configuration')}
              </dt>
              <dd className="accent-text mt-0.5 break-words font-mono text-xs leading-relaxed">
                <ElectronConfigText config={element.fullConfig} />
              </dd>
            </div>
          </dl>

          {element.isPredicted && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                'Giá trị trong ngoặc đơn (...) là dự đoán lý thuyết cho nguyên tố siêu nặng.',
                'Values in parentheses (...) are theoretical predictions for superheavy elements.',
              )}
            </p>
          )}
          {element.isSublimating && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t(
                'Dấu † chỉ hiện tượng thăng hoa ở áp suất thường (1 atm).',
                'Dagger (†) denotes sublimation at standard pressure (1 atm).',
              )}
            </p>
          )}
        </div>

        {/* Footer stepper */}
        <div className="flex items-center justify-between border-t border-slate-900/10 bg-slate-100/50 px-5 py-3 dark:border-white/10 dark:bg-slate-900/40">
          <button
            type="button"
            onClick={() => onSelectZ(element.z <= 1 ? 118 : element.z - 1)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/80"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t('Trước', 'Prev')} (Z={element.z <= 1 ? 118 : element.z - 1})
          </button>
          <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {element.z} / 118
          </span>
          <button
            type="button"
            onClick={() => onSelectZ(element.z >= 118 ? 1 : element.z + 1)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/80"
          >
            {t('Sau', 'Next')} (Z={element.z >= 118 ? 1 : element.z + 1})
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
