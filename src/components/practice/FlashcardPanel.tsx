import { ArrowLeft, ArrowRight, Check, ExternalLink, RotateCw } from 'lucide-react';
import { getCategoryLabel } from '../../i18n/appendixEn';
import { useI18n } from '../../i18n/I18nContext';
import { useIsTouchDevice } from '../../hooks/useIsTouchDevice';
import type { ChemicalElement } from '../../types/chemistry';
import type { QuizScope } from '../../utils/practice';
import { type FlashcardState, SCOPE_OPTIONS } from './types';

interface FlashcardPanelProps {
  cardScope: QuizScope;
  onChangeCardScope: (scope: QuizScope) => void;
  cardFilter: 'all' | 'review';
  onChangeCardFilter: (filter: 'all' | 'review') => void;
  reverseCard: boolean;
  onToggleReverseCard: () => void;
  mistakeCount: number;
  cardState: FlashcardState;
  deckLength: number;
  safeCardIdx: number;
  activeCard: ChemicalElement | null;
  flipped: boolean;
  onToggleFlip: () => void;
  onMoveCard: (delta: number) => void;
  onMarkCard: (status: 'mastered' | 'review') => void;
  onOpenElement: (z: number) => void;
}

export function FlashcardPanel({
  cardScope,
  onChangeCardScope,
  cardFilter,
  onChangeCardFilter,
  reverseCard,
  onToggleReverseCard,
  mistakeCount,
  cardState,
  deckLength,
  safeCardIdx,
  activeCard,
  flipped,
  onToggleFlip,
  onMoveCard,
  onMarkCard,
  onOpenElement,
}: FlashcardPanelProps) {
  const { lang, isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();

  return (
    <section className="glass-panel rounded-3xl p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {SCOPE_OPTIONS.filter((s) => s.id !== 'mistakes' || mistakeCount > 0).map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={cardScope === s.id}
              onClick={() => onChangeCardScope(s.id)}
              className={`h-8 cursor-pointer rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                cardScope === s.id
                  ? 'accent-btn shadow-xs'
                  : 'glass-tonal text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white'
              }`}
            >
              {isEn ? s.labelEn : s.labelVi}
              {s.id === 'mistakes' && mistakeCount > 0 && ` (${mistakeCount})`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass-tonal inline-flex rounded-xl p-0.5">
            <button
              type="button"
              aria-pressed={cardFilter === 'all'}
              onClick={() => onChangeCardFilter('all')}
              className={`h-7 cursor-pointer rounded-[9px] px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                cardFilter === 'all'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('Tất cả', 'All')}
            </button>
            <button
              type="button"
              aria-pressed={cardFilter === 'review'}
              onClick={() => onChangeCardFilter('review')}
              className={`h-7 cursor-pointer rounded-[9px] px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                cardFilter === 'review'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {t('Cần ôn', 'Review')} ({cardState.reviewZs.length})
            </button>
          </div>
          <button
            type="button"
            aria-pressed={reverseCard}
            onClick={onToggleReverseCard}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              reverseCard
                ? 'accent-soft border'
                : 'glass-tonal border-transparent text-slate-700 dark:text-slate-200'
            }`}
          >
            <RotateCw className="h-3.5 w-3.5" />
            {t('Đảo mặt (Tên → Ký hiệu)', 'Flip side (Name → Symbol)')}
          </button>
        </div>
      </div>

      {!activeCard ? (
        <div className="py-12 text-center text-xs text-slate-600 dark:text-slate-300">
          {t(
            'Không còn thẻ nào trong mục "Cần ôn lại". Hãy chuyển về "Tất cả" để tiếp tục học!',
            'No cards left in "Review". Switch back to "All" to keep studying!',
          )}
        </div>
      ) : (
        <div className="mx-auto mt-5 max-w-xl">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              {t('Thẻ', 'Card')}{' '}
              <strong className="font-mono text-slate-900 dark:text-white">
                {safeCardIdx + 1}
              </strong>{' '}
              / {deckLength}
            </span>
            {!isTouch && (
              <span>
                {t('Phím tắt:', 'Keys:')}{' '}
                <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold">
                  Space
                </kbd>{' '}
                {t('lật', 'flip')} ·{' '}
                <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold">
                  ←
                </kbd>{' '}
                <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[10.5px] font-bold">
                  →
                </kbd>{' '}
                {t('chuyển thẻ', 'navigate')}
              </span>
            )}
          </div>

          <div
            className="flashcard-scene h-[270px] w-full cursor-pointer sm:h-[290px]"
            onClick={onToggleFlip}
            role="button"
            tabIndex={0}
            aria-label={
              flipped
                ? t('Lật về mặt trước của flashcard', 'Flip flashcard back to front')
                : t('Lật xem mặt sau của flashcard', 'Flip flashcard to see answer')
            }
            onKeyDown={(ev) => {
              if (ev.key === 'Enter') onToggleFlip();
            }}
          >
            <div className={`flashcard-inner ${flipped ? 'is-flipped' : ''}`}>
              {/* Front */}
              <div className="flashcard-face glass-tonal flex flex-col items-center justify-center rounded-3xl p-6 text-center">
                <div className="font-mono text-xs font-bold text-slate-500 tabular-nums dark:text-slate-400">
                  {isEn
                    ? `Z = ${activeCard.z} · Period ${activeCard.period} · Group ${activeCard.groupLabel}`
                    : `Z = ${activeCard.z} · Chu kì ${activeCard.period} · Nhóm ${activeCard.groupLabel}`}
                </div>
                {reverseCard ? (
                  <>
                    <div className="accent-text mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {activeCard.iupac}
                    </div>
                    {!isEn && (
                      <div className="mt-1.5 text-sm font-medium text-slate-600 dark:text-slate-300">
                        {activeCard.vnName}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="accent-text mt-2 font-mono text-6xl font-extrabold tracking-tight sm:text-7xl">
                    {activeCard.symbol}
                  </div>
                )}
                <div className="mt-5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {isTouch
                    ? t('Chạm vào thẻ để lật xem đáp án', 'Tap the card to reveal the answer')
                    : t(
                        'Bấm vào thẻ hoặc nhấn Space để lật xem đáp án',
                        'Click the card or press Space to reveal the answer',
                      )}
                </div>
              </div>

              {/* Back */}
              <div className="flashcard-face flashcard-back glass-strong flex flex-col justify-between rounded-3xl p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs font-bold text-slate-500 tabular-nums dark:text-slate-400">
                      Z = {activeCard.z} · Aᵣ = {activeCard.mass}
                    </div>
                    <div className="mt-0.5 text-2xl font-extrabold text-slate-950 dark:text-white">
                      {activeCard.symbol} — {activeCard.iupac}
                    </div>
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                      {isEn
                        ? getCategoryLabel(activeCard.category, lang)
                        : `${activeCard.vnName} · ${getCategoryLabel(activeCard.category, lang)}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onOpenElement(activeCard.z);
                    }}
                    className="accent-text inline-flex shrink-0 cursor-pointer items-center gap-1 text-[11px] font-bold hover:underline"
                  >
                    {t('Thẻ chi tiết', 'Details')}
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>

                <div className="space-y-2 border-t border-slate-900/8 pt-3 text-xs dark:border-white/10">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('Cấu hình e⁻', 'e⁻ config')}
                    </span>
                    <span className="accent-text font-mono font-bold">
                      {activeCard.eConfig}
                      {activeCard.isConfigException ? ' ‡' : ''}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('Lớp electron', 'Shells')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {activeCard.shells.join(' / ')}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('Hóa trị / Số oxi hóa', 'Valence / Oxidation')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {activeCard.valence} ·{' '}
                      {isEn
                        ? activeCard.oxidation.replace(/\(dự đoán\b/gi, '(predicted')
                        : activeCard.oxidation}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">
                      {t('Độ âm điện (χ)', 'Electronegativity (χ)')}
                    </span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                      {activeCard.en || '—'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onMoveCard(-1)}
              className="glass-tonal inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 hover:bg-white/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('Trước', 'Prev')}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onMarkCard('review')}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-50/85 px-3.5 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100 dark:border-amber-400/35 dark:bg-amber-500/18 dark:text-amber-100 dark:hover:bg-amber-500/28"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {t('Cần ôn lại', 'Review')}
              </button>
              <button
                type="button"
                onClick={() => onMarkCard('mastered')}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-50/90 px-3.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 dark:border-emerald-400/35 dark:bg-emerald-500/18 dark:text-emerald-100 dark:hover:bg-emerald-500/28"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                {t('Đã thuộc', 'Mastered')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onMoveCard(1)}
              className="glass-tonal inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 hover:bg-white/80 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {t('Sau', 'Next')}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
