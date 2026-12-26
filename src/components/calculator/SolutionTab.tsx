import { useI18n } from '../../i18n/I18nContext';
import type { CalcError, CalcResult } from '../../utils/calculations';

interface SolutionTabProps {
  cmN: string;
  cmV: string;
  cmC: string;
  onChangeCmN: (v: string) => void;
  onChangeCmV: (v: string) => void;
  onChangeCmC: (v: string) => void;
  molarityRes: CalcResult | CalcError;

  pMct: string;
  pMdd: string;
  pC: string;
  onChangePMct: (v: string) => void;
  onChangePMdd: (v: string) => void;
  onChangePC: (v: string) => void;
  percentRes: CalcResult | CalcError;

  dC1: string;
  dV1: string;
  dC2: string;
  dV2: string;
  onChangeDC1: (v: string) => void;
  onChangeDV1: (v: string) => void;
  onChangeDC2: (v: string) => void;
  onChangeDV2: (v: string) => void;
  dilutionRes: CalcResult | CalcError;
}

function ResultBox({ result, unitClass = 'text-xs' }: { result: CalcResult | CalcError; unitClass?: string }) {
  if (!result.ok) {
    return (
      <p className="mt-4 rounded-2xl border border-amber-300/70 bg-amber-50/75 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-400/35 dark:bg-amber-500/12 dark:text-amber-100">
        {result.error}
      </p>
    );
  }
  return (
    <div className="glass-tonal mt-4 rounded-2xl p-3.5">
      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
        {result.primaryLabel}
      </div>
      <div className="accent-text mt-0.5 font-mono text-2xl font-extrabold tabular-nums">
        {result.primaryValue}{' '}
        <span className={`${unitClass} font-semibold text-slate-500 dark:text-slate-400`}>
          {result.primaryUnit}
        </span>
      </div>
      <div className="mt-2 space-y-0.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
        {result.steps.map((s, i) => (
          <div key={i}>{s}</div>
        ))}
      </div>
    </div>
  );
}

export function SolutionTab({
  cmN,
  cmV,
  cmC,
  onChangeCmN,
  onChangeCmV,
  onChangeCmC,
  molarityRes,
  pMct,
  pMdd,
  pC,
  onChangePMct,
  onChangePMdd,
  onChangePC,
  percentRes,
  dC1,
  dV1,
  dC2,
  dV2,
  onChangeDC1,
  onChangeDV1,
  onChangeDC2,
  onChangeDV2,
  dilutionRes,
}: SolutionTabProps) {
  const { isEn, t } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Molarity */}
      <section className="glass-panel rounded-3xl p-5">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Nồng độ mol (Cₘ)', 'Molarity (Cₘ)')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t('Để trống đúng 1 ô cần tìm.', 'Leave exactly 1 field blank to solve.')}
        </p>
        <div className="mt-3.5 space-y-2.5">
          <div>
            <label htmlFor="cm-n" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('Số mol chất tan n (mol)', 'Moles of solute n (mol)')}
            </label>
            <input
              id="cm-n"
              type="text"
              inputMode="decimal"
              value={cmN}
              onChange={(ev) => onChangeCmN(ev.target.value)}
              placeholder={t('Để trống để tính n', 'Leave blank to solve n')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="cm-v" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('Thể tích dung dịch V (L)', 'Solution volume V (L)')}
            </label>
            <input
              id="cm-v"
              type="text"
              inputMode="decimal"
              value={cmV}
              onChange={(ev) => onChangeCmV(ev.target.value)}
              placeholder={t('Để trống để tính V', 'Leave blank to solve V')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="cm-c" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('Nồng độ Cₘ (mol/L · M)', 'Concentration Cₘ (mol/L · M)')}
            </label>
            <input
              id="cm-c"
              type="text"
              inputMode="decimal"
              value={cmC}
              onChange={(ev) => onChangeCmC(ev.target.value)}
              placeholder={t('Để trống để tính Cₘ', 'Leave blank to solve Cₘ')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
        </div>
        <ResultBox result={molarityRes} />
      </section>

      {/* Mass Percent C% */}
      <section className="glass-panel rounded-3xl p-5">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Nồng độ phần trăm (C%)', 'Mass Percent (C%)')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t('Để trống đúng 1 ô cần tìm.', 'Leave exactly 1 field blank to solve.')}
        </p>
        <div className="mt-3.5 space-y-2.5">
          <div>
            <label htmlFor="p-mct" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {isEn ? (
                <>
                  Solute mass m<sub>solute</sub> (g)
                </>
              ) : (
                <>
                  Khối lượng chất tan m<sub>ct</sub> (g)
                </>
              )}
            </label>
            <input
              id="p-mct"
              type="text"
              inputMode="decimal"
              value={pMct}
              onChange={(ev) => onChangePMct(ev.target.value)}
              placeholder={t('Để trống để tính m chất tan', 'Leave blank to solve solute mass')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="p-mdd" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {isEn ? (
                <>
                  Solution mass m<sub>solution</sub> (g)
                </>
              ) : (
                <>
                  Khối lượng dung dịch m<sub>dd</sub> (g)
                </>
              )}
            </label>
            <input
              id="p-mdd"
              type="text"
              inputMode="decimal"
              value={pMdd}
              onChange={(ev) => onChangePMdd(ev.target.value)}
              placeholder={t('Để trống để tính m dung dịch', 'Leave blank to solve solution mass')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="p-c" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('Nồng độ C% (%)', 'Mass percent C% (%)')}
            </label>
            <input
              id="p-c"
              type="text"
              inputMode="decimal"
              value={pC}
              onChange={(ev) => onChangePC(ev.target.value)}
              placeholder={t('Để trống để tính C%', 'Leave blank to solve C%')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
        </div>
        <ResultBox result={percentRes} />
      </section>

      {/* Dilution */}
      <section className="glass-panel rounded-3xl p-5">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Pha loãng (C₁V₁ = C₂V₂)', 'Dilution (C₁V₁ = C₂V₂)')}
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {t(
            'Để trống đúng 1 ô cần tìm (cùng đơn vị thể tích).',
            'Leave exactly 1 field blank (same volume unit).',
          )}
        </p>
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="d-c1" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('C₁ ban đầu', 'Initial C₁')}
            </label>
            <input
              id="d-c1"
              type="text"
              inputMode="decimal"
              value={dC1}
              onChange={(ev) => onChangeDC1(ev.target.value)}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="d-v1" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('V₁ ban đầu', 'Initial V₁')}
            </label>
            <input
              id="d-v1"
              type="text"
              inputMode="decimal"
              value={dV1}
              onChange={(ev) => onChangeDV1(ev.target.value)}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="d-c2" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('C₂ sau pha', 'Final C₂')}
            </label>
            <input
              id="d-c2"
              type="text"
              inputMode="decimal"
              value={dC2}
              onChange={(ev) => onChangeDC2(ev.target.value)}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="d-v2" className="mb-1 block text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {t('V₂ sau pha', 'Final V₂')}
            </label>
            <input
              id="d-v2"
              type="text"
              inputMode="decimal"
              value={dV2}
              onChange={(ev) => onChangeDV2(ev.target.value)}
              placeholder={t('Để trống', 'Leave blank')}
              className="glass-tonal accent-focus h-10 w-full rounded-xl px-3 font-mono text-sm font-semibold text-slate-950 tabular-nums dark:text-white"
            />
          </div>
        </div>
        <ResultBox result={dilutionRes} unitClass="text-[11px]" />
      </section>
    </div>
  );
}
