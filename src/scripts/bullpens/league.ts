import { curveBundle, line } from 'd3';
import { el, svg } from './svg';
import { stateColor } from './palette';

export type Move = [pitcher: number, year: number, from: string, to: string, state: number, trade: number];

export interface TeamSeason {
  w: number;
  l: number;
  po: number;
  ws: number;
  era: number;
  war: number;
}

export interface League {
  teamOrder: string[];
  moves: Move[];
  makeup: Record<string, number[]>;
  teamSeasons: Record<string, Record<string, TeamSeason>>;
}

export interface LeagueView {
  year: number | 'all';
  state: number | null;
  pitchers: number[];
  team: string | null;
}

export const movesFor = (league: League, v: LeagueView) =>
  league.moves.filter((m) => v.year === 'all' || m[1] === v.year);

export const SHORT: Record<string, string> = {
  CHA: 'CWS', CHN: 'CHC', FLO: 'MIA', KCA: 'KC', LAN: 'LAD', NYA: 'NYY', NYN: 'NYM', SDN: 'SD', SFN: 'SF',
  SLN: 'STL', TBA: 'TB', WAS: 'WSH',
};
export const short = (t: string) => SHORT[t] ?? t;

const lineGen = line<[number, number]>().curve(curveBundle.beta(0.8));

export function renderLeague(
  league: League,
  v: LeagueView,
  width: number,
  height: number,
  names: Record<string, string> = {},
  k = 5,
): string {
  const cx = width / 2;
  const cy = height / 2;
  const r = Math.min(width, height) / 2 - (width < 520 ? 44 : 64);
  const n = league.teamOrder.length;
  const pos = new Map(
    league.teamOrder.map((t, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      return [t, { a, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }];
    }),
  );
  const moves = movesFor(league, v);
  const filtered = v.state !== null || v.pitchers.length > 0 || v.team !== null;
  const matches = (m: Move) =>
    (v.state === null || m[4] === v.state) &&
    (v.pitchers.length === 0 || v.pitchers.includes(m[0])) &&
    (v.team === null || m[2] === v.team || m[3] === v.team);

  const parts: string[] = [];
  const back: string[] = [];
  const front: string[] = [];
  for (const m of moves) {
    const a = pos.get(m[2]);
    const b = pos.get(m[3]);
    if (!a || !b) continue;
    const hit = matches(m);
    const d = lineGen([
      [a.x, a.y],
      [cx + (a.x - cx) * 0.25 + (b.x - cx) * 0.25, cy + (a.y - cy) * 0.25 + (b.y - cy) * 0.25],
      [b.x, b.y],
    ]);
    const attrs = {
      d: d ?? '',
      stroke: stateColor(m[4], k),
      'stroke-width': filtered && hit ? 2 : 1.2,
      'stroke-opacity': filtered ? (hit ? 0.9 : 0.04) : v.year === 'all' ? 0.18 : 0.55,
      'stroke-dasharray': m[5] ? undefined : '4 3',
    };
    (filtered && hit ? front : back).push(el('path', attrs));
  }
  parts.push(el('g', { class: 'lg-links', fill: 'none' }, [...back, ...front]));

  const nodes = league.teamOrder.map((t) => {
    const p = pos.get(t)!;
    const season = v.year === 'all' ? null : league.teamSeasons[t]?.[v.year];
    const cls = ['team', season?.po ? 'is-playoff' : '', season?.ws ? 'is-champion' : '', v.team === t ? 'is-selected' : '']
      .filter(Boolean)
      .join(' ');
    const lx = cx + Math.cos(p.a) * (r + 22);
    const ly = cy + Math.sin(p.a) * (r + 22);
    const anchor = Math.abs(Math.cos(p.a)) < 0.2 ? 'middle' : Math.cos(p.a) > 0 ? 'start' : 'end';
    return el(
      'g',
      { class: cls, 'data-team': t, tabindex: 0, role: 'button', 'aria-pressed': String(v.team === t), 'aria-label': names[t] ?? t },
      [
        el('circle', { cx: p.x, cy: p.y, r: 9 }),
        el('text', { x: lx, y: ly, dy: '0.32em', 'text-anchor': anchor }, short(t)),
      ],
    );
  });
  parts.push(el('g', { class: 'lg-teams' }, nodes));
  return svg(width, height, parts, { class: 'league', 'aria-hidden': 'false', role: 'group' });
}
