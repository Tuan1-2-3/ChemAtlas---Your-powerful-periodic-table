import { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  Flame,
  FlaskConical,
  GitCompareArrows,
  Grid3X3,
  Keyboard,
  Palette,
  Scale,
  ScrollText,
  Search,
  Sparkles,
} from 'lucide-react';
import { ELEMENT_BY_SYMBOL } from '../data/elements';
import { useI18n } from '../i18n/I18nContext';
import { useIsTouchDevice } from '../hooks/useIsTouchDevice';
import type { AppView } from '../types/chemistry';
import { getQuickSearchShortcut } from '../utils/desktopOs';
import { CATEGORY_STYLES } from '../utils/theme';
import { BohrAtom } from './BohrAtom';

interface GuideViewProps {
  onNavigateView: (view: AppView) => void;
  onOpenSearch: () => void;
  onTryTemperature: (tempC: number) => void;
  onTryExceptions: () => void;
  onTryElement: (z: number) => void;
  onTryComparePair: (pair: [number, number]) => void;
  onTryCompound: (query: string) => void;
  onTryBalancer: (equation: string) => void;
  onTrySolubility: (anion: string, cation: string) => void;
  appearanceControl?: React.ReactNode;
}

const STEP_NAV: ReadonlyArray<{ num: string; labelVi: string; labelEn: string; href: string }> = [
  { num: '01', labelVi: 'Nhiệt độ & Áp suất', labelEn: 'Temp & Pressure', href: '#step-01' },
  { num: '02', labelVi: 'Bohr & Ô lượng tử', labelEn: 'Bohr & Orbitals', href: '#step-02' },
  { num: '03', labelVi: 'Sổ tay & So sánh', labelEn: 'Handbook & Compare', href: '#step-03' },
  { num: '04', labelVi: 'Tra cứu chất 2D/3D', labelEn: 'Compounds 2D/3D', href: '#step-04' },
  { num: '05', labelVi: 'Cân bằng & Mol', labelEn: 'Balancer & Moles', href: '#step-05' },
  { num: '06', labelVi: 'Phụ lục & Bảng màu', labelEn: 'Appendix & Themes', href: '#step-06' },
  { num: '07', labelVi: 'Máy tính & Luyện tập', labelEn: 'Calc & Practice', href: '#step-07' },
];

const SYNTAX_EXAMPLES: ReadonlyArray<{ syntax: string; syntaxEn?: string; meaningVi: string; meaningEn: string; sample: string }> = [
  { syntax: '->  hoặc  =', syntaxEn: '->  or  =', meaningVi: 'Mũi tên một chiều', meaningEn: 'One-way reaction arrow', sample: 'Fe + O₂ → Fe₃O₄' },
  { syntax: '⇌  hoặc  <->', syntaxEn: '⇌  or  <->', meaningVi: 'Phản ứng thuận nghịch', meaningEn: 'Reversible reaction', sample: 'N₂ + 3H₂ ⇌ 2NH₃' },
  { syntax: '^2+  /  ^2-', meaningVi: 'Điện tích ion (số mũ)', meaningEn: 'Ion charge (superscript)', sample: 'Cr₂O₇²⁻ + Fe²⁺' },
  { syntax: 'e^-', meaningVi: 'Electron tự do', meaningEn: 'Free electron', sample: 'Fe³⁺ + e⁻ → Fe²⁺' },
  { syntax: '·  hoặc  *', syntaxEn: '·  or  *', meaningVi: 'Muối ngậm nước', meaningEn: 'Hydrate salt', sample: 'CuSO₄·5H₂O → CuSO₄ + 5H₂O' },
];

const STATIC_SHORTCUTS: ReadonlyArray<{ keys: string; descVi: string; descEn: string }> = [
  { keys: '↑  /  ↓', descVi: 'Tăng / giảm nhiệt độ hoặc áp suất trong ô nhập', descEn: 'Increment / decrement temp or pressure input' },
  { keys: 'Shift + ↑ / ↓', descVi: 'Nhích nhanh ×10 (cả khi giữ Shift bấm − / +)', descEn: 'Step ×10 faster (also Shift-click − / +)' },
  { keys: '←  /  →', descVi: 'Chuyển nguyên tố (thẻ Bohr) hoặc thẻ Flashcard', descEn: 'Previous / next element or flashcard' },
  { keys: 'Space', descVi: 'Lật mặt trước / mặt sau của Flashcard', descEn: 'Flip flashcard front / back' },
  { keys: 'Enter', descVi: 'Xác nhận giá trị vừa gõ ở ô nhiệt độ / áp suất', descEn: 'Commit typed temperature / pressure value' },
  { keys: 'Esc', descVi: 'Hủy số đang gõ dở hoặc đóng hộp thoại trên cùng', descEn: 'Cancel draft input or close top dialog' },
];

const SAMPLE_IONIC_EQ = 'Cr2O7^2- + Fe^2+ + H^+ -> Cr^3+ + Fe^3+ + H2O';

export function GuideView({
  onNavigateView,
  onOpenSearch,
  onTryTemperature,
  onTryExceptions,
  onTryElement,
  onTryComparePair,
  onTryCompound,
  onTryBalancer,
  onTrySolubility,
  appearanceControl,
}: GuideViewProps) {
  const { isEn, t } = useI18n();
  const isTouch = useIsTouchDevice();
  const shortcuts = useMemo(
    () => [
      {
        keys: getQuickSearchShortcut(),
        descVi: 'Mở Tìm kiếm nhanh từ bất kì đâu',
        descEn: 'Open Quick Search anywhere',
      },
      ...STATIC_SHORTCUTS,
    ],
    [],
  );
  const iron = ELEMENT_BY_SYMBOL.get('Fe');

  return (
    <div className="space-y-4">
      {/* Intro Hero & Step Roadmap */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <div className="accent-text inline-flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              {t('Cẩm nang thực hành · 7 bước', 'Interactive Guide · 7 Steps')}
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-950 sm:text-[26px] dark:text-white">
              {t('Làm quen nhanh qua ví dụ trực tiếp', 'Learn Quickly with Live Examples')}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {t('Mỗi bước đều kèm sẵn tình huống thực tế và nút ', 'Each step includes a real example and a ')}
              <strong className="font-bold text-slate-900 dark:text-white">
                {t('Thử ngay', 'Try now')}
              </strong>{' '}
              {t('để mở thẳng công cụ thật trong bảng tuần hoàn.', 'button that launches the live tool.')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {appearanceControl}
            <button
              type="button"
              onClick={() => onNavigateView('table')}
              className="accent-btn inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-bold shadow-sm whitespace-nowrap shrink-0"
            >
              {t('Vào bảng tuần hoàn', 'Open periodic table')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Horizontal step anchor navigation */}
        <nav
          aria-label={t('Nhảy nhanh tới từng bước hướng dẫn', 'Jump to guide step')}
          className="soft-scroll mt-4 flex items-center gap-2 overflow-x-auto pb-1"
        >
          {STEP_NAV.map((step) => (
            <a
              key={step.num}
              href={step.href}
              className="glass-tonal inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-white/85 whitespace-nowrap shrink-0 dark:text-slate-200 dark:hover:bg-slate-800/80"
            >
              <span className="accent-text font-mono text-[11px] font-extrabold tabular-nums">
                {step.num}
              </span>
              <span>{isEn ? step.labelEn : step.labelVi}</span>
            </a>
          ))}
        </nav>
      </section>

      {/* STEP 01 — Periodic Table Overlays & Temperature */}
      <section id="step-01" className="glass-panel scroll-mt-24 rounded-3xl p-5 sm:p-6">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                01
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {t('Đổi lớp phủ & chỉnh nhiệt độ, áp suất', 'Switch Overlays & Temp / Pressure Deck')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Explore 5 table overlays: <strong className="font-semibold text-slate-900 dark:text-white">Category, s/p/d/f Block, Electroneg., Temp &amp; Pressure</strong>, and <strong className="font-semibold text-slate-900 dark:text-white">Origin</strong>. In <strong className="font-semibold text-slate-900 dark:text-white">Temp &amp; Pressure</strong>, switch <span className="font-mono font-semibold">°C / °F / K</span>, type directly, nudge <span className="font-mono font-semibold">±1° / ±10°</span>
                  {!isTouch && (
                    <> (hold <kbd className="glass-tonal rounded px-1 py-0.5 font-mono text-[10.5px] font-bold">Shift</kbd> for ×10)</>
                  )}
                  , jump to <strong className="font-semibold text-slate-900 dark:text-white">SATP</strong> (25°C · 1 bar, 24.79 L/mol) or <strong className="font-semibold text-slate-900 dark:text-white">STP</strong> (0°C · 1 atm, 22.4 L/mol), and slide pressure logarithmically across <span className="font-mono font-semibold">0.01–100 atm</span>.
                </>
              ) : (
                <>
                  Bảng tuần hoàn có 5 lớp phủ: <strong className="font-semibold text-slate-900 dark:text-white">Phân loại, Khối s/p/d/f, Độ âm điện, Nhiệt độ &amp; Áp suất</strong> và <strong className="font-semibold text-slate-900 dark:text-white">Nguồn gốc</strong>. Trong mục <strong className="font-semibold text-slate-900 dark:text-white">Nhiệt độ &amp; Áp suất</strong>, bạn có thể đổi thang <span className="font-mono font-semibold">°C / °F / K</span>, gõ số trực tiếp, nhích <span className="font-mono font-semibold">±1° / ±10°</span>
                  {!isTouch && (
                    <> (giữ <kbd className="glass-tonal rounded px-1 py-0.5 font-mono text-[10.5px] font-bold">Shift</kbd> để nhân ×10)</>
                  )}
                  , chọn nhanh <strong className="font-semibold text-slate-900 dark:text-white">ĐKC</strong> (25°C · 1 bar, 24,79 L/mol) hoặc <strong className="font-semibold text-slate-900 dark:text-white">ĐKTC</strong> (0°C · 1 atm, 22,4 L/mol), và kéo thanh áp suất logarit <span className="font-mono font-semibold">0.01–100 atm</span>.
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTryTemperature(100)}
                className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <Flame className="h-3.5 w-3.5" />
                {t('Thử ngay ở 100°C', 'Try at 100°C')}
              </button>
              <button
                type="button"
                onClick={onTryExceptions}
                className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {t('Lọc Ngoại lệ e⁻ (‡)', 'Filter e⁻ Exceptions (‡)')}
              </button>
            </div>
          </div>

          <div className="glass-tonal rounded-2xl p-4 lg:col-span-5">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {t('Ví dụ thực tế · Trạng thái ở 100°C', 'Live Example · Phase at 100°C')}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center font-mono">
              <div className="rounded-xl border border-slate-300/80 bg-white/75 p-2.5 dark:border-slate-600/60 dark:bg-slate-900/60">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Z=26</div>
                <div className="text-lg font-extrabold text-slate-900 dark:text-white">Fe</div>
                <div className="text-[10.5px] font-sans font-semibold text-slate-700 dark:text-slate-200">{t('Rắn', 'Solid')}</div>
              </div>
              <div className="rounded-xl border border-sky-300/90 bg-sky-100/85 p-2.5 dark:border-sky-400/40 dark:bg-sky-500/20">
                <div className="text-[10px] text-sky-800 dark:text-sky-200">Z=80</div>
                <div className="text-lg font-extrabold text-sky-950 dark:text-sky-100">Hg</div>
                <div className="text-[10.5px] font-sans font-semibold text-sky-900 dark:text-sky-200">{t('Lỏng', 'Liquid')}</div>
              </div>
              <div className="rounded-xl border border-rose-300/90 bg-rose-100/85 p-2.5 dark:border-rose-400/40 dark:bg-rose-500/20">
                <div className="text-[10px] text-rose-800 dark:text-rose-200">Z=35</div>
                <div className="text-lg font-extrabold text-rose-950 dark:text-rose-100">Br</div>
                <div className="text-[10.5px] font-sans font-semibold text-rose-900 dark:text-rose-200">{t('Khí (sôi 58.8°C)', 'Gas (bp 58.8°C)')}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STEP 02 — Interactive Bohr Inspector */}
      <section id="step-02" className="glass-panel scroll-mt-24 rounded-3xl p-5 sm:p-6">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          <div className="glass-tonal flex flex-col items-center gap-4 rounded-2xl p-4 sm:flex-row lg:col-span-5 lg:order-1">
            {iron && (
              <BohrAtom
                symbol={iron.symbol}
                shells={iron.shells}
                accentColor={CATEGORY_STYLES[iron.category].accent}
                size={112}
                animate={false}
              />
            )}
            <div className="min-w-0 text-center sm:text-left">
              <div className="font-mono text-xs font-bold text-slate-500 tabular-nums dark:text-slate-400">
                {isEn ? 'Z = 26 · Iron' : 'Z = 26 · Sắt (Iron)'}
              </div>
              <div className="accent-text mt-0.5 font-mono text-sm font-bold">
                [Ar] 3d⁶ 4s²
              </div>
              <div className="mt-1.5 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-200">
                K=2 · L=8 · M=14 · N=2
              </div>
              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {t('Hóa trị II, III · Aᵣ = 55.845', 'Valence II, III · Aᵣ = 55.845')}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:order-2">
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                02
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {isTouch
                  ? t('Chạm vào nguyên tố để soi mô hình Bohr', 'Tap any Element to Inspect Bohr Model')
                  : t('Bấm vào nguyên tố để soi mô hình Bohr', 'Inspect Bohr Model & Orbital Boxes')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Every tile, handbook row, and balanced equation symbol opens a detailed card with the <strong className="font-semibold text-slate-900 dark:text-white">K–Q electron shell model</strong>, an <strong className="font-semibold text-slate-900 dark:text-white">Orbitals</strong> tab (Hund/Pauli filling &amp; unpaired electron count), full configuration, and oxidation states.
                  {isTouch ? (
                    <> Swipe horizontally left/right inside the card to step cleanly through Z±1.</>
                  ) : (
                    <> Press <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[11px] font-bold">←</kbd> <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[11px] font-bold">→</kbd> to step through all 118 elements.</>
                  )}
                </>
              ) : (
                <>
                  Mỗi ô trên bảng, dòng trong Sổ tay hay ký hiệu trong kết quả cân bằng đều mở được thẻ chi tiết kèm <strong className="font-semibold text-slate-900 dark:text-white">mô hình lớp electron K–Q</strong>, tab <strong className="font-semibold text-slate-900 dark:text-white">Ô lượng tử</strong> (quy tắc Hund/Pauli, đếm e⁻ độc thân), cấu hình đầy đủ và số oxi hóa.
                  {isTouch ? (
                    <> Trên điện thoại, bạn có thể vuốt ngang trái/phải ngay trong thẻ để chuyển nhanh nguyên tố Z±1.</>
                  ) : (
                    <> Dùng phím mũi tên <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[11px] font-bold">←</kbd> <kbd className="glass-tonal rounded px-1.5 py-0.5 font-mono text-[11px] font-bold">→</kbd> để duyệt liên tiếp 118 nguyên tố.</>
                  )}
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTryElement(26)}
                className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                {t('Mở thẻ chi tiết Fe', 'Open Fe element card')}
              </button>
              <button
                type="button"
                onClick={() => onTryElement(29)}
                className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t('Xem ngoại lệ Cu (Z=29)', 'See exception Cu (Z=29)')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* STEP 03 — Handbook & Side-by-Side Comparison */}
      <section id="step-03" className="glass-panel scroll-mt-24 rounded-3xl p-5 sm:p-6">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                03
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {t('Tra cứu Sổ tay & tự chọn cặp So sánh', 'Handbook Search & Side-by-Side Compare')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  In <strong className="font-semibold text-slate-900 dark:text-white">Handbook</strong>, filter by category, block, or origin and sort ascending/descending by Aᵣ, χ, MP, BP, or density (gases in <span className="font-mono">g/L</span> normalize automatically to <span className="font-mono">g/cm³</span> when sorting). Use <strong className="font-semibold text-slate-900 dark:text-white">Compare</strong> to line up any 4 elements side by side.
                </>
              ) : (
                <>
                  Trong <strong className="font-semibold text-slate-900 dark:text-white">Sổ tay</strong>, bạn có thể tìm tiếng Việt không dấu (vd. <em>luu huynh</em>), lọc theo nhóm và sắp xếp tăng/giảm theo Aᵣ, χ, T°nc, T°sôi hay khối lượng riêng (chất khí <span className="font-mono">g/L</span> được tự quy đổi chuẩn sang <span className="font-mono">g/cm³</span> khi sắp xếp). Mục <strong className="font-semibold text-slate-900 dark:text-white">So sánh</strong> luôn để trống lúc mới truy cập để bạn tự chọn tối đa 4 nguyên tố.
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTryComparePair([11, 17])}
                className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <GitCompareArrows className="h-3.5 w-3.5" />
                {t('Thử so sánh Na & Cl', 'Try comparing Na & Cl')}
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('handbook')}
                className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t('Mở Sổ tay 118 nguyên tố', 'Open 118 Elements Handbook')}
              </button>
            </div>
          </div>

          <div className="glass-tonal rounded-2xl p-4 lg:col-span-5">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {t('Ví dụ đối chiếu · Độ âm điện (χ Pauling)', 'Comparison Example · Electronegativity (χ)')}
            </div>
            <div className="mt-2.5 space-y-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-7 font-mono font-bold text-slate-800 dark:text-slate-100">Na</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <div className="h-full w-[23%] rounded-full bg-amber-500" />
                </div>
                <span className="w-10 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">0.93</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-7 font-mono font-bold text-slate-800 dark:text-slate-100">Cl</span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                  <div className="h-full w-[79%] rounded-full bg-indigo-500" />
                </div>
                <span className="w-10 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">3.16</span>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-900/8 pt-2 dark:border-white/8">
                <span className="font-semibold text-slate-600 dark:text-slate-300">{t('Chu kì 3', 'Period 3')}</span>
                <span className="text-slate-600 dark:text-slate-300">
                  {t('Kim loại mạnh ↔ Phi kim mạnh', 'Strong metal ↔ Strong nonmetal')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STEP 04 — Compound Lookup 2D/3D, Offline Favorites & AI Summary */}
      <section id="step-04" className="glass-panel scroll-mt-24 rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                04
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {t('Tra cứu hợp chất 2D/3D, Lưu yêu thích & Tóm tắt AI', 'Compound 2D/3D Lookup, Favorites & AI Summary')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Search any compound by English/Vietnamese name, formula, CAS, or CID — directly in <strong className="font-semibold text-slate-900 dark:text-white">Compounds</strong> or via <strong className="font-semibold text-slate-900 dark:text-white">Quick Search</strong>. Inspect auto-cropped 2D structures, rotate interactive 3D models (<strong className="font-semibold text-slate-900 dark:text-white">Ball &amp; Stick</strong> or <strong className="font-semibold text-slate-900 dark:text-white">Space-Filling CPK</strong>, pinch/scroll zoom, fullscreen, PNG export), star favorites for offline viewing, and send the formula in 1 tap to <strong className="font-semibold text-slate-900 dark:text-white">Calculator</strong> for molar mass &amp; %m.
                </>
              ) : (
                <>
                  Tra mọi hợp chất theo tên tiếng Việt/Anh, công thức, CAS hoặc PubChem CID — ngay trong mục <strong className="font-semibold text-slate-900 dark:text-white">Tra cứu chất</strong> hoặc từ <strong className="font-semibold text-slate-900 dark:text-white">Tìm kiếm nhanh</strong>. Xem ảnh cấu tạo 2D sắc nét, xoay mô hình 3D tương tác (chế độ <strong className="font-semibold text-slate-900 dark:text-white">Cầu &amp; Que</strong> hoặc <strong className="font-semibold text-slate-900 dark:text-white">Đặc CPK</strong>, phóng to/thu nhỏ, toàn màn hình, xuất PNG), bấm sao lưu vào máy để xem lại cả khi offline, và bấm <strong className="font-semibold text-slate-900 dark:text-white">Tính M &amp; %m</strong> để chuyển thẳng sang Máy tính.
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTryCompound('aspirin')}
                className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {t('Thử tra Aspirin 2D/3D', 'Try Aspirin 2D/3D')}
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('compounds')}
                className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t('Mở trang Tra cứu chất', 'Open Compound Lookup')}
              </button>
            </div>
          </div>

          <div className="glass-tonal rounded-2xl p-4 lg:col-span-5">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {t('Ví dụ tra cứu · Aspirin (CID 2244)', 'Lookup Example · Aspirin (CID 2244)')}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-xs">
              <div className="glass-well rounded-xl p-2.5">
                <div className="font-sans text-[10px] text-slate-500 dark:text-slate-400">{t('Công thức', 'Formula')}</div>
                <div className="mt-0.5 text-sm font-bold text-slate-950 dark:text-white">C₉H₈O₄</div>
              </div>
              <div className="glass-well rounded-xl p-2.5">
                <div className="font-sans text-[10px] text-slate-500 dark:text-slate-400">{t('Phân tử khối', 'Molar mass')}</div>
                <div className="mt-0.5 text-sm font-bold text-slate-950 tabular-nums dark:text-white">180.16 g/mol</div>
              </div>
              <div className="glass-well col-span-2 rounded-xl p-2.5 font-sans text-[11.5px] text-slate-700 dark:text-slate-200">
                {t(
                  '2D sắc nét · 3D Cầu & Que / CPK · Lưu yêu thích offline · Tóm tắt AI VI/EN',
                  'Crisp 2D · 3D Ball & Stick / CPK · Offline favorites · Bilingual AI summary',
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STEP 05 — Equation Balancer with Auto-Subscripts */}
      <section id="step-05" className="glass-panel scroll-mt-24 rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                05
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {t('Cân bằng phương trình tự hạ chỉ số', 'Auto-Subscript Equation Balancer')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Type plain numbers like <span className="font-mono font-semibold">Cu + HNO3</span> — subscripts format automatically, state labels <span className="font-mono font-semibold">(s), (l), (g), (aq)</span> are supported, and reactions are classified instantly. Expand <strong className="font-semibold text-slate-900 dark:text-white">Reaction Stoichiometry</strong> directly underneath to compute moles, grams, gas volume (SATP/STP), and limiting reagents.
                </>
              ) : (
                <>
                  Chỉ cần gõ số thường như <span className="font-mono font-semibold">Cu + HNO3</span> — các chỉ số tự động hạ xuống dưới, hỗ trợ cả nhãn trạng thái <span className="font-mono font-semibold">(r), (l), (k), (dd)</span> và tự phân loại phản ứng. Ngay dưới kết quả cân bằng có mục <strong className="font-semibold text-slate-900 dark:text-white">Tính toán theo phương trình</strong> (mol, gram, lít khí ĐKC/ĐKTC và tìm chất dư/hết).
                </>
              )}
            </p>

            <div className="glass-tonal mt-3.5 rounded-2xl p-3.5">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {t('Ví dụ thực tế · Phương trình ion oxi hóa – khử', 'Live Example · Ionic Redox Equation')}
              </div>
              <div className="mt-1.5 font-mono text-sm font-bold leading-relaxed text-slate-950 sm:text-[15px] dark:text-white">
                Cr₂O₇²⁻ + <span className="accent-text">6</span>Fe²⁺ + <span className="accent-text">14</span>H⁺ → <span className="accent-text">2</span>Cr³⁺ + <span className="accent-text">6</span>Fe³⁺ + <span className="accent-text">7</span>H₂O
              </div>
              <div className="mt-1 font-mono text-[11px] text-emerald-700 tabular-nums dark:text-emerald-300">
                {t('Bảo toàn điện tích: vế trái +24 = vế phải +24 ✓', 'Charge balance: left +24 = right +24 ✓')}
              </div>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={() => onTryBalancer(SAMPLE_IONIC_EQ)}
                className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <Scale className="h-3.5 w-3.5" />
                {t('Nạp ví dụ vào công cụ Cân bằng', 'Load example into Balancer')}
              </button>
            </div>
          </div>

          <div className="glass-tonal soft-scroll overflow-x-auto rounded-2xl p-4 lg:col-span-6">
            <div className="mb-2 text-xs font-bold text-slate-900 dark:text-white">
              {t('Cú pháp gõ nhanh', 'Quick Input Syntax')}
            </div>
            <table className="w-full min-w-[360px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-900/10 text-[11px] font-bold text-slate-500 dark:border-white/10 dark:text-slate-400">
                  <th className="py-1.5 pr-3">{t('Gõ vào', 'Type')}</th>
                  <th className="px-2 py-1.5">{t('Ý nghĩa', 'Meaning')}</th>
                  <th className="py-1.5 pl-2">{t('Hiển thị', 'Display')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/7 dark:divide-white/7">
                {SYNTAX_EXAMPLES.map((row) => (
                  <tr key={row.syntax}>
                    <td className="py-2 pr-3 font-mono font-bold text-slate-950 whitespace-nowrap dark:text-white">
                      {isEn && row.syntaxEn ? row.syntaxEn : row.syntax}
                    </td>
                    <td className="px-2 py-2 text-slate-600 dark:text-slate-300">
                      {isEn ? row.meaningEn : row.meaningVi}
                    </td>
                    <td className="accent-text py-2 pl-2 font-mono text-[11.5px] whitespace-nowrap">
                      {row.sample}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* STEP 06 — Appendix, Quick Search & Material You Themes */}
      <section id="step-06" className="glass-panel scroll-mt-24 rounded-2xl p-5 sm:p-6">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          <div className={isTouch ? 'lg:col-span-12' : 'lg:col-span-7'}>
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                06
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {t('Phụ lục thực chiến, Tìm nhanh & Material You', 'Appendix A–I, Quick Search & Material You')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Reference the full <strong className="font-semibold text-slate-900 dark:text-white">Appendix A → I</strong>: metal activity series, solubility chart, polyatomic ions, periodic trends, <strong className="font-semibold text-slate-900 dark:text-white">electrochemical series E°</strong>, <strong className="font-semibold text-slate-900 dark:text-white">pH 0–14 scale</strong>, and qualitative tests. Tap the palette swatch in the top bar for 8 Material You palettes plus <strong className="font-semibold text-slate-900 dark:text-white">Android 12+ wallpaper dynamic colors</strong>. On mobile, the Back button smartly closes the topmost dialog or returns to your previous tab before exiting.
                </>
              ) : (
                <>
                  Tra cứu trọn bộ <strong className="font-semibold text-slate-900 dark:text-white">Phụ lục A → I</strong>: Dãy hoạt động kim loại, Bảng tính tan, Gốc acid, Quy luật tuần hoàn, <strong className="font-semibold text-slate-900 dark:text-white">Dãy điện hóa E°</strong>, <strong className="font-semibold text-slate-900 dark:text-white">thang pH 0–14</strong> và nhận biết ion/khí. Chạm chấm màu ngay trên thanh đầu trang để chọn 8 bảng màu Material You hoặc <strong className="font-semibold text-slate-900 dark:text-white">màu động theo hình nền Android 12+</strong>. Nút Back thông minh sẽ tự đóng hộp thoại đang mở hoặc quay về tab trước đó.
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onTrySolubility('SO₄²⁻', 'Ba²⁺')}
                className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
              >
                <ScrollText className="h-3.5 w-3.5" />
                {t('Thử tra kết tủa BaSO₄↓', 'Inspect BaSO₄↓ precipitate')}
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Search className="h-3.5 w-3.5" />
                {t('Mở Tìm nhanh', 'Open Quick Search')}
              </button>
              <span className="glass-tonal inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs text-slate-600 whitespace-nowrap dark:text-slate-300">
                <Palette className="h-3.5 w-3.5 opacity-80" />
                {t('Material You · Android 12+ · Sáng/Tối', 'Material You · Android 12+ · Light/Dark')}
              </span>
            </div>
          </div>

          {!isTouch && (
            <div className="glass-tonal rounded-2xl p-4 lg:col-span-5">
              <div className="mb-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <Keyboard className="h-3.5 w-3.5 opacity-75" />
                {t('Phím tắt tiện ích', 'Keyboard Shortcuts')}
              </div>
              <div className="space-y-2 text-xs">
                {shortcuts.map((sc) => (
                  <div key={sc.keys} className="flex items-center justify-between gap-3">
                    <span className="text-slate-600 dark:text-slate-300">
                      {isEn ? sc.descEn : sc.descVi}
                    </span>
                    <kbd className="shrink-0 rounded-lg border border-slate-900/10 bg-white/75 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-900 whitespace-nowrap dark:border-white/12 dark:bg-slate-800/80 dark:text-white">
                      {sc.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* STEP 07 — Calculator, Formulas & Practice (AI Quiz + Flashcard) */}
      <section id="step-07" className="glass-panel scroll-mt-24 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5">
              <span className="accent-soft flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-extrabold tabular-nums">
                07
              </span>
              <h2 className="text-lg font-bold text-slate-950 sm:text-xl dark:text-white">
                {t('Máy tính, Công thức & Luyện tập AI', 'Calculator, Formulas & AI Practice')}
              </h2>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
              {isEn ? (
                <>
                  Use <strong className="font-semibold text-slate-900 dark:text-white">Calculator</strong> for molar mass &amp; %m, mole/gas conversion (SATP 24.79 L / STP 22.4 L), and concentrations (<span className="font-mono">Cₘ, C%, C₁V₁=C₂V₂</span>). Browse <strong className="font-semibold text-slate-900 dark:text-white">32 textbook LaTeX formulas</strong> in <strong className="font-semibold text-slate-900 dark:text-white">Formulas</strong> with search, pinning, and copy. Sharpen skills in <strong className="font-semibold text-slate-900 dark:text-white">Practice</strong> using AI quizzes (4 difficulty tiers, 10 topics), instant offline quizzes, and <strong className="font-semibold text-slate-900 dark:text-white">118-element Flashcards</strong>.
                </>
              ) : (
                <>
                  Mục <strong className="font-semibold text-slate-900 dark:text-white">Máy tính</strong> gồm tính phân tử khối &amp; %m, quy đổi mol ở ĐKC (24,79 L) / ĐKTC (22,4 L) và nồng độ dung dịch (<span className="font-mono">Cₘ, C%, C₁V₁=C₂V₂</span>). Trang <strong className="font-semibold text-slate-900 dark:text-white">Công thức</strong> tập hợp <strong className="font-semibold text-slate-900 dark:text-white">32 công thức phổ biến</strong> (<span className="font-mono">C%, Cₘ, hiệu suất H%, độ tan, pH, bảo toàn, Faraday…</span>) có tìm không dấu, ghim công thức hay dùng và sao chép nhanh. Mục <strong className="font-semibold text-slate-900 dark:text-white">Luyện tập</strong> có trắc nghiệm AI (4 mức độ, 10 chủ đề), chế độ offline tức thì và <strong className="font-semibold text-slate-900 dark:text-white">Flashcard 118 nguyên tố</strong>.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateView('formulas')}
              className="accent-btn inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shadow-sm whitespace-nowrap"
            >
              {t('Tra cứu 32 công thức', 'Browse 32 formulas')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('calculator')}
              className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {t('Mở Máy tính', 'Open Calculator')}
            </button>
            <button
              type="button"
              onClick={() => onNavigateView('practice')}
              className="glass-tonal inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-white/85 whitespace-nowrap dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {t('Luyện tập ngay', 'Start Practice')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
