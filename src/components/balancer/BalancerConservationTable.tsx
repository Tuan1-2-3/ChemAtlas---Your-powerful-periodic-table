import { Check } from 'lucide-react';
import { ELEMENT_BY_Z } from '../../data/elements';
import { useI18n } from '../../i18n/I18nContext';
import { useIsTouchDevice } from '../../hooks/useIsTouchDevice';
import type { BalanceResult, ConservationTerm } from '../../utils/balancer';

function formatChargeValue(val: number): string {
  if (val > 0) return `+${val}`;
  return String(val);
}

function formatTermBreakdown(terms: ConservationTerm[]): string {
  if (terms.length === 0) return '0';
  return terms
    .map((t) =>
      t.coefficient === 1 && t.perMolecule === 1
        ? '1'
        : t.coefficient === 1
          ? `${t.perMolecule}`
          : t.perMolecule === 1
            ? `${t.coefficient}`
            : `${t.coefficient}×${t.perMolecule}`,
    )
    .join(' + ');
}

interface BalancerConservationTableProps {
  result: BalanceResult;
  onOpenElement: (z: number) => void;
}

export function BalancerConservationTable({
  result,
  onOpenElement,
}: BalancerConservationTableProps) {
  const { isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();

  return (
    <section className="glass-panel rounded-3xl p-5 lg:col-span-7">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 sm:text-lg dark:text-white">
          {t('Bảng bảo toàn nguyên tố', 'Atom Conservation Table')}{' '}
          {result.ok && result.isIonic ? t('& điện tích', '& Charge') : ''}
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {isTouch
            ? t('Chạm ký hiệu để mở mô hình Bohr', 'Tap symbol to open Bohr model')
            : t('Bấm ký hiệu để mở mô hình Bohr', 'Click symbol to open Bohr model')}
        </span>
      </div>

      {result.ok ? (
        <div className="soft-scroll mt-3.5 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                <th className="py-2 pr-3">{t('Nguyên tố', 'Element')}</th>
                <th className="px-2 py-2">{t('Vế trái (Hệ số × Chỉ số)', 'Left side (Coeff × Sub)')}</th>
                <th className="px-2 py-2 text-center">{t('Tổng T', 'Total L')}</th>
                <th className="px-2 py-2">{t('Vế phải (Hệ số × Chỉ số)', 'Right side (Coeff × Sub)')}</th>
                <th className="px-2 py-2 text-center">{t('Tổng P', 'Total R')}</th>
                <th className="py-2 pl-2 text-right">{t('Trạng thái', 'Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/7 dark:divide-white/7">
              {result.elements.map((row) => {
                const elData = row.z > 0 ? ELEMENT_BY_Z.get(row.z) : undefined;
                return (
                  <tr key={row.symbol} className="align-middle">
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => row.z > 0 && onOpenElement(row.z)}
                        className="group inline-flex cursor-pointer items-center gap-2 text-left"
                      >
                        <span className="accent-soft flex h-7 w-8 items-center justify-center rounded-lg border font-mono text-xs font-extrabold transition-transform group-hover:scale-105">
                          {row.symbol}
                        </span>
                        <span className="font-medium text-slate-700 group-hover:underline dark:text-slate-200">
                          {isEn ? (elData?.iupac ?? row.symbol) : row.vnName}
                        </span>
                      </button>
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                      {formatTermBreakdown(row.leftTerms)}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-sm font-bold text-slate-950 tabular-nums dark:text-white">
                      {row.leftTotal}
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-300">
                      {formatTermBreakdown(row.rightTerms)}
                    </td>
                    <td className="px-2 py-2.5 text-center font-mono text-sm font-bold text-slate-950 tabular-nums dark:text-white">
                      {row.rightTotal}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-semibold text-emerald-700 whitespace-nowrap dark:text-emerald-300">
                      <span className="inline-flex items-center gap-1">
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        {t('Bằng nhau', 'Balanced')}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {result.charge && (
                <tr className="accent-soft-bg align-middle">
                  <td className="py-2.5 pr-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2 font-bold text-slate-950 dark:text-white">
                      <span className="accent-soft flex h-7 w-8 items-center justify-center rounded-lg border font-mono text-xs font-extrabold">
                        q±
                      </span>
                      {t('Điện tích', 'Charge')}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 font-mono text-[11px] text-slate-700 tabular-nums dark:text-slate-200">
                    {result.charge.leftTerms.length === 0
                      ? '0'
                      : result.charge.leftTerms
                          .map((term) => `${term.coefficient}×(${formatChargeValue(term.charge)})`)
                          .join(' + ')}
                  </td>
                  <td className="px-2 py-2.5 text-center font-mono text-sm font-bold tabular-nums">
                    {formatChargeValue(result.charge.leftTotal)}
                  </td>
                  <td className="px-2 py-2.5 font-mono text-[11px] text-slate-700 tabular-nums dark:text-slate-200">
                    {result.charge.rightTerms.length === 0
                      ? '0'
                      : result.charge.rightTerms
                          .map((term) => `${term.coefficient}×(${formatChargeValue(term.charge)})`)
                          .join(' + ')}
                  </td>
                  <td className="px-2 py-2.5 text-center font-mono text-sm font-bold tabular-nums">
                    {formatChargeValue(result.charge.rightTotal)}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-semibold text-emerald-700 whitespace-nowrap dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                      {t('Bảo toàn', 'Conserved')}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
          {t(
            'Nhập một phương trình hợp lệ để xem chi tiết bảo toàn nguyên tố và điện tích ở hai vế.',
            'Enter a valid equation to inspect atom and charge conservation across both sides.',
          )}
        </p>
      )}
    </section>
  );
}
