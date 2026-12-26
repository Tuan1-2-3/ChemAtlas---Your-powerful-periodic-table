import { ChevronDown } from 'lucide-react';
import { useI18n } from '../../i18n/I18nContext';
import type { BalanceStep } from '../../utils/balancer';

interface BalancerStepsCardProps {
  steps: BalanceStep[];
  open: boolean;
  onToggle: () => void;
}

export function BalancerStepsCard({ steps, open, onToggle }: BalancerStepsCardProps) {
  const { t } = useI18n();

  return (
    <section className="glass-panel rounded-3xl p-5">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
      >
        <h2 className="text-base font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('Các bước giải hệ số', 'Step-by-step Solution')}
        </h2>
        <ChevronDown
          className={`h-4 w-4 text-slate-500 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="mt-3.5 divide-y divide-slate-900/8 dark:divide-white/8">
          {steps.map((step) => (
            <div key={step.title} className="py-3 first:pt-0 last:pb-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white">{step.title}</div>
              <p className="mt-0.5 text-[11.5px] text-slate-600 dark:text-slate-300">
                {step.detail}
              </p>
              <div className="glass-tonal mt-2 space-y-1 rounded-xl px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-800 tabular-nums dark:text-slate-100">
                {step.lines.map((line, idx) => (
                  <div key={idx} className="break-words">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
