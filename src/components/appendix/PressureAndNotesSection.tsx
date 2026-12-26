import { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { GOLDEN_NOTES, PRESSURE_UNIT_META } from '../../data/appendix';
import { GOLDEN_NOTES_EN, PRESSURE_UNIT_DESC_EN } from '../../i18n/appendixEn';
import { useI18n } from '../../i18n/I18nContext';
import {
  convertPressureUnits,
  formatChemNumber,
  localizeDecimal,
  type PressureUnitId,
} from '../../utils/calculations';

interface PressureAndNotesSectionProps {
  onOpenElement: (z: number) => void;
}

export function PressureAndNotesSection({ onOpenElement }: PressureAndNotesSectionProps) {
  const { lang, isEn, t } = useI18n();
  const [openNoteIdx, setOpenNoteIdx] = useState<number>(0);
  const [pressureUnit, setPressureUnit] = useState<PressureUnitId>('atm');
  const [pressureDraft, setPressureDraft] = useState<string>('1');

  useEffect(() => {
    setPressureDraft((v) => localizeDecimal(v, lang));
  }, [lang]);

  const numericPressure = Number(pressureDraft.trim().replace(',', '.'));
  const pressureValid = Number.isFinite(numericPressure) && numericPressure >= 0;

  const convertedPressures = useMemo(
    () => convertPressureUnits(pressureValid ? numericPressure : 0, pressureUnit),
    [numericPressure, pressureUnit, pressureValid],
  );

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
      <section className="glass-panel rounded-3xl p-4 sm:p-5 xl:col-span-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
            {t('H. Quy đổi đơn vị áp suất', 'H. Pressure Unit Converter')}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setPressureUnit('bar');
                setPressureDraft('1');
              }}
              className="glass-tonal h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              {t('ĐKC (1 bar)', 'SATP (1 bar)')}
            </button>
            <button
              type="button"
              onClick={() => {
                setPressureUnit('atm');
                setPressureDraft('1');
              }}
              className="glass-tonal h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              {t('ĐKTC (1 atm)', 'STP (1 atm)')}
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PRESSURE_UNIT_META.map((unit) => {
            const isSource = pressureUnit === unit.id;
            const displayVal = isSource
              ? pressureDraft
              : pressureValid
                ? formatChemNumber(convertedPressures[unit.id], 5, lang)
                : '—';
            return (
              <label
                key={unit.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 ${
                  isSource
                    ? 'accent-soft border'
                    : 'border-slate-900/10 bg-white/45 dark:border-white/10 dark:bg-slate-900/35'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-extrabold text-slate-950 dark:text-white">
                    {unit.label}
                  </div>
                  <div className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                    {isEn ? (PRESSURE_UNIT_DESC_EN[unit.id] ?? unit.desc) : unit.desc}
                  </div>
                </div>
                <input
                  type="text"
                  inputMode="decimal"
                  value={displayVal}
                  onFocus={() => {
                    if (!isSource) {
                      setPressureUnit(unit.id);
                      setPressureDraft(
                        pressureValid
                          ? localizeDecimal(String(Number(convertedPressures[unit.id].toPrecision(6))), lang)
                          : '1',
                      );
                    }
                  }}
                  onChange={(ev) => {
                    setPressureUnit(unit.id);
                    setPressureDraft(ev.currentTarget.value);
                  }}
                  className="w-[104px] shrink-0 rounded-lg border border-slate-900/10 bg-white/85 px-2 py-1 text-right font-mono text-xs font-bold tabular-nums text-slate-950 outline-none focus:ring-2 dark:border-white/15 dark:bg-slate-950/70 dark:text-white"
                />
              </label>
            );
          })}
        </div>
        <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          {t(
            'Chuẩn quy đổi chính xác: 1 atm = 101,325 kPa = 1,01325 bar = 760 mmHg = 760 Torr.',
            'Exact conversion: 1 atm = 101.325 kPa = 1.01325 bar = 760 mmHg = 760 Torr.',
          )}
        </p>
      </section>

      <section className="glass-panel rounded-3xl p-4 sm:p-5 xl:col-span-6">
        <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('I. Ghi chú vàng khi học & tra cứu', 'I. Key Study & Reference Notes')}
        </h2>
        <div className="mt-3 divide-y divide-slate-900/8 dark:divide-white/8">
          {GOLDEN_NOTES.map((note, idx) => {
            const open = openNoteIdx === idx;
            const enNote = isEn ? GOLDEN_NOTES_EN[idx] : null;
            return (
              <div key={note.title} className="py-2.5 first:pt-0 last:pb-0">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenNoteIdx(open ? -1 : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 text-left text-sm font-bold text-slate-900 dark:text-slate-100"
                >
                  <span>{enNote ? enNote.title : note.title}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                      open ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {open && (
                  <div className="mt-2 space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    <p>{enNote ? enNote.summary : note.summary}</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t('Mở nhanh:', 'Quick open:')}
                      </span>
                      {note.elements.map((ref) => (
                        <button
                          key={ref.z}
                          type="button"
                          onClick={() => onOpenElement(ref.z)}
                          className="glass-tonal accent-text h-6 cursor-pointer rounded-md px-2 font-mono text-[11px] font-bold hover:opacity-80"
                        >
                          {ref.symbol}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
