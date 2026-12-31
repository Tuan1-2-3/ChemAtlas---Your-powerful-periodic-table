import type { PaletteId } from '../types/chemistry';

export interface PaletteMeta {
  id: PaletteId;
  name: string;
  nameEn: string;
  subtitle: string;
  /** Light-mode primary swatch shown in the picker */
  swatchLight: string;
  /** Secondary tonal swatch shown in the picker */
  swatchSecondary: string;
  /** Dark-mode primary swatch shown in the picker */
  swatchDark: string;
  /** Light-mode canvas background for native Android window surface sync */
  canvasLight: string;
  /** Dark-mode canvas background for system browser chrome / theme-color */
  canvasDark: string;
}

export const MATERIAL_PALETTES: ReadonlyArray<PaletteMeta> = [
  {
    id: 'ocean',
    name: 'Lam Đại Dương',
    nameEn: 'Ocean Blue',
    subtitle: 'Ocean Blue',
    swatchLight: '#1d4ed8',
    swatchSecondary: '#60a5fa',
    swatchDark: '#93c5fd',
    canvasLight: '#eef3f9',
    canvasDark: '#090f1d',
  },
  {
    id: 'emerald',
    name: 'Lục Ngọc Bích',
    nameEn: 'Emerald Green',
    subtitle: 'Emerald',
    swatchLight: '#047857',
    swatchSecondary: '#34d399',
    swatchDark: '#6ee7b7',
    canvasLight: '#edf6f3',
    canvasDark: '#081512',
  },
  {
    id: 'lavender',
    name: 'Tím Oải Hương',
    nameEn: 'Lavender Violet',
    subtitle: 'Lavender',
    swatchLight: '#6d28d9',
    swatchSecondary: '#a78bfa',
    swatchDark: '#c4b5fd',
    canvasLight: '#f3f0fa',
    canvasDark: '#110c1e',
  },
  {
    id: 'rose',
    name: 'Hồng Đá Quý',
    nameEn: 'Ruby Rose',
    subtitle: 'Rose',
    swatchLight: '#be123c',
    swatchSecondary: '#fb7185',
    swatchDark: '#fda4af',
    canvasLight: '#faf0f3',
    canvasDark: '#190c12',
  },
  {
    id: 'amber',
    name: 'Cam Hổ Phách',
    nameEn: 'Warm Amber',
    subtitle: 'Amber',
    swatchLight: '#b45309',
    swatchSecondary: '#fbbf24',
    swatchDark: '#fde68a',
    canvasLight: '#f8f3eb',
    canvasDark: '#171108',
  },
  {
    id: 'teal',
    name: 'Xanh Mòng Két',
    nameEn: 'Deep Teal',
    subtitle: 'Teal',
    swatchLight: '#0f766e',
    swatchSecondary: '#2dd4bf',
    swatchDark: '#5eead4',
    canvasLight: '#ecf6f6',
    canvasDark: '#071517',
  },
  {
    id: 'indigo',
    name: 'Chàm Thiên Văn',
    nameEn: 'Astro Indigo',
    subtitle: 'Indigo',
    swatchLight: '#4338ca',
    swatchSecondary: '#818cf8',
    swatchDark: '#a5b4fc',
    canvasLight: '#eff1fa',
    canvasDark: '#0c0e1f',
  },
  {
    id: 'mono',
    name: 'Đá Xám Tối Giản',
    nameEn: 'Slate Mono',
    subtitle: 'Monochrome',
    swatchLight: '#334155',
    swatchSecondary: '#94a3b8',
    swatchDark: '#e2e8f0',
    canvasLight: '#f1f2f4',
    canvasDark: '#0e1014',
  },
];

export const DYNAMIC_PALETTE_ID: PaletteId = 'dynamic';

export const DYNAMIC_PALETTE_META: PaletteMeta = {
  id: 'dynamic',
  name: 'Theo thiết bị',
  nameEn: 'Device Dynamic',
  subtitle: 'Android 12+',
  swatchLight: '#1d4ed8',
  swatchSecondary: '#60a5fa',
  swatchDark: '#93c5fd',
  canvasLight: '#eef3f9',
  canvasDark: '#090f1d',
};

export const DEFAULT_PALETTE_ID: PaletteId = 'ocean';

export function isValidPaletteId(value: string | null): value is PaletteId {
  return value === 'dynamic' || MATERIAL_PALETTES.some((p) => p.id === value);
}
