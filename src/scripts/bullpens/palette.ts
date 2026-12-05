import { interpolateSpectral, quantize } from 'd3';

export const STARTER = 98;
export const INACTIVE = 99;

export const archetypeColors = (k: number) => quantize(interpolateSpectral, k);

export function stateColor(state: number, k = 5) {
  if (state === STARTER) return '#2b8cbe';
  if (state === INACTIVE) return '#6b5e57';
  return archetypeColors(k)[state];
}

export const shortLabel = (label: string) =>
  label
    .replace(/ pressure/, ' P')
    .replace(/ uncertainty/, ' U')
    .replace(/ competitiveness/, ' C');
