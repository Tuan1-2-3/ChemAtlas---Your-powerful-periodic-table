import { useI18n } from '../../i18n/I18nContext';
import { formatChemNumber, type GasConditionMode } from '../../utils/calculations';

interface MolGasTabProps {
  gasCondition: GasConditionMode;
  molarVolume: number;
  molM: string;
  molN: string;
  molMass: string;
  molV: string;
  molSourceLabel: string;
  molAnchor: 'n' | 'm' | 'V';
  outVDkc: number | null;
  outVDktc: number | null;
  outParticles: number | null;
  onToggleGasCondition: (mode: GasConditionMode) => void;
  onChangeM: (raw: string) => void;
  onChangeAnchor: (anchor: 'n' | 'm' | 'V', raw: string) => void;
  onGoToMolarTab: () => void;
}

export function MolGasTab({
  gasCondition,
  molarVolume,
  molM,
  molN,
  molMass,
  molV,
  molSourceLabel,
  molAnchor,
  outVDkc,
  outVDktc,
  outParticles,
  onToggleGasCondition,
  onChangeM,
  onChangeAnchor,
  onGoToMolarTab,
}: MolGasTabProps) {
  const { lang, isEn, t } = useI18n();

  return (
    <section className="glass-panel rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold tracking-tight text-slate-950 sm:text-lg dark:text-white">
            {t(
              'Quy đổi mol ⇄ khối lượng ⇄ thể tích khí ⇄ số hạt',
              'Convert moles ⇄ mass ⇄ gas volume ⇄ particles',
            )}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            {t('Chất tham chiếu hiện tại:', 'Current reference substance:')}{' '}
            <strong className="font-mono font-bold text-slate-900 dark:text-white">
              {molSourceLabel || t('Tùy chỉnh', 'Custom')}
            </strong>
            .{' '}
            {t(
              'Sửa bất kì ô nào để tự quy đổi các đại lượng còn lại.',
              'Edit any field to recalculate the others automatically.',
            )}
          </p>
        </div>
        <div
          role="group"
          aria-label={t('Điều kiện khí', 'Gas conditions')}
          className="glass-tonal inline-flex rounded-xl p-0.5"
        >
          <button
            type="button"
            aria-pressed={gasCondition === 'dkc'}
            onClick={() => onToggleGasCondition('dkc')}
            className={`h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
              gasCondition === 'dkc'
                ? 'accent-btn shadow-xs'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {isEn ? 'SATP · 24.79 L/mol' : 'ĐKC · 24,79 L/mol'}
          </button>
          <button
            type="button"
            aria-pressed={gasCondition === 'dktc'}
            onClick={() => onToggleGasCondition('dktc')}
            className={`h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
              gasCondition === 'dktc'
                ? 'accent-btn shadow-xs'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            {isEn ? 'STP · 22.4 L/mol' : 'ĐKTC · 22,4 L/mol'}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="glass-tonal rounded-2xl p-3.5">
          <label htmlFor="mol-M" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('Khối lượng mol M (g/mol)', 'Molar mass M (g/mol)')}
          </label>
          <input
            id="mol-M"
            type="text"
            inputMode="decimal"
            value={molM}
            onChange={(ev) => onChangeM(ev.target.value)}
            className="accent-focus mt-1.5 h-10 w-full rounded-xl border border-slate-900/10 bg-white/80 px-3 font-mono text-base font-bold text-slate-950 tabular-nums dark:border-white/12 dark:bg-slate-900/70 dark:text-white"
          />
          <button
            type="button"
            onClick={onGoToMolarTab}
            className="accent-text mt-1.5 cursor-pointer text-[11px] font-semibold hover:underline"
          >
            {t('Tính M từ công thức →', 'Compute M from formula →')}
          </button>
        </div>

        <div className="glass-tonal rounded-2xl p-3.5">
          <label htmlFor="mol-n" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('Số mol n (mol)', 'Moles n (mol)')}
          </label>
          <input
            id="mol-n"
            type="text"
            inputMode="decimal"
            value={molN}
            onChange={(ev) => onChangeAnchor('n', ev.target.value)}
            className={`accent-focus mt-1.5 h-10 w-full rounded-xl border bg-white/80 px-3 font-mono text-base font-bold text-slate-950 tabular-nums dark:bg-slate-900/70 dark:text-white ${
              molAnchor === 'n' ? 'accent-border' : 'border-slate-900/10 dark:border-white/12'
            }`}
          />
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">n = m / M = V / Vₘ</p>
        </div>

        <div className="glass-tonal rounded-2xl p-3.5">
          <label htmlFor="mol-m" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('Khối lượng m (g)', 'Mass m (g)')}
          </label>
          <input
            id="mol-m"
            type="text"
            inputMode="decimal"
            value={molMass}
            onChange={(ev) => onChangeAnchor('m', ev.target.value)}
            className={`accent-focus mt-1.5 h-10 w-full rounded-xl border bg-white/80 px-3 font-mono text-base font-bold text-slate-950 tabular-nums dark:bg-slate-900/70 dark:text-white ${
              molAnchor === 'm' ? 'accent-border' : 'border-slate-900/10 dark:border-white/12'
            }`}
          />
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">m = n × M</p>
        </div>

        <div className="glass-tonal rounded-2xl p-3.5">
          <label htmlFor="mol-V" className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {isEn
              ? `Gas volume V (L · ${gasCondition === 'dkc' ? 'SATP' : 'STP'})`
              : `Thể tích khí V (L · ${gasCondition === 'dkc' ? 'ĐKC' : 'ĐKTC'})`}
          </label>
          <input
            id="mol-V"
            type="text"
            inputMode="decimal"
            value={molV}
            onChange={(ev) => onChangeAnchor('V', ev.target.value)}
            className={`accent-focus mt-1.5 h-10 w-full rounded-xl border bg-white/80 px-3 font-mono text-base font-bold text-slate-950 tabular-nums dark:bg-slate-900/70 dark:text-white ${
              molAnchor === 'V' ? 'accent-border' : 'border-slate-900/10 dark:border-white/12'
            }`}
          />
          <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            V = n × {formatChemNumber(molarVolume, 2, lang)} L
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-900/8 bg-white/55 p-3.5 dark:border-white/8 dark:bg-slate-900/45">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('So sánh V ở ĐKC (25°C, 1 bar)', 'Gas volume at SATP (25°C, 1 bar)')}
          </div>
          <div className="accent-text mt-1 font-mono text-xl font-extrabold tabular-nums">
            {outVDkc !== null ? `${formatChemNumber(outVDkc, 4, lang)} L` : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-900/8 bg-white/55 p-3.5 dark:border-white/8 dark:bg-slate-900/45">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('So sánh V ở ĐKTC (0°C, 1 atm)', 'Gas volume at STP (0°C, 1 atm)')}
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {outVDktc !== null ? `${formatChemNumber(outVDktc, 4, lang)} L` : '—'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-900/8 bg-white/55 p-3.5 dark:border-white/8 dark:bg-slate-900/45">
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {t('Số hạt vi mô (N = n × Nₐ)', 'Number of particles (N = n × Nₐ)')}
          </div>
          <div className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums dark:text-white">
            {outParticles !== null ? formatChemNumber(outParticles, 3, lang) : '—'}
          </div>
        </div>
      </div>
    </section>
  );
}
