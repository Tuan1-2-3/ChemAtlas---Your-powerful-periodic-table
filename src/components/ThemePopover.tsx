import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Monitor, Moon, Palette, Smartphone, Sun, X } from 'lucide-react';
import { MATERIAL_PALETTES } from '../data/palettes';
import { usePWAInstall } from '../hooks/usePWA';
import { LanguageSwitch, useI18n } from '../i18n/I18nContext';
import type { PaletteId, ThemeMode } from '../types/chemistry';
import { getNativeDynamicThemeBundle, NATIVE_PALETTE_CHANGE_EVENT } from '../utils/platform';
import {
  extractThemeTransitionTrigger,
  type ThemeTransitionTrigger,
} from '../utils/theme';

interface ThemePopoverProps {
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode, trigger?: ThemeTransitionTrigger) => void;
  systemIsDark: boolean;
  isDark: boolean;
  palette: PaletteId;
  onChangePalette: (palette: PaletteId, trigger?: ThemeTransitionTrigger) => void;
  /** Render compact icon-only button on tight spaces */
  compact?: boolean;
  /** Controlled open state (used by unified top chrome & Back stack) */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const MODE_OPTIONS: ReadonlyArray<{
  id: ThemeMode;
  label: string;
  labelEn: string;
  Icon: typeof Monitor;
}> = [
  { id: 'auto', label: 'Tự động', labelEn: 'Auto', Icon: Monitor },
  { id: 'light', label: 'Sáng', labelEn: 'Light', Icon: Sun },
  { id: 'dark', label: 'Tối', labelEn: 'Dark', Icon: Moon },
];

const POPOVER_WIDTH = 356;
const VIEWPORT_PADDING = 12;

export function ThemePopover({
  themeMode,
  onChangeThemeMode,
  systemIsDark,
  isDark,
  palette,
  onChangePalette,
  compact = false,
  open: controlledOpen,
  onOpenChange,
}: ThemePopoverProps) {
  const { isEn, t } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(open) : next;
      if (controlledOpen === undefined) {
        setUncontrolledOpen(resolved);
      }
      onOpenChange?.(resolved);
    },
    [controlledOpen, onOpenChange, open],
  );
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [dynamicBundle, setDynamicBundle] = useState(() => getNativeDynamicThemeBundle());
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncNativePalette = () => setDynamicBundle(getNativeDynamicThemeBundle());
    syncNativePalette();
    window.addEventListener(NATIVE_PALETTE_CHANGE_EVENT, syncNativePalette);
    return () => {
      window.removeEventListener(NATIVE_PALETTE_CHANGE_EVENT, syncNativePalette);
    };
  }, [open]);

  const updatePosition = useCallback(() => {
    const mobile = window.innerWidth < 640;
    setIsMobile(mobile);
    if (mobile || !triggerRef.current) return;

    const rect = triggerRef.current.getBoundingClientRect();
    const maxLeft = window.innerWidth - POPOVER_WIDTH - VIEWPORT_PADDING;
    const desiredLeft = rect.right - POPOVER_WIDTH;
    const left = Math.max(VIEWPORT_PADDING, Math.min(desiredLeft, maxLeft));

    const estimatedHeight = panelRef.current?.offsetHeight ?? 340;
    let top = rect.bottom + 8;
    if (top + estimatedHeight > window.innerHeight - VIEWPORT_PADDING) {
      top = Math.max(VIEWPORT_PADDING, rect.top - estimatedHeight - 8);
    }

    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };

    const onReposition = (ev?: Event) => {
      // Ignore scroll events originating inside the popover itself to avoid layout jitter
      if (ev && ev.type === 'scroll' && panelRef.current && ev.target instanceof Node && panelRef.current.contains(ev.target)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open, setOpen, updatePosition]);

  const activePalette =
    palette === 'dynamic' && dynamicBundle
      ? dynamicBundle.meta
      : MATERIAL_PALETTES.find((p) => p.id === palette) ?? MATERIAL_PALETTES[0];

  const dialogContent = (
    <>
      {/* Language Switch */}
      <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-slate-900/10 pb-3 dark:border-white/10">
        <div>
          <span className="block text-xs font-bold text-slate-900 dark:text-white">
            {t('Ngôn ngữ', 'Language')}
          </span>
          <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">
            {t('Tiếng Việt / English', 'English / Tiếng Việt')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitch size="md" />
          {isMobile && (
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t('Đóng bảng chọn màu', 'Close appearance panel')}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Theme Mode: Auto / Light / Dark */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            {t('Chế độ sáng / tối', 'Appearance')}
          </span>
          {themeMode === 'auto' && (
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {t('Thiết bị:', 'System:')}{' '}
              {systemIsDark ? t('Tối', 'Dark') : t('Sáng', 'Light')}
            </span>
          )}
        </div>

        <div className="glass-tonal mt-2 grid grid-cols-3 gap-1 rounded-xl p-1">
          {MODE_OPTIONS.map(({ id, label, labelEn, Icon }) => {
            const active = themeMode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={(ev) => onChangeThemeMode(id, extractThemeTransitionTrigger(ev))}
                className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-[transform,box-shadow,opacity] duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-[var(--surface-stage)] text-slate-950 shadow-sm dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {isEn ? labelEn : label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 8 Material You Palettes */}
      <div className="mt-4 border-t border-slate-900/10 pt-3.5 dark:border-white/10">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-bold text-slate-900 dark:text-white">
            {t('Bảng màu Material You', 'Material You Palette')}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {isEn ? activePalette.nameEn : activePalette.name}
          </span>
        </div>

        {dynamicBundle && (
          <button
            type="button"
            aria-pressed={palette === 'dynamic'}
            onClick={(ev) => onChangePalette('dynamic', extractThemeTransitionTrigger(ev))}
            className={`mt-2.5 flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-[transform,box-shadow,opacity,border-color] duration-150 ${
              palette === 'dynamic'
                ? 'accent-soft shadow-sm'
                : 'border-[var(--border-hairline)] bg-[var(--surface-tonal)] text-slate-700 hover:brightness-95 dark:text-slate-200 dark:hover:brightness-110'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-900/15 dark:ring-white/25"
                style={{
                  background: `linear-gradient(135deg, ${
                    isDark ? dynamicBundle.meta.swatchDark : dynamicBundle.meta.swatchLight
                  } 55%, ${dynamicBundle.meta.swatchSecondary} 55%)`,
                }}
              >
                {palette === 'dynamic' && (
                  <Check
                    className="h-3.5 w-3.5 drop-shadow-sm"
                    style={{
                      color: isDark
                        ? dynamicBundle.darkTokens['--accent-on-primary']
                        : dynamicBundle.lightTokens['--accent-on-primary'],
                    }}
                    strokeWidth={3}
                  />
                )}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block truncate text-[11.5px] font-semibold">
                  {isEn ? dynamicBundle.meta.nameEn : dynamicBundle.meta.name}
                </span>
                <span className="block truncate text-[10px] opacity-70">
                  {t('Đồng bộ hình nền (Android 12+)', 'Wallpaper colors (Android 12+)')}
                </span>
              </span>
            </div>
            <Smartphone className="h-3.5 w-3.5 shrink-0 opacity-65" />
          </button>
        )}

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {MATERIAL_PALETTES.map((p) => {
            const active = palette === p.id;
            const primary = isDark ? p.swatchDark : p.swatchLight;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={(ev) => onChangePalette(p.id, extractThemeTransitionTrigger(ev))}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition-[transform,box-shadow,opacity,border-color] duration-150 ${
                  active
                    ? 'accent-soft shadow-sm'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-tonal)] text-slate-700 hover:brightness-95 dark:text-slate-200 dark:hover:brightness-110'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full ring-1 ring-slate-900/15 dark:ring-white/25"
                  style={{
                    background: `linear-gradient(135deg, ${primary} 55%, ${p.swatchSecondary} 55%)`,
                  }}
                >
                  {active && (
                    <Check
                      className={`h-3.5 w-3.5 drop-shadow-sm ${
                        isDark ? 'text-slate-950' : 'text-white'
                      }`}
                      strokeWidth={3}
                    />
                  )}
                </span>
                <span className="min-w-0 leading-tight">
                  <span className="block truncate text-[11.5px] font-semibold">
                    {isEn ? p.nameEn : p.name}
                  </span>
                  <span className="block truncate text-[10px] opacity-70">
                    {p.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Discreet Offline App Install (only when installable or on iOS Safari) */}
      {!isInstalled && (isInstallable || isIOS) && (
        <div className="mt-4 border-t border-slate-900/10 pt-3 dark:border-white/10">
          {isInstallable ? (
            <button
              type="button"
              onClick={async () => {
                await install();
                setOpen(false);
              }}
              className="accent-soft flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              {t('Cài đặt ứng dụng (dùng offline)', 'Install app (offline mode)')}
            </button>
          ) : (
            <div>
              <button
                type="button"
                onClick={() => setShowIOSGuide((prev) => !prev)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-tonal)] px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:brightness-95 dark:text-slate-200 dark:hover:brightness-110"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                {t('Thêm vào màn hình chính (iOS)', 'Add to Home Screen (iOS)')}
              </button>
              {showIOSGuide && (
                <p className="mt-2 rounded-xl bg-slate-900/5 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  {t(
                    '1. Nhấn nút Chia sẻ (Share) ở thanh công cụ Safari. 2. Cuộn xuống chọn "Thêm vào Màn hình chính".',
                    '1. Tap Share in the Safari toolbar. 2. Scroll down and tap "Add to Home Screen".',
                  )}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t(
          'Mở bảng chọn giao diện và bảng màu Material You',
          'Open appearance and Material You palette settings',
        )}
        title={t('Giao diện & Bảng màu Material You', 'Theme & Material You Palette')}
        className={`inline-flex h-8 cursor-pointer items-center justify-center rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:h-9 ${
          compact ? 'w-8 gap-1 px-0 sm:w-auto sm:gap-1.5 sm:px-2.5' : 'gap-2 px-2.5'
        } ${
          open
            ? 'accent-soft'
            : 'glass-control text-slate-700 hover:brightness-95 dark:text-slate-200 dark:hover:brightness-110'
        }`}
      >
        <span
          aria-hidden="true"
          className="h-4 w-4 rounded-full ring-1 ring-slate-900/15 dark:ring-white/25"
          style={{
            background: `linear-gradient(135deg, ${isDark ? activePalette.swatchDark : activePalette.swatchLight} 55%, ${activePalette.swatchSecondary} 55%)`,
          }}
        />
        {!compact && <span className="hidden sm:inline">{t('Bảng màu', 'Theme')}</span>}
        <Palette className={`h-3.5 w-3.5 opacity-80 ${compact ? 'hidden sm:inline' : ''}`} />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          isMobile ? (
            <div
              className="safe-modal-pad fixed inset-0 z-[70] flex items-center justify-center bg-black/45"
              onClick={(ev) => {
                if (ev.target === ev.currentTarget) setOpen(false);
              }}
            >
              <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={t('Tùy chỉnh giao diện và bảng màu', 'Customize theme and palette')}
                className="glass-strong soft-scroll safe-modal-card w-full max-w-[344px] overflow-y-auto rounded-2xl p-4 text-slate-900 dark:text-slate-100"
              >
                {dialogContent}
              </div>
            </div>
          ) : (
            <div
              ref={panelRef}
              role="dialog"
              aria-label={t('Tùy chỉnh giao diện và bảng màu', 'Customize theme and palette')}
              style={{
                top: `${pos.top}px`,
                left: `${pos.left}px`,
                width: `${POPOVER_WIDTH}px`,
              }}
              className="glass-strong soft-scroll fixed z-[70] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl p-4 text-slate-900 dark:text-slate-100"
            >
              {dialogContent}
            </div>
          ),
          document.body,
        )}
    </div>
  );
}
