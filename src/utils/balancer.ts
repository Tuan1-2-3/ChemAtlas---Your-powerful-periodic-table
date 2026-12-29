import { ELEMENT_BY_SYMBOL } from '../data/elements';

/** Exact rational number backed by BigInt to eliminate floating-point drift. */
export interface Fraction {
  num: bigint;
  den: bigint; // Always > 0
}

function absBig(n: bigint): bigint {
  return n < 0n ? -n : n;
}

export function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return absBig((a / gcdBig(a, b)) * b);
}

function frac(num: bigint, den = 1n): Fraction {
  if (den === 0n) throw new Error('Mẫu số bằng 0');
  if (num === 0n) return { num: 0n, den: 1n };
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = den * sign;
  const g = gcdBig(n, d);
  return { num: n / g, den: d / g };
}

function fracSub(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den - b.num * a.den, a.den * b.den);
}

function fracMul(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.num, a.den * b.den);
}

function fracDiv(a: Fraction, b: Fraction): Fraction {
  return frac(a.num * b.den, a.den * b.num);
}

function formatFraction(f: Fraction): string {
  return f.den === 1n ? f.num.toString() : `${f.num}/${f.den}`;
}

const SUBSCRIPT_MAP: Record<string, string> = {
  '₀': '0',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '₄': '4',
  '₅': '5',
  '₆': '6',
  '₇': '7',
  '₈': '8',
  '₉': '9',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁺': '+',
  '⁻': '-',
};

const TO_SUBSCRIPT = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const TO_SUPERSCRIPT: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '+': '⁺',
  '-': '⁻',
};

export function toSubscript(str: string): string {
  return str.replace(/\d/g, (d) => TO_SUBSCRIPT[Number(d)] ?? d);
}

/**
 * Convert chemical formula index digits into Unicode subscripts strictly 1-to-1
 * so input string length and cursor/caret positions never drift during editing.
 * Leaves leading coefficients, hydrate multipliers, and `^...` ionic charges intact.
 */
export function autoSubscriptInput(raw: string): string {
  const ascii = raw.replace(/[₀-₉]/g, (ch) => SUBSCRIPT_MAP[ch] ?? ch);
  let out = '';
  let inCharge = false;

  for (let i = 0; i < ascii.length; i++) {
    const ch = ascii[i];
    if (ch === '^') {
      inCharge = true;
      out += ch;
      continue;
    }

    if (inCharge) {
      if (/\d/.test(ch)) {
        out += ch;
        continue;
      }
      if (ch === '+' || ch === '-' || ch === '−') {
        out += ch;
        // Keep charge mode open only if sign appeared right after '^' (e.g. Fe^+2)
        inCharge = ascii[i - 1] === '^';
        continue;
      }
      inCharge = false;
    }

    if (/\d/.test(ch)) {
      const prev = out.length > 0 ? out[out.length - 1] : '';
      const shouldSub =
        /[A-Za-z)\]]/.test(prev) || (prev >= '₀' && prev <= '₉');
      out += shouldSub ? (TO_SUBSCRIPT[Number(ch)] ?? ch) : ch;
      continue;
    }

    out += ch;
  }

  // Keep monoatomic ion charge digits written without '^' (e.g. Fe2+, Al3+, S2-) non-subscripted
  return out.replace(
    /(^|[\s+→⇌=>·•*(])([A-Z][a-z]?)([₂-₈])([+-])(?=$|[\s+→⇌=<·•*)\]])/g,
    (_, lead: string, sym: string, subDigit: string, sign: string) =>
      `${lead}${sym}${SUBSCRIPT_MAP[subDigit] ?? subDigit}${sign}`,
  );
}

/**
 * Format an equation or reaction scheme for clean read-only display
 * with Unicode subscripts, ionic superscripts, middle dots, and proper arrows.
 */
export function formatEquationDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  let s = autoSubscriptInput(
    trimmed
      .replace(/[•∙*]/g, '·')
      .replace(/[−–—]/g, '-')
      .replace(/<->|<=>|⇄/g, '⇌')
      .replace(/->|=>|=/g, '→'),
  );

  // Convert explicit caret charges like ^2+, ^2-, ^+, ^- to Unicode superscripts
  s = s.replace(/\^([+-]?\d*[+-]?)/g, (match, spec: string) => {
    const parsed = parseChargeString(spec);
    return parsed === null ? match : formatChargeUnicode(parsed);
  });

  // Convert monoatomic ion charges without '^' like Fe2+, Cr3+, S2- to Unicode superscripts
  s = s.replace(
    /(^|[\s+→⇌·(])([A-Z][a-z]?)([2-8])([+-])(?=$|[\s+→⇌·)\]])/g,
    (match, lead: string, sym: string, digit: string, sign: string) => {
      if (!ELEMENT_BY_SYMBOL.has(sym)) return match;
      const charge = Number(digit) * (sign === '+' ? 1 : -1);
      return `${lead}${sym}${formatChargeUnicode(charge)}`;
    },
  );

  // Convert trailing single ionic sign like H+, OH-, MnO4-, NH4+ to superscript
  s = s.replace(
    /(^|[\s+→⇌·(])([A-Za-z₀-₉()[\]]+)([+-])(?=$|[\s+→⇌·)\]])/g,
    (_, lead: string, body: string, sign: string) =>
      `${lead}${body}${sign === '+' ? '⁺' : '⁻'}`,
  );

  return s;
}

export function formatChargeUnicode(charge: number): string {
  if (charge === 0) return '';
  const abs = Math.abs(charge);
  const sign = charge > 0 ? '⁺' : '⁻';
  if (abs === 1) return sign;
  const digits = String(abs)
    .split('')
    .map((ch) => TO_SUPERSCRIPT[ch] ?? ch)
    .join('');
  return `${digits}${sign}`;
}

export function formatChargeAscii(charge: number): string {
  if (charge === 0) return '';
  const abs = Math.abs(charge);
  const sign = charge > 0 ? '+' : '-';
  return abs === 1 ? sign : `${abs}${sign}`;
}

export type FormulaToken =
  | { kind: 'element'; symbol: string; z: number | null }
  | { kind: 'text'; value: string }
  | { kind: 'sub'; value: string }
  | { kind: 'sup'; value: string };

export type SpeciesStateTag = 's' | 'l' | 'g' | 'aq';

export interface ParsedSpecies {
  raw: string;
  body: string;
  charge: number;
  counts: Record<string, number>;
  isElectron: boolean;
  tokens: FormulaToken[];
  unicodeText: string;
  stateTag?: SpeciesStateTag;
}

export interface BalancedSpecies extends ParsedSpecies {
  coefficient: number;
  variable: string;
  side: 'left' | 'right';
}

export interface ConservationTerm {
  formula: string;
  coefficient: number;
  perMolecule: number;
  subtotal: number;
}

export interface ElementConservationRow {
  symbol: string;
  z: number;
  vnName: string;
  iupac: string;
  leftTerms: ConservationTerm[];
  rightTerms: ConservationTerm[];
  leftTotal: number;
  rightTotal: number;
  balanced: boolean;
}

export interface ChargeConservationSummary {
  leftTerms: Array<{ formula: string; coefficient: number; charge: number; subtotal: number }>;
  rightTerms: Array<{ formula: string; coefficient: number; charge: number; subtotal: number }>;
  leftTotal: number;
  rightTotal: number;
  balanced: boolean;
}

export interface BalanceStep {
  title: string;
  detail: string;
  lines: string[];
}

export interface BalanceSuccess {
  ok: true;
  isReversible: boolean;
  isIonic: boolean;
  reactants: BalancedSpecies[];
  products: BalancedSpecies[];
  elements: ElementConservationRow[];
  charge: ChargeConservationSummary | null;
  steps: BalanceStep[];
  unicodeEquation: string;
  rawInput: string;
}

export interface BalanceFailure {
  ok: false;
  error: string;
  hint?: string;
}

export type BalanceResult = BalanceSuccess | BalanceFailure;

function normalizeEquationInput(raw: string): string {
  let s = raw.trim();
  // Replace minus variants and middle dots
  s = s.replace(/[−–—]/g, '-');
  s = s.replace(/[•∙]/g, '·');
  // Replace Unicode subscripts with regular digits
  s = s.replace(/[₀-₉]/g, (ch) => SUBSCRIPT_MAP[ch] ?? ch);
  // Convert trailing Unicode superscript runs like ²⁺ or ⁻ to ^2+ or ^-
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (run) => {
    const ascii = run
      .split('')
      .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
      .join('');
    if (/^\d*[+-]$/.test(ascii) || /^[+-]\d*$/.test(ascii)) {
      return `^${ascii}`;
    }
    return ascii;
  });
  return s;
}

function parseChargeString(spec: string): number | null {
  const s = spec.trim();
  if (!s) return null;
  if (s === '+') return 1;
  if (s === '-') return -1;
  const m1 = /^(\d+)([+-])$/.exec(s);
  if (m1) {
    const mag = Number(m1[1]);
    return m1[2] === '+' ? mag : -mag;
  }
  const m2 = /^([+-])(\d+)$/.exec(s);
  if (m2) {
    const mag = Number(m2[2]);
    return m2[1] === '+' ? mag : -mag;
  }
  return null;
}

function splitSpeciesOnSide(sideStr: string): string[] {
  const trimmed = sideStr.trim();
  if (!trimmed) return [];
  const parts: string[] = [];
  let buf = '';
  let depthParen = 0;
  let depthBracket = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '(') {
      depthParen++;
      buf += ch;
      continue;
    }
    if (ch === ')') {
      depthParen = Math.max(0, depthParen - 1);
      buf += ch;
      continue;
    }
    if (ch === '[') {
      depthBracket++;
      buf += ch;
      continue;
    }
    if (ch === ']') {
      depthBracket = Math.max(0, depthBracket - 1);
      buf += ch;
      continue;
    }

    if (ch === '+' && depthParen === 0 && depthBracket === 0) {
      const prev = i > 0 ? trimmed[i - 1] : '';
      const next = i + 1 < trimmed.length ? trimmed[i + 1] : '';
      // Keep '+' inside explicit charge annotation like Fe^2+ + H2O or Fe^+ + Cl^-
      const inExplicitCharge = prev === '^' || (/\d/.test(prev) && buf.includes('^') && /\^(\d+)$/.test(buf));
      // Keep '+' when directly attached to a formula without trailing space AND followed by end or whitespace (e.g. "H+ + Cl-")
      const isAttachedIonCharge =
        buf.trim().length > 0 &&
        prev !== ' ' &&
        prev !== '\t' &&
        (next === '' || next === ' ' || next === '\t');

      if (inExplicitCharge || isAttachedIonCharge) {
        buf += ch;
        continue;
      }
      if (buf.trim()) parts.push(buf.trim());
      buf = '';
      continue;
    }

    buf += ch;
  }
  if (buf.trim()) parts.push(buf.trim());
  return parts;
}

function mergeCounts(target: Record<string, number>, src: Record<string, number>, mult: number) {
  for (const [el, cnt] of Object.entries(src)) {
    target[el] = (target[el] ?? 0) + cnt * mult;
  }
}

function tokenizeBody(body: string): FormulaToken[] {
  const tokens: FormulaToken[] = [];
  let i = 0;
  while (i < body.length) {
    const ch = body[i];
    if (/[A-Z]/.test(ch)) {
      let sym = ch;
      if (i + 1 < body.length && /[a-z]/.test(body[i + 1])) {
        sym += body[i + 1];
        i += 2;
      } else {
        i += 1;
      }
      const el = ELEMENT_BY_SYMBOL.get(sym);
      tokens.push({ kind: 'element', symbol: sym, z: el ? el.z : null });
    } else if (/\d/.test(ch)) {
      let num = '';
      while (i < body.length && /\d/.test(body[i])) {
        num += body[i];
        i++;
      }
      // Leading hydrate multiplier (e.g. 5 in ·5H2O) stays normal text, subscripts after symbols/brackets become sub
      const prev = tokens[tokens.length - 1];
      if (prev && (prev.kind === 'element' || (prev.kind === 'text' && /[)\]]$/.test(prev.value)))) {
        tokens.push({ kind: 'sub', value: num });
      } else {
        tokens.push({ kind: 'text', value: num });
      }
    } else if (ch === '·' || ch === '*') {
      tokens.push({ kind: 'text', value: '·' });
      i++;
    } else {
      tokens.push({ kind: 'text', value: ch });
      i++;
    }
  }
  return tokens;
}

function formatUnicodeFromTokens(tokens: FormulaToken[], charge: number): string {
  let out = '';
  for (const tk of tokens) {
    if (tk.kind === 'element') out += tk.symbol;
    else if (tk.kind === 'sub') out += toSubscript(tk.value);
    else if (tk.kind === 'sup') out += tk.value;
    else out += tk.value;
  }
  return out + formatChargeUnicode(charge);
}

export type BalancerLang = 'vi' | 'en';

function parseFormulaSegment(
  segment: string,
  lang: BalancerLang = 'vi',
): { ok: true; counts: Record<string, number> } | { ok: false; error: string } {
  const isEn = lang === 'en';
  const s = segment.trim();
  if (!s) {
    return {
      ok: false,
      error: isEn ? 'A formula segment is empty.' : 'Có phần công thức trống.',
    };
  }

  // Handle hydrate segments separated by · or *
  const hydrateParts = s.split(/[·*]/);
  if (hydrateParts.length > 1) {
    const total: Record<string, number> = {};
    for (let hIdx = 0; hIdx < hydrateParts.length; hIdx++) {
      const part = hydrateParts[hIdx].trim();
      if (!part) {
        return {
          ok: false,
          error: isEn
            ? `Invalid hydrate formula "${s}".`
            : `Công thức ngậm nước "${s}" chưa hợp lệ.`,
        };
      }
      let mult = 1;
      let rest = part;
      const mLead = /^(\d+)(.+)$/.exec(part);
      if (mLead) {
        mult = Number(mLead[1]);
        rest = mLead[2];
        if (!Number.isFinite(mult) || mult <= 0) {
          return {
            ok: false,
            error: isEn
              ? `The hydrate coefficient in "${s}" must be a positive integer.`
              : `Hệ số ngậm nước trong "${s}" phải là số nguyên dương.`,
          };
        }
      }
      const sub = parseFormulaSegment(rest, lang);
      if (!sub.ok) return sub;
      mergeCounts(total, sub.counts, mult);
    }
    return { ok: true, counts: total };
  }

  // Recursive descent parser supporting () and []
  let i = 0;
  function parseGroup(closing: ')' | ']' | null): { ok: true; counts: Record<string, number> } | { ok: false; error: string } {
    const counts: Record<string, number> = {};
    while (i < s.length) {
      const ch = s[i];
      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }
      if (closing && ch === closing) {
        i++;
        return { ok: true, counts };
      }
      if (ch === ')' || ch === ']') {
        return {
          ok: false,
          error: isEn
            ? `Extra closing bracket "${ch}" in formula "${s}".`
            : `Thừa dấu ngoặc "${ch}" trong công thức "${s}".`,
        };
      }
      if (ch === '(' || ch === '[') {
        const closeChar = ch === '(' ? ')' : ']';
        i++;
        const inner = parseGroup(closeChar);
        if (!inner.ok) return inner;
        let numStr = '';
        while (i < s.length && /\d/.test(s[i])) {
          numStr += s[i];
          i++;
        }
        const mult = numStr ? Number(numStr) : 1;
        if (!Number.isFinite(mult) || mult <= 0) {
          return {
            ok: false,
            error: isEn
              ? `Invalid subscript after "${closeChar}" in "${s}".`
              : `Chỉ số sau dấu "${closeChar}" trong "${s}" không hợp lệ.`,
          };
        }
        mergeCounts(counts, inner.counts, mult);
        continue;
      }
      if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        if (i < s.length && /[a-z]/.test(s[i])) {
          sym += s[i];
          i++;
        }
        if (!ELEMENT_BY_SYMBOL.has(sym)) {
          return {
            ok: false,
            error: isEn
              ? `Unrecognized element symbol "${sym}" in "${s}".`
              : `Không nhận diện được ký hiệu nguyên tố "${sym}" trong "${s}".`,
          };
        }
        let numStr = '';
        while (i < s.length && /\d/.test(s[i])) {
          numStr += s[i];
          i++;
        }
        const mult = numStr ? Number(numStr) : 1;
        if (!Number.isFinite(mult) || mult <= 0) {
          return {
            ok: false,
            error: isEn
              ? `Subscript for "${sym}" in "${s}" must be a positive integer.`
              : `Chỉ số của "${sym}" trong "${s}" phải là số nguyên dương.`,
          };
        }
        counts[sym] = (counts[sym] ?? 0) + mult;
        continue;
      }
      return {
        ok: false,
        error: isEn
          ? `Invalid character "${ch}" in formula "${s}".`
          : `Ký tự "${ch}" không hợp lệ trong công thức "${s}".`,
      };
    }

    if (closing) {
      return {
        ok: false,
        error: isEn
          ? `Missing closing bracket "${closing}" in formula "${s}".`
          : `Thiếu dấu ngoặc đóng "${closing}" trong công thức "${s}".`,
      };
    }
    return { ok: true, counts };
  }

  const res = parseGroup(null);
  if (!res.ok) return res;
  if (Object.keys(res.counts).length === 0) {
    return {
      ok: false,
      error: isEn
        ? `Formula "${s}" contains no valid elements.`
        : `Công thức "${s}" không chứa nguyên tố nào.`,
    };
  }
  return res;
}

export function parseSpecies(
  rawSpecies: string,
  lang: BalancerLang = 'vi',
): { ok: true; species: ParsedSpecies } | { ok: false; error: string } {
  const isEn = lang === 'en';
  // Strip optional leading user-typed stoichiometric coefficient (e.g. "2H2O" -> "H2O")
  let cleaned = rawSpecies.trim().replace(/\s+/g, '');
  if (!cleaned) {
    return {
      ok: false,
      error: isEn ? 'An empty species was found in the equation.' : 'Có chất trống trong phương trình.',
    };
  }
  cleaned = cleaned.replace(/^\d+(?=[A-Za-z([])/, '');

  // Handle free electron token for half-reactions: e-, e^-, e
  if (/^e(\^?1?-|\^?-)$/.test(cleaned)) {
    return {
      ok: true,
      species: {
        raw: rawSpecies.trim(),
        body: 'e',
        charge: -1,
        counts: {},
        isElectron: true,
        tokens: [
          { kind: 'text', value: 'e' },
          { kind: 'sup', value: '⁻' },
        ],
        unicodeText: 'e⁻',
      },
    };
  }

  let body = cleaned;
  let charge = 0;

  // Extract & strip state markers like (s), (l), (g), (aq), (r), (k), (dd) at the very end
  let stateTag: SpeciesStateTag | undefined;
  const stateMatch = /\((s|l|g|aq|r|k|dd)\)$/i.exec(body);
  if (stateMatch) {
    const rawTag = stateMatch[1].toLowerCase();
    if (rawTag === 's' || rawTag === 'r') stateTag = 's';
    else if (rawTag === 'l') stateTag = 'l';
    else if (rawTag === 'g' || rawTag === 'k') stateTag = 'g';
    else if (rawTag === 'aq' || rawTag === 'dd') stateTag = 'aq';
    body = body.slice(0, stateMatch.index);
  }

  // Explicit caret charge: e.g. Fe^2+, SO4^2-, MnO4^-, H^+
  const caretMatch = /^(.+)\^([+-]?\d*[+-]?)$/.exec(body);
  if (caretMatch) {
    const parsedCharge = parseChargeString(caretMatch[2]);
    if (parsedCharge === null) {
      return {
        ok: false,
        error: isEn
          ? `Invalid charge notation "^${caretMatch[2]}" in "${rawSpecies}".`
          : `Ký hiệu điện tích "^${caretMatch[2]}" trong "${rawSpecies}" không hợp lệ.`,
      };
    }
    body = caretMatch[1];
    charge = parsedCharge;
  } else {
    // Heuristic for ionic notation without '^':
    // 1) Monoatomic ion with digit: e.g. Fe2+, Fe3+, Cu2+, Al3+, S2-, O2-, N3-
    const monoIon = /^([A-Z][a-z]?)([2-8])([+-])$/.exec(body);
    if (monoIon && ELEMENT_BY_SYMBOL.has(monoIon[1])) {
      body = monoIon[1];
      charge = Number(monoIon[2]) * (monoIon[3] === '+' ? 1 : -1);
    } else if (/([+-])$/.test(body)) {
      // 2) Trailing single '+' or '-' (e.g. H+, OH-, NO3-, MnO4-, NH4+, Cl-, Ag+)
      charge = body.endsWith('+') ? 1 : -1;
      body = body.slice(0, -1);
    }
  }

  const parsed = parseFormulaSegment(body, lang);
  if (!parsed.ok) return parsed;

  const tokens = tokenizeBody(body);
  if (charge !== 0) {
    tokens.push({ kind: 'sup', value: formatChargeUnicode(charge) });
  }

  return {
    ok: true,
    species: {
      raw: rawSpecies.trim(),
      body,
      charge,
      counts: parsed.counts,
      isElectron: false,
      tokens,
      unicodeText: formatUnicodeFromTokens(tokenizeBody(body), charge),
      ...(stateTag ? { stateTag } : {}),
    },
  };
}

function getVariableLabel(index: number): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  if (index < letters.length) return letters[index];
  return `x${index + 1}`;
}

export function balanceEquation(rawInput: string, lang: BalancerLang = 'vi'): BalanceResult {
  const isEn = lang === 'en';
  const normalized = normalizeEquationInput(rawInput);
  if (!normalized) {
    return {
      ok: false,
      error: isEn
        ? 'Please enter a chemical equation to balance.'
        : 'Vui lòng nhập phương trình hóa học cần cân bằng.',
      hint: isEn
        ? 'Example: Fe + O2 -> Fe3O4 or Fe^2+ + MnO4^- + H+ -> Fe^3+ + Mn^2+ + H2O'
        : 'Ví dụ: Fe + O2 -> Fe3O4 hoặc Fe^2+ + MnO4^- + H+ -> Fe^3+ + Mn^2+ + H2O',
    };
  }

  const isReversible = /⇌|<->|<=>|⇄/.test(normalized);
  const arrowParts = normalized.split(/⇌|<->|<=>|⇄|->|=>|→|=/);
  if (arrowParts.length !== 2) {
    return {
      ok: false,
      error: isEn
        ? 'The equation must contain exactly one arrow separating the two sides.'
        : 'Phương trình phải có đúng một mũi tên phân tách hai vế.',
      hint: isEn
        ? 'Use "->", "=", "=>" or "⇌" between reactants and products.'
        : 'Dùng "->", "=", "=>" hoặc "⇌" giữa chất tham gia và sản phẩm.',
    };
  }

  const leftRaw = splitSpeciesOnSide(arrowParts[0]);
  const rightRaw = splitSpeciesOnSide(arrowParts[1]);

  if (leftRaw.length === 0 || rightRaw.length === 0) {
    return {
      ok: false,
      error: isEn
        ? 'Both sides of the equation must contain at least one species.'
        : 'Cả hai vế của phương trình đều phải có ít nhất một chất.',
      hint: isEn
        ? 'Check the reactants (left side) and products (right side).'
        : 'Kiểm tra lại chất tham gia (bên trái) và sản phẩm (bên phải).',
    };
  }

  const reactants: ParsedSpecies[] = [];
  for (const r of leftRaw) {
    const parsed = parseSpecies(r, lang);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    reactants.push(parsed.species);
  }

  const products: ParsedSpecies[] = [];
  for (const p of rightRaw) {
    const parsed = parseSpecies(p, lang);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    products.push(parsed.species);
  }

  const allSpecies = [...reactants, ...products];
  const nReact = reactants.length;
  const nTotal = allSpecies.length;

  // Collect ordered element symbols preserving first appearance
  const elementOrder: string[] = [];
  const elementSet = new Set<string>();
  const leftElementSet = new Set<string>();
  const rightElementSet = new Set<string>();

  reactants.forEach((sp) => {
    Object.keys(sp.counts).forEach((el) => {
      leftElementSet.add(el);
      if (!elementSet.has(el)) {
        elementSet.add(el);
        elementOrder.push(el);
      }
    });
  });
  products.forEach((sp) => {
    Object.keys(sp.counts).forEach((el) => {
      rightElementSet.add(el);
      if (!elementSet.has(el)) {
        elementSet.add(el);
        elementOrder.push(el);
      }
    });
  });

  // Quick validation: ensure every element appears on both sides
  const missingOnRight = [...leftElementSet].filter((el) => !rightElementSet.has(el));
  const missingOnLeft = [...rightElementSet].filter((el) => !leftElementSet.has(el));
  if (missingOnRight.length > 0 || missingOnLeft.length > 0) {
    const msgs: string[] = [];
    if (missingOnRight.length > 0) {
      msgs.push(
        isEn
          ? `Element(s) ${missingOnRight.join(', ')} appear only on the left side`
          : `Nguyên tố ${missingOnRight.join(', ')} chỉ có ở vế trái`,
      );
    }
    if (missingOnLeft.length > 0) {
      msgs.push(
        isEn
          ? `Element(s) ${missingOnLeft.join(', ')} appear only on the right side`
          : `Nguyên tố ${missingOnLeft.join(', ')} chỉ có ở vế phải`,
      );
    }
    return {
      ok: false,
      error: isEn
        ? `${msgs.join('; ')}. Atoms cannot be conserved.`
        : `${msgs.join('; ')}. Không thể bảo toàn nguyên tố.`,
      hint: isEn
        ? 'Check the formulas or add the missing species on the opposite side.'
        : 'Kiểm tra lại công thức hoặc bổ sung chất còn thiếu ở vế đối diện.',
    };
  }

  const isIonic = allSpecies.some((sp) => sp.charge !== 0 || sp.isElectron);

  // Build exact BigInt rational matrix: rows = elements (+ charge if ionic), cols = species
  const rowLabels: string[] = [];
  const matrix: Fraction[][] = [];

  for (const el of elementOrder) {
    rowLabels.push(el);
    matrix.push(
      allSpecies.map((sp, idx) => {
        const cnt = sp.counts[el] ?? 0;
        const signed = idx < nReact ? BigInt(cnt) : BigInt(-cnt);
        return frac(signed);
      }),
    );
  }

  if (isIonic) {
    rowLabels.push(isEn ? 'Charge' : 'Điện tích');
    matrix.push(
      allSpecies.map((sp, idx) => {
        const signed = idx < nReact ? BigInt(sp.charge) : BigInt(-sp.charge);
        return frac(signed);
      }),
    );
  }

  // Build readable linear equation strings BEFORE RREF
  const variables = allSpecies.map((_, i) => getVariableLabel(i));
  const linearEquations = rowLabels.map((label, rIdx) => {
    const lhs: string[] = [];
    const rhs: string[] = [];
    for (let c = 0; c < nTotal; c++) {
      const val = matrix[rIdx][c].num;
      if (val === 0n) continue;
      const absVal = absBig(val);
      const term = absVal === 1n ? variables[c] : `${absVal}${variables[c]}`;
      if (c < nReact) lhs.push(term);
      else rhs.push(term);
    }
    return `${label}: ${lhs.join(' + ') || '0'} = ${rhs.join(' + ') || '0'}`;
  });

  // Gauss-Jordan elimination to RREF
  const numRows = matrix.length;
  const pivotCols: number[] = [];
  let pivotRow = 0;

  for (let col = 0; col < nTotal && pivotRow < numRows; col++) {
    let found = -1;
    for (let r = pivotRow; r < numRows; r++) {
      if (matrix[r][col].num !== 0n) {
        found = r;
        break;
      }
    }
    if (found === -1) continue;

    if (found !== pivotRow) {
      const tmp = matrix[pivotRow];
      matrix[pivotRow] = matrix[found];
      matrix[found] = tmp;
    }

    const pivotVal = matrix[pivotRow][col];
    for (let c = col; c < nTotal; c++) {
      matrix[pivotRow][c] = fracDiv(matrix[pivotRow][c], pivotVal);
    }

    for (let r = 0; r < numRows; r++) {
      if (r === pivotRow || matrix[r][col].num === 0n) continue;
      const factor = matrix[r][col];
      for (let c = col; c < nTotal; c++) {
        matrix[r][c] = fracSub(matrix[r][c], fracMul(factor, matrix[pivotRow][c]));
      }
    }

    pivotCols.push(col);
    pivotRow++;
  }

  const pivotSet = new Set(pivotCols);
  const freeCols: number[] = [];
  for (let c = 0; c < nTotal; c++) {
    if (!pivotSet.has(c)) freeCols.push(c);
  }

  if (freeCols.length === 0) {
    return {
      ok: false,
      error: isEn
        ? 'The equation system only has the trivial zero solution (cannot be balanced).'
        : 'Hệ phương trình chỉ có nghiệm tầm thường (không thể cân bằng).',
      hint: isIonic
        ? isEn
          ? 'Verify the ionic charges (e.g. Fe^2+, MnO4^-, H+) and atom subscripts.'
          : 'Kiểm tra lại điện tích các ion (ví dụ: Fe^2+, MnO4^-, H+) và số nguyên tử.'
        : isEn
          ? 'Check for missing reactants/products or incorrect valences.'
          : 'Kiểm tra xem phương trình có thiếu chất tham gia/sản phẩm hoặc sai hóa trị hay không.',
    };
  }

  if (freeCols.length > 1) {
    return {
      ok: false,
      error: isEn
        ? 'The equation has multiple independent balancing ratios (infinitely many solutions).'
        : 'Phương trình có nhiều hơn một tỉ lệ cân bằng độc lập (hệ vô số nghiệm).',
      hint: isEn
        ? 'Make sure you did not merge multiple independent reactions into one equation.'
        : 'Hãy kiểm tra xem có đang gộp nhiều phản ứng độc lập vào cùng một phương trình không.',
    };
  }

  const freeCol = freeCols[0];
  const rationalSol: Fraction[] = Array.from({ length: nTotal }, () => frac(0n));
  rationalSol[freeCol] = frac(1n);

  for (let r = 0; r < pivotCols.length; r++) {
    const pCol = pivotCols[r];
    rationalSol[pCol] = frac(-matrix[r][freeCol].num, matrix[r][freeCol].den);
  }

  // Flip sign if all non-zero entries are negative
  const nonZero = rationalSol.filter((f) => f.num !== 0n);
  if (nonZero.every((f) => f.num < 0n)) {
    for (let i = 0; i < nTotal; i++) {
      rationalSol[i] = frac(-rationalSol[i].num, rationalSol[i].den);
    }
  }

  // Ensure every stoichiometric coefficient is strictly positive
  if (rationalSol.some((f) => f.num <= 0n)) {
    return {
      ok: false,
      error: isEn
        ? 'No strictly positive integer coefficient set exists for all species.'
        : 'Không tìm được bộ hệ số nguyên dương hợp lệ cho toàn bộ các chất.',
      hint: isEn
        ? 'A species may be on the wrong side of the arrow or have an incorrect charge.'
        : 'Có thể một số chất đang đặt nhầm vế trái/phải hoặc phương trình sai điện tích.',
    };
  }

  // Scale rational solution to smallest positive integers
  let commonDen = 1n;
  for (const f of rationalSol) {
    commonDen = lcmBig(commonDen, f.den);
  }
  let intCoeffs = rationalSol.map((f) => (f.num * commonDen) / f.den);

  let commonGcd = intCoeffs[0];
  for (let i = 1; i < intCoeffs.length; i++) {
    commonGcd = gcdBig(commonGcd, intCoeffs[i]);
  }
  intCoeffs = intCoeffs.map((v) => v / commonGcd);

  const maxSafe = BigInt(Number.MAX_SAFE_INTEGER);
  if (intCoeffs.some((v) => v > maxSafe)) {
    return {
      ok: false,
      error: isEn
        ? 'Balanced coefficients are too large to display accurately.'
        : 'Hệ số cân bằng quá lớn để hiển thị chính xác.',
      hint: isEn
        ? 'Please double-check the subscripts or simplify the species.'
        : 'Vui lòng kiểm tra lại chỉ số hoặc rút gọn các chất trong phương trình.',
    };
  }

  const coeffs = intCoeffs.map((v) => Number(v));

  const balancedReactants: BalancedSpecies[] = reactants.map((sp, i) => ({
    ...sp,
    coefficient: coeffs[i],
    variable: variables[i],
    side: 'left',
  }));
  const balancedProducts: BalancedSpecies[] = products.map((sp, i) => ({
    ...sp,
    coefficient: coeffs[nReact + i],
    variable: variables[nReact + i],
    side: 'right',
  }));

  // Build element conservation verification table
  const elementRows: ElementConservationRow[] = elementOrder.map((sym) => {
    const elInfo = ELEMENT_BY_SYMBOL.get(sym);
    const leftTerms: ConservationTerm[] = [];
    const rightTerms: ConservationTerm[] = [];
    let leftTotal = 0;
    let rightTotal = 0;

    for (const sp of balancedReactants) {
      const perMol = sp.counts[sym] ?? 0;
      if (perMol > 0) {
        const sub = sp.coefficient * perMol;
        leftTotal += sub;
        leftTerms.push({ formula: sp.unicodeText, coefficient: sp.coefficient, perMolecule: perMol, subtotal: sub });
      }
    }
    for (const sp of balancedProducts) {
      const perMol = sp.counts[sym] ?? 0;
      if (perMol > 0) {
        const sub = sp.coefficient * perMol;
        rightTotal += sub;
        rightTerms.push({ formula: sp.unicodeText, coefficient: sp.coefficient, perMolecule: perMol, subtotal: sub });
      }
    }

    return {
      symbol: sym,
      z: elInfo?.z ?? 0,
      vnName: elInfo?.vnName ?? sym,
      iupac: elInfo?.iupac ?? sym,
      leftTerms,
      rightTerms,
      leftTotal,
      rightTotal,
      balanced: leftTotal === rightTotal,
    };
  });

  let chargeSummary: ChargeConservationSummary | null = null;
  if (isIonic) {
    const leftTerms = balancedReactants
      .filter((sp) => sp.charge !== 0)
      .map((sp) => ({
        formula: sp.unicodeText,
        coefficient: sp.coefficient,
        charge: sp.charge,
        subtotal: sp.coefficient * sp.charge,
      }));
    const rightTerms = balancedProducts
      .filter((sp) => sp.charge !== 0)
      .map((sp) => ({
        formula: sp.unicodeText,
        coefficient: sp.coefficient,
        charge: sp.charge,
        subtotal: sp.coefficient * sp.charge,
      }));
    const leftTotal = leftTerms.reduce((acc, t) => acc + t.subtotal, 0);
    const rightTotal = rightTerms.reduce((acc, t) => acc + t.subtotal, 0);
    chargeSummary = {
      leftTerms,
      rightTerms,
      leftTotal,
      rightTotal,
      balanced: leftTotal === rightTotal,
    };
  }

  // Build readable 3-step derivation
  const step1Assignments = [
    ...balancedReactants.map((sp) => `${sp.variable}·${sp.unicodeText}`),
  ].join(' + ');
  const step1Products = [
    ...balancedProducts.map((sp) => `${sp.variable}·${sp.unicodeText}`),
  ].join(' + ');
  const arrowChar = isReversible ? '⇌' : '→';

  const ratioStr = rationalSol.map((f, i) => `${variables[i]} = ${formatFraction(f)}`).join(' · ');
  const finalStr = coeffs.map((c, i) => `${variables[i]} = ${c}`).join(' · ');

  const steps: BalanceStep[] = isEn
    ? [
        {
          title: '1. Assign coefficient variables to each species',
          detail: 'Introduce positive unknowns for all reactants and products.',
          lines: [`${step1Assignments} ${arrowChar} ${step1Products}`],
        },
        {
          title: isIonic
            ? '2. Set up atom & charge conservation equations'
            : '2. Set up atom conservation equations',
          detail: 'Total atoms of each element on the left must equal the right.',
          lines: linearEquations,
        },
        {
          title: '3. Solve ratios & scale to smallest integers',
          detail:
            commonDen > 1n
              ? `Set ${variables[freeCol]} = 1, solve in fractions, then multiply all terms by LCM = ${commonDen.toString()}.`
              : `Set ${variables[freeCol]} = 1 to directly obtain reduced positive integers (GCD = 1).`,
          lines: [
            `Ratio solution: ${ratioStr}`,
            `Reduced coefficients: ${finalStr}`,
          ],
        },
      ]
    : [
        {
          title: '1. Gán biến hệ số cho từng chất',
          detail: 'Đặt ẩn nguyên dương cho các chất tham gia và sản phẩm.',
          lines: [`${step1Assignments} ${arrowChar} ${step1Products}`],
        },
        {
          title: isIonic
            ? '2. Lập hệ phương trình bảo toàn nguyên tố & điện tích'
            : '2. Lập hệ phương trình bảo toàn nguyên tố',
          detail: 'Tổng số nguyên tử mỗi nguyên tố ở vế trái luôn bằng vế phải.',
          lines: linearEquations,
        },
        {
          title: '3. Giải tỉ lệ & quy đồng về số nguyên tối giản',
          detail:
            commonDen > 1n
              ? `Chọn ${variables[freeCol]} = 1, giải ra nghiệm phân số rồi nhân toàn bộ với BCNN = ${commonDen.toString()}.`
              : `Chọn ${variables[freeCol]} = 1, thu được trực tiếp bộ hệ số nguyên dương tối giản (ƯCLN = 1).`,
          lines: [
            `Nghiệm tỉ lệ: ${ratioStr}`,
            `Hệ số tối giản: ${finalStr}`,
          ],
        },
      ];

  const formatSideUnicode = (arr: BalancedSpecies[]) =>
    arr.map((sp) => `${sp.coefficient > 1 ? sp.coefficient : ''}${sp.unicodeText}`).join(' + ');
  const unicodeEquation = `${formatSideUnicode(balancedReactants)} ${arrowChar} ${formatSideUnicode(balancedProducts)}`;

  return {
    ok: true,
    isReversible,
    isIonic,
    reactants: balancedReactants,
    products: balancedProducts,
    elements: elementRows,
    charge: chargeSummary,
    steps,
    unicodeEquation,
    rawInput: rawInput.trim(),
  };
}

export interface EquationPreset {
  category: 'Cơ bản' | 'Oxi hóa – khử' | 'Phức chất' | 'Ion';
  label: string;
  equation: string;
}

export const EQUATION_PRESETS: ReadonlyArray<EquationPreset> = [
  {
    category: 'Cơ bản',
    label: 'Sắt cháy trong oxi',
    equation: 'Fe + O2 -> Fe3O4',
  },
  {
    category: 'Cơ bản',
    label: 'Trung hòa nhôm hydroxide',
    equation: 'Al(OH)3 + H2SO4 -> Al2(SO4)3 + H2O',
  },
  {
    category: 'Oxi hóa – khử',
    label: 'Đồng tác dụng HNO₃ loãng',
    equation: 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O',
  },
  {
    category: 'Oxi hóa – khử',
    label: 'KMnO₄ oxi hóa FeSO₄',
    equation: 'KMnO4 + FeSO4 + H2SO4 -> K2SO4 + MnSO4 + Fe2(SO4)3 + H2O',
  },
  {
    category: 'Oxi hóa – khử',
    label: 'Fe₃O₄ + HNO₃ đặc',
    equation: 'Fe3O4 + HNO3 -> Fe(NO3)3 + NO2 + H2O',
  },
  {
    category: 'Phức chất',
    label: 'K₄[Fe(CN)₆] + KMnO₄',
    equation: 'K4[Fe(CN)6] + KMnO4 + H2SO4 -> K3[Fe(CN)6] + MnSO4 + K2SO4 + H2O',
  },
  {
    category: 'Ion',
    label: 'Fe²⁺ + MnO₄⁻ trong acid',
    equation: 'Fe^2+ + MnO4^- + H^+ -> Fe^3+ + Mn^2+ + H2O',
  },
  {
    category: 'Ion',
    label: 'Cr₂O₇²⁻ + Fe²⁺ trong acid',
    equation: 'Cr2O7^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H2O',
  },
];
