import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  ChevronDown,
  Equal,
  MinusCircle,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { InteractiveFormula } from './shared/InteractiveFormula';
import type { BalanceSuccess } from '../utils/balancer';
import {
  ONE_BAR_IN_ATM,
  pressureToSliderPos,
  sliderPosToPressure,
} from '../utils/chemistry';
import {
  type CalcLang,
  clampStoichPressureAtm,
  clampStoichTempC,
  classifySpeciesPhase,
  computeIdealMolarVolume,
  computeStoichiometry,
  type CustomGasCondition,
  formatChemNumber,
  type GasConditionMode,
  getEffectiveDensity,
  getEffectiveMolarity,
  getSpeciesKey,
  getSpeciesMolarMass,
  isNonIdealGasCondition,
  localizeDecimal,
  MOLAR_VOLUME_DKC,
  MOLAR_VOLUME_DKTC,
  PRESSURE_FACTOR_TO_ATM,
  type SpeciesPhaseInfo,
  STOICH_PRESSURE_MAX_ATM,
  STOICH_PRESSURE_MIN_ATM,
  STOICH_TEMP_MAX_C,
  STOICH_TEMP_MIN_C,
  type StoichInputValue,
  type StoichMode,
  type StoichRowResult,
  type StoichUnit,
  type StoichVolumeOverride,
} from '../utils/calculations';

type StoichPressureUnit = 'atm' | 'bar' | 'kPa';

const CUSTOM_PRESSURE_PRESETS: ReadonlyArray<{
  atm: number;
  labelVi: string;
  labelEn: string;
}> = [
  { atm: 0.01, labelVi: '0,01', labelEn: '0.01' },
  { atm: 0.1, labelVi: '0,1', labelEn: '0.1' },
  { atm: ONE_BAR_IN_ATM, labelVi: '1 bar', labelEn: '1 bar' },
  { atm: 1, labelVi: '1 atm', labelEn: '1 atm' },
  { atm: 10, labelVi: '10', labelEn: '10' },
  { atm: 100, labelVi: '100', labelEn: '100' },
];

interface StoichiometryPanelProps {
  balance: BalanceSuccess;
  onOpenElement: (z: number) => void;
}

function StatusLabel({ row, isEn, lang }: { row: StoichRowResult; isEn: boolean; lang: CalcLang }) {
  if (row.status === 'limiting') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-amber-700 whitespace-nowrap dark:text-amber-300">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        {isEn ? 'Limiting' : 'Hết trước'}
      </span>
    );
  }
  if (row.status === 'excess') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-sky-700 whitespace-nowrap dark:text-sky-300">
        <MinusCircle className="h-3.5 w-3.5 shrink-0" />
        {isEn ? 'Excess' : 'Dư'} {formatChemNumber(row.excessMoles, 4, lang)} mol
      </span>
    );
  }
  if (row.status === 'exact') {
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 whitespace-nowrap dark:text-emerald-300">
        <Equal className="h-3.5 w-3.5 shrink-0" />
        {isEn ? 'Exact' : 'Vừa đủ'}
      </span>
    );
  }
  if (row.status === 'given') {
    return (
      <span className="accent-text inline-flex items-center gap-1 font-semibold whitespace-nowrap">
        <Check className="h-3.5 w-3.5 shrink-0" />
        {isEn ? 'Given' : 'Đã cho'}
      </span>
    );
  }
  if (row.status === 'produced') {
    return (
      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 whitespace-nowrap dark:text-emerald-300">
        {isEn ? 'Produced' : 'Thu được'}
      </span>
    );
  }
  return (
    <span className="text-slate-500 whitespace-nowrap dark:text-slate-400">
      {isEn ? 'Reactant' : 'Tham gia'}
    </span>
  );
}

function getSafeUnit(
  current: StoichUnit,
  phaseInfo: SpeciesPhaseInfo,
  molarMass: number | null,
  override?: StoichVolumeOverride,
): StoichUnit {
  if (current === 'mol') return 'mol';
  if (current === 'g') return molarMass !== null ? 'g' : 'mol';
  if (current === 'L') return phaseInfo.phase === 'gas' ? 'L' : 'mol';
  if (current === 'mL_density') {
    return molarMass !== null && getEffectiveDensity(phaseInfo, override).value !== null
      ? 'mL_density'
      : 'mol';
  }
  if (current === 'L_solution') {
    return getEffectiveMolarity(override) !== null ? 'L_solution' : 'mol';
  }
  return 'mol';
}

function getPhaseShortLabel(phase: SpeciesPhaseInfo['phase'], isEn: boolean): string {
  switch (phase) {
    case 'gas':
      return isEn ? 'gas' : 'khí';
    case 'liquid':
      return isEn ? 'liq' : 'lỏng';
    case 'solid':
      return isEn ? 'solid' : 'rắn';
    case 'aqueous':
      return 'aq';
    case 'ion':
      return 'ion';
    case 'electron':
      return 'e⁻';
    default:
      return isEn ? 'unspec.' : 'chưa rõ';
  }
}

export function StoichiometryPanel({ balance, onOpenElement }: StoichiometryPanelProps) {
  const { lang, isEn, t } = useI18n();
  const [open, setOpen] = useState<boolean>(false);
  const [mode, setMode] = useState<StoichMode>('single');
  const [gasCondition, setGasCondition] = useState<GasConditionMode>('dkc');
  const [customTempC, setCustomTempC] = useState<number>(25);
  const [customPressureAtm, setCustomPressureAtm] = useState<number>(1);
  const [pressureUnit, setPressureUnit] = useState<StoichPressureUnit>('atm');
  const [tempDraft, setTempDraft] = useState<string>('25');
  const [pressureDraft, setPressureDraft] = useState<string>('1');
  const [editingField, setEditingField] = useState<'temp' | 'pressure' | null>(null);
  const [selectedKey, setSelectedKey] = useState<string>('left-0');
  const [inputs, setInputs] = useState<Record<string, StoichInputValue>>({});
  const [volumeOverrides, setVolumeOverrides] = useState<Record<string, StoichVolumeOverride>>({});
  const [showOverrides, setShowOverrides] = useState<boolean>(false);
  const [focusedOverrideKey, setFocusedOverrideKey] = useState<string | null>(null);
  const overrideInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const customGas = useMemo<CustomGasCondition>(
    () => ({ tempC: customTempC, pressureAtm: customPressureAtm }),
    [customTempC, customPressureAtm],
  );

  const equationSig = balance.unicodeEquation;

  const allSpecies = useMemo(
    () => [
      ...balance.reactants.map((sp, i) => {
        const key = getSpeciesKey(sp, i);
        return {
          key,
          sp,
          molarMass: getSpeciesMolarMass(sp),
          phaseInfo: classifySpeciesPhase(sp),
        };
      }),
      ...balance.products.map((sp, i) => {
        const key = getSpeciesKey(sp, i);
        return {
          key,
          sp,
          molarMass: getSpeciesMolarMass(sp),
          phaseInfo: classifySpeciesPhase(sp),
        };
      }),
    ],
    [balance],
  );

  // Reset inputs and overrides cleanly when the balanced equation changes
  useEffect(() => {
    const defaults: Record<string, StoichInputValue> = {};
    balance.reactants.forEach((sp, i) => {
      const key = getSpeciesKey(sp, i);
      defaults[key] = { value: i === 0 ? '1' : '', unit: 'mol' };
    });
    balance.products.forEach((sp, i) => {
      const key = getSpeciesKey(sp, i);
      defaults[key] = { value: '', unit: 'mol' };
    });
    setInputs(defaults);
    setVolumeOverrides({});
    setSelectedKey('left-0');
    setShowOverrides(false);
    setFocusedOverrideKey(null);
  }, [equationSig, balance.reactants, balance.products]);

  // Swap decimal separator in existing inputs & overrides when language switches
  useEffect(() => {
    setInputs((prev) => {
      const next: Record<string, StoichInputValue> = {};
      for (const [k, v] of Object.entries(prev)) {
        next[k] = { ...v, value: localizeDecimal(v.value, lang) };
      }
      return next;
    });
    setVolumeOverrides((prev) => {
      const next: Record<string, StoichVolumeOverride> = {};
      for (const [k, v] of Object.entries(prev)) {
        next[k] = {
          ...(v.density !== undefined ? { density: localizeDecimal(v.density, lang) } : {}),
          ...(v.molarity !== undefined ? { molarity: localizeDecimal(v.molarity, lang) } : {}),
        };
      }
      return next;
    });
  }, [lang]);

  // Focus requested override field after drawer opens
  useEffect(() => {
    if (!showOverrides || !focusedOverrideKey) return;
    const el = overrideInputRefs.current[focusedOverrideKey];
    if (el) {
      el.focus();
      el.select();
    }
    setFocusedOverrideKey(null);
  }, [showOverrides, focusedOverrideKey]);

  const result = useMemo(
    () =>
      computeStoichiometry(
        balance,
        mode,
        gasCondition,
        inputs,
        selectedKey,
        lang,
        volumeOverrides,
        customGas,
      ),
    [balance, mode, gasCondition, inputs, selectedKey, lang, volumeOverrides, customGas],
  );

  const updateField = (key: string, patch: Partial<StoichInputValue>) => {
    setInputs((prev) => ({
      ...prev,
      [key]: {
        value: prev[key]?.value ?? '',
        unit: prev[key]?.unit ?? 'mol',
        ...patch,
      },
    }));
  };

  const updateOverride = (key: string, field: 'density' | 'molarity', value: string) => {
    setVolumeOverrides((prev) => {
      const nextEntry: StoichVolumeOverride = {
        ...prev[key],
        [field]: value,
      };
      const next = { ...prev, [key]: nextEntry };
      const item = allSpecies.find((it) => it.key === key);
      if (item) {
        setInputs((prevInputs) => {
          const cur = prevInputs[key];
          if (!cur) return prevInputs;
          const safe = getSafeUnit(cur.unit, item.phaseInfo, item.molarMass, nextEntry);
          if (safe === cur.unit) return prevInputs;
          return { ...prevInputs, [key]: { ...cur, unit: safe } };
        });
      }
      return next;
    });
  };

  const clearOverride = (key: string) => {
    setVolumeOverrides((prev) => {
      const next = { ...prev };
      delete next[key];
      const item = allSpecies.find((it) => it.key === key);
      if (item) {
        setInputs((prevInputs) => {
          const cur = prevInputs[key];
          if (!cur) return prevInputs;
          const safe = getSafeUnit(cur.unit, item.phaseInfo, item.molarMass, undefined);
          if (safe === cur.unit) return prevInputs;
          return { ...prevInputs, [key]: { ...cur, unit: safe } };
        });
      }
      return next;
    });
  };

  const resetInputs = () => {
    const next: Record<string, StoichInputValue> = {};
    for (const item of allSpecies) {
      next[item.key] = { value: '', unit: 'mol' };
    }
    setInputs(next);
    setVolumeOverrides({});
  };

  const openOverrideFor = (key: string) => {
    setShowOverrides(true);
    setFocusedOverrideKey(key);
  };

  const reactants = allSpecies.filter((it) => it.sp.side === 'left');
  const configurableSpecies = allSpecies.filter((it) => !it.sp.isElectron);
  const activeSingleItem = allSpecies.find((it) => it.key === selectedKey) ?? allSpecies[0];
  const canUseLimiting = reactants.length >= 2;
  const molarVolume =
    gasCondition === 'dkc'
      ? MOLAR_VOLUME_DKC
      : gasCondition === 'dktc'
        ? MOLAR_VOLUME_DKTC
        : computeIdealMolarVolume(customTempC, customPressureAtm);
  const nonIdealWarning = isNonIdealGasCondition(customTempC, customPressureAtm);
  const sliderPressurePos = pressureToSliderPos(customPressureAtm);
  const pressureDisplayValue = customPressureAtm / PRESSURE_FACTOR_TO_ATM[pressureUnit];
  const pressureDisplayStr =
    pressureUnit === 'kPa'
      ? formatChemNumber(pressureDisplayValue, pressureDisplayValue >= 100 ? 1 : 2, lang)
      : formatChemNumber(pressureDisplayValue, pressureDisplayValue < 0.1 ? 3 : 2, lang);

  const formatEditablePressure = (atm: number, unit: StoichPressureUnit) => {
    const val = atm / PRESSURE_FACTOR_TO_ATM[unit];
    const decimals = unit === 'kPa' ? (val >= 100 ? 1 : 2) : val < 0.1 ? 3 : 2;
    return String(Number(val.toFixed(decimals)));
  };

  useEffect(() => {
    if (editingField !== 'temp') {
      setTempDraft(String(Number(customTempC.toFixed(1))));
    }
  }, [customTempC, editingField]);

  useEffect(() => {
    if (editingField !== 'pressure') {
      setPressureDraft(formatEditablePressure(customPressureAtm, pressureUnit));
    }
  }, [customPressureAtm, pressureUnit, editingField]);

  const activeOverrideCount = Object.values(volumeOverrides).filter(
    (v) => (v.density && v.density.trim() !== '') || (v.molarity && v.molarity.trim() !== ''),
  ).length;

  const renderUnitOptions = (item: (typeof allSpecies)[number], compact = false) => {
    const ov = volumeOverrides[item.key];
    const isGas = item.phaseInfo.phase === 'gas';
    const hasDensity =
      item.molarMass !== null && getEffectiveDensity(item.phaseInfo, ov).value !== null;
    const hasMolarity = getEffectiveMolarity(ov) !== null;
    const optClass = 'bg-white text-slate-900 dark:bg-slate-900 dark:text-white';

    return (
      <>
        <option value="mol" className={optClass}>
          mol
        </option>
        <option value="g" disabled={item.molarMass === null} className={optClass}>
          {compact ? 'g' : 'gram (g)'}
        </option>
        {isGas && (
          <option value="L" className={optClass}>
            {compact
              ? isEn
                ? 'L gas'
                : 'L khí'
              : isEn
                ? `gas L (${gasCondition === 'dkc' ? 'SATP' : gasCondition === 'dktc' ? 'STP' : 'T, P'})`
                : `lít khí (L · ${gasCondition === 'dkc' ? 'ĐKC' : gasCondition === 'dktc' ? 'ĐKTC' : 'T, P'})`}
          </option>
        )}
        {hasDensity && (
          <option value="mL_density" className={optClass}>
            {compact ? 'mL' : 'mL (m/D)'}
          </option>
        )}
        {hasMolarity && (
          <option value="L_solution" className={optClass}>
            {compact ? 'L dd' : isEn ? 'sol. L (Cₘ)' : 'L dd (Cₘ)'}
          </option>
        )}
      </>
    );
  };

  return (
    <div className="mt-4 border-t border-slate-900/10 pt-3.5 dark:border-white/10">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-1 py-1 text-left transition-opacity hover:opacity-85"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Calculator className="accent-text h-4 w-4 shrink-0" />
          <span className="text-sm font-bold text-slate-950 dark:text-white">
            {t(
              'Tính toán theo phương trình (mol · gram · thể tích)',
              'Reaction Stoichiometry (mol · gram · volume)',
            )}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {t('· Hỗ trợ chất dư / hết', '· Limiting & excess reagent')}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="mt-3.5 space-y-3.5">
          {/* Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                role="group"
                aria-label={t('Chế độ tính toán', 'Calculation mode')}
                className="glass-tonal inline-flex rounded-xl p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={mode === 'single'}
                  onClick={() => setMode('single')}
                  className={`h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                    mode === 'single'
                      ? 'accent-btn shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t('1 chất đã biết', 'Single known')}
                </button>
                <button
                  type="button"
                  disabled={!canUseLimiting}
                  aria-pressed={mode === 'limiting'}
                  onClick={() => {
                    setMode('limiting');
                    if (reactants.length >= 2) {
                      const k0 = reactants[0].key;
                      const k1 = reactants[1].key;
                      setInputs((prev) => ({
                        ...prev,
                        [k0]: {
                          value: prev[k0]?.value || String(reactants[0].sp.coefficient),
                          unit: getSafeUnit(
                            prev[k0]?.unit ?? 'mol',
                            reactants[0].phaseInfo,
                            reactants[0].molarMass,
                            volumeOverrides[k0],
                          ),
                        },
                        [k1]: {
                          value: prev[k1]?.value || String(reactants[1].sp.coefficient),
                          unit: getSafeUnit(
                            prev[k1]?.unit ?? 'mol',
                            reactants[1].phaseInfo,
                            reactants[1].molarMass,
                            volumeOverrides[k1],
                          ),
                        },
                      }));
                    }
                  }}
                  title={
                    canUseLimiting
                      ? t(
                          'Nhập nhiều chất tham gia để tìm chất hết và chất dư',
                          'Enter multiple reactants to find limiting and excess reagents',
                        )
                      : t(
                          'Cần ít nhất 2 chất tham gia để tìm chất dư/hết',
                          'At least 2 reactants are required for limiting reagent mode',
                        )
                  }
                  className={`h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
                    mode === 'limiting'
                      ? 'accent-btn shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t('Tìm chất dư / hết', 'Limiting reagent')}
                </button>
              </div>

              <div
                role="group"
                aria-label={t('Điều kiện thể tích mol khí', 'Molar gas volume condition')}
                className="glass-tonal grid w-full grid-cols-3 rounded-xl p-0.5 sm:inline-flex sm:w-auto"
              >
                <button
                  type="button"
                  aria-pressed={gasCondition === 'dkc'}
                  onClick={() => setGasCondition('dkc')}
                  className={`h-8 cursor-pointer rounded-[10px] px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums sm:px-2.5 sm:text-xs ${
                    gasCondition === 'dkc'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {isEn ? 'SATP · 24.79' : 'ĐKC · 24,79'}
                </button>
                <button
                  type="button"
                  aria-pressed={gasCondition === 'dktc'}
                  onClick={() => setGasCondition('dktc')}
                  className={`h-8 cursor-pointer rounded-[10px] px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums sm:px-2.5 sm:text-xs ${
                    gasCondition === 'dktc'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {isEn ? 'STP · 22.4' : 'ĐKTC · 22,4'}
                </button>
                <button
                  type="button"
                  aria-pressed={gasCondition === 'custom'}
                  onClick={() => setGasCondition('custom')}
                  className={`h-8 cursor-pointer rounded-[10px] px-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap sm:px-2.5 sm:text-xs ${
                    gasCondition === 'custom'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {t('Tùy chỉnh T, P', 'Custom T, P')}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-expanded={showOverrides}
                onClick={() => setShowOverrides((prev) => !prev)}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  showOverrides || activeOverrideCount > 0
                    ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-slate-900/10 bg-white/70 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                {t('Tùy chỉnh D / Cₘ', 'Custom D / Cₘ')}
                {activeOverrideCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums">
                    ({activeOverrideCount})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={resetInputs}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/70 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white whitespace-nowrap dark:border-white/12 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('Đặt lại', 'Reset')}
              </button>
            </div>
          </div>

          {/* Custom T, P Control Deck (Temperature + Logarithmic Pressure Slider) */}
          {gasCondition === 'custom' && (
            <div className="space-y-3 rounded-2xl border border-slate-900/10 bg-white/60 p-3 dark:border-white/10 dark:bg-slate-900/50">
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {/* Temperature */}
                <div className="space-y-2 rounded-xl border border-slate-900/8 bg-white/70 p-2.5 dark:border-white/8 dark:bg-slate-950/35">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="stoich-custom-temp"
                      className="text-xs font-bold text-slate-800 dark:text-slate-100"
                    >
                      {t('Nhiệt độ (T)', 'Temperature (T)')}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stoich-custom-temp"
                        type="text"
                        inputMode="decimal"
                        value={tempDraft}
                        onFocus={() => setEditingField('temp')}
                        onChange={(ev) => {
                          const raw = ev.target.value;
                          setTempDraft(raw);
                          const normalized = raw.trim().replace(',', '.');
                          if (!normalized || normalized === '-' || normalized === '.') return;
                          const parsed = Number(normalized);
                          if (Number.isFinite(parsed)) {
                            setCustomTempC(clampStoichTempC(parsed));
                          }
                        }}
                        onBlur={() => {
                          setEditingField(null);
                          const normalized = tempDraft.trim().replace(',', '.');
                          const parsed = Number(normalized);
                          const next =
                            normalized && normalized !== '-' && Number.isFinite(parsed)
                              ? clampStoichTempC(parsed)
                              : customTempC;
                          setCustomTempC(next);
                          setTempDraft(String(Number(next.toFixed(1))));
                        }}
                        className="glass-tonal accent-focus h-8 w-[84px] rounded-lg px-2 text-right font-mono text-xs font-semibold text-slate-950 tabular-nums dark:text-white"
                      />
                      <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                        °C
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label={t('Thanh trượt nhiệt độ', 'Temperature slider')}
                    min={STOICH_TEMP_MIN_C}
                    max={STOICH_TEMP_MAX_C}
                    step={1}
                    value={customTempC}
                    onChange={(ev) => setCustomTempC(clampStoichTempC(Number(ev.target.value)))}
                    className="h-2 w-full cursor-pointer accent-[var(--accent-primary)]"
                  />
                  <div className="flex items-center justify-between font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                    <span>-200°C</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      = {formatChemNumber(customTempC + 273.15, 2, lang)} K
                    </span>
                    <span>1000°C</span>
                  </div>
                </div>

                {/* Logarithmic Pressure */}
                <div className="space-y-2 rounded-xl border border-slate-900/8 bg-white/70 p-2.5 dark:border-white/8 dark:bg-slate-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="stoich-custom-pressure"
                      className="text-xs font-bold text-slate-800 dark:text-slate-100"
                    >
                      {t('Áp suất (P · logarit)', 'Pressure (P · log scale)')}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id="stoich-custom-pressure"
                        type="text"
                        inputMode="decimal"
                        value={pressureDraft}
                        onFocus={() => setEditingField('pressure')}
                        onChange={(ev) => {
                          const raw = ev.target.value;
                          setPressureDraft(raw);
                          const normalized = raw.trim().replace(',', '.');
                          if (!normalized || normalized === '.') return;
                          const parsed = Number(normalized);
                          if (Number.isFinite(parsed) && parsed > 0) {
                            setCustomPressureAtm(
                              clampStoichPressureAtm(parsed * PRESSURE_FACTOR_TO_ATM[pressureUnit]),
                            );
                          }
                        }}
                        onBlur={() => {
                          setEditingField(null);
                          const normalized = pressureDraft.trim().replace(',', '.');
                          const parsed = Number(normalized);
                          const nextAtm =
                            normalized && Number.isFinite(parsed) && parsed > 0
                              ? clampStoichPressureAtm(parsed * PRESSURE_FACTOR_TO_ATM[pressureUnit])
                              : customPressureAtm;
                          setCustomPressureAtm(nextAtm);
                          setPressureDraft(formatEditablePressure(nextAtm, pressureUnit));
                        }}
                        className="glass-tonal accent-focus h-8 w-[84px] rounded-lg px-2 text-right font-mono text-xs font-semibold text-slate-950 tabular-nums dark:text-white"
                      />
                      <select
                        aria-label={t('Đơn vị áp suất', 'Pressure unit')}
                        value={pressureUnit}
                        onChange={(ev) => setPressureUnit(ev.target.value as StoichPressureUnit)}
                        className="glass-tonal accent-focus h-8 rounded-lg px-1.5 font-mono text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                      >
                        <option value="atm" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                          atm
                        </option>
                        <option value="bar" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                          bar
                        </option>
                        <option value="kPa" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                          kPa
                        </option>
                      </select>
                    </div>
                  </div>
                  <input
                    type="range"
                    aria-label={t('Thanh trượt áp suất logarit', 'Logarithmic pressure slider')}
                    min={0}
                    max={1000}
                    step={1}
                    value={sliderPressurePos}
                    onChange={(ev) =>
                      setCustomPressureAtm(
                        clampStoichPressureAtm(sliderPosToPressure(Number(ev.target.value))),
                      )
                    }
                    className="h-2 w-full cursor-pointer accent-[var(--accent-primary)]"
                  />
                  <div className="relative h-3.5 font-mono text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                    <span className="absolute left-0">{isEn ? '0.01' : '0,01'}</span>
                    <span className="absolute left-1/4 -translate-x-1/2">{isEn ? '0.1' : '0,1'}</span>
                    <span className="absolute left-1/2 -translate-x-1/2">1</span>
                    <span className="absolute left-3/4 -translate-x-1/2">10</span>
                    <span className="absolute right-0">100</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {CUSTOM_PRESSURE_PRESETS.map((preset) => {
                      const active = Math.abs(customPressureAtm - preset.atm) < Math.max(0.002, preset.atm * 0.02);
                      return (
                        <button
                          key={preset.labelEn}
                          type="button"
                          onClick={() => setCustomPressureAtm(preset.atm)}
                          className={`h-6 cursor-pointer rounded-md border px-1.5 font-mono text-[10px] font-semibold transition-colors tabular-nums ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              : 'border-slate-900/10 bg-white/60 text-slate-600 hover:bg-white dark:border-white/10 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          {isEn ? preset.labelEn : preset.labelVi}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 pt-2.5 text-xs dark:border-white/8">
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    Vₘ = (R × T) / P = {formatChemNumber(molarVolume, 2, lang)} L/mol
                  </span>{' '}
                  <span className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    ({formatChemNumber(customTempC, 1, lang)}°C · {pressureDisplayStr} {pressureUnit})
                  </span>
                </div>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                  R = {isEn ? '0.08206' : '0,08206'} L·atm/(mol·K)
                </span>
              </div>

              {nonIdealWarning.showWarning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-50/80 px-3 py-2 text-[11px] leading-relaxed text-amber-900 dark:border-amber-400/30 dark:bg-amber-500/10 dark:text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    {nonIdealWarning.isHighPressure && nonIdealWarning.isLowTemp
                      ? t(
                          'Cảnh báo: Áp suất cao (≥ 10 atm) và nhiệt độ thấp (≤ -100°C) khiến khí thực lệch đáng kể so với phương trình khí lí tưởng PV = nRT (hoặc có thể hóa lỏng).',
                          'Warning: High pressure (≥ 10 atm) and very low temperature (≤ -100°C) cause real gases to deviate noticeably from ideal behavior PV = nRT (or condense).',
                        )
                      : nonIdealWarning.isHighPressure
                        ? t(
                            'Lưu ý: Ở áp suất cao (≥ 10 atm), khí thực lệch khỏi phương trình khí lí tưởng PV = nRT nên giá trị Vₘ chỉ mang tính xấp xỉ.',
                            'Note: At high pressure (≥ 10 atm), real gases deviate from the ideal gas law PV = nRT, so Vₘ is an approximation.',
                          )
                        : t(
                            'Lưu ý: Ở nhiệt độ rất thấp (≤ -100°C), nhiều chất khí có thể hóa lỏng hoặc lệch khỏi giả thiết khí lí tưởng PV = nRT.',
                            'Note: At very low temperature (≤ -100°C), many gases may condense or deviate from ideal behavior PV = nRT.',
                          )}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Input Controls */}
          {mode === 'single' && activeSingleItem && (
            <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-900/8 bg-white/55 p-3 sm:grid-cols-12 dark:border-white/8 dark:bg-slate-900/45">
              <div className="sm:col-span-5">
                <label
                  htmlFor="stoich-species-select"
                  className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  {t('Chọn chất đã biết', 'Known species')}
                </label>
                <select
                  id="stoich-species-select"
                  value={selectedKey}
                  onChange={(ev) => {
                    const nextKey = ev.target.value;
                    const nextItem = allSpecies.find((it) => it.key === nextKey);
                    setSelectedKey(nextKey);
                    setInputs((prev) => ({
                      ...prev,
                      [nextKey]: {
                        value: prev[nextKey]?.value || '1',
                        unit: nextItem
                          ? getSafeUnit(
                              prev[nextKey]?.unit ?? 'mol',
                              nextItem.phaseInfo,
                              nextItem.molarMass,
                              volumeOverrides[nextKey],
                            )
                          : 'mol',
                      },
                    }));
                  }}
                  className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                >
                  {allSpecies.map((item) => (
                    <option
                      key={item.key}
                      value={item.key}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                    >
                      {item.sp.side === 'left'
                        ? t('[Tham gia] ', '[Reactant] ')
                        : t('[Sản phẩm] ', '[Product] ')}
                      {item.sp.coefficient > 1 ? `${item.sp.coefficient}` : ''}
                      {item.sp.unicodeText}
                      {item.molarMass !== null
                        ? ` (M=${formatChemNumber(item.molarMass, 2, lang)})`
                        : ''}
                      {` · ${getPhaseShortLabel(item.phaseInfo.phase, isEn)}`}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-4">
                <label
                  htmlFor="stoich-single-value"
                  className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  {t('Số lượng', 'Amount')}
                </label>
                <input
                  id="stoich-single-value"
                  type="text"
                  inputMode="decimal"
                  value={inputs[activeSingleItem.key]?.value ?? ''}
                  onChange={(ev) => updateField(activeSingleItem.key, { value: ev.target.value })}
                  placeholder={t('Ví dụ: 0,5', 'Example: 0.5')}
                  className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
              <div className="sm:col-span-3">
                <label
                  htmlFor="stoich-single-unit"
                  className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300"
                >
                  {t('Đơn vị', 'Unit')}
                </label>
                <select
                  id="stoich-single-unit"
                  value={getSafeUnit(
                    inputs[activeSingleItem.key]?.unit ?? 'mol',
                    activeSingleItem.phaseInfo,
                    activeSingleItem.molarMass,
                    volumeOverrides[activeSingleItem.key],
                  )}
                  onChange={(ev) =>
                    updateField(activeSingleItem.key, { unit: ev.target.value as StoichUnit })
                  }
                  className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                >
                  {renderUnitOptions(activeSingleItem, false)}
                </select>
              </div>
            </div>
          )}

          {mode === 'limiting' && (
            <div
              className={`grid grid-cols-1 gap-2.5 rounded-2xl border border-slate-900/8 bg-white/55 p-3 sm:grid-cols-2 dark:border-white/8 dark:bg-slate-900/45 ${
                reactants.length >= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
              }`}
            >
              {reactants.map((item) => {
                const cur = inputs[item.key] ?? { value: '', unit: 'mol' as StoichUnit };
                const safeUnit = getSafeUnit(
                  cur.unit,
                  item.phaseInfo,
                  item.molarMass,
                  volumeOverrides[item.key],
                );
                return (
                  <div key={item.key} className="space-y-1">
                    <label
                      htmlFor={`stoich-${item.key}`}
                      className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                    >
                      <span className="font-mono">
                        {item.sp.coefficient > 1 ? `${item.sp.coefficient}` : ''}
                        {item.sp.unicodeText}
                        <span className="ml-1.5 font-sans text-[10px] font-medium text-slate-500 dark:text-slate-400">
                          ({getPhaseShortLabel(item.phaseInfo.phase, isEn)})
                        </span>
                      </span>
                      {item.molarMass !== null && (
                        <span className="font-mono font-normal text-slate-500 tabular-nums dark:text-slate-400">
                          M = {formatChemNumber(item.molarMass, 2, lang)}
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        id={`stoich-${item.key}`}
                        type="text"
                        inputMode="decimal"
                        value={cur.value}
                        onChange={(ev) => updateField(item.key, { value: ev.target.value })}
                        placeholder={t('Trống nếu dư nhiều', 'Blank if excess')}
                        className="glass-tonal accent-focus h-9 min-w-0 flex-1 rounded-xl px-2.5 font-mono text-xs font-semibold text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                      />
                      <select
                        aria-label={t(
                          `Đơn vị cho ${item.sp.unicodeText}`,
                          `Unit for ${item.sp.unicodeText}`,
                        )}
                        value={safeUnit}
                        onChange={(ev) =>
                          updateField(item.key, { unit: ev.target.value as StoichUnit })
                        }
                        className="glass-tonal accent-focus h-9 w-[74px] shrink-0 rounded-xl px-2 text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                      >
                        {renderUnitOptions(item, true)}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Optional Custom D / Cₘ Drawer */}
          {showOverrides && (
            <div className="space-y-2.5 rounded-2xl border border-slate-900/10 bg-white/60 p-3 dark:border-white/10 dark:bg-slate-900/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {t(
                      'Tùy chỉnh khối lượng riêng D và nồng độ mol Cₘ',
                      'Custom density D & molarity Cₘ',
                    )}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t(
                      'Dùng V = m / D cho chất rắn/lỏng (g/cm³) hoặc V = n / Cₘ cho ion/dung dịch (mol/L). Để trống sẽ dùng dữ liệu mặc định.',
                      'Use V = m / D for solids/liquids (g/cm³) or V = n / Cₘ for ions/solutions (mol/L). Leave blank for defaults.',
                    )}
                  </p>
                </div>
                {activeOverrideCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setVolumeOverrides({})}
                    className="cursor-pointer text-[11px] font-semibold text-slate-600 underline decoration-slate-400/50 underline-offset-2 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                  >
                    {t('Xóa tất cả tùy chỉnh', 'Clear overrides')}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {configurableSpecies.map((item) => {
                  const ov = volumeOverrides[item.key] ?? {};
                  const hasValue =
                    (ov.density && ov.density.trim() !== '') ||
                    (ov.molarity && ov.molarity.trim() !== '');
                  const isSolnLike =
                    item.phaseInfo.phase === 'ion' || item.phaseInfo.phase === 'aqueous';
                  const defaultDStr =
                    item.phaseInfo.defaultDensity !== null
                      ? formatChemNumber(item.phaseInfo.defaultDensity, 3, lang)
                      : t('vd: 2,16', 'e.g. 2.16');

                  return (
                    <div
                      key={item.key}
                      className="rounded-xl border border-slate-900/8 bg-white/70 p-2.5 dark:border-white/8 dark:bg-slate-950/35"
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate font-mono text-xs font-bold text-slate-900 dark:text-white">
                            {item.sp.unicodeText}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                            {getPhaseShortLabel(item.phaseInfo.phase, isEn)}
                          </span>
                        </div>
                        {hasValue && (
                          <button
                            type="button"
                            onClick={() => clearOverride(item.key)}
                            aria-label={t(
                              `Xóa tùy chỉnh cho ${item.sp.unicodeText}`,
                              `Clear overrides for ${item.sp.unicodeText}`,
                            )}
                            className="cursor-pointer rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      <div className={item.phaseInfo.phase === 'ion' ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-2 gap-1.5'}>
                        {item.phaseInfo.phase === 'ion' ? (
                          <label className="space-y-0.5">
                            <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              Cₘ (mol/L)
                            </span>
                            <input
                              ref={(el) => {
                                overrideInputRefs.current[item.key] = el;
                              }}
                              type="text"
                              inputMode="decimal"
                              value={ov.molarity ?? ''}
                              onChange={(ev) =>
                                updateOverride(item.key, 'molarity', ev.target.value)
                              }
                              placeholder={t('vd: 1,0', 'e.g. 1.0')}
                              className="glass-tonal accent-focus h-8 w-full rounded-lg px-2 font-mono text-xs text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                            />
                          </label>
                        ) : isSolnLike ? (
                          <>
                            <label className="space-y-0.5">
                              <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                Cₘ (mol/L)
                              </span>
                              <input
                                ref={(el) => {
                                  overrideInputRefs.current[item.key] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                value={ov.molarity ?? ''}
                                onChange={(ev) =>
                                  updateOverride(item.key, 'molarity', ev.target.value)
                                }
                                placeholder={t('vd: 1,0', 'e.g. 1.0')}
                                className="glass-tonal accent-focus h-8 w-full rounded-lg px-2 font-mono text-xs text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                D (g/cm³)
                              </span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={ov.density ?? ''}
                                onChange={(ev) =>
                                  updateOverride(item.key, 'density', ev.target.value)
                                }
                                placeholder={defaultDStr}
                                className="glass-tonal accent-focus h-8 w-full rounded-lg px-2 font-mono text-xs text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                              />
                            </label>
                          </>
                        ) : (
                          <>
                            <label className="space-y-0.5">
                              <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                D (g/cm³)
                              </span>
                              <input
                                ref={(el) => {
                                  overrideInputRefs.current[item.key] = el;
                                }}
                                type="text"
                                inputMode="decimal"
                                value={ov.density ?? ''}
                                onChange={(ev) =>
                                  updateOverride(item.key, 'density', ev.target.value)
                                }
                                placeholder={defaultDStr}
                                className="glass-tonal accent-focus h-8 w-full rounded-lg px-2 font-mono text-xs text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                                Cₘ (mol/L)
                              </span>
                              <input
                                type="text"
                                inputMode="decimal"
                                value={ov.molarity ?? ''}
                                onChange={(ev) =>
                                  updateOverride(item.key, 'molarity', ev.target.value)
                                }
                                placeholder={t('vd: 1,0', 'e.g. 1.0')}
                                className="glass-tonal accent-focus h-8 w-full rounded-lg px-2 font-mono text-xs text-slate-950 tabular-nums placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
                              />
                            </label>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Results Table or Guidance */}
          {result.ok ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="tabular-nums">
                  {t('Mức phản ứng', 'Reaction extent')}{' '}
                  <span className="font-mono font-bold text-slate-950 dark:text-white">
                    ξ = {formatChemNumber(result.extentXi, 4, lang)} mol
                  </span>{' '}
                  · {t('Thể tích mol khí', 'Molar gas volume')}{' '}
                  <span className="font-mono font-semibold">
                    {formatChemNumber(molarVolume, 2, lang)} L/mol
                  </span>{' '}
                  (
                  {gasCondition === 'dkc'
                    ? t('ĐKC 25°C, 1 bar', 'SATP 25°C, 1 bar')
                    : gasCondition === 'dktc'
                      ? t('ĐKTC 0°C, 1 atm', 'STP 0°C, 1 atm')
                      : `${formatChemNumber(customTempC, 1, lang)}°C, ${pressureDisplayStr} ${pressureUnit}`}
                  )
                </span>
                {mode === 'limiting' && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {result.hasLimitingReagent
                      ? t(
                          'Sản phẩm được tính theo chất hết trước.',
                          'Products are calculated from the limiting reagent.',
                        )
                      : t(
                          'Các chất phản ứng vừa đủ theo đúng tỉ lệ hệ số.',
                          'Reactants are mixed in exact stoichiometric ratio.',
                        )}
                  </span>
                )}
              </div>

              <div className="soft-scroll overflow-x-auto rounded-2xl border border-slate-900/8 bg-white/55 dark:border-white/8 dark:bg-slate-900/45">
                <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <th className="px-3 py-2.5">{t('Chất', 'Species')}</th>
                      <th className="px-2 py-2.5 text-center">{t('Hệ số', 'Coeff')}</th>
                      <th className="px-2 py-2.5 text-right">M (g/mol)</th>
                      <th className="px-2 py-2.5 text-right">
                        {t('n PƯ / tạo (mol)', 'n reacted/formed (mol)')}
                      </th>
                      <th className="px-2 py-2.5 text-right">m (g)</th>
                      <th className="px-2 py-2.5 text-right">
                        {t('V (theo trạng thái)', 'V (by state)')}
                      </th>
                      <th className="px-3 py-2.5 text-right">{t('Trạng thái', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/7 dark:divide-white/7">
                    {result.rows.map((row) => {
                      const vol = row.volume;
                      let volTitle = '';
                      if (vol.kind === 'gas') {
                        volTitle = isEn
                          ? `Ideal gas volume: V = n × ${formatChemNumber(molarVolume, 2, lang)} L/mol`
                          : `Thể tích khí lí tưởng: V = n × ${formatChemNumber(molarVolume, 2, lang)} L/mol`;
                      } else if (vol.kind === 'density' && vol.densityUsed !== null) {
                        volTitle = isEn
                          ? `Pure substance volume: V = m / D (D = ${formatChemNumber(vol.densityUsed, 3, lang)} g/cm³)`
                          : `Thể tích chất nguyên chất: V = m / D (D = ${formatChemNumber(vol.densityUsed, 3, lang)} g/cm³)`;
                      } else if (vol.kind === 'solution' && vol.molarityUsed !== null) {
                        volTitle = isEn
                          ? `Solution volume: V = n / Cₘ (Cₘ = ${formatChemNumber(vol.molarityUsed, 3, lang)} mol/L)`
                          : `Thể tích dung dịch: V = n / Cₘ (Cₘ = ${formatChemNumber(vol.molarityUsed, 3, lang)} mol/L)`;
                      }

                      const isSolnLike = row.phase === 'ion' || row.phase === 'aqueous';

                      return (
                        <tr
                          key={row.key}
                          className={
                            row.status === 'limiting'
                              ? 'bg-amber-50/70 dark:bg-amber-500/10'
                              : row.status === 'given'
                                ? 'accent-soft-bg'
                                : ''
                          }
                        >
                          <td className="px-3 py-2.5 font-mono text-sm text-slate-950 whitespace-nowrap dark:text-white">
                            <InteractiveFormula
                              tokens={row.tokens}
                              onOpenElement={onOpenElement}
                              isEn={isEn}
                            />
                          </td>
                          <td className="px-2 py-2.5 text-center font-mono font-bold text-slate-700 tabular-nums dark:text-slate-200">
                            {row.coefficient}
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono text-slate-600 tabular-nums dark:text-slate-300">
                            {row.molarMass !== null ? formatChemNumber(row.molarMass, 3, lang) : '—'}
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono font-bold text-slate-950 tabular-nums dark:text-white">
                            {formatChemNumber(row.finalMoles, 4, lang)}
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                            {row.finalMass !== null ? formatChemNumber(row.finalMass, 4, lang) : '—'}
                          </td>
                          <td
                            className="px-2 py-2.5 text-right font-mono text-slate-700 whitespace-nowrap tabular-nums dark:text-slate-200"
                            title={volTitle || undefined}
                          >
                            {vol.kind !== 'none' && vol.value !== null && vol.unit !== null ? (
                              <span className="inline-flex items-baseline justify-end gap-1.5">
                                <span className="font-semibold text-slate-900 dark:text-white">
                                  {formatChemNumber(vol.value, 2, lang)} {vol.unit}
                                </span>
                                <span className="font-sans text-[10px] font-medium text-slate-500 dark:text-slate-400">
                                  {vol.kind === 'gas'
                                    ? isEn
                                      ? 'gas'
                                      : 'khí'
                                    : vol.kind === 'density'
                                      ? 'm/D'
                                      : 'dd'}
                                </span>
                              </span>
                            ) : row.isElectron ? (
                              <span className="text-slate-400 dark:text-slate-500">—</span>
                            ) : (
                              <span className="inline-flex items-center justify-end gap-1.5">
                                <span className="text-slate-400 dark:text-slate-500">—</span>
                                <button
                                  type="button"
                                  onClick={() => openOverrideFor(row.key)}
                                  className="cursor-pointer font-sans text-[10px] font-semibold text-slate-500 underline decoration-slate-400/50 underline-offset-2 transition-colors hover:text-[var(--accent-text)] dark:text-slate-400"
                                >
                                  {isSolnLike ? '+ Cₘ' : '+ D / Cₘ'}
                                </button>
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <StatusLabel row={row} isEn={isEn} lang={lang} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                {t(
                  'Ghi chú: Cột V tự động áp dụng đúng công thức theo trạng thái chất — khí: V = n · Vₘ · rắn/lỏng nguyên chất: V = m / D · ion/dung dịch: V = n / Cₘ (khi nhập Cₘ). Bạn có thể ghi rõ (s)/(r), (l), (g)/(k), (aq)/(dd) ngay trong phương trình.',
                  'Note: Volume uses the appropriate formula by phase — gas: V = n · Vₘ · pure solid/liquid: V = m / D · ion/aqueous: V = n / Cₘ (when Cₘ is provided). You can annotate (s), (l), (g), or (aq) directly in the equation.',
                )}
              </p>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-900/10 bg-white/55 px-3.5 py-2.5 text-xs text-slate-600 dark:border-white/10 dark:bg-slate-900/45 dark:text-slate-300">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{result.error}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
