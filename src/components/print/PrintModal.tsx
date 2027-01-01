import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Palette, Printer, X } from 'lucide-react';
import { ELEMENTS } from '../../data/elements';
import { useI18n } from '../../i18n/I18nContext';
import {
  computePrintPreviewScale,
  estimateInitialPrintScale,
  MASTER_PAGE_CHUNKS,
  SHEET_PX_HEIGHT,
  SHEET_PX_WIDTH,
  shouldUpdatePrintScale,
  type PrintInkMode,
  type PrintLayoutMode,
} from '../../utils/printHelpers';
import { triggerPrint } from '../../utils/platform';
import { PrintAppendixPage, PrintMasterTablePage } from './PrintHandbookPages';
import { PrintPeriodicSheet } from './PrintPeriodicSheet';

interface PrintModalProps {
  open: boolean;
  layout: PrintLayoutMode;
  ink: PrintInkMode;
  onChangeLayout: (layout: PrintLayoutMode) => void;
  onChangeInk: (ink: PrintInkMode) => void;
  onPreparePrint?: () => void;
  onClose: () => void;
}

const HANDBOOK_PAGE_META = { current: 1, total: 7 };

export function PrintModal({
  open,
  layout,
  ink,
  onChangeLayout,
  onChangeInk,
  onPreparePrint,
  onClose,
}: PrintModalProps) {
  const { lang, t } = useI18n();
  const [previewPage, setPreviewPage] = useState<number>(1);
  const [scale, setScale] = useState<number>(() => {
    if (typeof window === 'undefined') return 0.72;
    return estimateInitialPrintScale({
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      layout,
    });
  });
  const hostRef = useRef<HTMLDivElement | null>(null);
  const printTimerRef = useRef<number | null>(null);
  const printRafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
      if (printRafRef.current !== null) window.cancelAnimationFrame(printRafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    if (layout !== 'handbook') {
      setPreviewPage(1);
    }
  }, [open, layout]);

  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useLayoutEffect(() => {
    if (!open) return;
    const el = hostRef.current;
    if (!el) return;

    const updateScale = () => {
      const next = computePrintPreviewScale({
        containerWidth: el.clientWidth,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        layout,
      });
      setScale((prev) => (shouldUpdatePrintScale(prev, next) ? next : prev));
    };

    updateScale();
    window.addEventListener('resize', updateScale, { passive: true });
    if (typeof ResizeObserver === 'undefined') {
      return () => window.removeEventListener('resize', updateScale);
    }
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => {
      window.removeEventListener('resize', updateScale);
      ro.disconnect();
    };
  }, [open, layout]);

  if (!open) return null;

  const bw = ink === 'bw';
  const totalPages = layout === 'handbook' ? 7 : 1;
  const activePage = Math.min(previewPage, totalPages);

  const layoutOptions: ReadonlyArray<{
    id: PrintLayoutMode;
    title: string;
    subtitle: string;
  }> = [
    {
      id: 'standard',
      title: t('Bảng chuẩn (1 trang)', 'Standard (1 page)'),
      subtitle: t('Kèm hóa trị & gốc acid', 'Valences & acid radicals'),
    },
    {
      id: 'detailed',
      title: t('Bản chi tiết (1 trang)', 'Detailed (1 page)'),
      subtitle: t('Kèm e⁻, χ, khối & thể', 'e⁻ config, χ, block & state'),
    },
    {
      id: 'handbook',
      title: t('Trọn bộ Sổ tay (7 trang)', 'Full Handbook (7 pages)'),
      subtitle: t('Bảng + Tra cứu Z1–118 + Phụ lục', 'Table + Z1–118 + Appendix'),
    },
  ];

  const handlePrint = () => {
    // Ensure hidden PrintRoot is mounted and flushed before printing on both Web & Android WebView
    onPreparePrint?.();
    if (printTimerRef.current !== null) window.clearTimeout(printTimerRef.current);
    if (printRafRef.current !== null) window.cancelAnimationFrame(printRafRef.current);
    printRafRef.current = window.requestAnimationFrame(() => {
      printRafRef.current = null;
      printTimerRef.current = window.setTimeout(() => {
        printTimerRef.current = null;
        triggerPrint();
      }, 40);
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Tùy chọn & Xem trước bản in', 'Print options & preview')}
      className="no-print safe-modal-pad fixed inset-0 z-50 flex items-center justify-center bg-slate-950/58 sm:backdrop-blur-[3px]"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="print-modal-enter glass-strong safe-modal-card flex w-full max-w-[1040px] flex-col overflow-hidden rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-900/10 px-4 py-3 sm:px-6 dark:border-white/10">
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-950 sm:text-lg dark:text-white">
              {t('In & Xuất PDF Chuẩn A4/A3 Ngang', 'Print & Export PDF (A4/A3 Landscape)')}
            </h2>
            <p className="truncate text-xs text-slate-600 dark:text-slate-300">
              {t(
                'Tự động căn vừa khổ giấy ngang — không mất cột, nét chữ sắc nét.',
                'Auto-fitted landscape print sheets — zero clipped columns, crisp typography.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng cửa sổ in', 'Close print dialog')}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-900/10 bg-white/70 text-slate-700 transition-colors hover:bg-white dark:border-white/15 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="soft-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-4">
          {/* Controls row */}
          <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
            {/* Layout choices */}
            <div className="grid gap-2 sm:grid-cols-3">
              {layoutOptions.map((opt) => {
                const active = layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeLayout(opt.id)}
                    className={`flex cursor-pointer flex-col items-start rounded-2xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'accent-soft border-[var(--accent-primary)] shadow-sm'
                        : 'border-slate-900/10 bg-white/60 text-slate-700 hover:bg-white dark:border-white/12 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2 text-xs font-bold">
                      <span>{opt.title}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </div>
                    <span className="mt-0.5 text-[11px] opacity-80">{opt.subtitle}</span>
                  </button>
                );
              })}
            </div>

            {/* Ink Mode segmented toggle */}
            <div className="flex flex-col justify-between gap-1.5 rounded-2xl border border-slate-900/10 bg-white/60 p-2 dark:border-white/12 dark:bg-slate-800/50">
              <span className="flex items-center gap-1.5 px-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <Palette className="h-3.5 w-3.5" />
                {t('Chế độ màu in', 'Print ink mode')}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-pressed={ink === 'color'}
                  onClick={() => onChangeInk('color')}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    ink === 'color'
                      ? 'accent-btn shadow-sm'
                      : 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {t('Bản Màu', 'Color')}
                </button>
                <button
                  type="button"
                  aria-pressed={ink === 'bw'}
                  onClick={() => onChangeInk('bw')}
                  className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    ink === 'bw'
                      ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-950'
                      : 'bg-slate-900/5 text-slate-700 hover:bg-slate-900/10 dark:bg-white/10 dark:text-slate-200'
                  }`}
                >
                  {t('Đen Trắng', 'B&W Ink-Saver')}
                </button>
              </div>
            </div>
          </div>

          {/* 7-page preview stepper */}
          {layout === 'handbook' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-900/10 bg-white/65 px-3 py-2 dark:border-white/12 dark:bg-slate-800/50">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {activePage === 1 && t('Trang 1/7: Bảng Tuần Hoàn Chi Tiết', 'Page 1/7: Detailed Periodic Table')}
                {activePage >= 2 &&
                  activePage <= 6 && (() => {
                    const [startIdx, endIdx] = MASTER_PAGE_CHUNKS[activePage - 2];
                    const z1 = ELEMENTS[startIdx].z;
                    const z2 = ELEMENTS[endIdx - 1].z;
                    return t(
                      `Trang ${activePage}/7: Bảng tra cứu Z = ${z1} → ${z2}`,
                      `Page ${activePage}/7: Reference Table Z = ${z1} → ${z2}`,
                    );
                  })()}
                {activePage === 7 && t('Trang 7/7: Phụ lục Thực chiến (A–E)', 'Page 7/7: Practical Appendix (A–E)')}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={activePage <= 1}
                  onClick={() => setPreviewPage((p) => Math.max(1, p - 1))}
                  aria-label={t('Trang trước', 'Previous page')}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-900/10 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPreviewPage(n)}
                    aria-current={activePage === n ? 'page' : undefined}
                    className={`h-7 min-w-7 cursor-pointer rounded-lg px-1.5 font-mono text-xs font-bold transition-colors ${
                      activePage === n
                        ? 'accent-btn'
                        : 'text-slate-600 hover:bg-slate-900/8 dark:text-slate-300 dark:hover:bg-white/10'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={activePage >= 7}
                  onClick={() => setPreviewPage((p) => Math.min(7, p + 1))}
                  aria-label={t('Trang sau', 'Next page')}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-900/10 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Scaled Sheet Preview Stage */}
          <div
            ref={hostRef}
            className="flex w-full justify-center overflow-hidden rounded-2xl border border-slate-900/12 bg-slate-200/80 p-2 dark:border-white/12 dark:bg-slate-900/70"
          >
            <div
              className="relative shrink-0 overflow-hidden rounded-md shadow-md"
              style={{
                width: `${Math.round(SHEET_PX_WIDTH * scale)}px`,
                height: `${Math.round(SHEET_PX_HEIGHT * scale)}px`,
              }}
            >
              <div
                className="ptp-preview-sheet"
                style={{
                  width: `${SHEET_PX_WIDTH}px`,
                  height: `${SHEET_PX_HEIGHT}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
              >
                {layout === 'standard' && (
                  <PrintPeriodicSheet variant="standard" bw={bw} lang={lang} />
                )}
                {layout === 'detailed' && (
                  <PrintPeriodicSheet variant="detailed" bw={bw} lang={lang} />
                )}
                {layout === 'handbook' && activePage === 1 && (
                  <PrintPeriodicSheet
                    variant="detailed"
                    bw={bw}
                    lang={lang}
                    pageMeta={HANDBOOK_PAGE_META}
                  />
                )}
                {layout === 'handbook' && activePage >= 2 && activePage <= 6 && (
                  <PrintMasterTablePage chunkIndex={activePage - 2} bw={bw} lang={lang} />
                )}
                {layout === 'handbook' && activePage === 7 && (
                  <PrintAppendixPage bw={bw} lang={lang} />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-900/10 px-4 py-3 sm:px-6 dark:border-white/10">
          <p className="text-[11.5px] text-slate-600 dark:text-slate-300">
            <b>{t('Mẹo in:', 'Print tip:')}</b>{' '}
            {t(
              'Khổ A4/A3 nằm ngang (Landscape) · Bật Đồ họa nền (Background graphics) · Tỉ lệ 100%',
              'A4/A3 Landscape · Enable Background graphics · Scale 100% / Fit to page',
            )}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 cursor-pointer rounded-xl border border-slate-900/12 bg-white/75 px-3.5 text-xs font-semibold text-slate-700 hover:bg-white dark:border-white/15 dark:bg-slate-800/75 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('Đóng', 'Close')}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="accent-btn inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-4 text-xs font-bold shadow-sm"
            >
              <Printer className="h-4 w-4" />
              {layout === 'handbook'
                ? t('In / Xuất PDF (7 trang)', 'Print / Save PDF (7 pages)')
                : t('In / Xuất PDF ngay', 'Print / Save PDF')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
