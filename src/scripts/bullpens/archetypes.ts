import { extent, mean, deviation } from 'd3';
import { scaleLinear } from 'd3-scale';
import { el, svg } from './svg';

export interface ArchetypeData {
  names: string[];
  p: number[];
  y: number[];
  raw: [number, number, number][];
  z: [number, number, number][];
  runs: Record<string, { assign: number[]; history: [number, number, number][][]; labels: string[]; counts: number[] }>;
}

export interface KStat {
  k: number;
  wcss: number;
  silhouette: number;
}

export const DIMENSIONS = [
  { key: 0, label: 'Pressure (gmLI)' },
  { key: 1, label: 'Role uncertainty (RUI)' },
  { key: 2, label: 'Team competitiveness' },
] as const;

const jitter = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

export function kmeans1D(values: number[], k = 3): number[] {
  const sorted = [...values].sort((a, b) => a - b);
  let c = Array.from({ length: k }, (_, i) => sorted[Math.floor(((i + 0.5) / k) * sorted.length)]);
  let assign: number[] = [];
  for (let it = 0; it < 50; it++) {
    assign = values.map((v) => c.reduce((best, cv, j) => (Math.abs(v - cv) < Math.abs(v - c[best]) ? j : best), 0));
    const next = c.map((cv, j) => mean(values.filter((_, i) => assign[i] === j)) ?? cv);
    if (next.every((v, j) => Math.abs(v - c[j]) < 1e-6)) break;
    c = next;
  }
  return assign;
}

export function renderStrip(
  values: number[],
  groups: number[] | null,
  colors: string[],
  label: string,
  width: number,
  height = 150,
): string {
  const m = { top: 12, right: 12, bottom: 40, left: 12 };
  const [lo, hi] = extent(values) as [number, number];
  const pad = (hi - lo) * 0.03;
  const x = scaleLinear().domain([lo - pad, hi + pad]).range([m.left, width - m.right]).nice();
  const band = height - m.top - m.bottom;
  const parts: string[] = [];

  for (const t of x.ticks(Math.max(3, Math.floor(width / 90)))) {
    parts.push(el('line', { class: 'grid', x1: x(t), x2: x(t), y1: m.top, y2: height - m.bottom }));
    parts.push(el('text', { class: 'tick', x: x(t), y: height - m.bottom + 16, 'text-anchor': 'middle' }, String(+t.toFixed(2))));
  }
  const dots = values.map((v, i) =>
    el('circle', {
      cx: x(v),
      cy: m.top + 4 + jitter(i) * (band - 8),
      r: 1.6,
      fill: groups ? colors[groups[i]] : colors[0],
    }),
  );
  parts.push(el('g', { class: 'dots', 'fill-opacity': 0.6 }, dots));

  if (!groups) {
    const mu = mean(values)!;
    const sd = deviation(values)!;
    for (const [v, cls] of [
      [mu, 'mean'],
      [mu - sd, 'sd'],
      [mu + sd, 'sd'],
    ] as const) {
      parts.push(el('line', { class: `stat-${cls}`, x1: x(v), x2: x(v), y1: m.top - 4, y2: height - m.bottom + 4 }));
    }
  }
  parts.push(el('text', { class: 'caption', x: m.left, y: height - 6 }, label));
  return svg(width, height, parts, { class: 'strip' });
}

export function renderKChart(stats: KStat[], selected: number, width: number, height = 220): string {
  const gap = 32;
  const panelW = width >= 560 ? (width - gap) / 2 : width;
  const stacked = width < 560;
  const panelH = stacked ? height : height;
  const panels = [
    { key: 'wcss' as const, title: 'Elbow method: within-cluster sum of squares', fmt: (v: number) => v.toLocaleString('en-US') },
    { key: 'silhouette' as const, title: 'Silhouette score (higher is better)', fmt: (v: number) => v.toFixed(2) },
  ];
  const parts: string[] = [];
  panels.forEach((p, i) => {
    const ox = stacked ? 0 : i * (panelW + gap);
    const oy = stacked ? i * (panelH + 24) : 0;
    const m = { top: 32, right: 12, bottom: 32, left: 44 };
    const vals = stats.map((s) => s[p.key]);
    const [lo, hi] = extent(vals) as [number, number];
    const x = scaleLinear().domain([stats[0].k, stats.at(-1)!.k]).range([ox + m.left, ox + panelW - m.right]);
    const y = scaleLinear().domain([lo - (hi - lo) * 0.1, hi + (hi - lo) * 0.1]).range([oy + panelH - m.bottom, oy + m.top]);
    parts.push(el('text', { class: 'caption', x: ox, y: oy + 14 }, p.title));
    for (const t of y.ticks(4)) {
      parts.push(el('line', { class: 'grid', x1: ox + m.left, x2: ox + panelW - m.right, y1: y(t), y2: y(t) }));
      parts.push(el('text', { class: 'tick', x: ox + m.left - 6, y: y(t), dy: '0.32em', 'text-anchor': 'end' }, p.fmt(t)));
    }
    for (const s of stats) {
      parts.push(el('text', { class: 'tick', x: x(s.k), y: oy + panelH - m.bottom + 18, 'text-anchor': 'middle' }, `k=${s.k}`));
    }
    const d = stats.map((s, j) => `${j ? 'L' : 'M'}${x(s.k).toFixed(1)},${y(s[p.key]).toFixed(1)}`).join('');
    parts.push(el('path', { class: 'kline', d }));
    for (const s of stats) {
      parts.push(
        el('circle', { class: s.k === selected ? 'kdot is-selected' : 'kdot', cx: x(s.k), cy: y(s[p.key]), r: s.k === selected ? 5 : 3 }),
      );
    }
  });
  const totalH = stacked ? panelH * 2 + 24 : panelH;
  return svg(width, totalH, parts, { class: 'kchart' });
}

export function renderScatter(
  z: [number, number, number][],
  assign: number[],
  colors: string[],
  width: number,
  height: number,
): string {
  const m = { top: 16, right: 16, bottom: 40, left: 44 };
  const x = scaleLinear().domain([-2.5, 5]).range([m.left, width - m.right]).clamp(true);
  const y = scaleLinear().domain([-2, 5]).range([height - m.bottom, m.top]).clamp(true);
  const parts: string[] = [];
  for (const t of x.ticks(6)) {
    parts.push(el('line', { class: 'grid', x1: x(t), x2: x(t), y1: m.top, y2: height - m.bottom }));
    parts.push(el('text', { class: 'tick', x: x(t), y: height - m.bottom + 16, 'text-anchor': 'middle' }, String(t)));
  }
  for (const t of y.ticks(6)) {
    parts.push(el('line', { class: 'grid', x1: m.left, x2: width - m.right, y1: y(t), y2: y(t) }));
    parts.push(el('text', { class: 'tick', x: m.left - 6, y: y(t), dy: '0.32em', 'text-anchor': 'end' }, String(t)));
  }
  parts.push(
    el(
      'g',
      { 'fill-opacity': 0.55 },
      z.map((p, i) => el('circle', { cx: x(p[0]), cy: y(p[1]), r: 1.8, fill: colors[assign[i]] })),
    ),
  );
  parts.push(el('text', { class: 'caption', x: width - m.right, y: height - 6, 'text-anchor': 'end' }, 'Pressure (z-score) →'));
  parts.push(el('text', { class: 'caption', x: 0, y: 12 }, '↑ Role uncertainty (z-score; outliers pinned to the edge)'));
  return svg(width, height, parts, { class: 'scatter' });
}
