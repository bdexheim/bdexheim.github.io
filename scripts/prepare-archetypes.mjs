// Builds archetype, career-path and league-movement data for chapters 3–6 of the bullpens story.
// Follows the Observable notebook: RUI with volume penalty, z-scores, k-means on relief seasons.
// Usage: node scripts/prepare-archetypes.mjs [path/to/data-and-baseball-bullpens]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const exportDir = path.resolve(process.argv[2] ?? path.join(root, '_source', 'data-and-baseball-bullpens'));
const publicDir = path.join(root, 'public', 'data', 'bullpens');
const srcDir = path.join(root, 'src', 'data', 'bullpens');

const moduleFile = fs.readdirSync(exportDir).find((f) => /^[0-9a-f]+@\d+\.js$/.test(f));
const moduleSource = fs.readFileSync(path.join(exportDir, moduleFile), 'utf8');
const attachment = (name) => {
  const match = moduleSource.match(new RegExp(`\\["${name.replace(/[.@]/g, '\\$&')}", \\{url: new URL\\("\\./files/([^"]+)"`));
  if (!match) throw new Error(`Attachment not found: ${name}`);
  return JSON.parse(fs.readFileSync(path.join(exportDir, 'files', match[1]), 'utf8'));
};

const pitchers = attachment('pitchers@2.json');
const teams = attachment('teams@1.json');

const YEARS = Array.from({ length: 11 }, (_, i) => 2005 + i);
const K_RANGE = [3, 4, 5, 6, 7, 8, 9];
const K_MAIN = 5;
const STARTER = 98;
const INACTIVE = 99;
const r2 = (v) => Math.round(v * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;

const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const sd = (a, m = mean(a)) => Math.sqrt(mean(a.map((v) => (v - m) ** 2)));
const extent = (a) => [Math.min(...a), Math.max(...a)];
const minMax = (v, [lo, hi]) => (hi === lo ? 0.5 : (v - lo) / (hi - lo));

// 1. Features for relief seasons
const relief = pitchers.flatMap((p, pi) =>
  p.seasons.filter((s) => s.gmLI != null && !s.is_starter_season).map((s) => ({ pi, id: p.id, year: s.year, s })),
);
const sdExt = extent(relief.map((d) => d.s.std_dev_inn_entry));
const restExt = extent(relief.map((d) => d.s.avg_days_rest));
const ipExt = extent(relief.map((d) => d.s.ip));
for (const d of relief) {
  const base = (minMax(d.s.std_dev_inn_entry, sdExt) + minMax(d.s.avg_days_rest, restExt)) / 2;
  d.raw = [d.s.gmLI, base * (1 + (1 - minMax(d.s.ip, ipExt))), d.s.competitive_ip_pct];
}
const stats = [0, 1, 2].map((i) => {
  const vals = relief.map((d) => d.raw[i]);
  const m = mean(vals);
  return { mean: m, sd: sd(vals, m) };
});
for (const d of relief) d.z = d.raw.map((v, i) => (v - stats[i].mean) / stats[i].sd);
const X = relief.map((d) => d.z);
const N = X.length;

// 2. Seeded k-means, best of several restarts, keeping centroid history
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const dist2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

function kmeans(K, seed) {
  const rand = rng(seed);
  const idx = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  let C = idx.slice(0, K).map((i) => X[i].slice());
  const history = [C.map((c) => c.slice())];
  const assign = new Int8Array(N);
  for (let it = 0; it < 100; it++) {
    for (let n = 0; n < N; n++) {
      let best = 0;
      let bd = Infinity;
      for (let k = 0; k < K; k++) {
        const dd = dist2(X[n], C[k]);
        if (dd < bd) (bd = dd), (best = k);
      }
      assign[n] = best;
    }
    const sums = Array.from({ length: K }, () => [0, 0, 0, 0]);
    for (let n = 0; n < N; n++) {
      const s = sums[assign[n]];
      s[0] += X[n][0];
      s[1] += X[n][1];
      s[2] += X[n][2];
      s[3]++;
    }
    let moved = 0;
    C = C.map((c, k) => {
      const s = sums[k];
      if (!s[3]) return c;
      const next = [s[0] / s[3], s[1] / s[3], s[2] / s[3]];
      moved = Math.max(moved, Math.sqrt(dist2(next, c)));
      return next;
    });
    history.push(C.map((c) => c.slice()));
    if (moved < 1e-4) break;
  }
  let wcss = 0;
  for (let n = 0; n < N; n++) wcss += dist2(X[n], C[assign[n]]);
  return { C, assign, history, wcss };
}

function silhouette(assign, K) {
  let total = 0;
  const sums = new Float64Array(K);
  const counts = new Int32Array(K);
  for (let n = 0; n < N; n++) counts[assign[n]]++;
  for (let n = 0; n < N; n++) {
    sums.fill(0);
    const xn = X[n];
    for (let m = 0; m < N; m++) {
      if (m === n) continue;
      sums[assign[m]] += Math.sqrt(dist2(xn, X[m]));
    }
    const own = assign[n];
    if (counts[own] < 2) continue;
    const a = sums[own] / (counts[own] - 1);
    let b = Infinity;
    for (let k = 0; k < K; k++) if (k !== own && counts[k]) b = Math.min(b, sums[k] / counts[k]);
    total += (b - a) / Math.max(a, b);
  }
  return total / N;
}

// Same ordering as the notebook: uncertainty ascending, then pressure and context descending
function reindex({ C, assign, history }) {
  const order = C.map((c, i) => ({ c, i })).sort(
    (a, b) => a.c[1] - b.c[1] || b.c[0] - a.c[0] || b.c[2] - a.c[2],
  );
  const map = new Map(order.map((o, n) => [o.i, n]));
  return {
    C: order.map((o) => o.c),
    assign: Array.from(assign, (a) => map.get(a)),
    history: history.map((cs) => order.map((o) => cs[o.i])),
  };
}

const level = (v) => (v > 0.5 ? 'High' : v < -0.5 ? 'Low' : 'Moderate');
const labelFor = (c) => `${level(c[0])} pressure, ${level(c[1])} uncertainty, ${level(c[2])} competitiveness`;

const runs = {};
const kStats = [];
for (const K of K_RANGE) {
  let best;
  for (let seed = 1; seed <= 12; seed++) {
    const r = kmeans(K, seed * 7919 + K);
    if (!best || r.wcss < best.wcss) best = r;
  }
  const sil = silhouette(best.assign, K);
  const ri = reindex(best);
  kStats.push({ k: K, wcss: Math.round(best.wcss), silhouette: r3(sil) });
  runs[K] = {
    assign: ri.assign,
    history: ri.history.map((cs) => cs.map((c) => c.map(r3))),
    labels: ri.C.map(labelFor),
    counts: ri.C.map((_, k) => ri.assign.filter((a) => a === k).length),
  };
  console.log(`k=${K} wcss=${Math.round(best.wcss)} silhouette=${sil.toFixed(3)} iterations=${ri.history.length - 1}`);
}

// 3. Archetype points for the 3D view (fetched lazily)
const names = pitchers.map((p) => p.name);
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(
  path.join(publicDir, 'archetypes.json'),
  JSON.stringify({
    names,
    p: relief.map((d) => d.pi),
    y: relief.map((d) => d.year - 2000),
    raw: relief.map((d) => [r2(d.raw[0]), r3(d.raw[1]), r3(d.raw[2])]),
    z: relief.map((d) => d.z.map(r2)),
    runs,
  }),
);

// 4. Season states for the career Sankey: archetype (k = 5), starter, or inactive
const main = runs[K_MAIN];
const clusterOf = new Map(relief.map((d, n) => [`${d.id}-${d.year}`, main.assign[n]]));
const careers = pitchers.map((p) => {
  const byYear = new Map(p.seasons.filter((s) => s.games > 0).map((s) => [s.year, s]));
  return YEARS.map((y) => {
    const s = byYear.get(y);
    if (!s) return INACTIVE;
    if (s.is_starter_season) return STARTER;
    return clusterOf.get(`${p.id}-${y}`) ?? INACTIVE;
  });
});

// 5. League movement: trades within a season and moves between seasons
const teamOrder = [
  'BAL', 'BOS', 'NYA', 'TBA', 'TOR', 'CHA', 'CLE', 'DET', 'KCA', 'MIN', 'HOU', 'LAA', 'OAK', 'SEA', 'TEX',
  'ATL', 'FLO', 'NYN', 'PHI', 'WAS', 'CHN', 'CIN', 'MIL', 'PIT', 'SLN', 'ARI', 'COL', 'LAN', 'SDN', 'SFN',
];
const moves = [];
pitchers.forEach((p, pi) => {
  const byYear = new Map(p.seasons.map((s) => [s.year, s]));
  const state = careers[pi];
  for (const y of YEARS) {
    const s = byYear.get(y);
    if (!s) continue;
    const splits = (s.team_splits ?? []).map((t) => t.team);
    const a = state[y - 2005];
    for (let i = 1; i < splits.length; i++) {
      if (splits[i] !== splits[i - 1]) moves.push([pi, y, splits[i - 1], splits[i], a, 1]);
    }
    const prev = byYear.get(y - 1);
    if (prev && prev.team_splits?.length && splits.length) {
      const from = prev.team_splits.at(-1).team;
      const to = splits[0];
      const prevA = state[y - 2006];
      const arch = prevA !== INACTIVE ? prevA : a;
      if (from !== to) moves.push([pi, y, from, to, arch, 0]);
    }
  }
});

// Bullpen makeup per team-year by archetype (relief seasons only)
const makeup = {};
pitchers.forEach((p, pi) => {
  for (const s of p.seasons) {
    const a = careers[pi][s.year - 2005];
    if (a === STARTER || a === INACTIVE) continue;
    for (const t of s.team_splits ?? []) {
      if (!t.relief_apps) continue;
      const key = `${t.team}-${s.year}`;
      makeup[key] ??= Array(K_MAIN).fill(0);
      makeup[key][a]++;
    }
  }
});

const teamSeasons = Object.fromEntries(
  teams.map((t) => [
    t.team_id,
    Object.fromEntries(
      t.seasons.map((s) => [
        s.year,
        {
          w: s.wins,
          l: s.losses,
          po: s.made_playoffs,
          ws: s.ws_winner,
          era: r2(s.bullpen?.era ?? 0),
          war: r2(s.bullpen?.war ?? 0),
        },
      ]),
    ),
  ]),
);

fs.mkdirSync(srcDir, { recursive: true });
fs.writeFileSync(
  path.join(srcDir, 'archetypes.json'),
  JSON.stringify({
    k: K_MAIN,
    kStats,
    labels: main.labels,
    counts: main.counts,
    centroids: main.history.at(-1),
    stats: stats.map((s) => ({ mean: r3(s.mean), sd: r3(s.sd) })),
    seasons: N,
  }),
);
fs.writeFileSync(path.join(srcDir, 'careers.json'), JSON.stringify({ names, ids: pitchers.map((p) => p.id), careers }));
fs.writeFileSync(path.join(srcDir, 'league.json'), JSON.stringify({ teamOrder, moves, makeup, teamSeasons }));

const size = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log('relief seasons', N, '| moves', moves.length);
console.log('labels', main.labels, main.counts);
console.log(
  'archetypes', size(path.join(publicDir, 'archetypes.json')),
  '| careers', size(path.join(srcDir, 'careers.json')),
  '| league', size(path.join(srcDir, 'league.json')),
);
