import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  ChevronDown,
  Equal,
  MinusCircle,
  RotateCcw,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { InteractiveFormula } from './shared/InteractiveFormula';
import type { BalanceSuccess } from '../utils/balancer';
import {
  type CalcLang,
  computeStoichiometry,
  formatChemNumber,
  type GasConditionMode,
  getSpeciesKey,
  getSpeciesMolarMass,
  localizeDecimal,
  MOLAR_VOLUME_DKC,
  MOLAR_VOLUME_DKTC,
  type StoichInputValue,
  type StoichMode,
  type StoichRowResult,
  type StoichUnit,
} from '../utils/calculations';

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

export function StoichiometryPanel({ balance, onOpenElement }: StoichiometryPanelProps) {
  const { lang, isEn, t } = useI18n();
  const [open, setOpen] = useState<boolean>(false);
  const [mode, setMode] = useState<StoichMode>('single');
  const [gasCondition, setGasCondition] = useState<GasConditionMode>('dkc');
  const [selectedKey, setSelectedKey] = useState<string>('left-0');
  const [inputs, setInputs] = useState<Record<string, StoichInputValue>>({});

  const equationSig = balance.unicodeEquation;

  const allSpecies = useMemo(
    () => [
      ...balance.reactants.map((sp, i) => ({
        key: getSpeciesKey(sp, i),
        sp,
        molarMass: getSpeciesMolarMass(sp),
      })),
      ...balance.products.map((sp, i) => ({
        key: getSpeciesKey(sp, i),
        sp,
        molarMass: getSpeciesMolarMass(sp),
      })),
    ],
    [balance],
  );

  // Reset inputs cleanly when the balanced equation changes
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
    setSelectedKey('left-0');
  }, [equationSig, balance.reactants, balance.products]);

  // Swap decimal separator in existing inputs when language switches
  useEffect(() => {
    setInputs((prev) => {
      const next: Record<string, StoichInputValue> = {};
      for (const [k, v] of Object.entries(prev)) {
        next[k] = { ...v, value: localizeDecimal(v.value, lang) };
      }
      return next;
    });
  }, [lang]);

  const result = useMemo(
    () => computeStoichiometry(balance, mode, gasCondition, inputs, selectedKey, lang),
    [balance, mode, gasCondition, inputs, selectedKey, lang],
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

  const resetInputs = () => {
    const next: Record<string, StoichInputValue> = {};
    for (const item of allSpecies) {
      next[item.key] = { value: '', unit: 'mol' };
    }
    setInputs(next);
  };

  const reactants = allSpecies.filter((it) => it.sp.side === 'left');
  const activeSingleItem = allSpecies.find((it) => it.key === selectedKey) ?? allSpecies[0];
  const canUseLimiting = reactants.length >= 2;
  const molarVolume = gasCondition === 'dkc' ? MOLAR_VOLUME_DKC : MOLAR_VOLUME_DKTC;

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
          <span className="text-sm font-extrabold tracking-tight text-slate-950 dark:text-white">
            {t(
              'Tính toán theo phương trình (mol · gram · lít khí)',
              'Reaction Stoichiometry (mol · gram · gas L)',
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
                    // Pre-fill second reactant if blank for immediate feedback
                    if (reactants.length >= 2) {
                      const k0 = reactants[0].key;
                      const k1 = reactants[1].key;
                      setInputs((prev) => ({
                        ...prev,
                        [k0]: {
                          value: prev[k0]?.value || String(reactants[0].sp.coefficient),
                          unit: prev[k0]?.unit ?? 'mol',
                        },
                        [k1]: {
                          value: prev[k1]?.value || String(reactants[1].sp.coefficient),
                          unit: prev[k1]?.unit ?? 'mol',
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
                className="glass-tonal inline-flex rounded-xl p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={gasCondition === 'dkc'}
                  onClick={() => setGasCondition('dkc')}
                  className={`h-8 cursor-pointer rounded-[10px] px-2.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    gasCondition === 'dkc'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {isEn ? 'SATP · 24.79 L' : 'ĐKC · 24,79 L'}
                </button>
                <button
                  type="button"
                  aria-pressed={gasCondition === 'dktc'}
                  onClick={() => setGasCondition('dktc')}
                  className={`h-8 cursor-pointer rounded-[10px] px-2.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    gasCondition === 'dktc'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  {isEn ? 'STP · 22.4 L' : 'ĐKTC · 22,4 L'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={resetInputs}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-900/10 bg-white/70 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-white whitespace-nowrap dark:border-white/12 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t('Đặt lại', 'Reset')}
            </button>
          </div>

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
                    setSelectedKey(nextKey);
                    setInputs((prev) => ({
                      ...prev,
                      [nextKey]: {
                        value: prev[nextKey]?.value || '1',
                        unit: prev[nextKey]?.unit ?? 'mol',
                      },
                    }));
                  }}
                  className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                >
                  {allSpecies.map((item) => (
                    <option key={item.key} value={item.key} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                      {item.sp.side === 'left'
                        ? t('[Tham gia] ', '[Reactant] ')
                        : t('[Sản phẩm] ', '[Product] ')}
                      {item.sp.coefficient > 1 ? `${item.sp.coefficient}` : ''}
                      {item.sp.unicodeText}
                      {item.molarMass !== null ? ` (M=${formatChemNumber(item.molarMass, 2, lang)})` : ''}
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
                  value={inputs[activeSingleItem.key]?.unit ?? 'mol'}
                  onChange={(ev) =>
                    updateField(activeSingleItem.key, { unit: ev.target.value as StoichUnit })
                  }
                  className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                >
                  <option value="mol" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                    mol
                  </option>
                  <option
                    value="g"
                    disabled={activeSingleItem.molarMass === null}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                  >
                    gram (g)
                  </option>
                  <option value="L" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                    {isEn
                      ? `gas L (${gasCondition === 'dkc' ? 'SATP' : 'STP'})`
                      : `lít khí (L · ${gasCondition === 'dkc' ? 'ĐKC' : 'ĐKTC'})`}
                  </option>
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
                return (
                  <div key={item.key} className="space-y-1">
                    <label
                      htmlFor={`stoich-${item.key}`}
                      className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                    >
                      <span className="font-mono">
                        {item.sp.coefficient > 1 ? `${item.sp.coefficient}` : ''}
                        {item.sp.unicodeText}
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
                        aria-label={t(`Đơn vị cho ${item.sp.unicodeText}`, `Unit for ${item.sp.unicodeText}`)}
                        value={cur.unit}
                        onChange={(ev) =>
                          updateField(item.key, { unit: ev.target.value as StoichUnit })
                        }
                        className="glass-tonal accent-focus h-9 w-[66px] shrink-0 rounded-xl px-2 text-xs font-semibold text-slate-900 dark:bg-slate-900/80 dark:text-white"
                      >
                        <option value="mol" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                          mol
                        </option>
                        <option
                          value="g"
                          disabled={item.molarMass === null}
                          className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                        >
                          g
                        </option>
                        <option value="L" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">
                          L
                        </option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Results Table or Guidance */}
          {result.ok ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="tabular-nums">
                  {t('Mức phản ứng', 'Reaction extent')}{' '}
                  <span className="font-mono font-bold text-slate-950 dark:text-white">ξ = {formatChemNumber(result.extentXi, 4, lang)} mol</span> ·{' '}
                  {t('Hệ số thể tích khí', 'Molar gas volume')}{' '}
                  <span className="font-mono font-semibold">{formatChemNumber(molarVolume, 2, lang)} L/mol</span> (
                  {gasCondition === 'dkc'
                    ? t('ĐKC 25°C, 1 bar', 'SATP 25°C, 1 bar')
                    : t('ĐKTC 0°C, 1 atm', 'STP 0°C, 1 atm')}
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
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                      <th className="px-3 py-2.5">{t('Chất', 'Species')}</th>
                      <th className="px-2 py-2.5 text-center">{t('Hệ số', 'Coeff')}</th>
                      <th className="px-2 py-2.5 text-right">M (g/mol)</th>
                      <th className="px-2 py-2.5 text-right">{t('n PƯ / tạo (mol)', 'n reacted/formed (mol)')}</th>
                      <th className="px-2 py-2.5 text-right">m (g)</th>
                      <th className="px-2 py-2.5 text-right">
                        {isEn
                          ? `V gas (L · ${gasCondition === 'dkc' ? 'SATP' : 'STP'})`
                          : `V khí (L · ${gasCondition === 'dkc' ? 'ĐKC' : 'ĐKTC'})`}
                      </th>
                      <th className="px-3 py-2.5 text-right">{t('Trạng thái', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/7 dark:divide-white/7">
                    {result.rows.map((row) => (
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
                          <InteractiveFormula tokens={row.tokens} onOpenElement={onOpenElement} isEn={isEn} />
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
                        <td className="px-2 py-2.5 text-right font-mono text-slate-700 tabular-nums dark:text-slate-200">
                          {row.finalGasVolume !== null ? formatChemNumber(row.finalGasVolume, 4, lang) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <StatusLabel row={row} isEn={isEn} lang={lang} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t(
                  'Ghi chú: Cột V khí quy đổi theo giả thiết chất ở thể khí lí tưởng (chỉ áp dụng cho chất khí trong phương trình như H₂, O₂, CO₂, NH₃, NO...).',
                  'Note: Gas volume assumes ideal gas behavior (applicable only to gaseous species such as H₂, O₂, CO₂, NH₃, NO, etc.).',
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
