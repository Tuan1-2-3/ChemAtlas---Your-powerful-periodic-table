import { RAW_ELEMENTS } from './rawElements';
import { buildChemicalElement } from '../utils/chemistry';
import type { ChemicalElement } from '../types/chemistry';

export const ELEMENTS: readonly ChemicalElement[] = RAW_ELEMENTS.map(buildChemicalElement);

export const ELEMENT_BY_Z: ReadonlyMap<number, ChemicalElement> = new Map(
  ELEMENTS.map((el) => [el.z, el]),
);

export const ELEMENT_BY_SYMBOL: ReadonlyMap<string, ChemicalElement> = new Map(
  ELEMENTS.map((el) => [el.symbol, el]),
);
