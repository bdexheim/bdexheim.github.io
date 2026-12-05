import { scalePoint, scaleSqrt, scaleLinear } from 'd3-scale';
import { el, esc, lastName, svg } from './svg';

export interface NetNode {
  id: string;
  name: string;
  apps: number;
  gmli: number | null;
  inn: number | null;
  era: number | null;
  fip: number | null;
  war: number | null;
}

export interface NetEdge {
  s: string;
  t: string;
  n: number;
  inn: number | null;
}

export interface Season {
  nodes: NetNode[];
  edges: NetEdge[];
}

export type SortBy = 'gmli' | 'inn';
export type ShadeBy = 'era' | 'fip' | 'war' | 'none';

export interface NetOptions {
  width: number;
  height: number;
  sortBy: SortBy;
  shadeBy: ShadeBy;
  minApps: number;
  minHandoffs: number;
  maxApps: number;
  maxHandoffs: number;
}

const STARTER: NetNode = { id: 'SP', name: 'Starting pitchers', apps: 0, gmli: 0, inn: 1, era: null, fip: null, war: null };

const SHADE_DOMAIN: Record<Exclude<ShadeBy, 'none'>, [number, number]> = {
  era: [5.5, 1.5],
  fip: [5.5, 2],
  war: [-0.5, 3],
};

export function filterSeason(season: Season, minApps: number, minHandoffs: number) {
  const nodes = season.nodes.filter((d) => d.apps >= minApps);
  const ids = new Set(nodes.map((d) => d.id));
  const edges = season.edges.filter((e) => e.n >= minHandoffs && ids.has(e.t) && (e.s === 'SP' || ids.has(e.s)));
  const withStarter = edges.some((e) => e.s === 'SP') ? [STARTER, ...nodes] : nodes;
  return { nodes: withStarter, edges };
}

export function renderNetwork(season: Season, o: NetOptions): string {
  const { nodes, edges } = filterSeason(season, o.minApps, o.minHandoffs);
  const vertical = o.width < 560;
  const sortVal = (d: NetNode) => (d.id === 'SP' ? -1 : (d[o.sortBy] ?? 0));
  const sorted = [...nodes].sort((a, b) => sortVal(a) - sortVal(b) || b.apps - a.apps);

  const m = vertical ? { top: 24, right: 24, bottom: 24, left: 116 } : { top: 24, right: 24, bottom: 24, left: 24 };
  const innerW = o.width - m.left - m.right;
  const innerH = o.height - m.top - m.bottom;
  const span = vertical ? innerH : innerW;
  const spacing = span / Math.max(1, sorted.length);

  const pos = scalePoint<string>().domain(sorted.map((d) => d.id)).range([0, span]).padding(0.5);
  const maxR = Math.max(6, Math.min(26, spacing * 0.42));
  const r = scaleSqrt().domain([0, o.maxApps]).range([1.5, maxR]);
  const w = scaleLinear().domain([1, o.maxHandoffs]).range([0.75, Math.max(3, maxR * 0.6)]).clamp(true);

  const axisAt = vertical ? m.left + 8 : m.top + innerH * 0.52;
  const room = vertical ? innerW - 16 : innerH * 0.46;
  const k = Math.min(1, room / (span / 2));
  const point = (id: string) => {
    const p = pos(id) ?? 0;
    return vertical ? { x: axisAt, y: m.top + p } : { x: m.left + p, y: axisAt };
  };

  const shade = (d: NetNode) => {
    if (o.shadeBy === 'none' || d.id === 'SP') return null;
    const v = d[o.shadeBy];
    if (v == null) return null;
    const t = Math.max(0, Math.min(1, scaleLinear().domain(SHADE_DOMAIN[o.shadeBy])(v)));
    return Math.round(15 + t * 85);
  };

  const edgeParts = [...edges]
    .sort((a, b) => b.n - a.n)
    .map((e) => {
      const a = point(e.s);
      const b = point(e.t);
      const toHigher = (pos(e.t) ?? 0) > (pos(e.s) ?? 0);
      let d: string;
      if (vertical) {
        const off = (Math.abs(b.y - a.y) / 2) * k;
        d = `M${a.x},${a.y} C${a.x + off * 1.3},${a.y} ${b.x + off * 1.3},${b.y} ${b.x},${b.y}`;
      } else {
        const off = (Math.abs(b.x - a.x) / 2) * k * (toHigher ? -1 : 1);
        d = `M${a.x},${a.y} C${a.x},${a.y + off * 1.3} ${b.x},${b.y + off * 1.3} ${b.x},${b.y}`;
      }
      return el('path', {
        class: toHigher ? 'edge' : 'edge edge-down',
        d,
        'stroke-width': w(e.n),
        'data-s': e.s,
        'data-t': e.t,
        'data-n': e.n,
        pathLength: 1,
      });
    });

  const nodeParts = sorted.map((d) => {
    const p = point(d.id);
    const radius = d.id === 'SP' ? Math.max(5, maxR * 0.35) : r(d.apps);
    const pct = shade(d);
    const label = d.id === 'SP' ? 'Starters' : lastName(d.name);
    const labelAttrs = vertical
      ? { x: -radius - 8, y: 0, dy: '0.32em', 'text-anchor': 'end' }
      : spacing < 64
        ? { x: 0, y: radius + 10, 'text-anchor': 'end', transform: `rotate(-40 0 ${radius + 10})`, dy: '0.7em' }
        : { x: 0, y: radius + 16, 'text-anchor': 'middle' };
    const aria =
      d.id === 'SP'
        ? 'Starting pitchers, combined'
        : `${d.name}: ${d.apps} relief appearances, leverage ${d.gmli ?? 'n/a'}, ERA ${d.era ?? 'n/a'}`;
    return el(
      'g',
      {
        class: d.id === 'SP' ? 'node node-sp' : 'node',
        transform: `translate(${p.x},${p.y})`,
        'data-id': d.id,
        tabindex: 0,
        role: 'button',
        'aria-label': aria,
        'aria-pressed': 'false',
      },
      [
        el('circle', {
          r: radius,
          style: pct == null ? undefined : `fill: color-mix(in srgb, var(--color-data-ink) ${pct}%, var(--color-data-context))`,
        }),
        el('text', { class: 'node-label', ...labelAttrs }, esc(label)),
      ],
    );
  });

  const axisEnds = vertical
    ? { x1: axisAt, x2: axisAt, y1: m.top, y2: m.top + span }
    : { x1: m.left, x2: m.left + span, y1: axisAt, y2: axisAt };

  return svg(
    o.width,
    o.height,
    [el('line', { class: 'net-axis', ...axisEnds }), el('g', { class: 'edges' }, edgeParts), el('g', { class: 'nodes' }, nodeParts)],
    { class: vertical ? 'network is-vertical' : 'network', 'aria-hidden': false, role: 'group' },
  );
}

export function describe(season: Season, minApps: number, minHandoffs: number) {
  const { nodes, edges } = filterSeason(season, minApps, minHandoffs);
  return { relievers: nodes.filter((d) => d.id !== 'SP').length, handoffs: edges.length };
}
