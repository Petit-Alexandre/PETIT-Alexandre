import fs from 'node:fs';

export function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sample numbers, only used (and labelled "Sample data") when nothing was fetched.
export function sampleData() {
  const r = rng(7);
  const days = [];
  const end = new Date(); end.setUTCHours(0, 0, 0, 0);
  let active = true;
  for (let i = 370; i >= 0; i--) {
    const d = new Date(end - i * 864e5);
    if (r() < 0.12) active = !active;
    days.push({ date: d.toISOString().slice(0, 10), count: active && r() < 0.9 ? 1 + Math.floor(r() * r() * 14) : 0 });
  }
  return {
    sample: true,
    totals: { commits: 612, prs: 48, issues: 17, stars: 23, repos: 14 },
    languages: [['JavaScript', '#f1e05a', 38], ['Python', '#3572A5', 24], ['Shell', '#89e051', 18], ['TypeScript', '#3178c6', 12], ['Rust', '#dea584', 8]].map(([name, color, size]) => ({ name, color, size })),
    calendar: { days },
  };
}

export function loadData(root) {
  const f = new URL('profile/data/github.json', root);
  return fs.existsSync(f) ? { ...JSON.parse(fs.readFileSync(f, 'utf8')), sample: false } : sampleData();
}

export function streaks(days) {
  let best = { len: 0, s: 0, e: -1 }, run = 0, start = 0;
  days.forEach((d, i) => {
    if (d.count > 0) { if (!run) start = i; run++; if (run > best.len) best = { len: run, s: start, e: i }; } else run = 0;
  });
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--; // today may not have a contribution yet
  const e = i;
  let len = 0;
  while (i >= 0 && days[i].count > 0) { len++; i--; }
  return { total: days.reduce((a, d) => a + d.count, 0), longest: best, current: { len, s: i + 1, e } };
}

// Largest-remainder rounding: language sizes -> 100 squares.
export function langSquares(langs, top = 4) {
  const sorted = [...langs].sort((a, b) => b.size - a.size);
  const total = sorted.reduce((a, l) => a + l.size, 0) || 1;
  const groups = sorted.slice(0, top).map((l) => ({ name: l.name, share: (l.size / total) * 100 }));
  const rest = sorted.slice(top).reduce((a, l) => a + l.size, 0);
  if (rest) groups.push({ name: 'Other', share: (rest / total) * 100, other: true });
  groups.forEach((g) => { g.n = Math.floor(g.share); });
  let left = 100 - groups.reduce((a, g) => a + g.n, 0);
  [...groups].sort((a, b) => (b.share % 1) - (a.share % 1)).forEach((g) => { if (left > 0) { g.n++; left--; } });
  return groups;
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = (iso) => MON[+iso.slice(5, 7) - 1];
const md = (iso) => `${monthName(iso)} ${+iso.slice(8, 10)}`;
export function range(a, b) {
  if (!a || !b) return '';
  return a.slice(0, 4) === b.slice(0, 4) ? `${md(a)} – ${md(b)}, ${b.slice(0, 4)}` : `${md(a)}, ${a.slice(0, 4)} – ${md(b)}, ${b.slice(0, 4)}`;
}
export const fmt = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
