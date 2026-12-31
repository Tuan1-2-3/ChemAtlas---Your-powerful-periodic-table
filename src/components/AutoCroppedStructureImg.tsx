import { useEffect, useState } from 'react';
import { findContentBoundingBox, reinforceThinStrokes } from '../utils/compoundHelpers';

const TRIMMED_CACHE_MAX = 60;
const trimmedCache = new Map<string, string>();

function rememberTrimmed(src: string, dataUrl: string): void {
  if (trimmedCache.has(src)) {
    trimmedCache.delete(src);
  }
  if (trimmedCache.size >= TRIMMED_CACHE_MAX) {
    const oldestKey = trimmedCache.keys().next().value;
    if (oldestKey) trimmedCache.delete(oldestKey);
  }
  trimmedCache.set(src, dataUrl);
}

function cropSourceToDataUrl(source: CanvasImageSource, width: number, height: number): string | null {
  if (!width || !height) return null;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = width;
  srcCanvas.height = height;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) return null;
  srcCtx.drawImage(source, 0, 0, width, height);

  const imageData = srcCtx.getImageData(0, 0, width, height);
  const bounds = findContentBoundingBox(imageData.data, width, height, 14, 0.05);
  if (!bounds) return null;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = bounds.width;
  outCanvas.height = bounds.height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return null;

  outCtx.fillStyle = '#ffffff';
  outCtx.fillRect(0, 0, bounds.width, bounds.height);
  outCtx.drawImage(
    srcCanvas,
    bounds.x,
    bounds.y,
    bounds.width,
    bounds.height,
    0,
    0,
    bounds.width,
    bounds.height,
  );
  const croppedData = outCtx.getImageData(0, 0, bounds.width, bounds.height);
  const enhanced = reinforceThinStrokes(croppedData.data, bounds.width, bounds.height, 0.65);
  outCtx.putImageData(new ImageData(enhanced, bounds.width, bounds.height), 0, 0);
  return outCanvas.toDataURL('image/png');
}

function loadCorsImage(url: string, signal?: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('ABORTED'));
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      cleanup();
      img.src = '';
      reject(new Error('ABORTED'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    img.onload = () => {
      cleanup();
      resolve(img);
    };
    img.onerror = () => {
      cleanup();
      reject(new Error('CORS_IMAGE_LOAD_FAILED'));
    };
    img.src = url;
  });
}

async function loadAndCropWithCors(src: string, signal: AbortSignal): Promise<string | null> {
  try {
    const img = await loadCorsImage(src, signal);
    if (signal.aborted) return null;
    return cropSourceToDataUrl(img, img.naturalWidth, img.naturalHeight);
  } catch {
    if (signal.aborted) return null;
    // Bypass any stale non-CORS (opaque) HTTP or Service Worker cache entry.
    const separator = src.includes('?') ? '&' : '?';
    const freshUrl = `${src}${separator}cors=1`;
    const res = await fetch(freshUrl, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal,
    });
    if (!res.ok) throw new Error(`HTTP_${res.status}`);
    const blob = await res.blob();
    if (signal.aborted) return null;
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await loadCorsImage(objectUrl, signal);
      if (signal.aborted) return null;
      return cropSourceToDataUrl(img, img.naturalWidth, img.naturalHeight);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

interface AutoCroppedStructureImgProps {
  src: string;
  alt: string;
  className?: string;
  onError?: () => void;
}

export function AutoCroppedStructureImg({
  src,
  alt,
  className = '',
  onError,
}: AutoCroppedStructureImgProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(() => trimmedCache.get(src) ?? null);
  const [isTrimmed, setIsTrimmed] = useState<boolean>(() => trimmedCache.has(src));

  useEffect(() => {
    const cached = trimmedCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      setIsTrimmed(true);
      return;
    }

    // Hold a clean placeholder until cropped so users never see a tiny uncropped image jump to full size.
    setResolvedSrc(null);
    setIsTrimmed(false);

    const controller = new AbortController();
    let active = true;

    loadAndCropWithCors(src, controller.signal)
      .then((dataUrl) => {
        if (!active || controller.signal.aborted) return;
        if (dataUrl) {
          rememberTrimmed(src, dataUrl);
          setResolvedSrc(dataUrl);
          setIsTrimmed(true);
        } else {
          setResolvedSrc(src);
          setIsTrimmed(false);
        }
      })
      .catch(() => {
        if (!active || controller.signal.aborted) return;
        // Graceful fallback WITHOUT crossOrigin so the user always sees the structure image
        // even if a browser cache/proxy blocks CORS canvas reading.
        setResolvedSrc(src);
        setIsTrimmed(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [src]);

  if (!resolvedSrc) {
    return (
      <div
        aria-hidden="true"
        data-trimmed="loading"
        className="h-[160px] w-full max-w-[80%] animate-pulse rounded-xl bg-slate-100 sm:h-[200px] dark:bg-slate-800/70"
      />
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={onError}
      data-trimmed={isTrimmed ? 'true' : 'false'}
      className={className}
    />
  );
}
