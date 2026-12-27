import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { getStateLabel } from '../i18n/appendixEn';
import { useI18n } from '../i18n/I18nContext';
import { useIsTouchDevice } from '../hooks/useIsTouchDevice';
import type { TemperatureUnit } from '../types/chemistry';
import {
  clampPressureAtm,
  clampTempC,
  convertTempFromC,
  convertTempToC,
  CURRICULUM_CONDITIONS,
  formatPressureAtm,
  formatSecondaryTemps,
  formatTempValue,
  getTempBoundsForUnit,
  getTempUnitSymbol,
  isMatchingCurriculumCondition,
  nudgePressureAtm,
  PRESSURE_MAX_ATM,
  PRESSURE_MIN_ATM,
  PRESSURE_PRESETS,
  pressureToSliderPos,
  sliderPosToPressure,
  TEMP_MAX_C,
  TEMP_MIN_C,
} from '../utils/chemistry';
import { STATE_TEXT_COLORS } from '../utils/theme';

interface TemperaturePressureDeckProps {
  temperatureC: number;
  onChangeTemperature: (t: number) => void;
  temperatureUnit: TemperatureUnit;
  onChangeTemperatureUnit: (unit: TemperatureUnit) => void;
  pressureAtm: number;
  onChangePressure: (p: number) => void;
  stateCounts: { r: number; l: number; k: number; '?': number };
}

const TEMP_UNITS: ReadonlyArray<{ id: TemperatureUnit; label: string }> = [
  { id: 'C', label: '°C' },
  { id: 'F', label: '°F' },
  { id: 'K', label: 'K' },
];

const TEMP_PRESETS_C = [-200, 0, 25, 100, 1000, 3500] as const;

const PRESSURE_TICKS: ReadonlyArray<{ pos: string; label: string; align: string }> = [
  { pos: '0%', label: '0.01', align: 'translate-x-0' },
  { pos: '25%', label: '0.1', align: '-translate-x-1/2' },
  { pos: '50%', label: '1 atm', align: '-translate-x-1/2' },
  { pos: '75%', label: '10', align: '-translate-x-1/2' },
  { pos: '100%', label: '100', align: '-translate-x-full' },
];

function getNumericDisplayForUnit(tempC: number, unit: TemperatureUnit): string {
  const n = Math.round(convertTempFromC(tempC, unit));
  return String(Object.is(n, -0) ? 0 : n);
}

function getSignShortcut(
  ev: { key: string; code?: string; shiftKey: boolean },
): -1 | 1 | null {
  if (
    ev.key === '_' ||
    ev.key === '-' ||
    ev.code === 'Minus' ||
    ev.code === 'NumpadSubtract'
  ) {
    return -1;
  }
  if (
    ev.key === '+' ||
    ev.key === '=' ||
    ev.code === 'Equal' ||
    ev.code === 'NumpadAdd'
  ) {
    return 1;
  }
  return null;
}

export function TemperaturePressureDeck({
  temperatureC,
  onChangeTemperature,
  temperatureUnit,
  onChangeTemperatureUnit,
  pressureAtm,
  onChangePressure,
  stateCounts,
}: TemperaturePressureDeckProps) {
  const { lang, isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();
  const [stepSize, setStepSize] = useState<1 | 10>(1);
  const [tempDraft, setTempDraft] = useState<string>(() =>
    getNumericDisplayForUnit(temperatureC, temperatureUnit),
  );
  const [isEditingTemp, setIsEditingTemp] = useState(false);
  const skipTempBlurRef = useRef(false);

  const fmtPressure = (p: number) => {
    const base = formatPressureAtm(p);
    return isEn ? base.replace(',', '.') : base.replace('.', ',');
  };

  const [pressureDraft, setPressureDraft] = useState<string>(() =>
    fmtPressure(pressureAtm),
  );
  const [isEditingPressure, setIsEditingPressure] = useState(false);
  const skipPressureBlurRef = useRef(false);

  useEffect(() => {
    if (!isEditingTemp) {
      setTempDraft(getNumericDisplayForUnit(temperatureC, temperatureUnit));
    }
  }, [temperatureC, temperatureUnit, isEditingTemp]);

  useEffect(() => {
    if (!isEditingPressure) {
      setPressureDraft(fmtPressure(pressureAtm));
    }
  }, [pressureAtm, isEditingPressure, isEn]);

  const bounds = getTempBoundsForUnit(temperatureUnit);
  const unitSymbol = getTempUnitSymbol(temperatureUnit);
  const secondaryReadout = formatSecondaryTemps(temperatureC, temperatureUnit);
  const activeCondition = isMatchingCurriculumCondition(temperatureC, pressureAtm);
  const isOneAtm = Math.abs(pressureAtm - 1) < 1e-4;
  const sliderPressurePos = pressureToSliderPos(pressureAtm);

  const commitTempDraft = (raw: string) => {
    const cleaned = raw.trim().replace(',', '.');
    if (cleaned === '' || cleaned === '-' || cleaned === '+') {
      setTempDraft(getNumericDisplayForUnit(temperatureC, temperatureUnit));
      return;
    }
    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) {
      setTempDraft(getNumericDisplayForUnit(temperatureC, temperatureUnit));
      return;
    }
    const nextC = clampTempC(convertTempToC(parsed, temperatureUnit));
    onChangeTemperature(nextC);
    setTempDraft(getNumericDisplayForUnit(nextC, temperatureUnit));
  };

  const nudgeTemp = (direction: -1 | 1, multiply10: boolean) => {
    const delta = stepSize * (multiply10 ? 10 : 1) * direction;
    const baseC = isEditingTemp ? (() => {
      const parsed = Number(tempDraft.trim().replace(',', '.'));
      return Number.isFinite(parsed)
        ? clampTempC(convertTempToC(parsed, temperatureUnit))
        : temperatureC;
    })() : temperatureC;

    if (temperatureUnit === 'F') {
      const currF = Math.round(convertTempFromC(baseC, 'F'));
      let nextC = clampTempC(convertTempToC(currF + delta, 'F'));
      // Guarantee visible progress when stepping ±1°F doesn't cross a 1°C boundary
      if (nextC === baseC && Math.abs(delta) === 1) {
        nextC = clampTempC(baseC + direction);
      }
      onChangeTemperature(nextC);
      setTempDraft(getNumericDisplayForUnit(nextC, temperatureUnit));
      return;
    }

    const nextC = clampTempC(baseC + delta);
    onChangeTemperature(nextC);
    setTempDraft(getNumericDisplayForUnit(nextC, temperatureUnit));
  };

  const nudgeTempRef = useRef<(direction: -1 | 1, multiply10: boolean) => void>(() => {});

  const commitPressureDraft = (raw: string) => {
    const cleaned = raw.trim().replace(',', '.');
    const parsed = Number(cleaned);
    if (cleaned === '' || !Number.isFinite(parsed)) {
      setPressureDraft(fmtPressure(pressureAtm));
      return;
    }
    const nextP = clampPressureAtm(parsed);
    onChangePressure(nextP);
    setPressureDraft(fmtPressure(nextP));
  };

  const nudgePressure = (direction: -1 | 1, multiply10: boolean) => {
    const baseP = isEditingPressure ? (() => {
      const parsed = Number(pressureDraft.trim().replace(',', '.'));
      return Number.isFinite(parsed) ? clampPressureAtm(parsed) : pressureAtm;
    })() : pressureAtm;
    const nextP = nudgePressureAtm(baseP, direction, multiply10);
    onChangePressure(nextP);
    setPressureDraft(fmtPressure(nextP));
  };

  nudgeTempRef.current = nudgeTemp;

  // Allow Shift + -/+ shortcuts when user is viewing the table outside text inputs or modals
  useEffect(() => {
    const onGlobalKeyDown = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || !ev.shiftKey) return;
      const dir = getSignShortcut(ev);
      if (dir === null) return;
      const target = ev.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      ev.preventDefault();
      nudgeTempRef.current(dir, true);
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const applyCondition = (tempC: number, pAtm: number) => {
    onChangeTemperature(tempC);
    onChangePressure(pAtm);
    setIsEditingTemp(false);
    setIsEditingPressure(false);
  };

  return (
    <div className="glass-panel no-print space-y-3 rounded-2xl px-4 py-3.5">
      {/* ROW 1: Unit selector, direct input + ±1/±10 stepper, fixed-width secondary conversion & state counts */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Temperature Unit Switcher (°C / °F / K) */}
          <div
            role="group"
            aria-label={t('Đơn vị nhiệt độ', 'Temperature unit')}
            className="glass-tonal inline-flex items-center gap-0.5 rounded-xl p-0.5"
          >
            {TEMP_UNITS.map((u) => {
              const active = temperatureUnit === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    onChangeTemperatureUnit(u.id);
                    setIsEditingTemp(false);
                  }}
                  className={`h-7 w-9 cursor-pointer rounded-lg font-mono text-xs font-bold transition-colors ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {u.label}
                </button>
              );
            })}
          </div>

          {/* Direct Temperature Input + Minus / Plus steppers */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(ev) => nudgeTemp(-1, ev.shiftKey)}
              aria-label={
                isTouch
                  ? t(`Giảm nhiệt độ ${stepSize}${unitSymbol}`, `Decrease temperature by ${stepSize}${unitSymbol}`)
                  : t(
                      `Giảm nhiệt độ ${stepSize}${unitSymbol} (giữ Shift để giảm ${stepSize * 10}${unitSymbol})`,
                      `Decrease temperature by ${stepSize}${unitSymbol} (Shift: −${stepSize * 10}${unitSymbol})`,
                    )
              }
              title={
                isTouch
                  ? t(`Giảm ${stepSize}${unitSymbol}`, `−${stepSize}${unitSymbol}`)
                  : t(
                      `Giảm ${stepSize}${unitSymbol} · Giữ Shift: −${stepSize * 10}${unitSymbol}`,
                      `−${stepSize}${unitSymbol} · Hold Shift: −${stepSize * 10}${unitSymbol}`,
                    )
              }
              className="glass-tonal flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-white/85 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <div className="flex h-8 items-center rounded-xl border border-slate-900/12 bg-white/80 px-2.5 focus-within:ring-2 focus-within:ring-[var(--accent-ring)] dark:border-white/15 dark:bg-slate-900/70">
              <label htmlFor="temp-direct-input" className="sr-only">
                {t(`Nhập trực tiếp nhiệt độ theo ${unitSymbol}`, `Enter temperature in ${unitSymbol}`)}
              </label>
              <input
                id="temp-direct-input"
                type="text"
                inputMode="numeric"
                value={tempDraft}
                onFocus={(ev) => {
                  setIsEditingTemp(true);
                  ev.currentTarget.select();
                }}
                onChange={(ev) => {
                  const val = ev.target.value;
                  if (/^[+-]?\d*[.,]?\d*$/.test(val)) {
                    setTempDraft(val);
                  }
                }}
                onBlur={() => {
                  setIsEditingTemp(false);
                  if (skipTempBlurRef.current) {
                    skipTempBlurRef.current = false;
                    return;
                  }
                  commitTempDraft(tempDraft);
                }}
                onKeyDown={(ev) => {
                  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
                  if (ev.key === 'Enter') {
                    ev.preventDefault();
                    skipTempBlurRef.current = true;
                    commitTempDraft(tempDraft);
                    setIsEditingTemp(false);
                    ev.currentTarget.blur();
                  } else if (ev.key === 'Escape') {
                    ev.preventDefault();
                    skipTempBlurRef.current = true;
                    setTempDraft(getNumericDisplayForUnit(temperatureC, temperatureUnit));
                    setIsEditingTemp(false);
                    ev.currentTarget.blur();
                  } else if (ev.key === 'ArrowUp') {
                    ev.preventDefault();
                    nudgeTemp(1, ev.shiftKey);
                  } else if (ev.key === 'ArrowDown') {
                    ev.preventDefault();
                    nudgeTemp(-1, ev.shiftKey);
                  } else {
                    const dir = getSignShortcut(ev);
                    if (dir === null) return;
                    // Hold Shift + -/+ always steps x10; plain '=' or NumpadAdd steps +1
                    if (ev.shiftKey || dir === 1) {
                      ev.preventDefault();
                      nudgeTemp(dir, ev.shiftKey);
                      return;
                    }
                    // Plain '-' at start (or replacing all selected text) lets the user type a negative number like -200
                    const selStart = ev.currentTarget.selectionStart ?? 0;
                    const selEnd = ev.currentTarget.selectionEnd ?? 0;
                    const typingLeadingSign =
                      selStart === 0 && (tempDraft === '' || selEnd === tempDraft.length || !tempDraft.startsWith('-'));
                    if (!typingLeadingSign) {
                      ev.preventDefault();
                      nudgeTemp(-1, false);
                    }
                  }
                }}
                className="accent-text w-[66px] bg-transparent text-right font-mono text-sm font-bold tabular-nums outline-none"
              />
              <span className="ml-1 inline-block w-[22px] font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                {unitSymbol}
              </span>
            </div>

            <button
              type="button"
              onClick={(ev) => nudgeTemp(1, ev.shiftKey)}
              aria-label={
                isTouch
                  ? t(`Tăng nhiệt độ ${stepSize}${unitSymbol}`, `Increase temperature by ${stepSize}${unitSymbol}`)
                  : t(
                      `Tăng nhiệt độ ${stepSize}${unitSymbol} (giữ Shift để tăng ${stepSize * 10}${unitSymbol})`,
                      `Increase temperature by ${stepSize}${unitSymbol} (Shift: +${stepSize * 10}${unitSymbol})`,
                    )
              }
              title={
                isTouch
                  ? t(`Tăng ${stepSize}${unitSymbol}`, `+${stepSize}${unitSymbol}`)
                  : t(
                      `Tăng ${stepSize}${unitSymbol} · Giữ Shift: +${stepSize * 10}${unitSymbol}`,
                      `+${stepSize}${unitSymbol} · Hold Shift: +${stepSize * 10}${unitSymbol}`,
                    )
              }
              className="glass-tonal flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-white/85 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Step Toggle ±1° / ±10° */}
          <div
            role="group"
            aria-label={t('Bước nhích nhiệt độ', 'Temperature step')}
            className="glass-tonal inline-flex items-center gap-0.5 rounded-xl p-0.5"
          >
            {([1, 10] as const).map((sz) => {
              const active = stepSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStepSize(sz)}
                  className={`h-7 cursor-pointer rounded-lg px-2 font-mono text-[11px] font-bold transition-colors tabular-nums whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  ±{sz}°
                </button>
              );
            })}
          </div>

          {/* Fixed-width Secondary Conversions */}
          <span
            data-testid="temp-secondary-readout"
            className="inline-block w-[168px] shrink-0 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap dark:text-slate-400"
          >
            {secondaryReadout}
          </span>
        </div>

        {/* Fixed-width Live State Totals (zero reflow as digits go 1 -> 3 chars) */}
        <div
          data-testid="temp-state-counts"
          className="flex shrink-0 items-center gap-2.5 text-xs font-semibold tabular-nums whitespace-nowrap"
        >
          <span className={STATE_TEXT_COLORS.r}>
            {getStateLabel('r', lang)} <span className="inline-block w-[3ch] text-right font-mono">{stateCounts.r}</span>
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className={STATE_TEXT_COLORS.l}>
            {getStateLabel('l', lang)} <span className="inline-block w-[3ch] text-right font-mono">{stateCounts.l}</span>
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className={STATE_TEXT_COLORS.k}>
            {getStateLabel('k', lang)} <span className="inline-block w-[3ch] text-right font-mono">{stateCounts.k}</span>
          </span>
        </div>
      </div>

      {/* ROW 2: Dedicated full-width temperature slider (completely decoupled from text widths -> 0px jitter) */}
      <div className="flex items-center gap-3">
        <span className="w-[62px] shrink-0 text-left font-mono text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap dark:text-slate-400">
          {bounds.min}
          {temperatureUnit === 'K' ? ' K' : unitSymbol}
        </span>
        <input
          id="temp-slider"
          data-testid="temp-slider"
          type="range"
          min={TEMP_MIN_C}
          max={TEMP_MAX_C}
          step={1}
          value={temperatureC}
          aria-label={t('Thanh kéo nhiệt độ', 'Temperature slider')}
          aria-valuetext={`${formatTempValue(temperatureC, temperatureUnit)} (${secondaryReadout})`}
          onChange={(ev) => {
            setIsEditingTemp(false);
            onChangeTemperature(clampTempC(Number(ev.target.value)));
          }}
          onKeyDown={(ev) => {
            if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
            if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
              ev.preventDefault();
              nudgeTemp(1, ev.shiftKey);
            } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
              ev.preventDefault();
              nudgeTemp(-1, ev.shiftKey);
            } else if (ev.key === 'PageUp') {
              ev.preventDefault();
              nudgeTemp(1, true);
            } else if (ev.key === 'PageDown') {
              ev.preventDefault();
              nudgeTemp(-1, true);
            } else if (ev.key === 'Home') {
              ev.preventDefault();
              setIsEditingTemp(false);
              onChangeTemperature(TEMP_MIN_C);
            } else if (ev.key === 'End') {
              ev.preventDefault();
              setIsEditingTemp(false);
              onChangeTemperature(TEMP_MAX_C);
            } else {
              const dir = getSignShortcut(ev);
              if (dir !== null) {
                ev.preventDefault();
                nudgeTemp(dir, ev.shiftKey);
              }
            }
          }}
          className="glass-slider min-w-0 flex-1 bg-gradient-to-r from-sky-400 via-amber-300 to-rose-500"
        />
        <span className="w-[66px] shrink-0 text-right font-mono text-[11px] font-medium text-slate-500 tabular-nums whitespace-nowrap dark:text-slate-400">
          {bounds.max}
          {temperatureUnit === 'K' ? ' K' : unitSymbol}
        </span>
      </div>

      {/* ROW 3: Curriculum Presets (ĐKC / ĐKTC) + Quick Temperature Presets */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-900/8 pt-2.5 dark:border-white/8">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-semibold text-slate-500 whitespace-nowrap dark:text-slate-400">
            {t('Điều kiện học:', 'Standard states:')}
          </span>
          {CURRICULUM_CONDITIONS.map((cond) => {
            const active = activeCondition === cond.id;
            const displayLabel = isEn ? (cond.id === 'dkc' ? 'SATP' : 'STP') : cond.label;
            return (
              <button
                key={cond.id}
                type="button"
                aria-pressed={active}
                data-testid={`preset-${cond.id}`}
                title={
                  isEn
                    ? `${displayLabel}: ${cond.tempC}°C (${cond.tempKLabel.replace(',', '.')}), ${cond.pressureLabel.replace(',', '.')}, Vₘ = ${cond.molarVolume.replace(',', '.')}`
                    : `${cond.label} (${cond.context}): ${cond.tempC}°C (${cond.tempKLabel}), ${cond.pressureLabel}, Vₘ = ${cond.molarVolume}`
                }
                onClick={() => applyCondition(cond.tempC, cond.pressureAtm)}
                className={`h-7 cursor-pointer rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'accent-btn shadow-sm'
                    : 'glass-tonal text-slate-700 hover:bg-white/85 dark:text-slate-200 dark:hover:bg-slate-700/60'
                }`}
              >
                <span className="font-bold">{displayLabel}</span>
                <span className="ml-1 font-mono text-[11px] opacity-85 tabular-nums">
                  ({formatTempValue(cond.tempC, temperatureUnit)} · {cond.id === 'dkc' ? '1 bar' : '1 atm'})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[11px] font-semibold text-slate-500 whitespace-nowrap dark:text-slate-400">
            {t('Mốc nhanh:', 'Presets:')}
          </span>
          {TEMP_PRESETS_C.map((t) => {
            const active = temperatureC === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setIsEditingTemp(false);
                  onChangeTemperature(t);
                }}
                className={`h-7 cursor-pointer rounded-lg px-2.5 font-mono text-xs font-semibold transition-colors tabular-nums whitespace-nowrap shrink-0 ${
                  active
                    ? 'accent-btn shadow-sm'
                    : 'glass-tonal text-slate-700 hover:bg-white/85 dark:text-slate-200 dark:hover:bg-slate-700/60'
                }`}
              >
                {formatTempValue(t, temperatureUnit)}
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 4: Pressure Input + Presets + Dedicated Logarithmic Pressure Slider */}
      <div className="space-y-2 border-t border-slate-900/8 pt-2.5 dark:border-white/8">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="pressure-direct-input"
              className="text-xs font-semibold text-slate-700 whitespace-nowrap dark:text-slate-200"
            >
              {t('Áp suất', 'Pressure')}
            </label>
            <div className="flex h-8 items-center rounded-xl border border-slate-900/12 bg-white/80 px-2.5 focus-within:ring-2 focus-within:ring-[var(--accent-ring)] dark:border-white/15 dark:bg-slate-900/70">
              <input
                id="pressure-direct-input"
                type="text"
                inputMode="decimal"
                value={pressureDraft}
                onFocus={(ev) => {
                  setIsEditingPressure(true);
                  ev.currentTarget.select();
                }}
                onChange={(ev) => {
                  const val = ev.target.value;
                  if (/^\d*[.,]?\d*$/.test(val)) {
                    setPressureDraft(val);
                  }
                }}
                onBlur={() => {
                  setIsEditingPressure(false);
                  if (skipPressureBlurRef.current) {
                    skipPressureBlurRef.current = false;
                    return;
                  }
                  commitPressureDraft(pressureDraft);
                }}
                onKeyDown={(ev) => {
                  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
                  if (ev.key === 'Enter') {
                    ev.preventDefault();
                    skipPressureBlurRef.current = true;
                    commitPressureDraft(pressureDraft);
                    setIsEditingPressure(false);
                    ev.currentTarget.blur();
                  } else if (ev.key === 'Escape') {
                    ev.preventDefault();
                    skipPressureBlurRef.current = true;
                    setPressureDraft(fmtPressure(pressureAtm));
                    setIsEditingPressure(false);
                    ev.currentTarget.blur();
                  } else if (ev.key === 'ArrowUp') {
                    ev.preventDefault();
                    nudgePressure(1, ev.shiftKey);
                  } else if (ev.key === 'ArrowDown') {
                    ev.preventDefault();
                    nudgePressure(-1, ev.shiftKey);
                  } else {
                    const dir = getSignShortcut(ev);
                    if (dir !== null) {
                      ev.preventDefault();
                      nudgePressure(dir, ev.shiftKey);
                    }
                  }
                }}
                className="accent-text w-[58px] bg-transparent text-right font-mono text-sm font-bold tabular-nums outline-none"
              />
              <span className="ml-1 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                atm
              </span>
            </div>
            <span className="hidden w-[92px] font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap sm:inline-block dark:text-slate-400">
              ≈{' '}
              {(() => {
                const kpa = (pressureAtm * 101.325).toFixed(pressureAtm < 0.1 ? 2 : pressureAtm < 10 ? 1 : 0);
                return isEn ? kpa : kpa.replace('.', ',');
              })()}{' '}
              kPa
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {PRESSURE_PRESETS.map((preset) => {
              const active = Math.abs(pressureAtm - preset.value) < 1e-3;
              return (
                <button
                  key={preset.value}
                  type="button"
                  aria-pressed={active}
                  title={isEn ? preset.titleEn : preset.title}
                  onClick={() => {
                    setIsEditingPressure(false);
                    onChangePressure(preset.value);
                  }}
                  className={`h-7 cursor-pointer rounded-lg px-2 font-mono text-[11px] font-semibold transition-colors tabular-nums whitespace-nowrap shrink-0 sm:px-2.5 sm:text-[11.5px] ${
                    active
                      ? 'accent-btn shadow-sm'
                      : 'glass-tonal text-slate-700 hover:bg-white/85 dark:text-slate-200 dark:hover:bg-slate-700/60'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dedicated full-width logarithmic pressure slider (0.01 -> 100 atm, 1 atm centered at 50%) */}
        <div className="space-y-1">
          <input
            id="pressure-slider"
            data-testid="pressure-slider"
            type="range"
            min={0}
            max={1000}
            step={1}
            value={sliderPressurePos}
            aria-label={t('Thanh kéo áp suất theo thang logarit', 'Logarithmic pressure slider')}
            aria-valuetext={`${formatPressureAtm(pressureAtm)} atm`}
            onChange={(ev) => {
              setIsEditingPressure(false);
              onChangePressure(sliderPosToPressure(Number(ev.target.value)));
            }}
            onKeyDown={(ev) => {
              if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
              if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
                ev.preventDefault();
                nudgePressure(1, ev.shiftKey);
              } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
                ev.preventDefault();
                nudgePressure(-1, ev.shiftKey);
              } else if (ev.key === 'PageUp') {
                ev.preventDefault();
                nudgePressure(1, true);
              } else if (ev.key === 'PageDown') {
                ev.preventDefault();
                nudgePressure(-1, true);
              } else if (ev.key === 'Home') {
                ev.preventDefault();
                setIsEditingPressure(false);
                onChangePressure(PRESSURE_MIN_ATM);
              } else if (ev.key === 'End') {
                ev.preventDefault();
                setIsEditingPressure(false);
                onChangePressure(PRESSURE_MAX_ATM);
              } else {
                const dir = getSignShortcut(ev);
                if (dir !== null) {
                  ev.preventDefault();
                  nudgePressure(dir, ev.shiftKey);
                }
              }
            }}
            className="glass-slider w-full bg-gradient-to-r from-indigo-300 via-sky-400 to-teal-500"
          />
          <div className="relative h-4 w-full font-mono text-[10.5px] text-slate-500 tabular-nums dark:text-slate-400">
            {PRESSURE_TICKS.map((tick) => (
              <span
                key={tick.label}
                style={{ left: tick.pos }}
                className={`absolute top-0 whitespace-nowrap ${tick.align}`}
              >
                {tick.label}
              </span>
            ))}
          </div>
        </div>

        {/* Concise scientific & curriculum reference line */}
        <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          {activeCondition === 'dkc' ? (
            isEn ? (
              <>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Standard Ambient (SATP · IUPAC):
                </strong>{' '}
                25°C (298.15 K) · 1 bar (100 kPa ≈ 0.9869 atm) · Molar gas volume{' '}
                <span className="font-mono font-semibold text-slate-700 whitespace-nowrap dark:text-slate-200">
                  Vₘ = 24.79 L/mol
                </span>
                .
              </>
            ) : (
              <>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Điều kiện chuẩn (SGK mới · GDPT 2018):
                </strong>{' '}
                25°C (298,15 K) · 1 bar (100 kPa ≈ 0,9869 atm) · Thể tích mol khí{' '}
                <span className="font-mono font-semibold text-slate-700 whitespace-nowrap dark:text-slate-200">
                  Vₘ = 24,79 L/mol
                </span>
                .
              </>
            )
          ) : activeCondition === 'dktc' ? (
            isEn ? (
              <>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Classic STP (0°C, 1 atm):
                </strong>{' '}
                0°C (273.15 K) · 1 atm (101.325 kPa) · Molar gas volume{' '}
                <span className="font-mono font-semibold text-slate-700 whitespace-nowrap dark:text-slate-200">
                  Vₘ = 22.4 L/mol
                </span>
                .
              </>
            ) : (
              <>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Điều kiện tiêu chuẩn (chương trình cũ):
                </strong>{' '}
                0°C (273,15 K) · 1 atm (101,325 kPa) · Thể tích mol khí{' '}
                <span className="font-mono font-semibold text-slate-700 whitespace-nowrap dark:text-slate-200">
                  Vₘ = 22,4 L/mol
                </span>
                .
              </>
            )
          ) : !isOneAtm ? (
            isEn ? (
              <>
                Approximate simulation: boiling points estimated via Clausius–Clapeyron (Trouton’s rule), ignoring critical points.
                {pressureAtm >= 37
                  ? ' Above Arsenic’s triple point (37 atm · liquid phase from 817°C).'
                  : pressureAtm >= 25
                    ? ' Above Helium solidification pressure near 0 K (≥ 25 atm).'
                    : ''}
              </>
            ) : (
              <>
                Mô phỏng xấp xỉ: điểm sôi ước tính theo phương trình Clausius–Clapeyron (quy tắc Trouton), bỏ qua điểm tới hạn.
                {pressureAtm >= 37
                  ? ' Đang vượt điểm ba Arsenic (37 atm · có pha lỏng từ 817°C).'
                  : pressureAtm >= 25
                    ? ' Đang đạt mốc Helium hóa rắn gần 0 K (≥ 25 atm).'
                    : ''}
              </>
            )
          ) : isEn ? (
            <>
              Standard 1 atm (101.325 kPa) matching reference data.
              {!isTouch && (
                <>
                  {' '}Hold{' '}
                  <kbd className="font-mono font-semibold text-slate-700 dark:text-slate-200">Shift</kbd>{' '}
                  with −/+ or ↑/↓ to step ×10.
                </>
              )}
            </>
          ) : (
            <>
              Áp suất chuẩn 1 atm (101,325 kPa) khớp bảng gốc.
              {!isTouch && (
                <>
                  {' '}Giữ{' '}
                  <kbd className="font-mono font-semibold text-slate-700 dark:text-slate-200">Shift</kbd>{' '}
                  khi bấm −/+ hoặc ↑/↓ để nhích ×10.
                </>
              )}
            </>
          )}
        </p>
      </div>
    </div>
  );
}
