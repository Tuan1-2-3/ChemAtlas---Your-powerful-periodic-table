import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { ELECTROCHEMICAL_SERIES } from '../../data/appendix';
import { REDOX_NOTES_EN } from '../../i18n/appendixEn';
import { useI18n } from '../../i18n/I18nContext';
import { stripVietnameseDiacritics } from '../../utils/chemistry';

function formatE0(val: number, isEn: boolean): string {
  const sign = val > 0 ? '+' : '';
  const num = val.toFixed(2);
  return `${sign}${isEn ? num : num.replace('.', ',')} V`;
}

interface ElectrochemicalSectionProps {
  onOpenElement: (z: number) => void;
}

export function ElectrochemicalSection({ onOpenElement }: ElectrochemicalSectionProps) {
  const { isEn, t } = useI18n();
  const [redoxQuery, setRedoxQuery] = useState('');
  const [coupleAId, setCoupleAId] = useState<string>('Fe2');
  const [coupleBId, setCoupleBId] = useState<string>('Cu');
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hasMoreBelow, setHasMoreBelow] = useState(false);

  const filteredCouples = useMemo(() => {
    const q = stripVietnameseDiacritics(redoxQuery.trim());
    if (!q) return ELECTROCHEMICAL_SERIES;
    return ELECTROCHEMICAL_SERIES.filter((c) => {
      const hay = stripVietnameseDiacritics(`${c.ox} ${c.red} ${c.halfEquation} ${c.note ?? ''} ${REDOX_NOTES_EN[c.id] ?? ''}`);
      return hay.includes(q);
    });
  }, [redoxQuery]);

  const coupleA = useMemo(
    () => ELECTROCHEMICAL_SERIES.find((c) => c.id === coupleAId) ?? ELECTROCHEMICAL_SERIES[0],
    [coupleAId],
  );
  const coupleB = useMemo(
    () => ELECTROCHEMICAL_SERIES.find((c) => c.id === coupleBId) ?? ELECTROCHEMICAL_SERIES[1],
    [coupleBId],
  );
  const strongerCouple = coupleA.e0 >= coupleB.e0 ? coupleA : coupleB;
  const weakerCouple = coupleA.e0 >= coupleB.e0 ? coupleB : coupleA;
  const deltaE = Math.abs(coupleA.e0 - coupleB.e0);

  const updateScrollHint = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setHasMoreBelow(el.scrollHeight - el.scrollTop - el.clientHeight > 8);
  }, []);

  useEffect(() => {
    updateScrollHint();
  }, [filteredCouples.length, updateScrollHint]);

  useEffect(() => {
    window.addEventListener('resize', updateScrollHint);
    return () => window.removeEventListener('resize', updateScrollHint);
  }, [updateScrollHint]);

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-5 xl:col-span-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t(
            'E. Dãy điện hóa & thế điện cực chuẩn (E°)',
            'E. Electrochemical Series & Standard Potentials (E°)',
          )}
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {t(
            '298 K · 1 bar · 1 M · So với điện cực H (SHE = 0,00 V)',
            '298 K · 1 bar · 1 M · vs. SHE (0.00 V)',
          )}
        </span>
      </div>

      {/* Interactive pair comparator */}
      <div className="glass-tonal mt-3 rounded-2xl p-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {t('So sánh 2 cặp:', 'Compare 2 couples:')}
          </label>
          <select
            aria-label={t('Chọn cặp oxi hóa khử thứ nhất', 'Select first redox couple')}
            value={coupleAId}
            onChange={(ev) => setCoupleAId(ev.target.value)}
            className="accent-focus h-8 rounded-lg border border-slate-900/10 bg-white/80 px-2 font-mono text-xs font-semibold text-slate-900 dark:border-white/15 dark:bg-slate-900/80 dark:text-white"
          >
            {ELECTROCHEMICAL_SERIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.ox}/{c.red} ({formatE0(c.e0, isEn)})
              </option>
            ))}
          </select>
          <span className="text-slate-400">{t('và', 'and')}</span>
          <select
            aria-label={t('Chọn cặp oxi hóa khử thứ hai', 'Select second redox couple')}
            value={coupleBId}
            onChange={(ev) => setCoupleBId(ev.target.value)}
            className="accent-focus h-8 rounded-lg border border-slate-900/10 bg-white/80 px-2 font-mono text-xs font-semibold text-slate-900 dark:border-white/15 dark:bg-slate-900/80 dark:text-white"
          >
            {ELECTROCHEMICAL_SERIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.ox}/{c.red} ({formatE0(c.e0, isEn)})
              </option>
            ))}
          </select>
        </div>
        <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-200">
          {coupleA.id === coupleB.id ? (
            t(
              'Chọn 2 cặp khác nhau để áp dụng quy tắc α (tự diễn biến khi ΔE° > 0).',
              'Select two distinct couples to apply the alpha rule (spontaneous when ΔE° > 0).',
            )
          ) : (
            <>
              {t('Theo quy tắc α:', 'Alpha rule:')}{' '}
              <span className="font-mono font-bold text-slate-950 dark:text-white">
                {strongerCouple.ox} + {weakerCouple.red} → {strongerCouple.red} + {weakerCouple.ox}
              </span>{' '}
              · {t('Suất điện động chuẩn', 'Cell EMF')}{' '}
              <span className="accent-text font-mono font-bold tabular-nums">
                ΔE° = {isEn ? deltaE.toFixed(2) : deltaE.toFixed(2).replace('.', ',')} V
              </span>
            </>
          )}
        </p>
      </div>

      <div className="relative mt-3">
        <label htmlFor="redox-search" className="sr-only">
          {t('Tìm cặp oxi hóa khử', 'Search redox couple')}
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          id="redox-search"
          type="text"
          value={redoxQuery}
          onChange={(ev) => setRedoxQuery(ev.target.value)}
          placeholder={t('Tìm: Fe, Cu, Cl2, MnO4, SHE...', 'Search: Fe, Cu, Cl2, MnO4, SHE...')}
          className="glass-tonal accent-focus h-9 w-full rounded-xl pr-3 pl-9 text-xs"
        />
      </div>

      {/* Scrollable E° table with dynamic bottom fade & scroll cue */}
      <div className="relative mt-3 overflow-hidden rounded-2xl border border-slate-900/8 dark:border-white/8">
        <div
          ref={scrollRef}
          onScroll={updateScrollHint}
          className="soft-scroll max-h-[348px] overflow-auto px-2 pb-2"
        >
          <table className="w-full min-w-[440px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-white/95 backdrop-blur-md dark:bg-slate-900/95">
              <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="py-2.5 pr-3 pl-1">{t('Cặp Oxh / Kh', 'Ox / Red Couple')}</th>
                <th className="px-2 py-2.5">{t('Bán phản ứng khử', 'Reduction half-reaction')}</th>
                <th className="px-2 py-2.5 text-right">E° (V)</th>
                <th className="py-2.5 pr-1 pl-2 text-right">{t('Ghi chú', 'Note')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/6 dark:divide-white/6">
              {filteredCouples.map((c) => {
                const isPicked = c.id === coupleAId || c.id === coupleBId;
                const noteText = isEn
                  ? (REDOX_NOTES_EN[c.id] ??
                    (c.e0 < 0
                      ? 'Stronger reducer than H₂'
                      : c.e0 > 0
                        ? 'Stronger oxidizer than H⁺'
                        : 'Reference'))
                  : (c.note ??
                    (c.e0 < 0
                      ? 'Khử mạnh hơn H₂'
                      : c.e0 > 0
                        ? 'Oxh mạnh hơn H⁺'
                        : 'Mốc'));
                return (
                  <tr
                    key={c.id}
                    className={
                      isPicked ? 'accent-soft-bg' : 'hover:bg-slate-900/3 dark:hover:bg-white/4'
                    }
                  >
                    <td className="py-2.5 pr-3 pl-1 font-mono font-bold text-slate-950 whitespace-nowrap dark:text-white">
                      {c.elementZ ? (
                        <button
                          type="button"
                          onClick={() => onOpenElement(c.elementZ!)}
                          className="cursor-pointer hover:underline"
                        >
                          {c.ox}/{c.red}
                        </button>
                      ) : (
                        `${c.ox}/${c.red}`
                      )}
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11.5px] text-slate-600 dark:text-slate-300">
                      {c.halfEquation}
                    </td>
                    <td
                      className={`px-2 py-2.5 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        c.e0 < 0
                          ? 'text-sky-700 dark:text-sky-300'
                          : c.e0 > 0
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {formatE0(c.e0, isEn)}
                    </td>
                    <td className="py-2.5 pr-1 pl-2 text-right text-[11px] text-slate-500 dark:text-slate-400">
                      {noteText}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredCouples.length === 0 && (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              {t('Không tìm thấy cặp oxi hóa – khử phù hợp.', 'No matching redox couple found.')}
            </p>
          )}
        </div>

        {/* Dynamic bottom scroll fade affordance */}
        {hasMoreBelow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 left-0 flex h-12 items-end justify-center bg-gradient-to-t from-white/95 via-white/70 to-transparent pb-1.5 dark:from-slate-900/95 dark:via-slate-900/70"
          >
            <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
              <ChevronDown className="h-3 w-3 animate-bounce" />
              {t('Cuộn xem thêm cặp', 'Scroll for more')}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
