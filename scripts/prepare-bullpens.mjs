// Builds the slim data files for /work/bullpens/story/ from the Observable export.
// Usage: node scripts/prepare-bullpens.mjs [path/to/data-and-baseball-bullpens]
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
const edges = attachment('edges_succession@1.json');
const teams = attachment('teams@1.json');

const TEAM_NAMES = {
  ARI: 'Arizona Diamondbacks', ATL: 'Atlanta Braves', BAL: 'Baltimore Orioles', BOS: 'Boston Red Sox',
  CHA: 'Chicago White Sox', CHN: 'Chicago Cubs', CIN: 'Cincinnati Reds', CLE: 'Cleveland', COL: 'Colorado Rockies',
  DET: 'Detroit Tigers', FLO: 'Florida / Miami Marlins', HOU: 'Houston Astros', KCA: 'Kansas City Royals',
  LAA: 'Los Angeles Angels', LAN: 'Los Angeles Dodgers', MIL: 'Milwaukee Brewers', MIN: 'Minnesota Twins',
  NYA: 'New York Yankees', NYN: 'New York Mets', OAK: 'Oakland Athletics', PHI: 'Philadelphia Phillies',
  PIT: 'Pittsburgh Pirates', SDN: 'San Diego Padres', SEA: 'Seattle Mariners', SFN: 'San Francisco Giants',
  SLN: 'St. Louis Cardinals', TBA: 'Tampa Bay Rays', TEX: 'Texas Rangers', TOR: 'Toronto Blue Jays',
  WAS: 'Washington Nationals',
};

const round = (v, d = 2) => (v == null || Number.isNaN(+v) ? null : Math.round(+v * 10 ** d) / 10 ** d);
const relieverIds = new Set(pitchers.map((p) => p.id));
const nameById = new Map(pitchers.map((p) => [p.id, p.name]));

// Nodes per team-year: one per reliever team split with relief appearances
const nodesByKey = new Map();
for (const p of pitchers) {
  for (const s of p.seasons ?? []) {
    for (const split of s.team_splits ?? []) {
      if (!split.relief_apps) continue;
      const key = `${split.team}-${s.year}`;
      if (!nodesByKey.has(key)) nodesByKey.set(key, []);
      nodesByKey.get(key).push({
        id: p.id,
        name: p.name,
        apps: split.relief_apps,
        gmli: round(s.gmLI),
        inn: round(s.avg_inning_of_entry, 1),
        era: round(s.era),
        fip: round(s.fip),
        war: round(s.war, 1),
      });
    }
  }
}

// Edges per team-year; all starters collapse into one node, counts summed
const edgesByKey = new Map();
for (const e of edges) {
  if (!relieverIds.has(e.target)) continue;
  const key = `${e.team}-${e.year}`;
  const source = relieverIds.has(e.source) ? e.source : 'SP';
  if (!edgesByKey.has(key)) edgesByKey.set(key, new Map());
  const bucket = edgesByKey.get(key);
  const k = `${source}>${e.target}`;
  const prev = bucket.get(k) ?? { s: source, t: e.target, n: 0, innSum: 0 };
  prev.n += e.count;
  prev.innSum += e.count * e.avg_inning;
  bucket.set(k, prev);
}

let maxApps = 0;
let maxHandoffs = 0;
fs.mkdirSync(path.join(publicDir, 'succession'), { recursive: true });
const teamIds = Object.keys(TEAM_NAMES);
const years = Array.from({ length: 11 }, (_, i) => 2005 + i);

for (const team of teamIds) {
  const out = { team, name: TEAM_NAMES[team], years: {} };
  for (const year of years) {
    const key = `${team}-${year}`;
    const nodes = (nodesByKey.get(key) ?? []).sort((a, b) => b.apps - a.apps);
    const es = [...(edgesByKey.get(key)?.values() ?? [])].map((e) => ({
      s: e.s,
      t: e.t,
      n: e.n,
      inn: round(e.innSum / e.n, 1),
    }));
    if (!nodes.length) continue;
    nodes.forEach((n) => (maxApps = Math.max(maxApps, n.apps)));
    es.forEach((e) => (maxHandoffs = Math.max(maxHandoffs, e.n)));
    out.years[year] = { nodes, edges: es };
  }
  fs.writeFileSync(path.join(publicDir, 'succession', `${team}.json`), JSON.stringify(out));
}

const meta = {
  teams: teamIds.map((id) => ({ id, name: TEAM_NAMES[id] })),
  years,
  maxApps,
  maxHandoffs,
};
fs.writeFileSync(path.join(publicDir, 'meta.json'), JSON.stringify(meta));

// Chapter 1: career strips for four pitchers, plus league totals
const careerIds = { rivera: 'rivem002', hill: 'hillr001', wagner: 'wagnb001', zumaya: 'zumaj001' };
const careers = Object.fromEntries(
  Object.entries(careerIds).map(([slug, id]) => {
    const p = pitchers.find((x) => x.id === id);
    return [
      slug,
      {
        name: p.name,
        seasons: p.seasons.map((s) => ({
          year: s.year,
          relief: s.relief_apps,
          starts: Math.max(0, s.games - s.relief_apps),
          teams: s.team_splits.map((t) => t.team),
          gmli: round(s.gmLI),
        })),
      },
    ];
  }),
);

const totals = {
  relievers: pitchers.filter((p) => p.seasons.some((s) => s.relief_apps > 0)).length,
  reliefAppearances: pitchers.reduce((sum, p) => sum + p.seasons.reduce((a, s) => a + (s.relief_apps ?? 0), 0), 0),
  handoffs: edges.reduce((sum, e) => sum + e.count, 0),
  teams: teams.length,
};

fs.mkdirSync(srcDir, { recursive: true });
fs.writeFileSync(path.join(srcDir, 'chapter1.json'), JSON.stringify({ careers, totals }, null, 1));

const size = (f) => (fs.statSync(f).size / 1024).toFixed(0) + ' KB';
console.log('meta', meta.teams.length, 'teams; maxApps', maxApps, 'maxHandoffs', maxHandoffs);
console.log('KCA file', size(path.join(publicDir, 'succession', 'KCA.json')));
console.log('totals', totals);
