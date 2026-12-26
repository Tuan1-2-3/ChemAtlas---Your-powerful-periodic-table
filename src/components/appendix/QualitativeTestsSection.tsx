import { useState } from 'react';
import { FLAME_TESTS, GAS_TESTS, ION_TESTS } from '../../data/appendix';
import { FLAME_COLORS_EN, GAS_TESTS_EN, ION_TESTS_EN } from '../../i18n/appendixEn';
import { useI18n } from '../../i18n/I18nContext';

type QualFilter = 'ions' | 'gases' | 'flames';

interface QualitativeTestsSectionProps {
  onOpenElement: (z: number) => void;
}

export function QualitativeTestsSection({ onOpenElement }: QualitativeTestsSectionProps) {
  const { isEn, t } = useI18n();
  const [qualFilter, setQualFilter] = useState<QualFilter>('ions');

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('G. Nhận biết ion, chất khí & màu ngọn lửa', 'G. Qualitative Ion, Gas & Flame Tests')}
        </h2>
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'ions', labelVi: 'Ion trong dd', labelEn: 'Aqueous ions' },
              { id: 'gases', labelVi: 'Chất khí', labelEn: 'Gases' },
              { id: 'flames', labelVi: 'Màu ngọn lửa', labelEn: 'Flame colors' },
            ] as const
          ).map((qt) => (
            <button
              key={qt.id}
              type="button"
              aria-pressed={qualFilter === qt.id}
              onClick={() => setQualFilter(qt.id)}
              className={`h-8 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                qualFilter === qt.id
                  ? 'accent-btn'
                  : 'glass-tonal text-slate-700 hover:bg-white/80 dark:text-slate-200 dark:hover:bg-slate-800/70'
              }`}
            >
              {isEn ? qt.labelEn : qt.labelVi}
            </button>
          ))}
        </div>
      </div>

      {qualFilter === 'flames' ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {FLAME_TESTS.map((f) => (
            <button
              key={f.ion}
              type="button"
              onClick={() => onOpenElement(f.elementZ)}
              className="glass-tonal flex cursor-pointer flex-col items-center gap-2 rounded-2xl p-3.5 text-center transition-transform hover:-translate-y-0.5"
            >
              <div
                className="h-10 w-10 rounded-full border border-black/10 shadow-sm"
                style={{
                  background: `radial-gradient(circle at 50% 65%, #ffffff 0%, ${f.hex} 58%, ${f.hex} 100%)`,
                }}
                aria-hidden="true"
              />
              <div className="font-mono text-sm font-extrabold text-slate-950 dark:text-white">
                {f.ion}
              </div>
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {isEn ? (FLAME_COLORS_EN[f.ion] ?? f.colorName) : f.colorName}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="soft-scroll mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="py-2 pr-3">{qualFilter === 'ions' ? 'Ion' : t('Khí', 'Gas')}</th>
                <th className="px-2 py-2">{t('Thuốc thử / Cách thử', 'Reagent / Test')}</th>
                <th className="px-2 py-2">{t('Hiện tượng đặc trưng', 'Observation')}</th>
                <th className="py-2 pl-2">{t('Ghi chú', 'Note')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {(qualFilter === 'ions' ? ION_TESTS : GAS_TESTS).map((row, idx) => {
                const enRow =
                  isEn && qualFilter === 'ions'
                    ? ION_TESTS_EN[idx]
                    : isEn && qualFilter === 'gases'
                      ? GAS_TESTS_EN[idx]
                      : null;
                return (
                  <tr key={row.target}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-slate-950 whitespace-nowrap dark:text-white">
                      {row.target}
                    </td>
                    <td className="px-2 py-2.5 text-slate-700 dark:text-slate-200">
                      {enRow ? enRow.reagent : row.reagent}
                    </td>
                    <td className="px-2 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                      {enRow ? enRow.phenomenon : row.phenomenon}
                    </td>
                    <td className="py-2.5 pl-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {(enRow ? ('note' in enRow ? enRow.note : undefined) : row.note) ?? '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
