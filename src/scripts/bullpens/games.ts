import { scaleLinear } from 'd3-scale';
import { el, svg } from './svg';

interface Appearance {
  pitcher: string;
  score: string;
  inning: number;
}

export const GAMES: Record<'close' | 'blowout', { label: string; date: string; appearances: Appearance[] }> = {
  close: {
    label: 'Close game',
    date: 'Royals, April 17, 2015',
    appearances: [
      { pitcher: 'Starter', score: '4–4', inning: 1 },
      { pitcher: 'K. Herrera', score: '4–4', inning: 7 },
      { pitcher: 'W. Davis', score: '6–4 KC', inning: 8 },
      { pitcher: 'G. Holland', score: '6–4 KC', inning: 9 },
    ],
  },
  blowout: {
    label: 'Blowout',
    date: 'Royals, April 13, 2015',
    appearances: [
      { pitcher: 'Starter', score: '5–2 KC', inning: 1 },
      { pitcher: 'R. Madson', score: '5–2 KC', inning: 7 },
      { pitcher: 'F. Morales', score: '11–3 KC', inning: 9 },
    ],
  },
};

export function renderGames(width: number, height: number): string {
  const narrow = width < 480;
  const m = { left: narrow ? 20 : 36, right: narrow ? 24 : 40 };
  const x = scaleLinear().domain([1, 9]).range([m.left, width - m.right]);
  const r = narrow ? 7 : 9;
  const rowH = height / 2;
  const parts: string[] = [];

  (['close', 'blowout'] as const).forEach((key, row) => {
    const game = GAMES[key];
    const baseY = rowH * row + rowH * (narrow ? 0.55 : 0.62);
    const g: string[] = [];

    g.push(el('text', { class: 'row-label', x: m.left - r, y: rowH * row + 22 }, game.label));
    g.push(el('text', { class: 'row-date', x: m.left - r, y: rowH * row + 40 }, game.date));

    g.push(el('line', { class: 'innings', x1: x(1), x2: x(9), y1: baseY, y2: baseY }));
    for (let i = 1; i <= 9; i++) {
      g.push(el('line', { class: 'inning-tick', x1: x(i), x2: x(i), y1: baseY - 3, y2: baseY + 3 }));
    }

    game.appearances.forEach((a, i) => {
      if (i === 0) return;
      const prev = game.appearances[i - 1];
      const x1 = x(prev.inning);
      const x2 = x(a.inning);
      const lift = Math.min(rowH * (narrow ? 0.3 : 0.42), Math.abs(x2 - x1) / 2.2 + 14);
      const d = `M${x1},${baseY} C${x1},${baseY - lift} ${x2},${baseY - lift} ${x2},${baseY}`;
      g.push(el('path', { class: 'handoff', d, pathLength: 1, style: `--i:${i}` }));
    });

    let dropped = false;
    game.appearances.forEach((a, i) => {
      const cx = x(a.inning);
      const starter = i === 0;
      const last = i === game.appearances.length - 1;
      const crowded = narrow && i > 1 && !dropped && a.inning - game.appearances[i - 1].inning < 2;
      dropped = crowded;
      const drop = crowded ? 34 : 0;
      const anchor = starter ? 'start' : narrow && last ? 'end' : 'middle';
      const tx = starter ? -r : narrow && last ? r : 0;
      const name = narrow && !starter ? a.pitcher.split(' ').slice(1).join(' ') : a.pitcher;
      const score = narrow ? a.score : `Inn ${a.inning} · ${a.score}`;
      g.push(
        el('g', { class: starter ? 'pitcher starter' : 'pitcher', transform: `translate(${cx},${baseY})`, style: `--i:${i}` }, [
          el('circle', { r }),
          drop ? el('line', { class: 'leader', y1: r + 2, y2: r + drop + 2 }) : '',
          el('text', { class: 'name', y: r + 16 + drop, 'text-anchor': anchor, x: tx }, name),
          starter ? '' : el('text', { class: 'score', y: r + 32 + drop, 'text-anchor': anchor, x: tx }, score),
        ]),
      );
    });

    parts.push(el('g', { class: `game game-${key}` }, g));
  });

  return svg(width, height, parts, { class: 'games' });
}
