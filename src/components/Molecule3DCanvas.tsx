import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import {
  getCpkStyle,
  projectMolecule3D,
  rotatePoint3D,
  type Molecule3DData,
} from '../utils/compoundHelpers';

interface Molecule3DCanvasProps {
  data: Molecule3DData;
  compoundTitle: string;
}

const DEFAULT_ROT_X = 0.28;
const DEFAULT_ROT_Y = 0.45;

export function Molecule3DCanvas({ data, compoundTitle }: Molecule3DCanvasProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rotRef = useRef({ x: DEFAULT_ROT_X, y: DEFAULT_ROT_Y });
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const redrawRef = useRef<(() => void) | null>(null);

  const [autoRotate, setAutoRotate] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const atomByIdRef = useRef(new Map(data.atoms.map((a) => [a.id, a])));
  useEffect(() => {
    atomByIdRef.current = new Map(data.atoms.map((a) => [a.id, a]));
    rotRef.current = { x: DEFAULT_ROT_X, y: DEFAULT_ROT_Y };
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
      (autoRotate || dragRef.current.active) &&
      isVisible &&
      isInViewport &&
      !isThemeSwitching();

    const draw = (ts: number) => {
      if (destroyed) return;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;

      if (autoRotate && !dragRef.current.active && !isThemeSwitching()) {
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

      const projected = projectMolecule3D(data, width, height, rotRef.current.x, rotRef.current.y);
      const atomById = atomByIdRef.current;

      type DrawItem =
        | { kind: 'bond'; depth: number; a1: number; a2: number; order: number }
        | { kind: 'atom'; depth: number; id: number; z: number };

      const items: DrawItem[] = [];
      for (const b of data.bonds) {
        const p1 = projected.get(b.a1);
        const p2 = projected.get(b.a2);
        if (!p1 || !p2) continue;
        items.push({ kind: 'bond', depth: (p1.z + p2.z) * 0.5, a1: b.a1, a2: b.a2, order: b.order });
      }
      for (const a of data.atoms) {
        const p = projected.get(a.id);
        if (!p) continue;
        items.push({ kind: 'atom', depth: p.z, id: a.id, z: a.z });
      }

      items.sort((u, v) => u.depth - v.depth);

      const baseAtomScale = Math.min(width, height) * 0.055;
      const depthScale = Math.max(0.55, Math.min(1.15, 4 / Math.max(data.radius, 3)));

      for (const item of items) {
        if (item.kind === 'bond') {
          const p1 = projected.get(item.a1);
          const p2 = projected.get(item.a2);
          if (!p1 || !p2) continue;
          const dx = p2.sx - p1.sx;
          const dy = p2.sy - p1.sy;
          const len = Math.hypot(dx, dy);
          if (len < 0.5) continue;
          const nx = -dy / len;
          const ny = dx / len;
          const avgScale = (p1.scale + p2.scale) * 0.5;
          const lineW = Math.max(2, Math.min(6, 3.6 * depthScale * avgScale));
          const order = Math.min(3, Math.max(1, item.order));

          ctx.lineCap = 'round';
          ctx.strokeStyle = bondColor;
          ctx.lineWidth = order > 1 ? Math.max(1.5, lineW * 0.62) : lineW;

          const offsets =
            order === 1 ? [0] : order === 2 ? [-lineW * 0.72, lineW * 0.72] : [-lineW * 1.15, 0, lineW * 1.15];

          for (const off of offsets) {
            ctx.beginPath();
            ctx.moveTo(p1.sx + nx * off, p1.sy + ny * off);
            ctx.lineTo(p2.sx + nx * off, p2.sy + ny * off);
            ctx.stroke();
          }
        } else {
          const p = projected.get(item.id);
          const rawAtom = atomById.get(item.id);
          if (!p || !rawAtom) continue;
          const style = getCpkStyle(item.z);
          const r = Math.max(4.5, style.radius * baseAtomScale * 1.15 * depthScale * p.scale);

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
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.25)';
          ctx.stroke();

          // Tiny subtle depth cue on heteroatoms when sufficiently large
          if (item.z !== 1 && r >= 11) {
            const { rz } = rotatePoint3D(rawAtom.x, rawAtom.y, rawAtom.zCoord, rotRef.current.x, rotRef.current.y);
            if (rz > -data.radius * 0.5) {
              ctx.fillStyle = item.z === 6 || item.z === 7 || item.z === 8 || item.z === 35 || item.z === 53 ? '#ffffff' : '#0f172a';
              ctx.font = `700 ${Math.round(Math.min(11, r * 0.85))}px "JetBrains Mono", monospace`;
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

    const onPointerDown = (e: PointerEvent) => {
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      canvas.setPointerCapture(e.pointerId);
      redrawOnce();
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      rotRef.current.y += dx * 0.011;
      rotRef.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotRef.current.x + dy * 0.011));
      if (!autoRotate) redrawOnce();
    };
    const onPointerUp = (e: PointerEvent) => {
      dragRef.current.active = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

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
    };
  }, [autoRotate, data]);

  const handleReset = () => {
    rotRef.current = { x: DEFAULT_ROT_X, y: DEFAULT_ROT_Y };
    redrawRef.current?.();
  };

  return (
    <div className="relative flex h-full w-full flex-col">
      <div
        ref={containerRef}
        className="relative min-h-[260px] w-full flex-1 cursor-grab overflow-hidden rounded-xl active:cursor-grabbing sm:min-h-[300px]"
      >
        <canvas
          ref={canvasRef}
          aria-label={t(
            `Mô hình 3D xoay tương tác của ${compoundTitle}`,
            `Interactive 3D molecular model of ${compoundTitle}`,
          )}
          className="h-full w-full touch-none select-none"
        />

        {/* Compact floating 3D controls */}
        <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-label={autoRotate ? t('Tạm dừng xoay', 'Pause rotation') : t('Tự xoay 3D', 'Auto-rotate 3D')}
            title={autoRotate ? t('Tạm dừng xoay', 'Pause rotation') : t('Tự xoay 3D', 'Auto-rotate 3D')}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:brightness-95 hover:text-slate-950 sm:h-8 sm:w-8 dark:text-slate-200 dark:hover:brightness-110 dark:hover:text-white"
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label={t('Đặt lại góc nhìn', 'Reset view')}
            title={t('Đặt lại góc nhìn', 'Reset view')}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-glass-strong)] text-slate-700 shadow-xs backdrop-blur-sm transition-colors hover:brightness-95 hover:text-slate-950 sm:h-8 sm:w-8 dark:text-slate-200 dark:hover:brightness-110 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="pointer-events-none absolute top-2.5 left-3 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {t('Kéo để xoay 3D', 'Drag to rotate 3D')}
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
