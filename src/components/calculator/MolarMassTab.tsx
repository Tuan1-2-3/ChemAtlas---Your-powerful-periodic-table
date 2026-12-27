import { AlertCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import { useIsTouchDevice } from '../../hooks/useIsTouchDevice';
import { autoSubscriptInput } from '../../utils/balancer';
import { formatChemNumber, type MolarMassResult } from '../../utils/calculations';
import { InteractiveFormula } from '../shared/InteractiveFormula';

const MOLAR_PRESETS = [
  { label: 'H₂O', formula: 'H2O' },
  { label: 'NaCl', formula: 'NaCl' },
  { label: 'H₂SO₄', formula: 'H2SO4' },
  { label: 'CaCO₃', formula: 'CaCO3' },
  { label: 'CuSO₄·5H₂O', formula: 'CuSO4·5H2O' },
  { label: 'Fe₂(SO₄)₃', formula: 'Fe2(SO4)3' },
  { label: 'KMnO₄', formula: 'KMnO4' },
  { label: 'C₆H₁₂O₆', formula: 'C6H12O6' },
];

const BAR_COLORS = [
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-violet-500',
  'bg-rose-500',
  'bg-teal-500',
];

interface MolarMassTabProps {
  formulaInput: string;
  onChangeFormula: (value: string) => void;
  molarResult: MolarMassResult;
  onOpenElement: (z: number) => void;
  onSendToMolTab: () => void;
}

export function MolarMassTab({
  formulaInput,
  onChangeFormula,
  molarResult,
  onOpenElement,
  onSendToMolTab,
}: MolarMassTabProps) {
  const { lang, isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
      <section className="glass-panel rounded-3xl p-5 lg:col-span-5">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Nhập công thức hóa học', 'Enter chemical formula')}
        </h2>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
          {t('Chỉ số tự hạ xuống dưới. Dùng dấu ', 'Subscripts format automatically. Use ')}
          <span className="font-mono font-bold">·</span> {t('hoặc', 'or')}{' '}
          <span className="font-mono font-bold">*</span> {t('cho muối ngậm nước.', 'for hydrates.')}
        </p>

        <div className="relative mt-3">
          <label htmlFor="molar-formula-input" className="sr-only">
            {t('Công thức hóa học', 'Chemical formula')}
          </label>
          <input
            id="molar-formula-input"
            type="text"
            value={formulaInput}
            onChange={(ev) => onChangeFormula(autoSubscriptInput(ev.target.value))}
            placeholder={t('Ví dụ: CuSO4·5H2O hoặc Fe2(SO4)3', 'Example: CuSO4·5H2O or Fe2(SO4)3')}
            spellCheck={false}
            autoComplete="off"
            className="glass-tonal accent-focus h-12 w-full rounded-2xl px-4 pr-10 font-mono text-base font-bold text-slate-950 placeholder:text-slate-400 dark:text-white dark:placeholder:text-slate-500"
          />
          {formulaInput && (
            <button
              type="button"
              onClick={() => onChangeFormula('')}
              aria-label={t('Xóa công thức', 'Clear formula')}
              className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700/70 dark:hover:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {MOLAR_PRESETS.map((p) => (
            <button
              key={p.formula}
              type="button"
              onClick={() => onChangeFormula(autoSubscriptInput(p.formula))}
              className="glass-tonal h-7 cursor-pointer rounded-lg px-2.5 font-mono text-[11px] font-semibold text-slate-700 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-200 dark:hover:bg-slate-800/80"
            >
              {p.label}
            </button>
          ))}
        </div>

        {molarResult.ok ? (
          <div className="glass-tonal mt-5 rounded-2xl p-4">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {t('Khối lượng mol phân tử (M)', 'Molar mass (M)')}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-xl font-bold text-slate-950 dark:text-white">
                <InteractiveFormula
                  tokens={molarResult.tokens}
                  onOpenElement={onOpenElement}
                  isEn={isEn}
                />
              </div>
              <div className="accent-text font-mono text-2xl font-extrabold tabular-nums">
                {formatChemNumber(molarResult.molarMass, 3, lang)}{' '}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  g/mol
                </span>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
              <span>
                {t('Tổng số nguyên tử:', 'Total atoms:')} {molarResult.totalAtoms}
              </span>
              <span>·</span>
              <span>
                {molarResult.breakdown.length} {t('nguyên tố', 'elements')}
              </span>
              {molarResult.isIon && (
                <>
                  <span>·</span>
                  <span>
                    {t('Ion điện tích', 'Ion charge')}{' '}
                    {molarResult.charge > 0 ? `+${molarResult.charge}` : molarResult.charge}
                  </span>
                </>
              )}
            </div>
            {molarResult.hasIsotopeMass && (
              <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
                {t(
                  'Lưu ý: có chứa nguyên tố phóng xạ dùng số khối đồng vị bền nhất [A].',
                  'Note: contains radioactive element(s) using longest-lived isotope mass [A].',
                )}
              </p>
            )}

            <button
              type="button"
              onClick={onSendToMolTab}
              className="accent-btn mt-4 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-sm"
            >
              {isEn
                ? `Use M = ${formatChemNumber(molarResult.molarMass, 3, lang)} for moles & gas`
                : `Dùng M = ${formatChemNumber(molarResult.molarMass, 3, lang)} để tính mol & khí`}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-rose-300/75 bg-rose-50/80 p-3.5 text-xs text-rose-900 dark:border-rose-400/35 dark:bg-rose-500/14 dark:text-rose-100">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
            <span>{molarResult.error}</span>
          </div>
        )}
      </section>

      <section className="glass-panel rounded-3xl p-5 lg:col-span-7">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Thành phần phần trăm khối lượng (%m)', 'Mass Percent Composition (%m)')}
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {isTouch
            ? t(
                'Chạm vào tên hoặc ký hiệu nguyên tố để mở thẻ chi tiết & ô lượng tử.',
                'Tap an element name or symbol to inspect its Bohr model & orbitals.',
              )
            : t(
                'Bấm vào tên hoặc ký hiệu nguyên tố để mở thẻ chi tiết & ô lượng tử.',
                'Click an element name or symbol to inspect its Bohr model & orbitals.',
              )}
        </p>

        {molarResult.ok ? (
          <div className="mt-4 space-y-4">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
              {molarResult.breakdown.map((item, idx) => (
                <div
                  key={item.symbol}
                  title={`${item.symbol}: ${formatChemNumber(item.percent, 2, lang)}%`}
                  style={{ width: `${item.percent}%` }}
                  className={`${BAR_COLORS[idx % BAR_COLORS.length]} h-full transition-all duration-300`}
                />
              ))}
            </div>

            <div className="soft-scroll overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                    <th className="py-2 pr-3">{t('Nguyên tố', 'Element')}</th>
                    <th className="px-2 py-2 text-center">{t('Số NT', 'Count')}</th>
                    <th className="px-2 py-2 text-right">Aᵣ (g/mol)</th>
                    <th className="px-2 py-2 text-right">{t('Đóng góp', 'Mass')}</th>
                    <th className="py-2 pl-3 text-right">{t('% khối lượng', '% mass')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/7 dark:divide-white/7">
                  {molarResult.breakdown.map((item, idx) => (
                    <tr key={item.symbol} className="align-middle">
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onOpenElement(item.z)}
                          className="group inline-flex cursor-pointer items-center gap-2 text-left"
                        >
                          <span
                            className={`h-2.5 w-2.5 rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                          />
                          <span className="font-mono text-sm font-bold text-slate-950 group-hover:underline dark:text-white">
                            {item.symbol}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">
                            {isEn ? item.iupac : `${item.iupac} (${item.vnName})`}
                          </span>
                        </button>
                      </td>
                      <td className="px-2 py-2.5 text-center font-mono font-bold text-slate-800 tabular-nums dark:text-slate-100">
                        {item.count}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-600 tabular-nums dark:text-slate-300">
                        {formatChemNumber(item.atomicMass, 3, lang)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-slate-700 tabular-nums dark:text-slate-200">
                        {formatChemNumber(item.contribution, 3, lang)} g
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-sm font-extrabold text-slate-950 tabular-nums dark:text-white">
                        {formatChemNumber(item.percent, 2, lang)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            {t(
              'Nhập công thức hợp lệ bên trái để xem phân tích khối lượng và % từng nguyên tố.',
              'Enter a valid formula on the left to view its mass breakdown.',
            )}
          </p>
        )}
      </section>
    </div>
  );
}
