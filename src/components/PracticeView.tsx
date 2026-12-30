import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ClipboardCheck,
  ExternalLink,
  Flame,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { ELEMENT_BY_Z, ELEMENTS } from '../data/elements';
import { useI18n } from '../i18n/I18nContext';
import {
  generateQuizQuestions,
  getElementsForScope,
  type QuizScope,
  type QuizTopic,
} from '../utils/practice';
import {
  countSessionMistakes,
  extractIncorrectQuestions,
  type QuizStage,
  resolveSafeScope,
  type ReviewFilter,
  updateMistakeZs,
} from '../utils/practiceReview';
import {
  API_BASE_CHANGE_EVENT,
  buildApiUrl,
  canUseAiQuizEndpoint,
  getEffectiveApiBaseUrl,
  isCapacitorNative,
} from '../utils/platform';
import { AiServerConnectBox } from './AiServerConnectBox';
import { FlashcardPanel } from './practice/FlashcardPanel';
import { QuizReviewPanel } from './practice/QuizReviewPanel';
import {
  AI_TOPICS,
  DIFF_LABEL_MAP,
  DIFFICULTY_OPTIONS,
  type Difficulty,
  type ExtendedQuizTopic,
  FLASHCARD_KEY,
  type FlashcardState,
  loadFlashcardState,
  loadQuizStats,
  OFFLINE_TOPIC_IDS,
  type PracticeTab,
  QUIZ_STATS_KEY,
  type QuizSource,
  type QuizStats,
  SCOPE_OPTIONS,
  TOPIC_LABEL_MAP,
  type UnifiedQuestion,
} from './practice/types';



interface PracticeViewProps {
  onOpenElement: (z: number) => void;
  appearanceControl?: React.ReactNode;
}

export function PracticeView({ onOpenElement, appearanceControl }: PracticeViewProps) {
  const { lang, isEn, t } = useI18n();
  const isNativeShell = isCapacitorNative();
  const [tab, setTab] = useState<PracticeTab>('quiz');

  // Quiz setup
  const [source, setSource] = useState<QuizSource>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [scope, setScope] = useState<QuizScope>('common36');
  const [topic, setTopic] = useState<ExtendedQuizTopic>('mixed');
  const [count, setCount] = useState<number>(8);

  // Quiz runtime
  const [questions, setQuestions] = useState<UnifiedQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [sessionRight, setSessionRight] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [stage, setStage] = useState<QuizStage>('playing');
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [isRetryMissedRound, setIsRetryMissedRound] = useState<boolean>(false);
  const [loadingAi, setLoadingAi] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiModelName, setAiModelName] = useState<string | null>(null);
  const [recentPrompts, setRecentPrompts] = useState<string[]>([]);
  const [stats, setStats] = useState<QuizStats>(loadQuizStats);

  // Flashcards
  const [cardScope, setCardScope] = useState<QuizScope>('first20');
  const [cardFilter, setCardFilter] = useState<'all' | 'review'>('all');
  const [reverseCard, setReverseCard] = useState<boolean>(false);
  const [cardIndex, setCardIndex] = useState<number>(0);
  const [flipped, setFlipped] = useState<boolean>(false);
  const [cardState, setCardState] = useState<FlashcardState>(loadFlashcardState);

  useEffect(() => {
    try {
      window.localStorage.setItem(QUIZ_STATS_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage errors
    }
  }, [stats]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FLASHCARD_KEY, JSON.stringify(cardState));
    } catch {
      // Ignore storage errors
    }
  }, [cardState]);

  useEffect(() => {
    const safeQuizScope = resolveSafeScope(scope, stats.mistakeZs, 'common36');
    if (safeQuizScope !== scope) setScope(safeQuizScope);
    const safeCardScope = resolveSafeScope(cardScope, stats.mistakeZs, 'first20');
    if (safeCardScope !== cardScope) setCardScope(safeCardScope);
  }, [scope, cardScope, stats.mistakeZs]);

  useEffect(() => {
    const onApiBaseChange = () => setAiError(null);
    window.addEventListener(API_BASE_CHANGE_EVENT, onApiBaseChange);
    return () => window.removeEventListener(API_BASE_CHANGE_EVENT, onApiBaseChange);
  }, []);

  const startOfflineQuiz = useCallback(
    (overrideTopic?: ExtendedQuizTopic, overrideScope?: QuizScope) => {
      const targetTopic = overrideTopic ?? topic;
      const targetScope = resolveSafeScope(overrideScope ?? scope, stats.mistakeZs, 'common36');
      const safeTopic: QuizTopic = OFFLINE_TOPIC_IDS.has(targetTopic as QuizTopic)
        ? (targetTopic as QuizTopic)
        : 'mixed';
      const generated = generateQuizQuestions(
        targetScope,
        safeTopic,
        count,
        stats.mistakeZs,
        Math.random,
        lang,
      );
      const mapped: UnifiedQuestion[] = generated.map((q) => ({
        id: q.id,
        topicLabel: TOPIC_LABEL_MAP[q.topic]?.[lang] ?? (isEn ? 'Mixed' : 'Tổng hợp'),
        prompt: q.prompt,
        highlight: q.highlight,
        sublabel: q.sublabel,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        elementZ: q.elementZ,
        source: 'offline',
      }));
      setAiError(null);
      setAiModelName(null);
      setQuestions(mapped);
      setUserAnswers(Array(mapped.length).fill(null));
      setCurrentIdx(0);
      setSessionRight(0);
      setStage('playing');
      setReviewFilter('all');
      setIsRetryMissedRound(false);
    },
    [scope, topic, count, stats.mistakeZs, lang, isEn],
  );

  const startAiQuiz = useCallback(async () => {
    const apiBaseUrl = getEffectiveApiBaseUrl(undefined, import.meta.env.VITE_API_BASE_URL);
    if (!canUseAiQuizEndpoint(undefined, apiBaseUrl)) {
      setAiError(
        isEn
          ? 'This offline Android app does not have an AI server URL configured yet. Connect your ChemAtlas web URL below or switch to Basic (offline) mode.'
          : 'Bản app Android offline này chưa gắn URL máy chủ AI. Bạn hãy dán URL web ChemAtlas ngay bên dưới để bật AI, hoặc chuyển sang chế độ Cơ bản (offline).',
      );
      return;
    }

    setLoadingAi(true);
    setAiError(null);
    const targetScope = resolveSafeScope(scope, stats.mistakeZs, 'common36');
    try {
      const mistakeSymbols = stats.mistakeZs
        .map((z) => ELEMENT_BY_Z.get(z)?.symbol)
        .filter((s): s is string => Boolean(s));

      const res = await fetch(buildApiUrl('/api/quiz/generate', apiBaseUrl), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          difficulty,
          scope: targetScope,
          topic,
          count: Math.min(12, Math.max(3, count)),
          mistakeSymbols,
          avoidPrompts: recentPrompts,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        model?: string;
        questions?: Array<{
          id: string;
          topicLabel?: string;
          difficulty?: Difficulty;
          prompt: string;
          highlight?: string;
          sublabel?: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          elementZ?: number;
        }>;
      };

      if (!res.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
        setAiError(
          data.error ||
            (isEn
              ? 'Could not generate AI questions right now. Try again or switch to instant offline mode.'
              : 'Không thể tạo câu hỏi bằng AI lúc này. Bạn có thể thử lại hoặc chuyển sang chế độ offline nhanh.'),
        );
        return;
      }

      const mapped: UnifiedQuestion[] = data.questions.map((q) => ({
        id: q.id,
        topicLabel: q.topicLabel || (isEn ? 'AI Mixed' : 'AI Tổng hợp'),
        difficulty: q.difficulty ?? difficulty,
        prompt: q.prompt,
        highlight: q.highlight,
        sublabel: q.sublabel,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        elementZ: q.elementZ,
        source: 'ai',
      }));

      setAiModelName(data.model ?? 'AI');
      setRecentPrompts((prev) =>
        [...mapped.map((q) => q.prompt.slice(0, 85)), ...prev].slice(0, 15),
      );
      setQuestions(mapped);
      setUserAnswers(Array(mapped.length).fill(null));
      setCurrentIdx(0);
      setSessionRight(0);
      setStage('playing');
      setReviewFilter('all');
      setIsRetryMissedRound(false);
    } catch {
      setAiError(
        isEn
          ? 'Connection error while generating AI questions. Check your network and try again, or switch to offline mode.'
          : 'Lỗi kết nối tới máy chủ tạo câu hỏi AI. Hãy kiểm tra mạng và thử lại hoặc chuyển sang chế độ offline nhanh.',
      );
    } finally {
      setLoadingAi(false);
    }
  }, [lang, isEn, difficulty, scope, topic, count, stats.mistakeZs, recentPrompts]);

  const handleStartQuiz = () => {
    if (source === 'ai') {
      void startAiQuiz();
    } else {
      startOfflineQuiz();
    }
  };

  const handleSelectOption = (idx: number) => {
    const alreadyPicked = userAnswers[currentIdx];
    if (alreadyPicked !== null && alreadyPicked !== undefined) return;
    const q = questions[currentIdx];
    if (!q) return;

    setUserAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = idx;
      return next;
    });
    const isCorrect = idx === q.correctIndex;

    if (isCorrect) {
      setSessionRight((prev) => prev + 1);
      setStreak((prev) => {
        const next = prev + 1;
        setStats((s) => ({
          ...s,
          totalRight: s.totalRight + 1,
          bestStreak: Math.max(s.bestStreak, next),
          mistakeZs: updateMistakeZs(s.mistakeZs, q.elementZ, true),
        }));
        return next;
      });
    } else {
      setStreak(0);
      setStats((s) => ({
        ...s,
        totalWrong: s.totalWrong + 1,
        mistakeZs: updateMistakeZs(s.mistakeZs, q.elementZ, false),
      }));
    }
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= questions.length) {
      setStage('result');
    } else {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  const handleRetryMissed = () => {
    const missedQuestions = extractIncorrectQuestions(questions, userAnswers);
    if (missedQuestions.length === 0) return;
    setAiError(null);
    setQuestions(missedQuestions);
    setUserAnswers(Array(missedQuestions.length).fill(null));
    setCurrentIdx(0);
    setSessionRight(0);
    setStage('playing');
    setReviewFilter('all');
    setIsRetryMissedRound(true);
  };

  const handleClearMistakes = () => {
    setStats((s) => ({ ...s, mistakeZs: [] }));
    if (scope === 'mistakes') setScope('common36');
    if (cardScope === 'mistakes') setCardScope('first20');
  };

  // Flashcard deck
  const deck = useMemo(() => {
    const base = getElementsForScope(cardScope, stats.mistakeZs);
    if (cardFilter === 'review') {
      const reviewSet = new Set(cardState.reviewZs);
      const filtered = base.filter((el) => reviewSet.has(el.z));
      return filtered.length > 0 ? filtered : [];
    }
    return base;
  }, [cardScope, cardFilter, cardState.reviewZs, stats.mistakeZs]);

  const safeCardIdx = deck.length > 0 ? Math.min(cardIndex, deck.length - 1) : 0;
  const activeCard = deck[safeCardIdx] ?? null;

  useEffect(() => {
    setCardIndex(0);
    setFlipped(false);
  }, [cardScope, cardFilter]);

  const moveCard = useCallback(
    (delta: number) => {
      if (deck.length === 0) return;
      setFlipped(false);
      setCardIndex((prev) => (prev + delta + deck.length) % deck.length);
    },
    [deck.length],
  );

  const markCard = (status: 'mastered' | 'review') => {
    if (!activeCard) return;
    const z = activeCard.z;
    setCardState((prev) => {
      const mastered = prev.masteredZs.filter((item) => item !== z);
      const review = prev.reviewZs.filter((item) => item !== z);
      if (status === 'mastered') mastered.push(z);
      if (status === 'review') review.push(z);
      return { masteredZs: mastered, reviewZs: review };
    });
    if (deck.length > 1) {
      moveCard(1);
    }
  };

  // Keyboard shortcuts for Flashcard (Space flip, Left/Right nav)
  useEffect(() => {
    if (tab !== 'flashcard' || deck.length === 0) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (ev.key === ' ') {
        ev.preventDefault();
        setFlipped((prev) => !prev);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        moveCard(1);
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        moveCard(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tab, deck.length, moveCard]);

  const currentQuestion = questions[currentIdx] ?? null;
  const selectedOpt = userAnswers[currentIdx] ?? null;
  const sessionMissedCount = useMemo(
    () => countSessionMistakes(questions, userAnswers),
    [questions, userAnswers],
  );
  const visibleTopics =
    source === 'ai'
      ? AI_TOPICS
      : AI_TOPICS.filter((topicOpt) => OFFLINE_TOPIC_IDS.has(topicOpt.id as QuizTopic));
  const countOptions = source === 'ai' ? [5, 8, 12] : [5, 10, 20];

  return (
    <div className="space-y-4">
      {/* Header & Mode Switch */}
      <section className="glass-panel rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="inline-flex items-center gap-2 text-xl font-bold text-slate-950 sm:text-2xl dark:text-white">
              <Sparkles className="accent-text h-5 w-5 sm:h-6 sm:w-6" />
              {t('Luyện Tập Hóa Học', 'Chemistry Practice')}
            </h1>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
              {t(
                'Trắc nghiệm phong phú tạo bởi AI theo mức độ khó/dễ (hoặc chế độ offline tức thì) và Flashcard 2 mặt cho toàn bộ 118 nguyên tố.',
                'Adaptive AI-generated quizzes by difficulty (plus instant offline mode) and two-sided flashcards for all 118 elements.',
              )}
            </p>
          </div>
          {appearanceControl && <div className="shrink-0">{appearanceControl}</div>}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex max-w-full flex-wrap items-center gap-1.5" role="tablist" aria-label={t('Chế độ luyện tập', 'Practice mode')}>
            <button
              role="tab"
              type="button"
              aria-selected={tab === 'quiz'}
              onClick={() => setTab('quiz')}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:px-4 ${
                tab === 'quiz'
                  ? 'accent-btn shadow-sm'
                  : 'glass-tonal text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">{t('Trắc nghiệm', 'Quiz')}</span>
              <span className="hidden sm:inline">{t('Trắc nghiệm nhanh', 'Quick Quiz')}</span>
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={tab === 'flashcard'}
              onClick={() => setTab('flashcard')}
              className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:px-4 ${
                tab === 'flashcard'
                  ? 'accent-btn shadow-sm'
                  : 'glass-tonal text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">{t('Flashcard', 'Flashcards')}</span>
              <span className="hidden sm:inline">{t('Flashcard 118 nguyên tố', '118-Element Flashcards')}</span>
            </button>
          </div>

          {/* Unboxed running stats */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-300">
            <span>
              {t('Đúng:', 'Correct:')} <strong className="font-mono font-bold text-emerald-700 dark:text-emerald-300">{stats.totalRight}</strong>
            </span>
            <span>
              {t('Sai:', 'Wrong:')} <strong className="font-mono font-bold text-rose-700 dark:text-rose-300">{stats.totalWrong}</strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-amber-500" />
              {t('Chuỗi cao nhất:', 'Best streak:')} <strong className="font-mono font-bold text-slate-950 dark:text-white">{stats.bestStreak}</strong>
            </span>
            {tab === 'flashcard' && (
              <span>
                {t('Đã thuộc:', 'Mastered:')} <strong className="font-mono font-bold text-slate-950 dark:text-white">{cardState.masteredZs.length}/{ELEMENTS.length}</strong>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* QUIZ TAB */}
      {tab === 'quiz' && (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* Left: Setup Panel */}
          <section className="glass-panel rounded-3xl p-4 lg:col-span-4">
            <h2 className="text-sm font-bold text-slate-950 dark:text-white">
              {t('Cấu hình bộ câu hỏi', 'Quiz Setup')}
            </h2>

            {/* Source toggle */}
            <div className="mt-2.5">
              <div className="mb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {t('Nguồn câu hỏi', 'Question source')}
              </div>
              <div className="glass-tonal grid grid-cols-2 rounded-xl p-0.5">
                <button
                  type="button"
                  aria-pressed={source === 'ai'}
                  onClick={() => {
                    setSource('ai');
                    if (count > 12) setCount(8);
                  }}
                  className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-[10px] px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    source === 'ai'
                      ? 'accent-btn shadow-xs'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  {t('Tạo bằng AI', 'AI Generated')}
                </button>
                <button
                  type="button"
                  aria-pressed={source === 'offline'}
                  onClick={() => {
                    setSource('offline');
                    if (!OFFLINE_TOPIC_IDS.has(topic as QuizTopic)) setTopic('mixed');
                    if (count === 8 || count === 12) setCount(10);
                  }}
                  className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1 rounded-[10px] px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    source === 'offline'
                      ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <WifiOff className="h-3.5 w-3.5 shrink-0" />
                  {t('Cơ bản (offline)', 'Basic (offline)')}
                </button>
              </div>
            </div>

            {/* Difficulty selector (highlighted for AI) */}
            {source === 'ai' && (
              <div className="mt-2.5">
                <div className="mb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {t('Mức độ khó dễ', 'Difficulty')}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DIFFICULTY_OPTIONS.map((d) => {
                    const active = difficulty === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setDifficulty(d.id)}
                        className={`cursor-pointer rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                          active
                            ? 'accent-soft border font-bold'
                            : 'glass-tonal border-transparent hover:bg-white/75 dark:hover:bg-slate-800/75'
                        }`}
                      >
                        <div className={`text-xs font-bold leading-tight ${active ? 'accent-text' : 'text-slate-900 dark:text-white'}`}>
                          {isEn ? d.labelEn : d.labelVi}
                        </div>
                        <div className="text-[10.5px] leading-tight text-slate-500 dark:text-slate-400">
                          {isEn ? d.descEn : d.descVi}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Scope */}
            <div className="mt-2.5">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {t('Phạm vi nguyên tố', 'Element scope')}
                </span>
                {stats.mistakeZs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearMistakes}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-slate-500 transition-colors hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-300"
                    title={t('Xóa danh sách nguyên tố từng sai', 'Clear missed elements history')}
                  >
                    <Trash2 className="h-3 w-3" />
                    {t('Xóa câu sai', 'Clear missed')}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SCOPE_OPTIONS.map((s) => {
                  const active = scope === s.id;
                  const disabled = s.id === 'mistakes' && stats.mistakeZs.length === 0;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => setScope(s.id)}
                      className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap tabular-nums disabled:cursor-not-allowed disabled:opacity-45 ${
                        active
                          ? 'accent-btn'
                          : 'glass-tonal text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white'
                      }`}
                    >
                      {isEn ? s.labelEn : s.labelVi}
                      {s.id === 'mistakes' && stats.mistakeZs.length > 0 && ` (${stats.mistakeZs.length})`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Topic */}
            <div className="mt-2.5">
              <div className="mb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {t('Chủ đề câu hỏi', 'Topic')}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {visibleTopics.map((topicItem) => {
                  const active = topic === topicItem.id;
                  return (
                    <button
                      key={topicItem.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTopic(topicItem.id)}
                      className={`h-7 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'accent-btn'
                          : 'glass-tonal text-slate-700 hover:text-slate-950 dark:text-slate-200 dark:hover:text-white'
                      }`}
                    >
                      {isEn ? topicItem.labelEn : topicItem.labelVi}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Count */}
            <div className="mt-2.5">
              <div className="mb-1 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {t('Số câu hỏi', 'Questions')}
              </div>
              <div className="glass-tonal inline-flex rounded-xl p-0.5">
                {countOptions.map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={count === n}
                    onClick={() => setCount(n)}
                    className={`h-7 cursor-pointer rounded-[10px] px-3 font-mono text-xs font-bold transition-colors tabular-nums ${
                      count === n
                        ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {isEn ? `${n} Qs` : `${n} câu`}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={loadingAi}
              onClick={handleStartQuiz}
              className="accent-btn mt-3.5 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold shadow-sm disabled:cursor-wait disabled:opacity-75"
            >
              {loadingAi ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEn
                    ? `Generating ${count} ${DIFF_LABEL_MAP[difficulty].en} Qs...`
                    : `Đang nhờ AI soạn ${count} câu ${DIFF_LABEL_MAP[difficulty].vi}...`}
                </>
              ) : source === 'ai' ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  {questions.length > 0
                    ? t('Tạo bộ câu hỏi AI mới', 'Generate new AI quiz')
                    : t('Bắt đầu với câu hỏi AI', 'Start AI quiz')}
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  {questions.length > 0
                    ? t('Tạo bộ offline mới', 'New offline quiz')
                    : t('Bắt đầu ngay (offline)', 'Start now (offline)')}
                </>
              )}
            </button>
          </section>

          {/* Right: Question Stage */}
          <section className="glass-panel rounded-3xl p-5 sm:p-6 lg:col-span-8">
            {aiError && (
              <div
                role="alert"
                className="mb-4 rounded-2xl border border-rose-300/80 bg-rose-50/85 p-4 text-xs text-rose-950 dark:border-rose-400/35 dark:bg-rose-500/14 dark:text-rose-100"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{t('Không tạo được câu hỏi AI', 'Failed to generate AI quiz')}</p>
                    <p className="mt-1 leading-relaxed">{aiError}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void startAiQuiz()}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-700 px-3 text-xs font-bold text-white transition-opacity hover:opacity-90"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {t('Thử lại AI', 'Retry AI')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSource('offline');
                          startOfflineQuiz('mixed');
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/40 bg-white/85 px-3 text-xs font-semibold text-rose-900 transition-colors hover:bg-white dark:bg-slate-900/70 dark:text-rose-100"
                      >
                        <WifiOff className="h-3.5 w-3.5" />
                        {t('Chuyển sang bộ câu hỏi offline', 'Switch to offline quiz')}
                      </button>
                    </div>
                    {isNativeShell && (
                      <div className="mt-3">
                        <AiServerConnectBox compact onConnected={() => void startAiQuiz()} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {loadingAi ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Loader2 className="accent-text h-8 w-8 animate-spin" />
                <p className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                  {isEn
                    ? `Creating ${count} ${DIFF_LABEL_MAP[difficulty].en} questions...`
                    : `Đang tạo ${count} câu hỏi mức độ ${DIFF_LABEL_MAP[difficulty].vi}...`}
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                  {t(
                    'Hệ thống đang biên soạn câu hỏi đa dạng, tự kiểm tra phép tính và viết giải thích chi tiết bằng tiếng Việt.',
                    'Crafting diverse questions, double-checking calculations, and writing clear explanations in English.',
                  )}
                </p>
              </div>
            ) : questions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 text-center">
                <Sparkles className="accent-text h-9 w-9 opacity-85" />
                <h3 className="mt-3 text-lg font-bold text-slate-950 dark:text-white">
                  {t('Sẵn sàng thử sức?', 'Ready to practice?')}
                </h3>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                  {isEn ? (
                    <>
                      Choose a difficulty and topic (from electron configurations and orbitals to SATP/STP math, E°, and real-world apps) on the left, then click{' '}
                      <strong className="font-semibold text-slate-900 dark:text-white">Start</strong>.
                    </>
                  ) : (
                    <>
                      Chọn mức độ khó dễ, chủ đề (từ cấu hình e⁻, ô lượng tử đến tính toán ĐKC/ĐKTC, E° và thực tiễn) ở cột bên trái rồi bấm{' '}
                      <strong className="font-semibold text-slate-900 dark:text-white">Bắt đầu</strong>.
                    </>
                  )}
                </p>
              </div>
            ) : stage === 'review' ? (
              <QuizReviewPanel
                questions={questions}
                userAnswers={userAnswers}
                filter={reviewFilter}
                onChangeFilter={setReviewFilter}
                onBackToResults={() => setStage('result')}
                onRetryMissed={handleRetryMissed}
                onNewQuiz={handleStartQuiz}
                onOpenElement={onOpenElement}
              />
            ) : stage === 'result' ? (
              <div className="py-10 text-center">
                <div className="accent-text font-mono text-4xl font-extrabold tabular-nums">
                  {sessionRight}/{questions.length}
                </div>
                <p className="mt-2 text-base font-extrabold text-slate-950 dark:text-white">
                  {isEn
                    ? `Quiz complete! (${Math.round((sessionRight / questions.length) * 100)}%)`
                    : `Hoàn thành lượt luyện tập! (${Math.round((sessionRight / questions.length) * 100)}%)`}
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {sessionMissedCount === 0
                    ? t(
                        'Xuất sắc! Bạn đã trả lời đúng toàn bộ câu hỏi trong lượt này. Bạn có thể xem lại lời giải hoặc tạo bộ mới.',
                        'Perfect score! You answered every question correctly in this session. Review the explanations or start a new quiz.',
                      )
                    : isEn
                      ? `You missed ${sessionMissedCount} question${sessionMissedCount > 1 ? 's' : ''} in this session. Review your answers and explanations or retry the missed ones.`
                      : `Bạn còn ${sessionMissedCount} câu chưa đúng trong lượt này. Bạn có thể xem lại từng đáp án kèm giải thích hoặc làm lại đúng các câu vừa sai.`}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleStartQuiz}
                    className="accent-btn inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl px-5 text-xs font-bold shadow-sm whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                    {t('Làm bộ câu hỏi mới', 'Start a new quiz')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReviewFilter('all');
                      setStage('review');
                    }}
                    className="glass-tonal inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-2xl px-4 text-xs font-semibold text-slate-800 hover:bg-white/80 whitespace-nowrap shrink-0 tabular-nums dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
                    {sessionMissedCount > 0
                      ? isEn
                        ? `Review answers · ${sessionMissedCount} missed`
                        : `Xem lại bài làm · ${sessionMissedCount} câu sai`
                      : t('Xem lại bài làm', 'Review answers')}
                  </button>
                </div>
              </div>
            ) : currentQuestion ? (
              <div>
                {/* Progress & metadata */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-bold text-slate-900 tabular-nums dark:text-white">
                      {isEn
                        ? `Q${currentIdx + 1}/${questions.length}`
                        : `Câu ${currentIdx + 1}/${questions.length}`}
                    </span>
                    <span>·</span>
                    <span>{currentQuestion.topicLabel}</span>
                    {isRetryMissedRound && (
                      <>
                        <span>·</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-300">
                          {t('Làm lại câu sai', 'Missed retry')}
                        </span>
                      </>
                    )}
                    {currentQuestion.difficulty && (
                      <>
                        <span>·</span>
                        <span className="accent-text font-semibold">
                          {isEn
                            ? DIFF_LABEL_MAP[currentQuestion.difficulty].en
                            : `Mức ${DIFF_LABEL_MAP[currentQuestion.difficulty].vi}`}
                        </span>
                      </>
                    )}
                    {currentQuestion.source === 'ai' && aiModelName && (
                      <>
                        <span>·</span>
                        <span>{t('Nguồn: AI', 'Source: AI')}</span>
                      </>
                    )}
                  </div>
                  <div className="inline-flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {isEn ? `${sessionRight} right` : `${sessionRight} đúng`}
                    </span>
                    {streak >= 2 && (
                      <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-300">
                        <Flame className="h-3.5 w-3.5" />
                        {streak}
                      </span>
                    )}
                  </div>
                </div>

                {/* Hairline progress bar */}
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <div
                    className="accent-bg h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${((currentIdx + (selectedOpt !== null ? 1 : 0)) / questions.length) * 100}%`,
                    }}
                  />
                </div>

                {/* Prompt */}
                <h3 className="mt-5 text-base leading-relaxed font-bold text-slate-950 sm:text-lg dark:text-white">
                  {currentQuestion.prompt}
                </h3>

                {(currentQuestion.highlight || currentQuestion.sublabel) && (
                  <div className="glass-tonal mt-3 rounded-2xl px-4 py-3 text-center">
                    {currentQuestion.highlight && (
                      <div className="accent-text font-mono text-2xl font-extrabold tracking-tight sm:text-3xl">
                        {currentQuestion.highlight}
                      </div>
                    )}
                    {currentQuestion.sublabel && (
                      <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        {currentQuestion.sublabel}
                      </div>
                    )}
                  </div>
                )}

                {/* 4 Options */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const answered = selectedOpt !== null;
                    const isPicked = selectedOpt === idx;
                    const isRight = idx === currentQuestion.correctIndex;
                    const letter = String.fromCharCode(65 + idx);

                    let cls =
                      'border-slate-900/10 bg-white/70 text-slate-900 hover:bg-white dark:border-white/12 dark:bg-slate-800/65 dark:text-slate-100 dark:hover:bg-slate-800';
                    if (answered) {
                      if (isRight) {
                        cls =
                          'border-emerald-500 bg-emerald-50/90 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-500/20 dark:text-emerald-100';
                      } else if (isPicked && !isRight) {
                        cls =
                          'border-rose-500 bg-rose-50/90 text-rose-950 dark:border-rose-400 dark:bg-rose-500/20 dark:text-rose-100';
                      } else {
                        cls =
                          'border-slate-900/6 bg-white/40 text-slate-500 opacity-75 dark:border-white/6 dark:bg-slate-900/40 dark:text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => handleSelectOption(idx)}
                        className={`flex min-h-[54px] cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 text-left text-sm font-semibold transition-colors disabled:cursor-default ${cls}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-900/6 font-mono text-xs font-extrabold dark:bg-white/10">
                          {letter}
                        </span>
                        <span className="min-w-0 flex-1 break-words">{opt}</span>
                        {answered && isRight && (
                          <Check className="h-4.5 w-4.5 shrink-0 text-emerald-600 dark:text-emerald-300" strokeWidth={2.6} />
                        )}
                        {answered && isPicked && !isRight && (
                          <X className="h-4.5 w-4.5 shrink-0 text-rose-600 dark:text-rose-300" strokeWidth={2.6} />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation & Next */}
                {selectedOpt !== null && (
                  <div className="glass-tonal mt-4 rounded-2xl p-4">
                    <div
                      className={`text-xs font-extrabold ${
                        selectedOpt === currentQuestion.correctIndex
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {selectedOpt === currentQuestion.correctIndex
                        ? t('Chính xác!', 'Correct!')
                        : isEn
                          ? `Not quite — the correct answer is ${String.fromCharCode(65 + currentQuestion.correctIndex)}.`
                          : `Chưa đúng — đáp án đúng là ${String.fromCharCode(65 + currentQuestion.correctIndex)}.`}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-200">
                      {currentQuestion.explanation}
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                      {currentQuestion.elementZ ? (
                        <button
                          type="button"
                          onClick={() => onOpenElement(currentQuestion.elementZ!)}
                          className="accent-text inline-flex cursor-pointer items-center gap-1 text-xs font-bold hover:underline"
                        >
                          {isEn
                            ? `Open element card (Z = ${currentQuestion.elementZ})`
                            : `Mở thẻ nguyên tố (Z = ${currentQuestion.elementZ})`}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-sm"
                      >
                        {currentIdx + 1 >= questions.length
                          ? t('Xem kết quả', 'View results')
                          : t('Câu tiếp theo', 'Next question')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </section>
        </div>
      )}

      {/* FLASHCARD TAB */}
      {tab === 'flashcard' && (
        <FlashcardPanel
          cardScope={cardScope}
          onChangeCardScope={setCardScope}
          cardFilter={cardFilter}
          onChangeCardFilter={setCardFilter}
          reverseCard={reverseCard}
          onToggleReverseCard={() => setReverseCard((prev) => !prev)}
          mistakeCount={stats.mistakeZs.length}
          cardState={cardState}
          deckLength={deck.length}
          safeCardIdx={safeCardIdx}
          activeCard={activeCard}
          flipped={flipped}
          onToggleFlip={() => setFlipped((prev) => !prev)}
          onMoveCard={moveCard}
          onMarkCard={markCard}
          onOpenElement={onOpenElement}
        />
      )}
    </div>
  );
}
