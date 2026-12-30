import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import express, { type Request, type Response, type NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_FAST_AI_MODELS,
  ModelCooldownTracker,
  parseConfiguredAiModels,
  runWithModelFallback,
  type SupportedThinkingLevel,
} from './server/aiFallback.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type Language = 'vi' | 'en';
type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
type QuizScope = 'first20' | 'common36' | 'groupA' | 'all118' | 'mistakes';
type QuizTopic =
  | 'mixed'
  | 'symbol_name'
  | 'atomic_num'
  | 'config'
  | 'position'
  | 'valence_state'
  | 'solubility'
  | 'calculation'
  | 'redox_electro'
  | 'real_life';

interface GeneratedQuestionRaw {
  prompt?: unknown;
  highlight?: unknown;
  sublabel?: unknown;
  topic?: unknown;
  difficulty?: unknown;
  options?: unknown;
  correctIndex?: unknown;
  explanation?: unknown;
  elementZ?: unknown;
}

const VALID_DIFFICULTIES_VI: Record<Difficulty, string> = {
  easy: 'Dễ (Nhận biết: khái niệm cơ bản, ký hiệu, tên IUPAC, số hiệu Z, trạng thái thường, ĐKC/ĐKTC, nhận diện phản ứng đơn giản)',
  medium: 'Trung bình (Thông hiểu: cấu hình electron, xu hướng biến đổi tuần hoàn, tính tan, tính mol/khối lượng/nồng độ 1–2 bước, nhận biết ion/khí quen thuộc)',
  hard: 'Khó (Vận dụng: ngoại lệ cấu hình e⁻ Cr/Cu/Mo/Ag/Au, sơ đồ ô lượng tử & số e⁻ độc thân, bài toán chất dư–hết, quy tắc α & E°, phản ứng oxi hóa–khử, kết hợp ĐKC/ĐKTC)',
  expert: 'Rất khó / Nâng cao (Vận dụng cao kiểu HSG/ĐGNL: bài toán nhiều bước kết hợp bảo toàn electron/khối lượng/điện tích, nhiệt động/áp suất, ngoại lệ hóa học sâu, bẫy câu chữ tinh tế)',
};

const VALID_DIFFICULTIES_EN: Record<Difficulty, string> = {
  easy: 'Easy (Recall: core concepts, chemical symbols, IUPAC names, atomic number Z, standard states, SATP/STP molar volume, simple reaction types)',
  medium: 'Medium (Comprehension: electron configurations, periodic trends, solubility rules, 1–2 step mole/mass/concentration math, common ion/gas tests)',
  hard: 'Hard (Application: Aufbau exceptions Cr/Cu/Mo/Ag/Au, orbital box diagrams & unpaired electrons, limiting reagent math, standard reduction potentials E° & diagonal rule, redox balancing, SATP/STP)',
  expert: 'Expert (Advanced / Olympiad: multi-step stoichiometry with electron/mass/charge conservation, pressure/thermodynamic concepts, deep inorganic exceptions, subtle conceptual traps)',
};

const VALID_SCOPES_VI: Record<QuizScope, string> = {
  first20: 'Ưu tiên 20 nguyên tố đầu (H đến Ca)',
  common36: 'Ưu tiên 36 nguyên tố phổ biến (H đến Kr)',
  groupA: 'Ưu tiên các nguyên tố nhóm A (IA–VIIIA)',
  all118: 'Toàn bộ 118 nguyên tố hóa học (bao gồm cả kim loại chuyển tiếp, Lanthanide, Actinide)',
  mistakes: 'Ưu tiên ôn sâu các nguyên tố học sinh vừa làm sai',
};

const VALID_SCOPES_EN: Record<QuizScope, string> = {
  first20: 'Focus on the first 20 elements (H through Ca)',
  common36: 'Focus on the first 36 common elements (H through Kr)',
  groupA: 'Focus on main-group elements (Groups 1–2, 13–18 / IA–VIIIA)',
  all118: 'All 118 elements (including transition metals, lanthanides, and actinides)',
  mistakes: 'Prioritize elements the learner previously got wrong',
};

const VALID_TOPICS_VI: Record<QuizTopic, string> = {
  mixed: 'Tổng hợp đa dạng: kết hợp đều cả ký hiệu/tên, cấu hình e⁻ & ô lượng tử, xu hướng tuần hoàn, tính tan & nhận biết, bài toán mol/nồng độ ĐKC–ĐKTC, oxi hóa–khử & E°, và ứng dụng thực tế',
  symbol_name: 'Ký hiệu hóa học, tên IUPAC chuẩn GDPT 2018 và tên Việt quen thuộc, nguồn gốc tên gọi',
  atomic_num: 'Số hiệu nguyên tử Z, số proton/electron, đồng vị bền và nguyên tử khối trung bình',
  config: 'Cấu hình electron, lớp e⁻, quy tắc Hund/Pauli, số electron độc thân và ngoại lệ (Cr, Cu, Ag, Au, Pd...)',
  position: 'Vị trí trong bảng tuần hoàn (chu kì, nhóm A/B, khối s/p/d/f) và quy luật biến đổi tuần hoàn (bán kính, χ, I₁, tính KL/PK)',
  valence_state: 'Hóa trị phổ biến, số oxi hóa, trạng thái đơn chất ở nhiệt độ/áp suất khác nhau (25°C, 100°C, thăng hoa...)',
  solubility: 'Bảng tính tan (25°C, 1 atm), kết tủa đặc trưng, hiện tượng nhận biết ion/khí, màu ngọn lửa và màu chỉ thị pH',
  calculation: 'Tính toán hóa học: phân tử khối (kể cả muối ngậm nước), mol & thể tích khí ĐKC (24,79 L/mol) vs ĐKTC (22,4 L/mol), nồng độ Cₘ/C%, pha loãng, chất dư/hết',
  redox_electro: 'Dãy hoạt động kim loại, dãy điện hóa thế điện cực chuẩn E°, quy tắc α, phản ứng oxi hóa–khử và cân bằng electron',
  real_life: 'Ứng dụng đời sống, công nghiệp, môi trường, an toàn hóa chất và vai trò sinh học của các nguyên tố/hợp chất',
};

const VALID_TOPICS_EN: Record<QuizTopic, string> = {
  mixed: 'Diverse mix: symbols/names, electron configurations & orbitals, periodic trends, solubility & qualitative tests, mole/concentration SATP–STP math, redox & E°, and real-world applications',
  symbol_name: 'Chemical symbols, standard IUPAC element names, and etymology',
  atomic_num: 'Atomic number Z, proton/electron counts, stable isotopes, and average atomic mass',
  config: 'Electron configurations, shells, Hund/Pauli rules, unpaired electrons, and Aufbau exceptions (Cr, Cu, Ag, Au, Pd...)',
  position: 'Periodic table position (period, group, s/p/d/f block) and periodic trends (atomic radius, electronegativity χ, ionization energy I₁, metallic/nonmetallic character)',
  valence_state: 'Common valences, oxidation states, and physical states at various temperatures/pressures (25°C, 100°C, sublimation...)',
  solubility: 'Solubility table (25°C, 1 atm), characteristic precipitates, ion/gas qualitative tests, flame colors, and pH indicators',
  calculation: 'Chemical calculations: molar mass (including hydrates), moles & gas volume at SATP (24.79 L/mol) vs STP (22.4 L/mol), molarity/mass percent, dilution, limiting reagent',
  redox_electro: 'Metal activity series, standard reduction potentials E°, spontaneous redox prediction (diagonal rule), and redox electron balancing',
  real_life: 'Everyday, industrial, environmental, lab safety, and biological applications of elements and compounds',
};

const QUESTION_SCHEMA_VI = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'Nội dung câu hỏi rõ ràng, ngắn gọn, tự nhiên bằng tiếng Việt, dùng chỉ số dưới/trên Unicode (H₂SO₄, Fe³⁺, 24,79 L/mol).',
      },
      highlight: {
        type: 'string',
        description: 'Từ khóa, công thức hoặc biểu thức ngắn nổi bật hiển thị lớn (có thể để rỗng nếu không cần).',
      },
      sublabel: {
        type: 'string',
        description: 'Gợi ý ngữ cảnh ngắn 1 dòng (ví dụ: ĐKC: 25°C, 1 bar · Vₘ = 24,79 L/mol).',
      },
      topic: {
        type: 'string',
        description: 'Nhãn chủ đề ngắn bằng tiếng Việt (ví dụ: Cấu hình e⁻, Tính toán ĐKC, Điện hóa E°, Thực tiễn...).',
      },
      options: {
        type: 'array',
        items: { type: 'string' },
        description: 'Đúng 4 phương án trả lời khác nhau hoàn toàn, hợp lý và có tính gây nhiễu sư phạm tốt.',
      },
      correctIndex: {
        type: 'integer',
        description: 'Chỉ số của đáp án đúng duy nhất (0, 1, 2 hoặc 3).',
      },
      explanation: {
        type: 'string',
        description: 'Giải thích chi tiết, dễ hiểu, có công thức/các bước tính nếu là bài toán.',
      },
      elementZ: {
        type: 'integer',
        description: 'Số hiệu nguyên tử Z (1–118) của nguyên tố chính được nhắc tới, hoặc 0 nếu câu hỏi tổng hợp nhiều nguyên tố.',
      },
    },
    required: ['prompt', 'options', 'correctIndex', 'explanation', 'topic'],
  },
};

const QUESTION_SCHEMA_EN = {
  type: 'array',
  items: {
    type: 'object',
    properties: {
      prompt: {
        type: 'string',
        description: 'Clear, concise, natural multiple-choice question in English using Unicode subscripts/superscripts (H₂SO₄, Fe³⁺, 24.79 L/mol).',
      },
      highlight: {
        type: 'string',
        description: 'Optional short keyword, formula, or expression shown prominently (leave empty if unnecessary).',
      },
      sublabel: {
        type: 'string',
        description: 'Short 1-line context hint (e.g. SATP: 25°C, 1 bar · Vₘ = 24.79 L/mol).',
      },
      topic: {
        type: 'string',
        description: 'Short topic label in English (e.g. Electron config, SATP math, Electrochemistry E°, Real life...).',
      },
      options: {
        type: 'array',
        items: { type: 'string' },
        description: 'Exactly 4 distinct, plausible answer choices with strong pedagogical distractors.',
      },
      correctIndex: {
        type: 'integer',
        description: 'Zero-based index of the single correct option (0, 1, 2, or 3).',
      },
      explanation: {
        type: 'string',
        description: 'Clear, thorough explanation in English including formulas/steps for calculation items.',
      },
      elementZ: {
        type: 'integer',
        description: 'Atomic number Z (1–118) of the primary element referenced, or 0 if multi-element.',
      },
    },
    required: ['prompt', 'options', 'correctIndex', 'explanation', 'topic'],
  },
};

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function getApiErrorInfo(err: unknown, lang: Language): { status: number; message: string } {
  const isEn = lang === 'en';
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  if (statusMatch === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(raw)) {
    return {
      status: 403,
      message: isEn
        ? 'The Gemini API key is invalid or lacks permission. Please verify it in Settings > Secrets.'
        : 'Khóa API Gemini chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra khóa trong mục Settings > Secrets.',
    };
  }
  if (statusMatch === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(raw)) {
    return {
      status: 429,
      message: isEn
        ? 'All configured AI models temporarily hit rate limits (429). Please wait a moment and try again, or switch to offline quiz mode.'
        : 'Các mô hình AI chính và dự phòng đều tạm chạm hạn mức (429). Vui lòng đợi ít giây rồi thử lại hoặc dùng chế độ câu hỏi offline nhanh.',
    };
  }
  if (statusMatch === 404 || /NOT_FOUND/i.test(raw)) {
    return {
      status: 404,
      message: isEn
        ? 'Requested AI model was not found. Please try again later.'
        : 'Không tìm thấy mô hình AI yêu cầu. Vui lòng thử lại sau.',
    };
  }
  if (statusMatch === 504 || /AI_TIMEOUT/i.test(raw)) {
    return {
      status: 504,
      message: isEn
        ? 'All AI models timed out. Please try again in a moment.'
        : 'Các mô hình AI đều phản hồi quá thời gian chờ. Vui lòng thử lại sau giây lát.',
    };
  }
  return {
    status: 500,
    message: isEn
      ? 'Could not generate AI questions right now. Please try again or switch to offline quiz mode.'
      : 'Không thể tạo bộ câu hỏi từ AI lúc này. Vui lòng thử lại hoặc chuyển sang chế độ offline nhanh.',
  };
}

const AI_TIMEOUT_MS = 22_000;
const COMPOUND_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const COMPOUND_CACHE_MAX_ENTRIES = 150;
const AI_MODELS = parseConfiguredAiModels(process.env.GEMINI_FALLBACK_MODELS);
const FAST_AI_MODELS = parseConfiguredAiModels(
  process.env.GEMINI_FALLBACK_MODELS,
  DEFAULT_FAST_AI_MODELS,
);
const aiCooldownTracker = new ModelCooldownTracker();

function logAiFailover(
  route: string,
  info: { failedModel: string; nextModel?: string; reason: string; cooldownMs: number; error: unknown },
): void {
  const secs = Math.round(info.cooldownMs / 1000);
  const detail = info.error instanceof Error ? info.error.message : String(info.error ?? '');
  if (info.nextModel) {
    console.info(
      `[ai-fallback] ${route}: ${info.failedModel} failed (${info.reason}: ${detail.slice(0, 80)}), cooling down ${secs}s -> trying ${info.nextModel}`,
    );
  } else {
    console.warn(
      `[ai-fallback] ${route}: ${info.failedModel} failed (${info.reason}: ${detail.slice(0, 80)}), cooling down ${secs}s (no more backups)`,
    );
  }
}

let cachedAiClient: { apiKey: string; client: GoogleGenAI } | null = null;
function getAiClient(apiKey: string): GoogleGenAI {
  if (!cachedAiClient || cachedAiClient.apiKey !== apiKey) {
    cachedAiClient = {
      apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
    };
  }
  return cachedAiClient.client;
}

async function withTimeout<T>(promise: Promise<T>, ms = AI_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error('AI_TIMEOUT')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

class BoundedTtlCache<T> {
  private map = new Map<string, { value: T; expiresAt: number }>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(maxEntries: number, ttlMs: number) {
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  get(key: string): T | undefined {
    const entry = this.map.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.map.delete(key);
      return undefined;
    }
    // Refresh recency (simple LRU behavior)
    this.map.delete(key);
    this.map.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T): void {
    if (this.map.has(key)) this.map.delete(key);
    if (this.map.size >= this.maxEntries) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) this.map.delete(oldestKey);
    }
    this.map.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}

const resolveCache = new BoundedTtlCache<{ englishName: string; isChemical: boolean }>(
  COMPOUND_CACHE_MAX_ENTRIES,
  COMPOUND_CACHE_TTL_MS,
);
const summaryCache = new BoundedTtlCache<{
  model: string;
  fallbackUsed?: boolean;
  summary: Record<string, unknown>;
}>(COMPOUND_CACHE_MAX_ENTRIES, COMPOUND_CACHE_TTL_MS);

const ENV_ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
);

function isAllowedOrigin(origin: string, req: Request): boolean {
  if (ENV_ALLOWED_ORIGINS.has(origin)) return true;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  const hostname = parsed.hostname.toLowerCase();
  // Same-origin match against Host / X-Forwarded-Host
  const forwardedHost = String(req.headers['x-forwarded-host'] ?? '').split(',')[0].trim();
  const requestHost = (forwardedHost || String(req.headers.host ?? '')).split(':')[0].toLowerCase();
  if (requestHost && hostname === requestHost) return true;

  // Local dev & Capacitor Android/iOS shells
  if (parsed.protocol === 'capacitor:' && hostname === 'localhost') return true;
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') return true;

  // Hosted preview & production domains
  if (
    hostname.endsWith('.run.app') ||
    hostname.endsWith('.aistudio.google.com') ||
    hostname.endsWith('.ai.studio')
  ) {
    return parsed.protocol === 'https:';
  }
  return false;
}

function createRateLimiter(options: { windowMs: number; max: number; label: string }) {
  const buckets = new Map<string, number[]>();
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [ip, hits] of buckets.entries()) {
      const fresh = hits.filter((t) => t > cutoff);
      if (fresh.length === 0) buckets.delete(ip);
      else buckets.set(ip, fresh);
    }
  }, 5 * 60 * 1000);
  cleanupTimer.unref?.();

  return (req: Request, res: Response, next: NextFunction) => {
    const forwarded = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    const clientKey = forwarded || req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const prev = buckets.get(clientKey) ?? [];
    const recent = prev.filter((t) => t > cutoff);
    if (recent.length >= options.max) {
      const retryAfterSec = Math.max(1, Math.ceil((recent[0] + options.windowMs - now) / 1000));
      const lang: Language =
        req.body && typeof req.body === 'object' && (req.body as Record<string, unknown>).lang === 'en'
          ? 'en'
          : 'vi';
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error:
          lang === 'en'
            ? `Too many requests to ${options.label}. Please wait ${retryAfterSec}s and try again.`
            : `Bạn gửi yêu cầu quá nhanh tới ${options.label}. Vui lòng đợi ${retryAfterSec} giây rồi thử lại.`,
      });
      return;
    }
    recent.push(now);
    buckets.set(clientKey, recent);
    next();
  };
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function extractJsonArray(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf('[');
    const end = candidate.lastIndexOf(']');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error('AI response is not valid JSON.');
  }
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Safe security headers (no X-Frame-Options so iframe preview works cleanly)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const apiLimiter = createRateLimiter({ windowMs: 60_000, max: 120, label: 'API' });
  const aiLimiter = createRateLimiter({ windowMs: 60_000, max: 25, label: 'AI' });

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      if (isAllowedOrigin(origin, req)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
      } else if (req.method === 'OPTIONS') {
        res.status(403).end();
        return;
      }
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  }, apiLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'chematlas-api' });
  });

  app.post('/api/quiz/generate', aiLimiter, async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const lang: Language = body.lang === 'en' ? 'en' : 'vi';
    const isEn = lang === 'en';

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: isEn
          ? 'No Gemini API key configured on the server (Settings > Secrets). You can add a key or use offline quiz mode.'
          : 'Chưa có khóa API Gemini trên máy chủ (Settings > Secrets). Bạn có thể thử lại sau khi gắn khóa hoặc dùng chế độ offline nhanh.',
      });
      return;
    }

    const validDiffs = isEn ? VALID_DIFFICULTIES_EN : VALID_DIFFICULTIES_VI;
    const validScopes = isEn ? VALID_SCOPES_EN : VALID_SCOPES_VI;
    const validTopics = isEn ? VALID_TOPICS_EN : VALID_TOPICS_VI;

    const difficultyRaw = String(body.difficulty ?? 'medium');
    const difficulty: Difficulty =
      difficultyRaw in validDiffs ? (difficultyRaw as Difficulty) : 'medium';

    const scopeRaw = String(body.scope ?? 'all118');
    const scope: QuizScope = scopeRaw in validScopes ? (scopeRaw as QuizScope) : 'all118';

    const topicRaw = String(body.topic ?? 'mixed');
    const topic: QuizTopic = topicRaw in validTopics ? (topicRaw as QuizTopic) : 'mixed';

    const countNum = Number(body.count ?? 5);
    const count = Number.isFinite(countNum) ? Math.max(3, Math.min(12, Math.round(countNum))) : 5;

    const mistakeSymbols = Array.isArray(body.mistakeSymbols)
      ? body.mistakeSymbols
          .filter((s): s is string => typeof s === 'string')
          .map((s) => s.trim().slice(0, 12))
          .filter(Boolean)
          .slice(0, 20)
      : [];

    const avoidPrompts = Array.isArray(body.avoidPrompts)
      ? body.avoidPrompts
          .filter((s): s is string => typeof s === 'string')
          .map((s) => s.trim().slice(0, 90))
          .filter(Boolean)
          .slice(0, 15)
      : [];

    const ai = getAiClient(apiKey);

    const systemInstruction = isEn
      ? [
          'You are an exceptional chemistry educator fluent in modern IUPAC nomenclature and international curricula (SATP: 25°C / 1 bar with Vₘ = 24.79 L/mol; clearly distinguished from classic STP: 0°C / 1 atm with Vₘ = 22.4 L/mol).',
          'Task: Generate a RICH, DIVERSE, SCIENTIFICALLY RIGOROUS, and engaging set of multiple-choice chemistry questions in English.',
          'Mandatory rules:',
          '1. Double-check EVERY calculation, electron count, oxidation state, balanced equation, standard reduction potential E°, and final answer before emitting output.',
          '2. Every question must have EXACTLY 4 completely distinct options and 1 unambiguously correct answer; distractors should reflect realistic student misconceptions.',
          '3. Format chemical formulas using Unicode subscripts/superscripts (e.g., H₂SO₄, CuSO₄·5H₂O, Fe³⁺, SO₄²⁻, Cr₂O₇²⁻, 3d⁶ 4s²) and standard English decimal points (e.g., 24.79 L/mol).',
          '4. Vary question styles — mix real-world context, short quantitative calculations, periodic trend reasoning, Aufbau exceptions, "which statement is FALSE" items, and clear explanations.',
          '5. Return strictly a JSON array matching the requested schema with NO markdown fences or extra prose.',
        ].join('\n')
      : [
          'Bạn là giáo viên Hóa học THPT xuất sắc tại Việt Nam, am hiểu sâu sắc chương trình GDPT 2018 (tên nguyên tố chuẩn IUPAC: Hydrogen, Sodium, Iron, Copper, Oxygen, Chlorine..., ĐKC 25°C / 1 bar có Vₘ = 24,79 L/mol; phân biệt rõ với ĐKTC cũ 0°C / 1 atm có Vₘ = 22,4 L/mol).',
          'Nhiệm vụ: Tạo bộ câu hỏi trắc nghiệm Hóa học thật PHONG PHÚ, ĐA DẠNG GÓC HỎI, CHÍNH XÁC KHOA HỌC TUYỆT ĐỐI và hấp dẫn.',
          'Quy tắc bắt buộc:',
          '1. Tự kiểm tra lại MỌI phép tính toán, số electron, số oxi hóa, phương trình hóa học, thế điện cực chuẩn E° và đáp án trước khi xuất kết quả.',
          '2. Mỗi câu hỏi phải có ĐÚNG 4 phương án KHÁC NHAU hoàn toàn, chỉ có 1 đáp án đúng duy nhất; các phương án nhiễu phải tinh tế, sát lỗi sai thường gặp của học sinh.',
          '3. Trình bày công thức hóa học bằng chỉ số dưới/trên Unicode (ví dụ: H₂SO₄, CuSO₄·5H₂O, Fe³⁺, SO₄²⁻, Cr₂O₇²⁻, 3d⁶ 4s²), dấu phẩy thập phân kiểu Việt khi viết trong lời văn (ví dụ: 24,79 L/mol).',
          '4. Không lặp lại cùng một khuôn câu hỏi liên tiếp — hãy xen kẽ tình huống thực tế, bài toán ngắn, suy luận xu hướng tuần hoàn, ngoại lệ cấu hình e⁻, câu hỏi đúng/sai kiểu "phát biểu nào SAI", và giải thích ngắn gọn rõ ràng.',
          '5. Trả về đúng mảng JSON theo schema được yêu cầu, KHÔNG thêm markdown hay chữ thừa ngoài JSON.',
        ].join('\n');

    const promptParts = isEn
      ? [
          `Generate exactly ${count} multiple-choice chemistry questions in English.`,
          `- Difficulty: ${validDiffs[difficulty]}`,
          `- Element scope: ${validScopes[scope]}`,
          `- Target topic: ${validTopics[topic]}`,
        ]
      : [
          `Hãy tạo chính xác ${count} câu hỏi trắc nghiệm Hóa học bằng tiếng Việt.`,
          `- Mức độ: ${validDiffs[difficulty]}`,
          `- Phạm vi nguyên tố: ${validScopes[scope]}`,
          `- Chủ đề trọng tâm: ${validTopics[topic]}`,
        ];

    if (scope === 'mistakes' && mistakeSymbols.length > 0) {
      promptParts.push(
        isEn
          ? `- Elements the learner recently missed (focus on common traps for these): ${mistakeSymbols.join(', ')}`
          : `- Danh sách nguyên tố học sinh hay làm sai (ưu tiên xoáy sâu kiến thức dễ nhầm): ${mistakeSymbols.join(', ')}`,
      );
    }
    if (avoidPrompts.length > 0) {
      promptParts.push(
        isEn
          ? `- Avoid repeating these recent prompts: ${avoidPrompts.join(' | ')}`
          : `- Tránh lặp lại các câu hỏi đã hỏi gần đây: ${avoidPrompts.join(' | ')}`,
      );
    }
    promptParts.push(
      isEn
        ? `Diversification seed: ${Date.now()}-${Math.floor(Math.random() * 10000)} (pick fresh combinations of elements, reactions, and question styles).`
        : `Mã đa dạng hóa lượt tạo: ${Date.now()}-${Math.floor(Math.random() * 10000)} (hãy chọn tổ hợp nguyên tố, phản ứng và dạng câu mới mẻ).`,
    );

    const thinkingLevel: SupportedThinkingLevel =
      difficulty === 'expert' || difficulty === 'hard' ? 'high' : 'medium';

    try {
      const { value: cleaned, model: usedModel, fallbackUsed } = await runWithModelFallback({
        models: AI_MODELS,
        tracker: aiCooldownTracker,
        desiredThinking: thinkingLevel,
        primaryTimeoutMs: 18_000,
        fallbackTimeoutMs: 18_000,
        onFailover: (info) => logAiFailover('/api/quiz/generate', info),
        execute: async ({ model, thinkingLevel: modelThinking, timeoutMs }) => {
          const interaction = await withTimeout(
            ai.interactions.create({
              model,
              system_instruction: systemInstruction,
              input: promptParts.join('\n'),
              store: false,
              ...(modelThinking ? { generation_config: { thinking_level: modelThinking } } : {}),
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: isEn ? QUESTION_SCHEMA_EN : QUESTION_SCHEMA_VI,
              },
            }),
            timeoutMs,
          );

          const rawText = interaction.output_text ?? '';
          if (!rawText.trim()) {
            throw new Error('EMPTY_AI_RESPONSE');
          }

          const parsed = extractJsonArray(rawText);
          if (!Array.isArray(parsed) || parsed.length === 0) {
            throw new Error('INVALID_AI_FORMAT');
          }

          const validQuestions = (parsed as GeneratedQuestionRaw[])
            .map((item, idx) => {
              const prompt = sanitizeString(item.prompt, 520);
              const explanation = sanitizeString(item.explanation, 640);
              const options = Array.isArray(item.options)
                ? item.options.map((o) => sanitizeString(o, 220)).filter(Boolean)
                : [];
              const uniqueOpts = new Set(options);
              const correctIndex = Number(item.correctIndex);

              if (
                !prompt ||
                !explanation ||
                options.length !== 4 ||
                uniqueOpts.size !== 4 ||
                !Number.isInteger(correctIndex) ||
                correctIndex < 0 ||
                correctIndex > 3
              ) {
                return null;
              }

              const zRaw = Number(item.elementZ);
              const elementZ =
                Number.isInteger(zRaw) && zRaw >= 1 && zRaw <= 118 ? zRaw : undefined;

              return {
                id: `ai-${Date.now()}-${idx}`,
                topic: 'ai' as const,
                topicLabel: sanitizeString(item.topic, 40) || (isEn ? 'AI Mixed' : 'Tổng hợp AI'),
                difficulty,
                prompt,
                highlight: sanitizeString(item.highlight, 80) || undefined,
                sublabel: sanitizeString(item.sublabel, 120) || undefined,
                options,
                correctIndex,
                explanation,
                elementZ,
                source: 'ai' as const,
              };
            })
            .filter((q): q is NonNullable<typeof q> => q !== null);

          if (validQuestions.length === 0) {
            throw new Error('NO_VALID_QUESTIONS');
          }
          return validQuestions;
        },
      });

      res.json({
        model: usedModel,
        fallbackUsed,
        difficulty,
        questions: cleaned,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMPTY_AI_RESPONSE') {
        res.status(502).json({
          error: isEn
            ? 'AI returned an empty response. Please try again.'
            : 'AI không trả về nội dung câu hỏi. Vui lòng thử lại.',
        });
        return;
      }
      if (err instanceof Error && err.message === 'INVALID_AI_FORMAT') {
        res.status(502).json({
          error: isEn
            ? 'AI returned an unexpected format. Please try generating again.'
            : 'Định dạng câu hỏi từ AI chưa đúng. Vui lòng thử tạo lại.',
        });
        return;
      }
      if (err instanceof Error && err.message === 'NO_VALID_QUESTIONS') {
        res.status(502).json({
          error: isEn
            ? 'Generated questions did not pass validation (4 unique choices). Please try again.'
            : 'Bộ câu hỏi AI tạo ra chưa đạt chuẩn 4 đáp án hợp lệ. Vui lòng thử tạo lại.',
        });
        return;
      }
      const { status, message } = getApiErrorInfo(err, lang);
      console.error('[api/quiz/generate]', status, err instanceof Error ? err.message : err);
      res.status(status).json({ error: message });
    }
  });

  const RESOLVE_COMPOUND_SCHEMA = {
    type: 'object',
    properties: {
      englishName: {
        type: 'string',
        description: 'Canonical English common name or IUPAC name suitable for PubChem search (empty string if not a real chemical substance).',
      },
      isChemical: {
        type: 'boolean',
        description: 'True if the query refers to a chemical compound, element, ion, or molecule.',
      },
    },
    required: ['englishName', 'isChemical'],
  };

  function buildCompoundSummarySchema() {
    return {
      type: 'object',
      properties: {
        displayName: { type: 'string' },
        overview: { type: 'string' },
        appearance: { type: 'string' },
        solubility: { type: 'string' },
        functionalGroups: { type: 'array', items: { type: 'string' } },
        characteristics: { type: 'array', items: { type: 'string' } },
        applications: { type: 'array', items: { type: 'string' } },
        safetySummary: { type: 'string' },
        ghsTags: { type: 'array', items: { type: 'string' } },
        storageNote: { type: 'string' },
      },
      required: [
        'displayName',
        'overview',
        'appearance',
        'solubility',
        'functionalGroups',
        'characteristics',
        'applications',
        'safetySummary',
        'ghsTags',
        'storageNote',
      ],
    };
  }

  function extractJsonObject(rawText: string): unknown {
    const trimmed = rawText.trim();
    const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
    const candidate = fenced ? fenced[1].trim() : trimmed;
    try {
      return JSON.parse(candidate);
    } catch {
      const start = candidate.indexOf('{');
      const end = candidate.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(candidate.slice(start, end + 1));
      }
      throw new Error('AI response is not valid JSON object.');
    }
  }

  function sanitizeStringList(val: unknown, maxItems: number, maxLen: number): string[] {
    if (!Array.isArray(val)) return [];
    return val
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim().slice(0, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }

  app.post('/api/compound/resolve', aiLimiter, async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const lang: Language = body.lang === 'en' ? 'en' : 'vi';
    const isEn = lang === 'en';
    const query = sanitizeString(body.query, 140);

    if (!query) {
      res.status(400).json({ error: isEn ? 'Missing compound query.' : 'Thiếu tên chất cần tra cứu.' });
      return;
    }

    const cacheKey = query.toLowerCase();
    const cached = resolveCache.get(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: isEn
          ? 'No Gemini API key configured on the server.'
          : 'Chưa cấu hình khóa API Gemini trên máy chủ.',
      });
      return;
    }

    const ai = getAiClient(apiKey);

    try {
      const { value: payload } = await runWithModelFallback({
        models: FAST_AI_MODELS,
        tracker: aiCooldownTracker,
        desiredThinking: 'minimal',
        primaryTimeoutMs: 6_000,
        fallbackTimeoutMs: 6_000,
        onFailover: (info) => logAiFailover('/api/compound/resolve', info),
        execute: async ({ model, thinkingLevel, timeoutMs }) => {
          const interaction = await withTimeout(
            ai.interactions.create({
              model,
              system_instruction:
                'You convert chemical compound names from any language (especially Vietnamese, common names, or formulas) into the single best canonical English name recognized by PubChem. Return strictly JSON matching the schema.',
              input: `Compound query: ${query}`,
              store: false,
              ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: RESOLVE_COMPOUND_SCHEMA,
              },
            }),
            timeoutMs,
          );

          const parsed = extractJsonObject(interaction.output_text ?? '') as {
            englishName?: unknown;
            isChemical?: unknown;
          };
          const englishName = sanitizeString(parsed.englishName, 120);
          const isChemical = Boolean(parsed.isChemical && englishName);
          return { englishName, isChemical };
        },
      });

      resolveCache.set(cacheKey, payload);
      res.json(payload);
    } catch (err) {
      const { status, message } = getApiErrorInfo(err, lang);
      console.error('[api/compound/resolve]', status, err instanceof Error ? err.message : err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/compound/summarize', aiLimiter, async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const lang: Language = body.lang === 'en' ? 'en' : 'vi';
    const isEn = lang === 'en';
    const rawComp = (body.compound ?? {}) as Record<string, unknown>;

    const title = sanitizeString(rawComp.title, 140);
    const molecularFormula = sanitizeString(rawComp.molecularFormula, 80);
    if (!title && !molecularFormula) {
      res.status(400).json({
        error: isEn ? 'Missing compound metadata.' : 'Thiếu thông tin hợp chất để tóm tắt.',
      });
      return;
    }

    const summaryCacheKey = `${lang}::${title.toLowerCase()}::${molecularFormula.toLowerCase()}::${sanitizeString(rawComp.cas, 40)}`;
    const cachedSummary = summaryCache.get(summaryCacheKey);
    if (cachedSummary) {
      res.json(cachedSummary);
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: isEn
          ? 'AI summary is unavailable because no Gemini API key is configured on the server.'
          : 'Chưa thể tạo tóm tắt AI vì máy chủ chưa có khóa API Gemini.',
      });
      return;
    }

    const facts = [
      `Name: ${title}`,
      rawComp.iupacName ? `IUPAC Name: ${sanitizeString(rawComp.iupacName, 180)}` : '',
      molecularFormula ? `Molecular Formula: ${molecularFormula}` : '',
      rawComp.molecularWeight ? `Molecular Weight: ${sanitizeString(rawComp.molecularWeight, 40)} g/mol` : '',
      rawComp.cas ? `CAS: ${sanitizeString(rawComp.cas, 40)}` : '',
      rawComp.boilingPoint ? `Boiling Point (PubChem): ${sanitizeString(rawComp.boilingPoint, 100)}` : '',
      rawComp.meltingPoint ? `Melting Point (PubChem): ${sanitizeString(rawComp.meltingPoint, 100)}` : '',
      rawComp.density ? `Density (PubChem): ${sanitizeString(rawComp.density, 100)}` : '',
      rawComp.solubility ? `Solubility (PubChem): ${sanitizeString(rawComp.solubility, 140)}` : '',
      rawComp.appearance ? `Appearance (PubChem): ${sanitizeString(rawComp.appearance, 140)}` : '',
      rawComp.ghsSignalWord ? `GHS Signal Word: ${sanitizeString(rawComp.ghsSignalWord, 40)}` : '',
      Array.isArray(rawComp.ghsHazards) && rawComp.ghsHazards.length > 0
        ? `GHS Statements: ${sanitizeStringList(rawComp.ghsHazards, 4, 100).join(' | ')}`
        : '',
      rawComp.wikiExtract ? `Reference Extract: ${sanitizeString(rawComp.wikiExtract, 550)}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const ai = getAiClient(apiKey);

    const systemInstruction = isEn
      ? [
          'You are a concise chemistry reference editor. Output strictly JSON matching the schema in natural scientific English.',
          'Ground all numeric properties (formula, molar mass, boiling/melting point, density, solubility, CAS, GHS) in the supplied facts. Do not invent numbers. Use Unicode subscripts (C₅H₇NO₂, H₂SO₄).',
          'Field limits: overview (2 short sentences), appearance (1 short phrase), solubility (1 short phrase or empty string if unknown), functionalGroups (1-4 short labels), characteristics (2-4 crisp bullets), applications (3-4 crisp bullets), safetySummary (1-2 short sentences), ghsTags (up to 4 short tags), storageNote (1 short sentence).',
        ].join('\n')
      : [
          'Bạn là biên tập viên sổ tay Hóa học súc tích. Trả về đúng JSON theo schema bằng tiếng Việt tự nhiên, chuẩn GDPT 2018 (tên IUPAC kèm tên Việt quen thuộc nếu phổ biến).',
          'Bám sát tuyệt đối số liệu PubChem/Wikipedia được cung cấp; không bịa số điểm sôi, nóng chảy hay CAS. Dùng chỉ số dưới Unicode (C₅H₇NO₂, H₂SO₄) và dấu phẩy thập phân tự nhiên (ví dụ: 2,0 × 10⁴ mg/L ở 25 °C).',
          'Giới hạn ngắn gọn: overview (2 câu ngắn), appearance (1 cụm ngắn), solubility (1 cụm ngắn hoặc chuỗi rỗng nếu chưa có dữ liệu), functionalGroups (1-4 nhãn ngắn), characteristics (2-4 ý ngắn), applications (3-4 ý ngắn), safetySummary (1-2 câu ngắn), ghsTags (tối đa 4 nhãn ngắn), storageNote (1 câu ngắn).',
        ].join('\n');

    try {
      const { value: summary, model: usedModel, fallbackUsed } = await runWithModelFallback({
        models: FAST_AI_MODELS,
        tracker: aiCooldownTracker,
        desiredThinking: 'minimal',
        primaryTimeoutMs: 18_000,
        fallbackTimeoutMs: 18_000,
        onFailover: (info) => logAiFailover('/api/compound/summarize', info),
        execute: async ({ model, thinkingLevel, timeoutMs }) => {
          const interaction = await withTimeout(
            ai.interactions.create({
              model,
              system_instruction: systemInstruction,
              input: `Summarize the following chemical compound strictly in ${isEn ? 'English' : 'Vietnamese'}:\n\n${facts}`,
              store: false,
              ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: buildCompoundSummarySchema(),
              },
            }),
            timeoutMs,
          );

          const parsed = extractJsonObject(interaction.output_text ?? '') as Record<string, unknown>;
          const builtSummary = {
            lang,
            displayName: sanitizeString(parsed.displayName, 140) || title,
            overview: sanitizeString(parsed.overview, 640),
            appearance: sanitizeString(parsed.appearance, 220),
            solubility: sanitizeString(parsed.solubility, 180) || undefined,
            functionalGroups: sanitizeStringList(parsed.functionalGroups, 4, 48),
            characteristics: sanitizeStringList(parsed.characteristics, 5, 220),
            applications: sanitizeStringList(parsed.applications, 6, 220),
            safetySummary: sanitizeString(parsed.safetySummary, 420),
            ghsTags: sanitizeStringList(parsed.ghsTags, 5, 48),
            storageNote: sanitizeString(parsed.storageNote, 220),
          };

          if (!builtSummary.overview) {
            throw new Error('EMPTY_AI_SUMMARY');
          }
          return builtSummary;
        },
      });

      const payload = { model: usedModel, fallbackUsed, summary };
      summaryCache.set(summaryCacheKey, payload);
      res.json(payload);
    } catch (err) {
      if (err instanceof Error && err.message === 'EMPTY_AI_SUMMARY') {
        res.status(502).json({
          error: isEn
            ? 'AI returned an empty compound summary. Please try again.'
            : 'AI không trả về nội dung tóm tắt. Vui lòng thử lại.',
        });
        return;
      }
      const { status, message } = getApiErrorInfo(err, lang);
      console.error('[api/compound/summarize]', status, err instanceof Error ? err.message : err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : undefined,
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result?.code) {
            next();
            return;
          }
          const patched = result.code.replace(
            /const createWebSocketModuleRunnerTransport\s*=\s*\([^)]*\)\s*=>\s*\{/,
            'const createWebSocketModuleRunnerTransport = () => ({ connect: async () => {}, disconnect: async () => {}, send: () => {} }); const _unusedCreateWsTransport = (options) => {',
          );
          res.type('application/javascript').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const gzipCache = new Map<string, Buffer>();

    const setStaticCacheHeader = (res: Response, filePath: string) => {
      const rel = path.relative(distDir, filePath).replace(/\\/g, '/');
      if (rel === 'index.html' || rel === 'sw.js' || rel === 'manifest.webmanifest') {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (rel.startsWith('assets/') && /-[a-zA-Z0-9_-]{6,}\./.test(path.basename(rel))) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      }
    };

    // Lightweight built-in gzip compression for compressible static assets
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      const acceptEncoding = String(req.headers['accept-encoding'] ?? '');
      if (!acceptEncoding.includes('gzip')) {
        next();
        return;
      }
      const reqPath = req.path === '/' ? '/index.html' : req.path;
      const ext = path.extname(reqPath).toLowerCase();
      const mime = MIME_TYPES[ext];
      if (!mime) {
        next();
        return;
      }
      const safePath = path.resolve(distDir, `.${reqPath}`);
      if (!safePath.startsWith(distDir + path.sep) || !fs.existsSync(safePath)) {
        next();
        return;
      }
      const stat = fs.statSync(safePath);
      if (!stat.isFile() || stat.size < 1024 || stat.size > 1_500_000) {
        next();
        return;
      }
      const cacheKey = `${safePath}:${stat.mtimeMs}`;
      const cachedGz = gzipCache.get(cacheKey);
      if (cachedGz) {
        setStaticCacheHeader(res, safePath);
        res.setHeader('Content-Type', mime);
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.end(cachedGz);
        return;
      }
      fs.readFile(safePath, (readErr, buf) => {
        if (readErr) {
          next();
          return;
        }
        zlib.gzip(buf, (gzErr, gzBuf) => {
          if (gzErr) {
            next();
            return;
          }
          if (gzipCache.size > 80) {
            const firstKey = gzipCache.keys().next().value;
            if (firstKey !== undefined) gzipCache.delete(firstKey);
          }
          gzipCache.set(cacheKey, gzBuf);
          setStaticCacheHeader(res, safePath);
          res.setHeader('Content-Type', mime);
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          res.end(gzBuf);
        });
      });
    });

    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => setStaticCacheHeader(res, filePath),
      }),
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      setStaticCacheHeader(res, indexFile);
      res.sendFile(indexFile);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
