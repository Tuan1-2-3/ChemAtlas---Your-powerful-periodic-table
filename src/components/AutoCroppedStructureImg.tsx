import { useEffect, useState } from 'react';
import { findContentBoundingBox } from '../utils/compoundHelpers';

const trimmedCache = new Map<string, string>();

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
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => trimmedCache.get(src) ?? src);
  const [isTrimmed, setIsTrimmed] = useState<boolean>(() => trimmedCache.has(src));

  useEffect(() => {
    const cached = trimmedCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      setIsTrimmed(true);
      return;
    }

    setResolvedSrc(src);
    setIsTrimmed(false);

    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';

    img.onload = () => {
      if (!active) return;
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) return;

        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
        if (!srcCtx) return;
        srcCtx.drawImage(img, 0, 0);

        const imageData = srcCtx.getImageData(0, 0, w, h);
        const bounds = findContentBoundingBox(imageData.data, w, h, 14, 0.05);
        if (!bounds) return;

        const outCanvas = document.createElement('canvas');
        outCanvas.width = bounds.width;
        outCanvas.height = bounds.height;
        const outCtx = outCanvas.getContext('2d');
        if (!outCtx) return;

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

        const dataUrl = outCanvas.toDataURL('image/png');
        if (trimmedCache.size > 40) {
          const oldestKey = trimmedCache.keys().next().value;
          if (oldestKey) trimmedCache.delete(oldestKey);
        }
        trimmedCache.set(src, dataUrl);
        if (active) {
          setResolvedSrc(dataUrl);
          setIsTrimmed(true);
        }
      } catch {
        // Fallback smoothly to original CORS-untrimmed image
      }
    };

    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);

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
