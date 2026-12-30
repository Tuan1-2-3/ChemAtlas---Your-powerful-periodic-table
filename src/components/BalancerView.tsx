import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useIsTouchDevice } from '../hooks/useIsTouchDevice';
import {
  autoSubscriptInput,
  type BalancedSpecies,
  balanceEquation,
} from '../utils/balancer';
import { classifyReaction } from '../utils/calculations';
import { BalancerConservationTable } from './balancer/BalancerConservationTable';
import { BalancerPresetsPanel } from './balancer/BalancerPresetsPanel';
import { BalancerStepsCard } from './balancer/BalancerStepsCard';
import { InteractiveFormula } from './shared/InteractiveFormula';
import { StoichiometryPanel } from './StoichiometryPanel';

interface BalancerViewProps {
  history: string[];
  onPushHistory: (equation: string) => void;
  onClearHistory: () => void;
  onOpenElement: (z: number) => void;
  toolbarTrailing?: React.ReactNode;
  initialEquationRequest?: { equation: string; nonce: number } | null;
}

const QUICK_SYMBOLS: ReadonlyArray<{ label: string; insert: string; titleVi: string; titleEn: string }> = [
  { label: '→', insert: ' -> ', titleVi: 'Mũi tên phản ứng một chiều', titleEn: 'One-way reaction arrow' },
  { label: '⇌', insert: ' ⇌ ', titleVi: 'Mũi tên phản ứng thuận nghịch', titleEn: 'Reversible reaction arrow' },
  { label: '+', insert: ' + ', titleVi: 'Dấu cộng giữa các chất', titleEn: 'Plus sign between species' },
  { label: '(', insert: '(', titleVi: 'Mở ngoặc tròn', titleEn: 'Open parenthesis' },
  { label: ')', insert: ')', titleVi: 'Đóng ngoặc tròn', titleEn: 'Close parenthesis' },
  { label: '^', insert: '^', titleVi: 'Nhập điện tích ion, ví dụ Fe^2+, SO4^2-', titleEn: 'Ion charge, e.g. Fe^2+, SO4^2-' },
  { label: '−', insert: '-', titleVi: 'Dấu điện tích âm', titleEn: 'Negative charge sign' },
  { label: '·', insert: '·', titleVi: 'Dấu ngậm nước, ví dụ CuSO4·5H2O', titleEn: 'Hydrate dot, e.g. CuSO4·5H2O' },
  { label: '(r)', insert: '(r)', titleVi: 'Trạng thái rắn (s)', titleEn: 'Solid state' },
  { label: '(l)', insert: '(l)', titleVi: 'Trạng thái lỏng (l)', titleEn: 'Liquid state' },
  { label: '(k)', insert: '(k)', titleVi: 'Trạng thái khí (g)', titleEn: 'Gas state' },
  { label: '(dd)', insert: '(dd)', titleVi: 'Dung dịch (aq)', titleEn: 'Aqueous solution (aq)' },
];

const REACTION_TAG_EN: Record<string, string> = {
  'Oxi hóa – khử': 'Redox',
  'Trao đổi ion': 'Ionic exchange',
  'Trao đổi': 'Double displacement',
  'Trung hòa (Trao đổi)': 'Neutralization',
  'Thế': 'Single displacement',
  Ion: 'Ionic',
  'Bán phản ứng ion – electron': 'Half-reaction (ion–electron)',
  'Phản ứng hóa học': 'Chemical reaction',
  'Hóa hợp': 'Synthesis',
  'Phân hủy': 'Decomposition',
  'Thuận nghịch': 'Reversible',
  'Thế / Trao đổi': 'Single/Double displacement',
  'Trung hòa': 'Neutralization',
  'Đốt cháy': 'Combustion',
};

function translateReactionTag(tag: string, isEn: boolean): string {
  return isEn ? (REACTION_TAG_EN[tag] ?? tag) : tag;
}

function BalancedSide({
  species,
  onOpenElement,
  isEn,
}: {
  species: BalancedSpecies[];
  onOpenElement: (z: number) => void;
  isEn: boolean;
}) {
  return (
    <>
      {species.map((sp, idx) => (
        <span key={`${sp.side}-${idx}`} className="inline-flex items-baseline">
          {idx > 0 && (
            <span className="mx-2 font-normal text-slate-400 dark:text-slate-500">+</span>
          )}
          {sp.coefficient > 1 && (
            <span className="accent-text mr-[3px] font-mono text-[1.08em] font-extrabold tabular-nums">
              {sp.coefficient}
            </span>
          )}
          <span className="text-slate-950 dark:text-white">
            <InteractiveFormula tokens={sp.tokens} onOpenElement={onOpenElement} isEn={isEn} />
          </span>
        </span>
      ))}
    </>
  );
}

export function BalancerView({
  history,
  onPushHistory,
  onClearHistory,
  onOpenElement,
  toolbarTrailing,
  initialEquationRequest,
}: BalancerViewProps) {
  const { lang, isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();
  const [input, setInput] = useState<string>(() =>
    autoSubscriptInput('Cu + HNO3 → Cu(NO3)2 + NO + H2O'),
  );
  const [submitted, setSubmitted] = useState<string>('Cu + HNO3 -> Cu(NO3)2 + NO + H2O');
  const [stepsOpen, setStepsOpen] = useState<boolean>(true);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const isComposingRef = useRef<boolean>(false);
  const lastNonceRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const result = useMemo(() => balanceEquation(submitted, lang), [submitted, lang]);
  const reactionTags = useMemo(() => (result.ok ? classifyReaction(result) : []), [result]);

  const applyFormattedInput = (raw: string, caret: number | null) => {
    const next = autoSubscriptInput(raw);
    setInput(next);
    if (caret !== null && inputRef.current) {
      const el = inputRef.current;
      requestAnimationFrame(() => {
        el.setSelectionRange(caret, caret);
      });
    }
  };

  const scrollToResult = () => {
    requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  };

  const runBalance = (eq: string, shouldScroll = false) => {
    const trimmed = eq.trim();
    const formatted = autoSubscriptInput(
      eq.replace(/<->|<=>|⇄/g, '⇌').replace(/->|=>/g, '→'),
    );
    setInput(formatted);
    setSubmitted(trimmed);
    setCopyState('idle');
    if (trimmed) {
      const check = balanceEquation(trimmed, lang);
      if (check.ok) {
        onPushHistory(trimmed);
      }
    }
    if (shouldScroll) {
      scrollToResult();
    }
  };

  useEffect(() => {
    if (!initialEquationRequest) return;
    if (lastNonceRef.current === initialEquationRequest.nonce) return;
    lastNonceRef.current = initialEquationRequest.nonce;
    runBalance(initialEquationRequest.equation, true);
  }, [initialEquationRequest]);

  const insertSymbol = (snippet: string) => {
    const el = inputRef.current;
    if (!el) {
      setInput((prev) => prev + snippet);
      return;
    }
    const start = el.selectionStart ?? input.length;
    const end = el.selectionEnd ?? input.length;
    const rawNext = input.slice(0, start) + snippet + input.slice(end);
    const next = autoSubscriptInput(rawNext);
    setInput(next);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const handleCopy = async () => {
    if (!result.ok) return;
    const text = result.unicodeEquation;
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    setCopyState(ok ? 'copied' : 'error');
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState('idle'), 2200);
  };

  return (
    <div className="space-y-4">
      <section className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
              {t('Cân Bằng Phương Trình Hóa Học', 'Chemical Equation Balancer')}
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              {t(
                'Hỗ trợ ngoặc lồng, phức chất, muối ngậm nước (',
                'Supports nested brackets, complexes, hydrates (',
              )}
              <span className="font-mono">·</span>
              {t(') và phương trình ion (', ') and ionic equations (')}
              <span className="font-mono">Fe^2+</span>, <span className="font-mono">Cr2O7^2-</span>).{' '}
              {isTouch
                ? t('Chạm ký hiệu để xem thẻ nguyên tố.', 'Tap any symbol to open its element card.')
                : t('Bấm ký hiệu để xem thẻ nguyên tố.', 'Click any symbol to open its element card.')}
            </p>
          </div>
          {toolbarTrailing && <div className="shrink-0">{toolbarTrailing}</div>}
        </div>

        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            runBalance(input);
          }}
          className="mt-4 flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <label htmlFor="equation-input" className="sr-only">
              {t('Nhập phương trình hóa học', 'Enter chemical equation')}
            </label>
            <input
              ref={inputRef}
              id="equation-input"
              type="text"
              value={input}
              onCompositionStart={() => {
                isComposingRef.current = true;
              }}
              onCompositionEnd={(ev) => {
                isComposingRef.current = false;
                applyFormattedInput(ev.currentTarget.value, ev.currentTarget.selectionStart);
              }}
              onChange={(ev) => {
                const el = ev.currentTarget;
                if (isComposingRef.current) {
                  setInput(el.value);
                  return;
                }
                applyFormattedInput(el.value, el.selectionStart);
              }}
              placeholder={t(
                'Ví dụ: Fe^2+ + MnO₄^- + H^+ → Fe^3+ + Mn^2+ + H₂O',
                'Example: Fe^2+ + MnO₄^- + H^+ → Fe^3+ + Mn^2+ + H₂O',
              )}
              spellCheck={false}
              autoComplete="off"
              className="glass-tonal accent-focus h-12 w-full rounded-2xl px-4 pr-11 font-mono text-sm font-medium text-slate-950 placeholder:text-slate-400 sm:text-[15px] dark:text-white dark:placeholder:text-slate-500"
            />
            {input && (
              <button
                type="button"
                onClick={() => {
                  setInput('');
                  inputRef.current?.focus();
                }}
                aria-label={t('Xóa nội dung ô nhập', 'Clear equation input')}
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700/70 dark:hover:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="accent-btn inline-flex h-12 cursor-pointer items-center justify-center rounded-2xl px-6 text-sm font-bold shadow-sm whitespace-nowrap shrink-0"
          >
            {t('Cân bằng', 'Balance')}
          </button>
        </form>

        <div className="mt-2.5 flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {t('Chèn nhanh:', 'Quick insert:')}
          </span>
          {QUICK_SYMBOLS.map((sym) => {
            const localized =
              isEn && sym.label === '(r)'
                ? '(s)'
                : isEn && sym.label === '(k)'
                  ? '(g)'
                  : isEn && sym.label === '(dd)'
                    ? '(aq)'
                    : sym.label;
            const localizedInsert =
              isEn && sym.insert === '(r)'
                ? '(s)'
                : isEn && sym.insert === '(k)'
                  ? '(g)'
                  : isEn && sym.insert === '(dd)'
                    ? '(aq)'
                    : sym.insert;
            return (
              <button
                key={sym.label}
                type="button"
                title={isEn ? sym.titleEn : sym.titleVi}
                onClick={() => insertSymbol(localizedInsert)}
                className="glass-tonal h-7 min-w-[28px] cursor-pointer rounded-lg px-1.5 font-mono text-xs font-bold text-slate-700 transition-colors hover:bg-white/85 dark:text-slate-200 dark:hover:bg-slate-700/75"
              >
                {localized}
              </button>
            );
          })}
        </div>

        <div ref={resultRef} className="scroll-mt-28">
          {result.ok ? (
            <div className="glass-tonal mt-5 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300">
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                  <span>{t('Đã cân bằng hoàn chỉnh', 'Balanced equation')}</span>
                  <span className="font-normal text-slate-500 dark:text-slate-400">
                    · {result.elements.length} {t('nguyên tố', 'elements')}
                    {result.isIonic ? t(' · Có bảo toàn điện tích', ' · Charge conserved') : ''}
                    {reactionTags.length > 0
                      ? ` · ${reactionTags.map((tg) => translateReactionTag(tg, isEn)).join(' · ')}`
                      : ''}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopy}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                    copyState === 'error'
                      ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-400/40 dark:bg-rose-500/20 dark:text-rose-200'
                      : 'border-slate-900/10 bg-white/75 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-slate-800/75 dark:text-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {copyState === 'copied' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      {t('Đã sao chép', 'Copied')}
                    </>
                  ) : copyState === 'error' ? (
                    <>
                      <AlertCircle className="h-3.5 w-3.5" />
                      {t('Không thể sao chép', 'Copy failed')}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {t('Sao chép', 'Copy')}
                    </>
                  )}
                </button>
              </div>

              <div
                data-testid="balanced-equation"
                className="mt-3 flex flex-wrap items-baseline gap-y-2 text-xl font-semibold leading-snug tracking-tight sm:text-2xl"
              >
                <BalancedSide species={result.reactants} onOpenElement={onOpenElement} isEn={isEn} />
                <span className="mx-3 font-mono text-xl font-bold text-slate-400 dark:text-slate-500">
                  {result.isReversible ? '⇌' : '→'}
                </span>
                <BalancedSide species={result.products} onOpenElement={onOpenElement} isEn={isEn} />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-900/8 pt-2.5 text-xs text-slate-600 tabular-nums dark:border-white/8 dark:text-slate-300">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  {t('Tỉ lệ hệ số:', 'Coefficient ratio:')}
                </span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {[...result.reactants, ...result.products]
                    .map((sp) => sp.coefficient)
                    .join(' : ')}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isEn
                    ? `${result.reactants.length} reactants → ${result.products.length} products`
                    : `Tổng ${result.reactants.length} chất tham gia → ${result.products.length} sản phẩm`}
                </span>
              </div>

              <StoichiometryPanel balance={result} onOpenElement={onOpenElement} />
            </div>
          ) : (
            <div
              role="alert"
              className="mt-5 flex items-start gap-3 rounded-2xl border border-rose-300/80 bg-rose-50/85 p-4 text-sm text-rose-950 dark:border-rose-400/35 dark:bg-rose-500/14 dark:text-rose-100"
            >
              <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-300" />
              <div>
                <p className="font-semibold">{result.error}</p>
                {result.hint && (
                  <p className="mt-1 text-xs text-rose-800/90 dark:text-rose-200/90">
                    {result.hint}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <BalancerConservationTable result={result} onOpenElement={onOpenElement} />

        <div className="space-y-4 lg:col-span-5">
          {result.ok && (
            <BalancerStepsCard
              steps={result.steps}
              open={stepsOpen}
              onToggle={() => setStepsOpen((prev) => !prev)}
            />
          )}

          <BalancerPresetsPanel
            history={history}
            onSelectEquation={(eq) => runBalance(eq, true)}
            onClearHistory={onClearHistory}
          />
        </div>
      </div>
    </div>
  );
}
