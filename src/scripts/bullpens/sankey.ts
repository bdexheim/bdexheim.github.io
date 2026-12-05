import { sankey, sankeyLinkHorizontal, type SankeyNode, type SankeyLink } from 'd3-sankey';
import { el, svg } from './svg';
import { STARTER, INACTIVE, stateColor } from './palette';

export const YEARS = Array.from({ length: 11 }, (_, i) => 2005 + i);

interface N {
  id: string;
  year: number;
  state: number;
}
interface L {
  source: string;
  target: string;
  value: number;
  s: number;
  t: number;
}

const ORDER = (k: number) => [STARTER, ...Array.from({ length: k }, (_, i) => i), INACTIVE];

export function stateName(state: number, labels: string[]) {
  if (state === STARTER) return 'Starter';
  if (state === INACTIVE) return 'Inactive / out of MLB';
  return labels[state];
}

export function describePath(name: string, states: number[], labels: string[]) {
  const runs: { from: number; to: number; s: number }[] = [];
  states.forEach((s, i) => {
    const last = runs.at(-1);
    if (last && last.s === s) last.to = YEARS[i];
    else runs.push({ from: YEARS[i], to: YEARS[i], s });
  });
  const parts = runs
    .filter((r) => r.s !== INACTIVE)
    .map((r) => `${r.from === r.to ? r.from : `${r.from}–${String(r.to).slice(2)}`}: ${stateName(r.s, labels)}`);
  return `${name}. ${parts.join('; ')}.`;
}

export function renderSankey(
  careers: number[][],
  names: string[],
  labels: string[],
  selected: number[],
  width: number,
  height: number,
): string {
  const k = labels.length;
  const order = ORDER(k);
  const rank = new Map(order.map((s, i) => [s, i]));
  const m = { top: 8, right: 8, bottom: 28, left: 8 };

  const counts = new Map<string, L>();
  for (const c of careers) {
    for (let i = 0; i < YEARS.length - 1; i++) {
      const s = c[i];
      const t = c[i + 1];
      if (s === INACTIVE && t === INACTIVE) continue;
      const key = `${i}:${s}>${t}`;
      const link = counts.get(key) ?? { source: `${YEARS[i]}-${s}`, target: `${YEARS[i + 1]}-${t}`, value: 0, s, t };
      link.value++;
      counts.set(key, link);
    }
  }
  const links = [...counts.values()];
  const ids = new Set(links.flatMap((l) => [l.source, l.target]));
  const nodes: N[] = [...ids].map((id) => {
    const [year, state] = id.split('-').map(Number);
    return { id, year, state };
  });

  const layout = sankey<N, L>()
    .nodeId((d) => d.id)
    .nodeWidth(4)
    .nodePadding(Math.max(6, height / 60))
    .nodeSort((a, b) => a.year - b.year || rank.get(a.state)! - rank.get(b.state)!)
    .linkSort(null)
    .extent([
      [m.left, m.top],
      [width - m.right, height - m.bottom],
    ]);
  const graph = layout({ nodes: nodes.map((d) => ({ ...d })), links: links.map((d) => ({ ...d })) });
  type GN = SankeyNode<N, L>;
  type GL = SankeyLink<N, L>;
  const path = sankeyLinkHorizontal<N, L>();
  const parts: string[] = [];
  const dim = selected.length > 0;
  const onPath = new Set<string>();
  for (const pi of selected) {
    const c = careers[pi];
    for (let i = 0; i < YEARS.length - 1; i++) onPath.add(`${YEARS[i]}-${c[i]}>${YEARS[i + 1]}-${c[i + 1]}`);
  }
  const linkOpacity = (l: GL) => {
    if (dim) return onPath.has(`${(l.source as GN).id}>${(l.target as GN).id}`) ? 0.4 : 0.1;
    if (l.s === INACTIVE || l.t === INACTIVE) return 0.3;
    if (l.s === STARTER || l.t === STARTER) return 0.5;
    return 0.9;
  };

  parts.push(
    el(
      'g',
      { class: 'sk-links', 'fill-opacity': 0 },
      (graph.links as GL[]).map((l) => {
        const from = (l.source as GN).year;
        return el('path', {
          style: `--c:${from - YEARS[0]}`,
          pathLength: 1,
          d: path(l) ?? '',
          stroke: stateColor(l.s, k),
          'stroke-width': Math.max(1, l.width ?? 1),
          'stroke-opacity': linkOpacity(l),
          fill: 'none',
          'data-tip': `${from} → ${from + 1}\n${stateName(l.s, labels)} → ${stateName(l.t, labels)}\n${l.value} ${l.value === 1 ? 'pitcher' : 'pitchers'}`,
        });
      }),
    ),
  );

  parts.push(
    el(
      'g',
      { class: 'sk-nodes' },
      (graph.nodes as GN[]).map((n) =>
        el(
          'rect',
          {
            style: `--c:${n.year - YEARS[0]}`,
            x: n.x0!,
            y: n.y0!,
            width: n.x1! - n.x0!,
            height: Math.max(1, n.y1! - n.y0!),
            fill: stateColor(n.state, k),
            'data-tip': `${n.year}: ${stateName(n.state, labels)}\n${n.value} ${n.value === 1 ? 'pitcher' : 'pitchers'}`,
          },
        ),
      ),
    ),
  );

  const byId = new Map((graph.nodes as GN[]).map((n) => [n.id, n]));
  const firstYear = (graph.nodes as GN[]).filter((n) => n.year === YEARS[0]);
  for (const n of firstYear) {
    parts.push(
      el(
        'text',
        { class: 'sk-label', style: '--c:0', x: n.x1! + 6, y: (n.y0! + n.y1!) / 2, dy: '0.32em' },
        stateName(n.state, labels),
      ),
    );
  }

  // Selected careers, drawn through the centre of each node they pass
  for (const pi of selected) {
    const c = careers[pi];
    const segs: string[] = [];
    let lastPoint: [number, number] | null = null;
    let lastCol = 0;
    for (let i = 0; i < YEARS.length - 1; i++) {
      if (c[i] === INACTIVE && c[i + 1] === INACTIVE) continue;
      const a = byId.get(`${YEARS[i]}-${c[i]}`);
      const b = byId.get(`${YEARS[i + 1]}-${c[i + 1]}`);
      if (!a || !b) continue;
      const y0 = (a.y0! + a.y1!) / 2;
      const y1 = (b.y0! + b.y1!) / 2;
      const x0 = a.x1!;
      const x1 = b.x0!;
      const mx = (x0 + x1) / 2;
      const d = `M${x0.toFixed(1)},${y0.toFixed(1)}C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      segs.push(
        el('path', {
          style: `--c:${i}`,
          pathLength: 1,
          d,
          stroke: stateColor(c[i] === INACTIVE ? c[i + 1] : c[i], k),
          'data-tip': `${names[pi]}, ${YEARS[i]} → ${YEARS[i + 1]}\n${stateName(c[i], labels)} → ${stateName(c[i + 1], labels)}`,
        }),
      );
      if (c[i + 1] !== INACTIVE) (lastPoint = [x1, y1]), (lastCol = i + 1);
      else if (c[i] !== INACTIVE) (lastPoint = [x0, y0]), (lastCol = i);
    }
    parts.push(el('g', { class: 'sk-path' }, segs));
    if (lastPoint) {
      const [lx, ly] = lastPoint;
      const right = lx > width - 120;
      parts.push(
        el(
          'text',
          { class: 'sk-name', style: `--c:${lastCol}`, x: right ? lx - 8 : lx + 8, y: ly - 8, 'text-anchor': right ? 'end' : 'start' },
          names[pi],
        ),
      );
    }
  }

  for (const n of (graph.nodes as GN[]).filter((d) => d.state === INACTIVE)) {
    const anchor = n.year === YEARS[0] ? 'start' : n.year === YEARS.at(-1) ? 'end' : 'middle';
    const x = anchor === 'start' ? n.x0! : anchor === 'end' ? n.x1! : (n.x0! + n.x1!) / 2;
    parts.push(el('text', { class: 'tick', style: `--c:${n.year - YEARS[0]}`, x, y: height - 8, 'text-anchor': anchor }, String(n.year)));
  }

  return svg(width, height, parts, { class: 'sankey' });
}
