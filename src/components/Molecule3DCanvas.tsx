import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Maximize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Tag,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  clampMoleculeZoom,
  computeClippedBondSegment,
  computePinchZoom,
  getCpkStyle,
  MOLECULE_ZOOM_MAX,
  MOLECULE_ZOOM_MIN,
  projectMolecule3D,
  type Molecule3DData,
} from '../utils/compoundHelpers';

export type Molecule3DStyle = 'ball-stick' | 'space-filling';

interface Molecule3DCanvasProps {
  data: Molecule3DData;
  compoundTitle: string;
  fullscreen?: boolean;
  onOpenFullscreen?: () => void;
}

const DEFAULT_ROT_X = 0.28;
const DEFAULT_ROT_Y = 0.45;
const DEFAULT_ZOOM = 1;

function slugifyFilename(input: string): string {
  const clean = input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'molecule';
}

export function Molecule3DCanvas({
  data,
  compoundTitle,
  fullscreen = false,
  onOpenFullscreen,
}: Molecule3DCanvasProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rotRef = useRef({ x: DEFAULT_ROT_X, y: DEFAULT_ROT_Y });
  const zoomRef = useRef<number>(DEFAULT_ZOOM);
  const redrawRef = useRef<(() => void) | null>(null);

  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [displayStyle, setDisplayStyle] = useState<Molecule3DStyle>('ball-stick');
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [zoom, setZoom] = useState<number>(DEFAULT_ZOOM);

  // Keep interactive view flags in refs so toggling them NEVER tears down observers/listeners
  const autoRotateRef = useRef(autoRotate);
  const displayStyleRef = useRef(displayStyle);
  const showLabelsRef = useRef(showLabels);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    redrawRef.current?.();
  }, [autoRotate]);

  useEffect(() => {
    displayStyleRef.current = displayStyle;
    redrawRef.current?.();
  }, [displayStyle]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
    redrawRef.current?.();
  }, [showLabels]);

  const atomByIdRef = useRef(new Map(data.atoms.map((a) => [a.id, a])));
  useEffect(() => {
    atomByIdRef.current = new Map(data.atoms.map((a) => [a.id, a]));
    rotRef.current = { x: DEFAULT_ROT_X, y: DEFAULT_ROT_Y };
    zoomRef.current = DEFAULT_ZOOM;
    setZoom(DEFAULT_ZOOM);
  }, [data]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let isVisible = !document.hidden;
    let isInViewport = true;
    let destroyed = false;

    const activePointers = new Map<number, { x: number; y: number }>();
    let pinchStartDist = 0;
    let pinchStartZoom = DEFAULT_ZOOM;

    const readThemeColors = () => {
      const rootStyles = getComputedStyle(document.documentElement);
      const isDark = document.documentElement.classList.contains('dark');
      return {
        isDark,
        innerColor:
          rootStyles.getPropertyValue('--stage-3d-inner').trim() ||
          (isDark ? '#172642' : '#ffffff'),
        outerColor:
          rootStyles.getPropertyValue('--stage-3d-outer').trim() ||
          (isDark ? '#0a1222' : '#e9f0f9'),
        bondColor:
          rootStyles.getPropertyValue('--stage-3d-bond').trim() ||
          (isDark ? '#94a3b8' : '#64748b'),
      };
    };

    let cachedThemeColors = readThemeColors();

    const isThemeSwitching = () =>
      document.documentElement.getAttribute('data-theme-switching') === '1';

    const shouldLoop = () =>
      (autoRotateRef.current || activePointers.size > 0) &&
      isVisible &&
      isInViewport &&
      !isThemeSwitching();

    const draw = (ts: number) => {
      if (destroyed) return;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (autoRotateRef.current && activePointers.size === 0 && !isThemeSwitching()) {
        rotRef.current.y += dt * 0.45;
      }

      const rect = container.getBoundingClientRect();
      const width = Math.max(200, Math.round(rect.width));
      const height = Math.max(200, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const { isDark, innerColor, outerColor, bondColor } = cachedThemeColors;
      const curZoom = zoomRef.current;
      const isSpaceFilling = displayStyleRef.current === 'space-filling';
      const labelsOn = showLabelsRef.current;

      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.42,
        12,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.65,
      );
      bg.addColorStop(0, innerColor);
      bg.addColorStop(1, outerColor);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const projected = projectMolecule3D(
        data,
        width,
        height,
        rotRef.current.x,
        rotRef.current.y,
        curZoom,
      );
      const atomById = atomByIdRef.current;

      type DrawItem =
        | { kind: 'bond'; depth: number; a1: number; a2: number; order: number }
        | { kind: 'atom'; depth: number; id: number; z: number };

      const items: DrawItem[] = [];
      if (!isSpaceFilling) {
        for (const b of data.bonds) {
          const p1 = projected.get(b.a1);
          const p2 = projected.get(b.a2);
          if (!p1 || !p2) continue;
          items.push({ kind: 'bond', depth: (p1.z + p2.z) * 0.5, a1: b.a1, a2: b.a2, order: b.order });
        }
      }
      for (const a of data.atoms) {
        const p = projected.get(a.id);
        if (!p) continue;
        items.push({ kind: 'atom', depth: p.z, id: a.id, z: a.z });
      }

      items.sort((u, v) => u.depth - v.depth);

      const baseAtomScale = Math.min(width, height) * 0.055;
      const depthScale = Math.max(0.55, Math.min(1.15, 4 / Math.max(data.radius, 3)));
      const worldPerPixel =
        ((Math.min(width, height) * 0.34) / Math.max(data.radius, 1.2)) * curZoom;

      // Precompute screen radii for every atom so bonds clip cleanly to 3D sphere surfaces
      const atomRadii = new Map<number, number>();
      for (const a of data.atoms) {
        const p = projected.get(a.id);
        if (!p) continue;
        const style = getCpkStyle(a.z);
        const r = isSpaceFilling
          ? Math.max(6, style.vdwRadius * worldPerPixel * 0.76 * p.scale)
          : Math.max(4.5, style.radius * baseAtomScale * 1.15 * depthScale * curZoom * p.scale);
        atomRadii.set(a.id, r);
      }

      for (const item of items) {
        if (item.kind === 'bond') {
          const p1 = projected.get(item.a1);
          const p2 = projected.get(item.a2);
          const r1 = atomRadii.get(item.a1);
          const r2 = atomRadii.get(item.a2);
          if (!p1 || !p2 || r1 === undefined || r2 === undefined) continue;

          const avgScale = (p1.scale + p2.scale) * 0.5;
          const lineW = Math.max(1.8, Math.min(7.5, 3.6 * depthScale * avgScale * curZoom));
          const order = Math.min(3, Math.max(1, item.order));
          const strokeW = order > 1 ? Math.max(1.5, lineW * 0.62) : lineW;

          const nominalOffsets =
            order === 1 ? [0] : order === 2 ? [-lineW * 0.72, lineW * 0.72] : [-lineW * 1.15, 0, lineW * 1.15];
          const maxNominal = order === 1 ? 0 : Math.max(...nominalOffsets.map((o) => Math.abs(o)));
          const maxAllowedOff = Math.min(r1, r2) * 0.62;
          const offScale = maxNominal > 0 ? Math.min(1, maxAllowedOff / maxNominal) : 1;

          ctx.lineCap = 'round';
          ctx.lineWidth = strokeW;

          for (const rawOff of nominalOffsets) {
            const off = rawOff * offScale;
            const seg = computeClippedBondSegment(p1, r1, p2, r2, off, strokeW);
            if (!seg) continue;

            // Subtle back-to-front depth shading so sticks read as 3D rods entering spheres
            const rodGrad = ctx.createLinearGradient(seg.x1, seg.y1, seg.x2, seg.y2);
            rodGrad.addColorStop(0, isDark ? 'rgba(100, 116, 139, 0.85)' : 'rgba(71, 85, 105, 0.88)');
            rodGrad.addColorStop(0.55, bondColor);
            rodGrad.addColorStop(1, isDark ? 'rgba(203, 213, 225, 0.92)' : 'rgba(148, 163, 184, 0.95)');

            ctx.strokeStyle = rodGrad;
            ctx.beginPath();
            ctx.moveTo(seg.x1, seg.y1);
            ctx.lineTo(seg.x2, seg.y2);
            ctx.stroke();
          }
        } else {
          const p = projected.get(item.id);
          const rawAtom = atomById.get(item.id);
          const r = atomRadii.get(item.id);
          if (!p || !rawAtom || r === undefined) continue;
          const style = getCpkStyle(item.z);

          const grad = ctx.createRadialGradient(
            p.sx - r * 0.34,
            p.sy - r * 0.34,
            r * 0.12,
            p.sx,
            p.sy,
            r,
          );
          grad.addColorStop(0, '#ffffff');
          grad.addColorStop(0.28, style.color);
          grad.addColorStop(1, style.stroke);

          ctx.beginPath();
          ctx.arc(p.sx, p.sy, r, 0, Math.PI * 2);
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.lineWidth = isSpaceFilling ? 0.9 : 0.75;
          ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.25)';
          ctx.stroke();

          if (labelsOn && item.z !== 1 && r >= 11) {
            if (p.z > -data.radius * 0.5) {
              ctx.fillStyle =
                item.z === 6 || item.z === 7 || item.z === 8 || item.z === 35 || item.z === 53
                  ? '#ffffff'
                  : '#0f172a';
              ctx.font = `700 ${Math.round(Math.min(isSpaceFilling ? 13 : 11, r * 0.75))}px "JetBrains Mono", monospace`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(style.symbol, p.sx, p.sy + 0.5);
            }
          }
        }
      }

      if (shouldLoop()) {
        rafId = requestAnimationFrame(draw);
      } else {
        rafId = 0;
      }
    };

    const redrawOnce = () => {
      if (destroyed) return;
      if (rafId) cancelAnimationFrame(rafId);
      lastTs = performance.now();
      rafId = requestAnimationFrame(draw);
    };
    redrawRef.current = redrawOnce;
    redrawOnce();

    const onVisibilityChange = () => {
      isVisible = !document.hidden;
      if (shouldLoop()) {
        redrawOnce();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInViewport = entry ? entry.isIntersecting : true;
          if (shouldLoop()) {
            redrawOnce();
          } else if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
        },
        { threshold: 0.01 },
      );
      io.observe(container);
    }

    const computePairDistance = (): number => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures
      }
      if (activePointers.size === 2) {
        pinchStartDist = computePairDistance();
        pinchStartZoom = zoomRef.current;
      }
      redrawOnce();
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = activePointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        rotRef.current.y += dx * 0.011;
        rotRef.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotRef.current.x + dy * 0.011));
        if (!autoRotateRef.current) redrawOnce();
      } else if (activePointers.size >= 2 && pinchStartDist > 0) {
        const nextDist = computePairDistance();
        const nextZoom = computePinchZoom(pinchStartZoom, pinchStartDist, nextDist);
        if (Math.abs(nextZoom - zoomRef.current) > 0.005) {
          zoomRef.current = nextZoom;
          setZoom(nextZoom);
          if (!autoRotateRef.current) redrawOnce();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        pinchStartDist = 0;
      }
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      if (activePointers.size === 0 && !autoRotateRef.current && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      const nextZoom = clampMoleculeZoom(zoomRef.current + delta);
      if (nextZoom !== zoomRef.current) {
        zoomRef.current = nextZoom;
        setZoom(nextZoom);
        redrawOnce();
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    const ro = new ResizeObserver(() => redrawOnce());
    ro.observe(container);

    const syncDrawNow = () => {
      if (destroyed) return;
      cachedThemeColors = readThemeColors();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = performance.now();
      draw(lastTs);
    };
    window.addEventListener('chematlas:theme-sync', syncDrawNow);

    const themeObserver = new MutationObserver(() => {
      if (destroyed || isThemeSwitching()) return;
      cachedThemeColors = readThemeColors();
      redrawOnce();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-palette'],
    });

    return () => {
      destroyed = true;
      redrawRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      themeObserver.disconnect();
      window.removeEventListener('chematlas:theme-sync', syncDrawNow);
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [data]);

  const applyZoom = (next: number) => {
    const clamped = clampMoleculeZoom(next);
    zoomRef.current = clamped;
    setZoom(clamped);
    redrawRef.current?.();
  };

  const handleReset = () => {
    rotRef.current = { x: DEFAULT_ROT_X, y: DEFAULT_ROT_Y };
    zoomRef.current = DEFAULT_ZOOM;
    setZoom(DEFAULT_ZOOM);
    redrawRef.current?.();
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = url;
      link.download = `${slugifyFilename(compoundTitle)}-3d-${displayStyle}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore export errors in restricted environments
    }
  };

  return (
    <div className="relative flex h-full w-full flex-col">
      {/* Compact 3D style rail & export actions */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={t('Kiểu hiển thị mô hình 3D', '3D display style')}
          className="glass-rail"
        >
          <button
            type="button"
            aria-pressed={displayStyle === 'ball-stick'}
            onClick={() => setDisplayStyle('ball-stick')}
            className={`glass-rail-item h-7 px-2.5 text-[11px] ${
              displayStyle === 'ball-stick' ? 'glass-rail-item--active' : ''
            }`}
          >
            {t('Cầu & Que', 'Ball & Stick')}
          </button>
          <button
            type="button"
            aria-pressed={displayStyle === 'space-filling'}
            onClick={() => setDisplayStyle('space-filling')}
            className={`glass-rail-item h-7 px-2.5 text-[11px] ${
              displayStyle === 'space-filling' ? 'glass-rail-item--active' : ''
            }`}
          >
            {t('Đặc (CPK)', 'Space-Filling')}
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-pressed={showLabels}
            onClick={() => setShowLabels((v) => !v)}
            aria-label={t('Bật/tắt nhãn nguyên tử', 'Toggle atom labels')}
            title={t('Nhãn nguyên tử (C, O, N...)', 'Atom labels (C, O, N...)')}
            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
              showLabels
                ? 'accent-soft'
                : 'border-[var(--border-hairline)] bg-[var(--surface-stage-muted)] text-slate-600 dark:text-slate-300'
            }`}
          >
            <Tag className="h-3 w-3" />
            <span className="hidden sm:inline">{t('Nhãn', 'Labels')}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            aria-label={t('Tải ảnh PNG mô hình 3D', 'Export 3D model as PNG')}
            title={t('Lưu ảnh PNG', 'Save PNG')}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stage-muted)] text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>
          {!fullscreen && onOpenFullscreen && (
            <button
              type="button"
              onClick={onOpenFullscreen}
              aria-label={t('Mở mô hình 3D toàn màn hình', 'Open fullscreen 3D model')}
              title={t('Toàn màn hình', 'Fullscreen')}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-stage-muted)] text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className={`relative w-full flex-1 cursor-grab overflow-hidden rounded-xl active:cursor-grabbing ${
          fullscreen ? 'min-h-[58vh]' : 'min-h-[250px] sm:min-h-[285px]'
        }`}
      >
        <canvas
          ref={canvasRef}
          aria-label={t(
            `Mô hình 3D xoay tương tác của ${compoundTitle}`,
            `Interactive 3D molecular model of ${compoundTitle}`,
          )}
          className="h-full w-full touch-none select-none"
        />

        {/* Compact floating 3D controls: zoom + rotate + reset */}
        <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1">
          <button
            type="button"
            onClick={() => applyZoom(zoomRef.current - 0.2)}
            disabled={zoom <= MOLECULE_ZOOM_MIN + 0.01}
            aria-label={t('Thu nhỏ 3D', 'Zoom out 3D')}
            title={t('Thu nhỏ', 'Zoom out')}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45 dark:text-slate-200 dark:hover:brightness-110"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] px-1.5 py-1 font-mono text-[10.5px] font-semibold text-slate-700 tabular-nums backdrop-blur-sm sm:inline dark:text-slate-200">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => applyZoom(zoomRef.current + 0.2)}
            disabled={zoom >= MOLECULE_ZOOM_MAX - 0.01}
            aria-label={t('Phóng to 3D', 'Zoom in 3D')}
            title={t('Phóng to', 'Zoom in')}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45 dark:text-slate-200 dark:hover:brightness-110"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? t('Tạm dừng xoay', 'Pause rotation') : t('Tự xoay 3D', 'Auto-rotate 3D')}
            title={autoRotate ? t('Tạm dừng xoay', 'Pause rotation') : t('Tự xoay 3D', 'Auto-rotate 3D')}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:brightness-95 hover:text-slate-950 dark:text-slate-200 dark:hover:brightness-110 dark:hover:text-white"
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={t('Đặt lại góc nhìn', 'Reset view')}
            title={t('Đặt lại góc nhìn', 'Reset view')}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:brightness-95 hover:text-slate-950 dark:text-slate-200 dark:hover:brightness-110 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="pointer-events-none absolute top-2.5 left-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {t('Kéo để xoay · Chụm/cuộn để thu phóng', 'Drag to rotate · Pinch/scroll to zoom')}
        </span>
      </div>

      {/* Unboxed CPK atom composition legend */}
      {data.elementCounts.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200">
          {data.elementCounts.slice(0, 6).map((el) => (
            <span key={el.z} className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full border border-slate-900/20 dark:border-white/30"
                style={{ backgroundColor: el.color }}
              />
              <span>
                {el.symbol} {el.count}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
