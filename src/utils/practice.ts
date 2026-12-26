import {
  SOLUBILITY_CATIONS,
  SOLUBILITY_ROWS,
} from '../data/appendix';
import { ELEMENTS } from '../data/elements';
import {
  getCategoryLabel,
  getSolubilityNote,
  getStateLabel,
} from '../i18n/appendixEn';
import type { Language } from '../i18n/I18nContext';
import type { ChemicalElement, SolubilityCode } from '../types/chemistry';

export type QuizScope = 'first20' | 'common36' | 'groupA' | 'all118' | 'mistakes';
export type QuizTopic =
  | 'mixed'
  | 'symbol_name'
  | 'atomic_num'
  | 'config'
  | 'position'
  | 'valence_state'
  | 'solubility';

export interface QuizQuestion {
  id: string;
  topic: Exclude<QuizTopic, 'mixed'>;
  prompt: string;
  highlight?: string;
  sublabel?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  elementZ?: number;
}

export function getElementsForScope(
  scope: QuizScope,
  mistakeZs: number[] = [],
): ChemicalElement[] {
  if (scope === 'first20') return ELEMENTS.filter((el) => el.z <= 20);
  if (scope === 'common36') return ELEMENTS.filter((el) => el.z <= 36);
  if (scope === 'groupA') {
    return ELEMENTS.filter((el) => el.groupLabel.includes('A'));
  }
  if (scope === 'mistakes') {
    const set = new Set(mistakeZs);
    const list = ELEMENTS.filter((el) => set.has(el.z));
    return list.length > 0 ? list : ELEMENTS.filter((el) => el.z <= 20);
  }
  return [...ELEMENTS];
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDistinctDistractors<T>(
  pool: T[],
  correctValue: T,
  count: number,
  rng: () => number,
): T[] {
  const unique = Array.from(new Set(pool)).filter((item) => item !== correctValue);
  return shuffle(unique, rng).slice(0, count);
}

function makeSymbolNameQuestion(
  el: ChemicalElement,
  pool: ChemicalElement[],
  rng: () => number,
  idx: number,
  lang: Language,
): QuizQuestion {
  const isEn = lang === 'en';
  const formatName = (item: ChemicalElement) =>
    isEn ? item.iupac : `${item.iupac} (${item.vnName})`;

  const askSymbol = rng() < 0.5;
  if (askSymbol) {
    const answer = formatName(el);
    const distractors = pickDistinctDistractors(
      pool.map((p) => formatName(p)),
      answer,
      3,
      rng,
    );
    const options = shuffle([answer, ...distractors], rng);
    return {
      id: `sym-${idx}-${el.z}`,
      topic: 'symbol_name',
      prompt: isEn
        ? 'Which element has the following chemical symbol?'
        : 'Ký hiệu hóa học sau là của nguyên tố nào?',
      highlight: el.symbol,
      sublabel: `Z = ${el.z} · ${getCategoryLabel(el.category, lang)}`,
      options,
      correctIndex: options.indexOf(answer),
      explanation: isEn
        ? `${el.symbol} is ${el.iupac}, with atomic number Z = ${el.z}.`
        : `${el.symbol} là ${el.iupac} (${el.vnName}), có số hiệu nguyên tử Z = ${el.z}.`,
      elementZ: el.z,
    };
  }

  const answer = el.symbol;
  const distractors = pickDistinctDistractors(
    pool.map((p) => p.symbol),
    answer,
    3,
    rng,
  );
  const options = shuffle([answer, ...distractors], rng);
  return {
    id: `name-${idx}-${el.z}`,
    topic: 'symbol_name',
    prompt: isEn
      ? 'What is the correct chemical symbol for this element?'
      : 'Ký hiệu hóa học đúng của nguyên tố này là gì?',
    highlight: el.iupac,
    sublabel: isEn
      ? `Z = ${el.z} · ${getCategoryLabel(el.category, lang)}`
      : `Tên Việt: ${el.vnName}`,
    options,
    correctIndex: options.indexOf(answer),
    explanation: isEn
      ? `${el.iupac} has the symbol ${el.symbol} (Z = ${el.z}).`
      : `${el.iupac} (${el.vnName}) có ký hiệu ${el.symbol} (Z = ${el.z}).`,
    elementZ: el.z,
  };
}

function makeAtomicNumQuestion(
  el: ChemicalElement,
  pool: ChemicalElement[],
  rng: () => number,
  idx: number,
  lang: Language,
): QuizQuestion {
  const isEn = lang === 'en';
  const answer = `Z = ${el.z}`;
  // Nearby Z distractors make the question genuinely educational
  const nearby = pool
    .filter((p) => p.z !== el.z)
    .sort((a, b) => Math.abs(a.z - el.z) - Math.abs(b.z - el.z))
    .slice(0, 10)
    .map((p) => `Z = ${p.z}`);
  const distractors = pickDistinctDistractors(nearby, answer, 3, rng);
  const options = shuffle([answer, ...distractors], rng);
  return {
    id: `z-${idx}-${el.z}`,
    topic: 'atomic_num',
    prompt: isEn
      ? `What is the atomic number (proton count) of ${el.symbol} — ${el.iupac}?`
      : `Số hiệu nguyên tử (số proton) của ${el.symbol} — ${el.iupac} là bao nhiêu?`,
    highlight: el.symbol,
    sublabel: isEn
      ? `${el.iupac} · Period ${el.period}`
      : `${el.vnName} · Chu kì ${el.period}`,
    options,
    correctIndex: options.indexOf(answer),
    explanation: isEn
      ? `${el.iupac} (${el.symbol}) is element #${el.z} (Z = ${el.z}, ${el.z} protons in the nucleus).`
      : `${el.iupac} (${el.symbol}) nằm ở ô thứ ${el.z} (Z = ${el.z}, ${el.z} proton trong hạt nhân).`,
    elementZ: el.z,
  };
}

function makeConfigQuestion(
  el: ChemicalElement,
  pool: ChemicalElement[],
  rng: () => number,
  idx: number,
  lang: Language,
): QuizQuestion {
  const isEn = lang === 'en';
  const answer = el.eConfig;
  const sameBlock = pool
    .filter((p) => p.z !== el.z && p.block === el.block)
    .sort((a, b) => Math.abs(a.z - el.z) - Math.abs(b.z - el.z))
    .slice(0, 12);
  const fallbackPool = sameBlock.length >= 6 ? sameBlock : pool;
  const distractors = pickDistinctDistractors(
    fallbackPool.map((p) => p.eConfig),
    answer,
    3,
    rng,
  );
  const options = shuffle([answer, ...distractors], rng);
  return {
    id: `cfg-${idx}-${el.z}`,
    topic: 'config',
    prompt: isEn
      ? `What is the noble-gas electron configuration of ${el.symbol} (Z = ${el.z})?`
      : `Cấu hình electron rút gọn của ${el.symbol} (Z = ${el.z}) là gì?`,
    highlight: `${el.symbol} (Z = ${el.z})`,
    sublabel: el.isConfigException
      ? isEn
        ? 'Note: Aufbau exception ‡'
        : 'Lưu ý: đây là ngoại lệ cấu hình ‡'
      : el.iupac,
    options,
    correctIndex: options.indexOf(answer),
    explanation: isEn
      ? `${el.symbol} (Z = ${el.z}) has configuration ${el.eConfig} (${el.shells.join(' / ')} e⁻ per shell).`
      : `${el.symbol} (Z = ${el.z}) có cấu hình ${el.eConfig} (${el.shells.join(' / ')} e⁻ theo lớp).`,
    elementZ: el.z,
  };
}

function makePositionQuestion(
  el: ChemicalElement,
  pool: ChemicalElement[],
  rng: () => number,
  idx: number,
  lang: Language,
): QuizQuestion {
  const isEn = lang === 'en';
  const fmtPos = (p: ChemicalElement) =>
    isEn
      ? `Period ${p.period} · Group ${p.groupLabel}`
      : `Chu kì ${p.period} · Nhóm ${p.groupLabel}`;
  const answer = fmtPos(el);
  const distractors = pickDistinctDistractors(
    pool.map((p) => fmtPos(p)),
    answer,
    3,
    rng,
  );
  const options = shuffle([answer, ...distractors], rng);
  return {
    id: `pos-${idx}-${el.z}`,
    topic: 'position',
    prompt: isEn
      ? `Where is ${el.symbol} (${el.iupac}, Z = ${el.z}) located in the periodic table?`
      : `Nguyên tố ${el.symbol} (${el.iupac}, Z = ${el.z}) nằm ở đâu trong bảng tuần hoàn?`,
    highlight: el.symbol,
    sublabel: isEn
      ? `${el.shells.length} electron shells · ${el.block}-block`
      : `${el.shells.length} lớp electron · Khối ${el.block}`,
    options,
    correctIndex: options.indexOf(answer),
    explanation: isEn
      ? `${el.symbol} has ${el.shells.length} electron shells, so it sits in Period ${el.period}, Group ${el.groupLabel}.`
      : `${el.symbol} có ${el.shells.length} lớp e⁻ nên thuộc Chu kì ${el.period}, Nhóm ${el.groupLabel}.`,
    elementZ: el.z,
  };
}

function makeValenceStateQuestion(
  el: ChemicalElement,
  pool: ChemicalElement[],
  rng: () => number,
  idx: number,
  lang: Language,
): QuizQuestion {
  const isEn = lang === 'en';
  const knownState = el.state25 !== '?';
  if (knownState) {
    const answer = getStateLabel(el.state25, lang);
    const options = shuffle(
      isEn
        ? ['Solid', 'Liquid', 'Gas', 'Unknown']
        : ['Rắn', 'Lỏng', 'Khí', 'Chưa rõ'],
      rng,
    );
    return {
      id: `st-${idx}-${el.z}`,
      topic: 'valence_state',
      prompt: isEn
        ? `At ambient conditions (25°C, 1 atm), what state is elemental ${el.symbol} (${el.iupac}) in?`
        : `Ở điều kiện thường (25°C, 1 atm), đơn chất ${el.symbol} (${el.iupac}) ở trạng thái nào?`,
      highlight: el.symbol,
      sublabel: isEn
        ? `${el.iupac} · MP = ${el.mpC} · BP = ${el.bpC}`
        : `${el.vnName} · T°nc = ${el.mpC} · T°sôi = ${el.bpC}`,
      options,
      correctIndex: options.indexOf(answer),
      explanation: isEn
        ? `${el.iupac} (${el.symbol}) is a ${answer.toLowerCase()} at 25°C (melting point ${el.mpC}, boiling point ${el.bpC}).`
        : `${el.iupac} (${el.symbol}) ở trạng thái ${answer.toLowerCase()} ở 25°C (nóng chảy ${el.mpC}, sôi ${el.bpC}).`,
      elementZ: el.z,
    };
  }
  return makeSymbolNameQuestion(el, pool, rng, idx, lang);
}

function makeSolubilityQuestion(
  rng: () => number,
  idx: number,
  lang: Language,
  preferredCationZs?: ReadonlySet<number>,
): QuizQuestion {
  const isEn = lang === 'en';
  const row = SOLUBILITY_ROWS[Math.floor(rng() * SOLUBILITY_ROWS.length)];
  const candidateCationIndices =
    preferredCationZs && preferredCationZs.size > 0
      ? SOLUBILITY_CATIONS.map((c, colIndex) => ({ c, colIndex })).filter(
          ({ c }) => typeof c.z === 'number' && preferredCationZs.has(c.z),
        )
      : [];
  const colIdx =
    candidateCationIndices.length > 0
      ? candidateCationIndices[Math.floor(rng() * candidateCationIndices.length)].colIndex
      : Math.floor(rng() * SOLUBILITY_CATIONS.length);
  const cation = SOLUBILITY_CATIONS[colIdx];
  const code: SolubilityCode = row.values[colIdx];
  const labelMap: Record<SolubilityCode, string> = isEn
    ? {
        T: 'S — Soluble',
        I: 'SS — Slightly soluble',
        K: 'I — Insoluble (precipitate)',
        '–': '– — Decomposes / hydrolyzes',
      }
    : {
        T: 'T — Tan tốt',
        I: 'I — Ít tan',
        K: 'K — Kết tủa (không tan)',
        '–': '– — Không tồn tại / thủy phân',
      };
  const answer = labelMap[code];
  const options = shuffle(Object.values(labelMap), rng);
  return {
    id: `sol-${idx}-${cation.label}-${row.anion}`,
    topic: 'solubility',
    prompt: isEn
      ? 'What is the water solubility (25°C) of the compound formed by this ion pair?'
      : 'Tính tan của hợp chất tạo bởi cặp ion sau trong nước (25°C) là gì?',
    highlight: `${cation.label} + ${row.anion}`,
    sublabel: isEn
      ? 'Based on standard solubility rules (25°C, 1 atm)'
      : 'Theo bảng tính tan SGK (25°C, 1 atm)',
    options,
    correctIndex: options.indexOf(answer),
    explanation: isEn
      ? `Pair ${cation.label} with ${row.anion}: ${getSolubilityNote(code, lang)}.`
      : `Cặp ${cation.label} với ${row.anion}: ${getSolubilityNote(code, lang)}.`,
    elementZ: cation.z,
  };
}

export function generateQuizQuestions(
  scope: QuizScope,
  topic: QuizTopic,
  count: number,
  mistakeZs: number[] = [],
  rng: () => number = Math.random,
  lang: Language = 'vi',
): QuizQuestion[] {
  const pool = getElementsForScope(scope, mistakeZs);
  const safeCount = Math.max(1, Math.min(30, count));
  const poolZSet = new Set(pool.map((el) => el.z));
  const hasSolubilityCationInPool = SOLUBILITY_CATIONS.some(
    (c) => typeof c.z === 'number' && poolZSet.has(c.z),
  );
  const preferredCationZs = scope === 'mistakes' ? poolZSet : undefined;

  const mixedTopics: Array<Exclude<QuizTopic, 'mixed'>> =
    scope === 'mistakes' && !hasSolubilityCationInPool
      ? ['symbol_name', 'atomic_num', 'config', 'position', 'valence_state']
      : ['symbol_name', 'atomic_num', 'config', 'position', 'valence_state', 'solubility'];

  const topicList: Array<Exclude<QuizTopic, 'mixed'>> =
    topic === 'mixed' ? mixedTopics : [topic];

  const orderedPool = shuffle(pool, rng);
  const questions: QuizQuestion[] = [];

  for (let i = 0; i < safeCount; i++) {
    const pickedTopic = topicList[i % topicList.length];
    const el = orderedPool[i % orderedPool.length];
    const distractorPool = pool.length >= 6 ? pool : [...ELEMENTS];

    switch (pickedTopic) {
      case 'symbol_name':
        questions.push(makeSymbolNameQuestion(el, distractorPool, rng, i, lang));
        break;
      case 'atomic_num':
        questions.push(makeAtomicNumQuestion(el, distractorPool, rng, i, lang));
        break;
      case 'config':
        questions.push(makeConfigQuestion(el, distractorPool, rng, i, lang));
        break;
      case 'position':
        questions.push(makePositionQuestion(el, distractorPool, rng, i, lang));
        break;
      case 'valence_state':
        questions.push(makeValenceStateQuestion(el, distractorPool, rng, i, lang));
        break;
      case 'solubility':
        questions.push(makeSolubilityQuestion(rng, i, lang, preferredCationZs));
        break;
    }
  }

  return questions;
}
