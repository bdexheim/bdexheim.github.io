import { scaleBand, scaleLinear } from 'd3-scale';
import { el, svg } from './svg';

export interface Career {
  name: string;
  seasons: { year: number; relief: number; starts: number; teams: string[]; gmli: number | null }[];
}

const YEARS = Array.from({ length: 11 }, (_, i) => 2005 + i);

export function renderCareer(career: Career, width: number, fullHeight: number): string {
  const narrow = width < 480;
  const height = Math.min(fullHeight, 480);
  const m = { top: narrow ? 84 : 56, right: 8, bottom: 40, left: 32 };
  const x = scaleBand<number>().domain(YEARS).range([m.left, width - m.right]).paddingInner(0.25);
  const y = scaleLinear().domain([0, 80]).range([height - m.bottom, m.top]);
  const bySeason = new Map(career.seasons.map((s) => [s.year, s]));
  const parts: string[] = [];

  for (const t of [0, 40, 80]) {
    parts.push(el('line', { class: 'grid', x1: m.left, x2: width - m.right, y1: y(t), y2: y(t) }));
    parts.push(el('text', { class: 'tick', x: m.left - 6, y: y(t), dy: '0.32em', 'text-anchor': 'end' }, String(t)));
  }

  let prevTeams = '';
  for (const year of YEARS) {
    const s = bySeason.get(year);
    const bx = x(year)!;
    const bw = x.bandwidth();
    if (!s) {
      parts.push(el('line', { class: 'absent', x1: bx, x2: bx + bw, y1: y(0), y2: y(0) }));
    } else {
      if (s.starts > 0) {
        parts.push(el('rect', { class: 'bar-start', x: bx, width: bw, y: y(s.relief + s.starts), height: y(s.relief) - y(s.relief + s.starts) }));
      }
      if (s.relief > 0) {
        parts.push(el('rect', { class: 'bar-relief', x: bx, width: bw, y: y(s.relief), height: y(0) - y(s.relief) }));
      }
      const teams = s.teams.join('/');
      if (teams !== prevTeams) {
        parts.push(
          el('text', { class: 'team', x: bx + bw / 2, y: m.top - 14, 'text-anchor': 'middle' }, narrow ? teams.split('/')[0] : teams),
        );
        parts.push(el('line', { class: 'team-tick', x1: bx, x2: bx, y1: m.top - 8, y2: y(0) }));
        prevTeams = teams;
      }
    }
    if (!narrow || year % 2 === 1) {
      parts.push(el('text', { class: 'tick', x: bx + bw / 2, y: height - m.bottom + 18, 'text-anchor': 'middle' }, narrow ? `’${String(year).slice(2)}` : String(year)));
    }
  }

  parts.push(el('line', { class: 'axis', x1: m.left, x2: width - m.right, y1: y(0), y2: y(0) }));
  parts.push(el('text', { class: 'caption', x: m.left, y: 18 }, 'Games per season, 2005–2015'));
  parts.push(
    el('g', { class: 'key', transform: narrow ? `translate(${m.left + 150}, 40)` : `translate(${width - m.right}, 18)` }, [
      el('rect', { class: 'bar-relief', x: -150, y: -9, width: 10, height: 10 }),
      el('text', { class: 'caption', x: -136, y: 0 }, 'relief'),
      el('rect', { class: 'bar-start', x: -86, y: -9, width: 10, height: 10 }),
      el('text', { class: 'caption', x: -72, y: 0 }, 'started'),
    ]),
  );

  return svg(width, height, parts, { class: 'career' });
}
