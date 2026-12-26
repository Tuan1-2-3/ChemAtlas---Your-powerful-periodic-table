import {
  ArrowLeft,
  Check,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { useMemo } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import {
  buildReviewEntries,
  countSessionMistakes,
  filterReviewEntries,
  type ReviewFilter,
} from '../../utils/practiceReview';
import { DIFF_LABEL_MAP, type UnifiedQuestion } from './types';

interface QuizReviewPanelProps {
  questions: UnifiedQuestion[];
  userAnswers: (number | null)[];
  filter: ReviewFilter;
  onChangeFilter: (filter: ReviewFilter) => void;
  onBackToResults: () => void;
  onRetryMissed: () => void;
  onNewQuiz: () => void;
  onOpenElement: (z: number) => void;
}

export function QuizReviewPanel({
  questions,
  userAnswers,
  filter,
  onChangeFilter,
  onBackToResults,
  onRetryMissed,
  onNewQuiz,
  onOpenElement,
}: QuizReviewPanelProps) {
  const { isEn, t } = useI18n();

  const entries = useMemo(
    () => buildReviewEntries(questions, userAnswers),
    [questions, userAnswers],
  );
  const missedCount = useMemo(
    () => countSessionMistakes(questions, userAnswers),
    [questions, userAnswers],
  );
  const rightCount = questions.length - missedCount;
  const pct = questions.length > 0 ? Math.round((rightCount / questions.length) * 100) : 0;
  const visibleEntries = useMemo(
    () => filterReviewEntries(entries, filter),
    [entries, filter],
  );

  return (
    <div>
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBackToResults}
          className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-slate-700 transition-colors hover:text-slate-950 whitespace-nowrap shrink-0 dark:text-slate-200 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          {t('Quay lại kết quả', 'Back to results')}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={t('Lọc câu hỏi xem lại', 'Filter reviewed questions')}
            className="glass-tonal inline-flex rounded-xl p-0.5"
          >
            <button
              role="tab"
              type="button"
              aria-selected={filter === 'all'}
              onClick={() => onChangeFilter('all')}
              className={`h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                filter === 'all'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {isEn ? `All (${questions.length})` : `Tất cả (${questions.length})`}
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={filter === 'incorrect'}
              onClick={() => onChangeFilter('incorrect')}
              className={`h-8 cursor-pointer rounded-[10px] px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                filter === 'incorrect'
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {isEn ? `Incorrect (${missedCount})` : `Chỉ câu sai (${missedCount})`}
            </button>
          </div>

          {missedCount > 0 && (
            <button
              type="button"
              onClick={onRetryMissed}
              className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap shrink-0 tabular-nums"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              {isEn ? `Retry ${missedCount} missed` : `Làm lại ${missedCount} câu sai`}
            </button>
          )}
        </div>
      </div>

      {/* Summary line */}
      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
        <span className="font-bold text-slate-950 dark:text-white">
          {t('Xem lại bài làm', 'Answer review')}
        </span>
        <span aria-hidden="true">·</span>
        <span>
          <strong className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
            {rightCount}/{questions.length}
          </strong>{' '}
          {isEn ? `correct (${pct}%)` : `câu đúng (${pct}%)`}
        </span>
        <span aria-hidden="true">·</span>
        <span className={missedCount > 0 ? 'font-semibold text-rose-700 dark:text-rose-300' : ''}>
          {isEn ? `${missedCount} missed` : `${missedCount} câu sai`}
        </span>
      </div>

      {/* Question list */}
      {visibleEntries.length === 0 ? (
        <div className="glass-tonal mt-4 rounded-2xl py-10 px-4 text-center">
          <div className="mx-auto inline-flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
            <Check className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <p className="mt-2.5 text-sm font-bold text-slate-950 dark:text-white">
            {t('Không có câu sai nào trong lượt này!', 'No missed questions in this session!')}
          </p>
          <button
            type="button"
            onClick={() => onChangeFilter('all')}
            className="accent-text mt-2 inline-flex cursor-pointer items-center text-xs font-bold hover:underline"
          >
            {t('Xem tất cả câu hỏi', 'Show all questions')}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-3.5">
          {visibleEntries.map((entry) => {
            const { question: q, selectedIndex, isCorrect, index } = entry;
            return (
              <article
                key={`${q.id}-${index}`}
                className="glass-tonal rounded-2xl p-4 sm:p-5"
              >
                {/* Unboxed metadata & explicit icon+text status */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                      {isEn ? `Q${index + 1}` : `Câu ${index + 1}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topicLabel}</span>
                    {q.difficulty && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isEn
                            ? DIFF_LABEL_MAP[q.difficulty].en
                            : DIFF_LABEL_MAP[q.difficulty].vi}
                        </span>
                      </>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 font-bold ${
                      isCorrect
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
                        {t('Đúng', 'Correct')}
                      </>
                    ) : (
                      <>
                        <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2.6} />
                        {t('Chưa đúng', 'Incorrect')}
                      </>
                    )}
                  </span>
                </div>

                {/* Prompt */}
                <h3 className="mt-2.5 text-sm leading-relaxed font-bold text-slate-950 sm:text-base dark:text-white">
                  {q.prompt}
                </h3>

                {(q.highlight || q.sublabel) && (
                  <div className="mt-2 rounded-xl bg-white/55 px-3 py-2 text-center dark:bg-slate-900/45">
                    {q.highlight && (
                      <div className="accent-text font-mono text-lg font-extrabold tracking-tight sm:text-xl">
                        {q.highlight}
                      </div>
                    )}
                    {q.sublabel && (
                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {q.sublabel}
                      </div>
                    )}
                  </div>
                )}

                {/* 4 Options with explicit You Chose / Correct markers */}
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = selectedIndex === optIdx;
                    const isAnswer = optIdx === q.correctIndex;
                    const letter = String.fromCharCode(65 + optIdx);

                    let optClass =
                      'border-slate-900/8 bg-white/45 text-slate-600 dark:border-white/8 dark:bg-slate-900/35 dark:text-slate-300';
                    if (isAnswer) {
                      optClass =
                        'border-emerald-500/80 bg-emerald-50/90 text-emerald-950 dark:border-emerald-400/70 dark:bg-emerald-500/20 dark:text-emerald-100';
                    } else if (isPicked) {
                      optClass =
                        'border-rose-500/80 bg-rose-50/90 text-rose-950 dark:border-rose-400/70 dark:bg-rose-500/20 dark:text-rose-100';
                    }

                    let statusNote: string | null = null;
                    if (isPicked && isAnswer) {
                      statusNote = t('Bạn chọn · Đúng', 'Your choice · Correct');
                    } else if (isAnswer) {
                      statusNote = t('Đáp án đúng', 'Correct answer');
                    } else if (isPicked) {
                      statusNote = t('Bạn chọn', 'Your choice');
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs sm:text-sm ${optClass}`}
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-900/8 font-mono text-[11px] font-extrabold dark:bg-white/12">
                          {letter}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold break-words">{opt}</div>
                          {statusNote && (
                            <div
                              className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold ${
                                isAnswer
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {isAnswer ? (
                                <Check className="h-3 w-3 shrink-0" strokeWidth={2.7} />
                              ) : (
                                <X className="h-3 w-3 shrink-0" strokeWidth={2.7} />
                              )}
                              {statusNote}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Explanation & element link */}
                <p className="mt-3 border-t border-slate-900/8 pt-2.5 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:text-slate-200">
                  {q.explanation}
                </p>
                {q.elementZ && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => onOpenElement(q.elementZ!)}
                      className="accent-text inline-flex cursor-pointer items-center gap-1 text-xs font-bold hover:underline"
                    >
                      {isEn
                        ? `Open element card (Z = ${q.elementZ})`
                        : `Mở thẻ nguyên tố (Z = ${q.elementZ})`}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom quick action bar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-900/8 pt-4 dark:border-white/10">
        <button
          type="button"
          onClick={onBackToResults}
          className="glass-tonal inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-slate-800 hover:bg-white/80 whitespace-nowrap shrink-0 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
          {t('Quay lại kết quả', 'Back to results')}
        </button>

        {missedCount > 0 ? (
          <button
            type="button"
            onClick={onRetryMissed}
            className="accent-btn inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-sm whitespace-nowrap shrink-0 tabular-nums"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            {isEn ? `Retry ${missedCount} missed` : `Làm lại ${missedCount} câu sai`}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNewQuiz}
            className="accent-btn inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-sm whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-3.5 w-3.5 shrink-0" />
            {t('Làm bộ câu hỏi mới', 'Start a new quiz')}
          </button>
        )}
      </div>
    </div>
  );
}
