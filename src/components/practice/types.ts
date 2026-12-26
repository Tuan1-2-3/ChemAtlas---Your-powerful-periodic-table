import type { QuizScope, QuizTopic } from '../../utils/practice';

export type PracticeTab = 'quiz' | 'flashcard';
export type QuizSource = 'ai' | 'offline';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type ExtendedQuizTopic =
  | QuizTopic
  | 'calculation'
  | 'redox_electro'
  | 'real_life';

export interface UnifiedQuestion {
  id: string;
  topicLabel: string;
  difficulty?: Difficulty;
  prompt: string;
  highlight?: string;
  sublabel?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  elementZ?: number;
  source: 'ai' | 'offline';
}

export interface QuizStats {
  totalRight: number;
  totalWrong: number;
  bestStreak: number;
  mistakeZs: number[];
}

export interface FlashcardState {
  masteredZs: number[];
  reviewZs: number[];
}

export const QUIZ_STATS_KEY = 'pt-quiz-stats-v1';
export const FLASHCARD_KEY = 'pt-flashcard-status-v1';

export const DIFFICULTY_OPTIONS: ReadonlyArray<{
  id: Difficulty;
  labelVi: string;
  labelEn: string;
  descVi: string;
  descEn: string;
}> = [
  { id: 'easy', labelVi: 'Dễ', labelEn: 'Easy', descVi: 'Nhận biết cơ bản', descEn: 'Basic recall' },
  { id: 'medium', labelVi: 'Trung bình', labelEn: 'Medium', descVi: 'Thông hiểu SGK', descEn: 'Core comprehension' },
  { id: 'hard', labelVi: 'Khó', labelEn: 'Hard', descVi: 'Vận dụng, ngoại lệ', descEn: 'Applied & exceptions' },
  { id: 'expert', labelVi: 'Rất khó', labelEn: 'Expert', descVi: 'Nâng cao / HSG', descEn: 'Advanced / Olympiad' },
];

export const SCOPE_OPTIONS: ReadonlyArray<{ id: QuizScope; labelVi: string; labelEn: string }> = [
  { id: 'first20', labelVi: '20 nguyên tố đầu', labelEn: 'First 20' },
  { id: 'common36', labelVi: '36 phổ biến', labelEn: 'Common 36' },
  { id: 'groupA', labelVi: 'Nhóm A', labelEn: 'Main group' },
  { id: 'all118', labelVi: 'Toàn bộ 118', labelEn: 'All 118' },
  { id: 'mistakes', labelVi: 'Câu từng sai', labelEn: 'Missed items' },
];

export const AI_TOPICS: ReadonlyArray<{ id: ExtendedQuizTopic; labelVi: string; labelEn: string }> = [
  { id: 'mixed', labelVi: 'Tổng hợp đa dạng', labelEn: 'Mixed' },
  { id: 'symbol_name', labelVi: 'Ký hiệu & Tên IUPAC', labelEn: 'Symbols & IUPAC' },
  { id: 'atomic_num', labelVi: 'Số hiệu Z & Đồng vị', labelEn: 'Atomic # & Isotopes' },
  { id: 'config', labelVi: 'Cấu hình e⁻ & Ô lượng tử', labelEn: 'e⁻ Config & Orbitals' },
  { id: 'position', labelVi: 'Vị trí & Quy luật', labelEn: 'Position & Trends' },
  { id: 'valence_state', labelVi: 'Hóa trị & Trạng thái', labelEn: 'Valence & State' },
  { id: 'solubility', labelVi: 'Tính tan & Nhận biết', labelEn: 'Solubility & Tests' },
  { id: 'calculation', labelVi: 'Tính toán ĐKC/ĐKTC', labelEn: 'SATP/STP Math' },
  { id: 'redox_electro', labelVi: 'Oxi hóa–khử & E°', labelEn: 'Redox & E°' },
  { id: 'real_life', labelVi: 'Ứng dụng thực tế', labelEn: 'Real-world' },
];

export const OFFLINE_TOPIC_IDS = new Set<QuizTopic>([
  'mixed',
  'symbol_name',
  'atomic_num',
  'config',
  'position',
  'valence_state',
  'solubility',
]);

export const TOPIC_LABEL_MAP: Record<QuizTopic, { vi: string; en: string }> = {
  mixed: { vi: 'Tổng hợp', en: 'Mixed' },
  symbol_name: { vi: 'Ký hiệu & Tên', en: 'Symbols & Names' },
  atomic_num: { vi: 'Số hiệu Z', en: 'Atomic #' },
  config: { vi: 'Cấu hình e⁻', en: 'e⁻ Config' },
  position: { vi: 'Vị trí bảng', en: 'Table Position' },
  valence_state: { vi: 'Trạng thái', en: 'Physical State' },
  solubility: { vi: 'Tính tan', en: 'Solubility' },
};

export const DIFF_LABEL_MAP: Record<Difficulty, { vi: string; en: string }> = {
  easy: { vi: 'Dễ', en: 'Easy' },
  medium: { vi: 'Trung bình', en: 'Medium' },
  hard: { vi: 'Khó', en: 'Hard' },
  expert: { vi: 'Rất khó', en: 'Expert' },
};

export function loadQuizStats(): QuizStats {
  try {
    const raw = window.localStorage.getItem(QUIZ_STATS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<QuizStats>;
      return {
        totalRight: typeof p.totalRight === 'number' ? p.totalRight : 0,
        totalWrong: typeof p.totalWrong === 'number' ? p.totalWrong : 0,
        bestStreak: typeof p.bestStreak === 'number' ? p.bestStreak : 0,
        mistakeZs: Array.isArray(p.mistakeZs)
          ? p.mistakeZs.filter((z): z is number => typeof z === 'number' && z >= 1 && z <= 118)
          : [],
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { totalRight: 0, totalWrong: 0, bestStreak: 0, mistakeZs: [] };
}

export function loadFlashcardState(): FlashcardState {
  try {
    const raw = window.localStorage.getItem(FLASHCARD_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<FlashcardState>;
      return {
        masteredZs: Array.isArray(p.masteredZs)
          ? p.masteredZs.filter((z): z is number => typeof z === 'number')
          : [],
        reviewZs: Array.isArray(p.reviewZs)
          ? p.reviewZs.filter((z): z is number => typeof z === 'number')
          : [],
      };
    }
  } catch {
    // Ignore storage errors
  }
  return { masteredZs: [], reviewZs: [] };
}
