import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Languages, Palette, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { computeCoachmarkLayout, type CoachmarkLayout } from '../utils/onboardingCoachmark';

interface OnboardingCoachmarkProps {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  onDismiss: () => void;
}

interface BilingualRow {
  id: string;
  Icon: typeof Languages;
  titleVi: string;
  descVi: string;
  titleEn: string;
  descEn: string;
}

const GUIDE_ROWS: ReadonlyArray<BilingualRow> = [
  {
    id: 'language',
    Icon: Languages,
    titleVi: 'Đổi ngôn ngữ (VI / EN)',
    descVi: 'Chuyển nhanh Tiếng Việt ↔ English bất cứ lúc nào',
    titleEn: 'Switch Language (VI / EN)',
    descEn: 'Toggle Vietnamese & English anytime',
  },
  {
    id: 'theme',
    Icon: Palette,
    titleVi: 'Giao diện & Bảng màu',
    descVi: 'Sáng / Tối / Tự động cùng 8 bảng màu Material You',
    titleEn: 'Theme & Material You',
    descEn: 'Light / Dark / Auto with 8 color palettes',
  },
  {
    id: 'guide',
    Icon: BookOpen,
    titleVi: 'Hướng dẫn sử dụng',
    descVi: '7 bước thực hành kèm ví dụ bấm thử ngay',
    titleEn: 'Interactive Guide',
    descEn: '7 quick steps with live try-it examples',
  },
];

const EXIT_DURATION_MS = 250;

export function OnboardingCoachmark({ open, anchorRef, onDismiss }: OnboardingCoachmarkProps) {
  const { isEn } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<CoachmarkLayout | null>(null);
  const [rendered, setRendered] = useState<boolean>(open);
  const [exiting, setExiting] = useState<boolean>(false);

  const updateLayout = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor || typeof window === 'undefined') return;
    const rect = anchor.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    setLayout(
      computeCoachmarkLayout({
        anchorRect: rect,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
      }),
    );
  }, [anchorRef]);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setExiting(false);
      return;
    }
    if (!rendered) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setExiting(false);
      setRendered(false);
      return;
    }

    setExiting(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setExiting(false);
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  useLayoutEffect(() => {
    if (!open) return;
    updateLayout();
  }, [open, updateLayout]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onDismiss();
      }
    };

    // Dismiss when clicking/tapping anywhere outside the popup box, including directly
    // tapping the 3 highlighted header buttons (without cancelling their own click!).
    const onPointerDown = (ev: PointerEvent) => {
      const target = ev.target as Node | null;
      if (target && panelRef.current?.contains(target)) {
        return;
      }
      onDismiss();
    };

    const onReposition = () => updateLayout();

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', onReposition, { passive: true });
    window.addEventListener('scroll', onReposition, { passive: true, capture: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, onDismiss, updateLayout]);

  if (!rendered || !layout || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      ref={panelRef}
      role={exiting ? undefined : 'dialog'}
      aria-hidden={exiting || undefined}
      aria-label={
        exiting
          ? undefined
          : isEn
            ? 'Quick tips: Language, Theme, and User Guide'
            : 'Mẹo nhanh: Ngôn ngữ, Giao diện và Hướng dẫn sử dụng'
      }
      style={{
        top: `${layout.top}px`,
        left: `${layout.left}px`,
        width: `${layout.width}px`,
      }}
      className={`no-print glass-strong fixed z-[65] rounded-2xl p-4 text-slate-900 shadow-xl dark:text-slate-100 ${
        exiting ? 'onboarding-exit pointer-events-none' : 'onboarding-pop'
      }`}
    >
      {/* Upward geometric arrow pointing directly to the center of the [VI/EN · Theme · Guide] cluster */}
      <span
        aria-hidden="true"
        style={{ left: `${layout.arrowLeft - 7}px` }}
        className="onboarding-arrow pointer-events-none absolute -top-[7px] h-3.5 w-3.5 rotate-45 rounded-[2px]"
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2.5">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold leading-snug text-slate-950 dark:text-white">
            {isEn ? 'Quick Toolbar Tips' : 'Mẹo nhanh thanh công cụ'}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {isEn ? 'Mẹo nhanh thanh công cụ' : 'Quick Toolbar Tips'}
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label={isEn ? 'Dismiss quick tips' : 'Đóng mẹo nhanh'}
          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/6 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Bilingual Items */}
      <ul className="divide-y divide-slate-900/8 border-y border-slate-900/8 dark:divide-white/10 dark:border-white/10">
        {GUIDE_ROWS.map(({ id, Icon, titleVi, descVi, titleEn, descEn }) => {
          const primaryTitle = isEn ? titleEn : titleVi;
          const primaryDesc = isEn ? descEn : descVi;
          const secondaryTitle = isEn ? titleVi : titleEn;
          const secondaryDesc = isEn ? descVi : descEn;

          return (
            <li key={id} className="flex items-start gap-2.5 py-2.5">
              <span
                aria-hidden="true"
                className="accent-soft mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold leading-snug text-slate-900 dark:text-white">
                  {primaryTitle}
                </div>
                <div className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                  {primaryDesc}
                </div>
                <div className="mt-0.5 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">{secondaryTitle}</span> — {secondaryDesc}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Single Primary Dismiss Action */}
      <div className="mt-3 flex items-center justify-end">
        <button
          type="button"
          onClick={onDismiss}
          className="accent-btn inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center rounded-xl px-4 py-2 text-xs font-bold shadow-sm transition-opacity hover:opacity-95"
        >
          {isEn ? 'Got it · Đã hiểu' : 'Đã hiểu · Got it'}
        </button>
      </div>
    </div>,
    document.body,
  );
}
