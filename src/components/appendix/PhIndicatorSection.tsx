import { useMemo, useState } from 'react';
import { PH_INDICATORS, UNIVERSAL_PH_COLORS } from '../../data/appendix';
import { getPhIndicatorEn, UNIVERSAL_PH_DESC_EN } from '../../i18n/appendixEn';
import { useI18n } from '../../i18n/I18nContext';

export function PhIndicatorSection() {
  const { isEn, t } = useI18n();
  const [phValue, setPhValue] = useState<number>(7);

  const activePhSwatch = useMemo(() => {
    const rounded = Math.round(phValue);
    return UNIVERSAL_PH_COLORS.find((item) => item.ph === rounded) ?? UNIVERSAL_PH_COLORS[7];
  }, [phValue]);

  const phFormatted = isEn ? phValue.toFixed(1) : phValue.toFixed(1).replace('.', ',');

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 xl:col-span-5">
      <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
        {t('F. Màu chỉ thị acid – base & thang pH', 'F. Acid–Base Indicators & pH Scale')}
      </h2>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
        {t(
          'Kéo thanh pH từ 0 đến 14 để xem màu giấy pH vạn năng và 3 chỉ thị phổ biến.',
          'Drag the pH slider (0–14) to preview universal indicator paper and 3 common indicators.',
        )}
      </p>

      <div className="mt-3.5 grid grid-cols-15 gap-[2px] overflow-hidden rounded-xl">
        {UNIVERSAL_PH_COLORS.map((item) => {
          const selected = Math.round(phValue) === item.ph;
          return (
            <button
              key={item.ph}
              type="button"
              onClick={() => setPhValue(item.ph)}
              aria-label={t(`Chọn pH ${item.ph}`, `Select pH ${item.ph}`)}
              className={`flex h-9 cursor-pointer items-center justify-center font-mono text-[10px] font-extrabold text-white transition-transform ${
                selected
                  ? 'scale-y-110 ring-2 ring-slate-950 dark:ring-white z-10'
                  : 'opacity-90 hover:opacity-100'
              }`}
              style={{ backgroundColor: item.hex }}
            >
              {item.ph}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <label
          htmlFor="appendix-ph-slider"
          className="w-[62px] shrink-0 font-mono text-sm font-extrabold tabular-nums"
        >
          pH {phFormatted}
        </label>
        <input
          id="appendix-ph-slider"
          type="range"
          min={0}
          max={14}
          step={0.1}
          value={phValue}
          onChange={(ev) => setPhValue(Number(ev.target.value))}
          className="glass-slider flex-1 bg-gradient-to-r from-red-600 via-emerald-600 to-violet-700"
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
        <span>
          {isEn
            ? (UNIVERSAL_PH_DESC_EN[activePhSwatch.ph] ?? activePhSwatch.desc)
            : activePhSwatch.desc}
        </span>
        <span className="font-mono text-[11px] tabular-nums">
          [H⁺] ≈ 10<sup>−{phFormatted}</sup> M
        </span>
      </div>

      <div className="mt-4 divide-y divide-slate-900/8 dark:divide-white/8">
        {PH_INDICATORS.map((ind) => {
          const st = ind.getState(phValue);
          const localized = isEn ? getPhIndicatorEn(ind.name, phValue) : null;
          return (
            <div key={ind.name} className="flex items-center justify-between gap-3 py-2.5 text-xs">
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {localized ? localized.name : ind.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {t('Khoảng đổi màu:', 'Transition range:')}{' '}
                  {localized ? localized.transitionRange : ind.transitionRange}
                </div>
              </div>
              <span
                className={`inline-flex shrink-0 items-center rounded-xl border border-black/10 px-2.5 py-1 text-[11px] font-bold ${
                  st.textDark ? 'text-slate-900' : 'text-white'
                }`}
                style={{ backgroundColor: st.color }}
              >
                {localized ? localized.label : st.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
