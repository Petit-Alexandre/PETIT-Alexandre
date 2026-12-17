// Draws every card (light + dark) into profile/cards/ and writes README.md
import fs from 'node:fs';
import crypto from 'node:crypto';
import { Card, CW, esc, r2, pathSquares, wrap, ramp } from './lib/svg.mjs';
import { pixelText } from './lib/pixelfont.mjs';
import { icon } from './lib/icons.mjs';
import { faceGrid, N as FACE } from './lib/face.mjs';
import { rng, loadData, streaks, langSquares, monthName, range, fmt } from './lib/data.mjs';

const root = new URL('../', import.meta.url);
const config = JSON.parse(fs.readFileSync(new URL('profile/config.json', root), 'utf8'));
const data = loadData(root);
const cardsDir = new URL('profile/cards/', root);

const photoFile = [new URL(config.photo || 'x', root), new URL('profile/data/avatar', root)].find((f) => fs.existsSync(f));
const face = await faceGrid(photoFile ? fs.readFileSync(photoFile) : null);

const seedOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const per = (off) => config.period + off; // every card loops every 12 to 14 seconds

// ---------- 1. header 1280x420 ----------
function header(c) {
  const dark = c.mode === 'dark';
  const shades = dark ? ramp([c.theme.q[1], c.theme.q[2], c.theme.q[3], c.theme.q[4]], 7) : ramp([c.theme.q[1], c.theme.q[2], c.theme.q[3], c.theme.q[4]], 7).reverse();
  // dark: bright pixels get the brightest shade; light: dark pixels get the darkest shade
  const P = 8.5, S = 7, X0 = 40, Y0 = 40;
  const empty = [], shaded = [];
  for (let i = 0; i < FACE * FACE; i++) {
    const x = X0 + (i % FACE) * P, y = Y0 + Math.floor(i / FACE) * P;
    if (face[i] === null) empty.push([x + 0.5, y + 0.5]);
    else shaded.push([x + 0.5, y + 0.5, Math.min(6, Math.round(face[i] * 6)), (i % FACE) + Math.floor(i / FACE)]);
  }
  c.extraCss = shades.map((s, i) => `.f${i}{fill:${s}}`).join('');
  c.add(pathSquares(empty, S, 's0'));
  for (const [x, y, t, d] of shaded) c.add(`<rect class="f${t} ${c.anim.cls('pop', d * 0.022)}" x="${r2(x)}" y="${r2(y)}" width="${S}" height="${S}" rx="1.6"/>`);

  // name grid: random contribution graph, then the name lights up left to right
  const COLS = 44, ROWS = 11, GP = 18, GS = 16, GX = 440, GY = 48;
  const name = pixelText(config.name);
  const ox = Math.floor((COLS - name.cols) / 2), oy = 2;
  const r = rng(seedOf(config.github));
  const bg = [[], [], []];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) {
    const v = r();
    bg[v < 0.55 ? 0 : v < 0.82 ? 1 : 2].push([GX + col * GP, GY + row * GP]);
  }
  bg.forEach((cells, i) => c.add(pathSquares(cells, GS, `s${i}`)));
  for (const [x, y] of name.cells) c.add(c.sq(GX + (x + ox) * GP, GY + (y + oy) * GP, GS, 'q4', c.anim.cls('pop', 0.6 + x * 0.034), 2.5));
  for (const [x, y] of name.cells) c.add(c.sq(GX + (x + ox) * GP, GY + (y + oy) * GP, GS, 'sw', c.anim.glow(2.5 + x * 0.04), 2.5));

  c.add(c.text(GX, 316, config.role, { size: 28, weight: 700 }));
  c.add(c.text(GX, 352, config.tagline, { size: 18, cls: 'm' }));
  c.add(c.sq(GX, 372, 12, 'q3'));
  c.add(c.text(GX + 24, 383, config.location, { size: 16, cls: 'm' }));
  c.add(c.text(1240, 383, `@${config.github}`, { size: 14, cls: 'm', anchor: 'end' }));
}

// ---------- 2. about: git log --graph ----------
function about(c) {
  const rows = config.about;
  const row = (i) => 118 + i * 58;
  [1, 2, 3].forEach((q, i) => c.add(c.sq(40 + i * 18, 34, 12, `q${q}`)));
  c.add(c.text(112, 45, '$ git log --graph --decorate', { size: 16, cls: 'm' }));
  c.add(`<rect class="q2 ot ${c.anim.cls('grow', 0.5, (rows.length - 1) * 0.9, 'linear')}" x="46" y="${row(0) - 8}" width="4" height="${(rows.length - 1) * 58}"/>`);
  rows.forEach((e, i) => {
    const t = 0.5 + i * 0.9, y = row(i);
    const hash = crypto.createHash('sha1').update(e.message).digest('hex').slice(0, 7);
    c.add(c.sq(41, y - 15, 14, i === 0 ? 'q4' : 'q3', c.anim.cls('pop', t), 3));
    c.add(`<g class="${c.anim.cls('fade', t + 0.1)}">${c.text(84, y, hash, { size: 20, weight: 700, cls: 'ac' })}${i === 0 ? c.text(84 + 8 * 12, y, '(HEAD -> main)', { size: 20, weight: 700, cls: 'hi' }) : ''}${c.text(84 + 24 * 12, y, e.message, { size: 20 })}${c.text(1240, y, e.date, { size: 18, cls: 'm', anchor: 'end' })}</g>`);
  });
}

// ---------- 3. stack ----------
function stack(c) {
  const T = 139, G = 12, X0 = 42, Y0 = 70;
  c.add(c.text(40, 44, 'Stack', { size: 22, weight: 700 }));
  config.stack.forEach((s, i) => {
    const x = X0 + (i % 8) * (T + G), y = Y0 + Math.floor(i / 8) * (T + G);
    c.add(`<g class="${c.anim.cls('flip', 0.3 + i * 0.12)}"><rect class="q0" x="${x}" y="${y}" width="${T}" height="${T}" rx="10"/>${icon(s.icon, s.fallback, x + T / 2 - 24, y + 28, 48)}${c.text(x + T / 2, y + 108, s.name, { size: 14, cls: 'm', anchor: 'middle' })}</g>`);
  });
}

// ---------- 4. stats: towers of blocks on a log scale ----------
function stats(c) {
  const t = data.totals;
  const items = [['commits', t.commits], ['PRs', t.prs], ['issues', t.issues], ['stars', t.stars], ['repos', t.repos]];
  const max = Math.max(...items.map((i) => i[1]), 1), B = 24, GAP = 4, TOP = 10, base = 340;
  c.add(c.text(40, 44, 'Stats', { size: 22, weight: 700 }));
  items.forEach(([label, v], i) => {
    const cx = 95 + i * 110, n = v > 0 ? Math.max(1, Math.round((Math.log10(1 + v) / Math.log10(1 + max)) * TOP)) : 0;
    const start = 0.4 + i * 0.3;
    for (let j = 0; j < n; j++) c.add(c.sq(cx - B / 2, base - (j + 1) * (B + GAP) + GAP, B, `q${Math.min(4, 1 + Math.floor((j * 4) / TOP))}`, c.anim.cls('drop', start + j * 0.08), 3));
    c.add(c.text(cx, base - n * (B + GAP) - 6, fmt(v), { size: 20, weight: 700, anchor: 'middle', anim: c.anim.cls('fade', start + n * 0.08 + 0.1) }));
    c.add(c.text(cx, base + 28, label, { size: 14, cls: 'm', anchor: 'middle' }));
  });
  c.add(`<rect class="q0" x="40" y="${base + 2}" width="550" height="2"/>`);
  c.add(c.text(590, 44, 'log scale · commits: last 12 months', { size: 11, cls: 'm', anchor: 'end' }));
}

// ---------- 5. languages: 10x10 grid, 1 square = 1% ----------
function languages(c) {
  c.add(c.text(40, 44, 'Languages', { size: 22, weight: 700 }));
  const groups = langSquares(data.languages);
  const P = 28, S = 24, X0 = 40, Y0 = 70;
  const all = [];
  for (let i = 0; i < 100; i++) all.push([X0 + 1 + (i % 10) * P, Y0 + 1 + Math.floor(i / 10) * P]);
  c.add(pathSquares(all, S, 's0'));
  const fill = (g, gi) => (g.other ? 'qb' : `q${4 - gi}`);
  c.extraCss = `.qb{fill:${c.theme.border}}`;
  let k = 0;
  groups.forEach((g, gi) => { for (let n = 0; n < g.n; n++, k++) c.add(c.sq(all[k][0], all[k][1], S, fill(g, gi), c.anim.cls('pop', 0.3 + k * 0.025), 3)); });
  groups.forEach((g, gi) => {
    const y = 100 + gi * 44;
    c.add(c.sq(360, y - 14, 16, fill(g, gi), '', 3));
    c.add(c.text(388, y, g.name, { size: 17 }));
    c.add(c.text(590, y, `${g.share.toFixed(1)}%`, { size: 17, cls: 'm', anchor: 'end' }));
  });
  c.add(c.text(360, 370, '1 square = 1% of code', { size: 12, cls: 'm' }));
}

// ---------- 6. streak ----------
function streak(c) {
  const days = data.calendar.days, st = streaks(days);
  const first = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const cols = Math.ceil((days.length + first) / 7), P = Math.min(17, 900 / cols), S = P - 3, X0 = 40, Y0 = 92;
  const max = Math.max(...days.map((d) => d.count), 1);
  const lvl = (n) => (n ? Math.min(4, Math.ceil((n / max) * 4)) : 0);
  c.add(c.text(40, 44, 'Contributions', { size: 22, weight: 700 }));
  const zero = [];
  let lastMonth = '';
  days.forEach((d, i) => {
    const col = Math.floor((i + first) / 7), row = (i + first) % 7, x = X0 + col * P, y = Y0 + row * P;
    const m = monthName(d.date);
    if (row === 0 && m !== lastMonth && x < 900) { lastMonth = m; c.add(c.text(x, 80, m, { size: 11, cls: 'm' })); }
    if (!d.count) zero.push([x + 0.5, y + 0.5]); else c.add(c.sq(x + 0.5, y + 0.5, S, `q${lvl(d.count)}`, c.anim.cls('pop', col * 0.028), 2.5));
  });
  c.add(pathSquares(zero, S, 's0'));
  const L = st.longest, step = Math.min(0.07, 1.4 / Math.max(L.len, 1));
  for (let i = L.s; i <= L.e; i++) {
    const col = Math.floor((i + first) / 7), row = (i + first) % 7;
    c.add(c.sq(X0 + col * P + 0.5, Y0 + row * P + 0.5, S, 'ink', c.anim.cls('pop', 2 + (i - L.s) * step, 0.25), 2.5));
  }
  const ly = Y0 + 7 * P + 30;
  c.add(c.text(X0, ly + 10, 'Less', { size: 11, cls: 'm' }));
  for (let q = 0; q < 5; q++) c.add(c.sq(X0 + 38 + q * 17, ly, 12, `q${q}`));
  c.add(c.text(X0 + 38 + 5 * 17 + 4, ly + 10, 'More', { size: 11, cls: 'm' }));
  c.add(c.sq(X0 + 270, ly, 12, 'ink'));
  c.add(c.text(X0 + 288, ly + 10, 'longest streak', { size: 11, cls: 'm' }));
  const total = data.calendar.total ?? st.total;
  [['Total contributions', fmt(total), 'last 12 months'], ['Current streak', `${st.current.len} days`, st.current.len ? range(days[st.current.s]?.date, days[st.current.e]?.date) : 'no streak right now'], ['Longest streak', `${L.len} days`, range(days[L.s]?.date, days[L.e]?.date)]]
    .forEach(([label, big, sub], i) => {
      const y = 66 + i * 82;
      c.add(c.text(1000, y, label, { size: 13, cls: 'm' }));
      c.add(c.text(1000, y + 36, big, { size: 34, weight: 700, cls: i === 2 ? 'hi' : 't' }));
      c.add(c.text(1000, y + 58, sub, { size: 12, cls: 'm' }));
    });
}

// ---------- 7. projects ----------
function projectsHeading(c) {
  c.add(c.text(40, 66, 'Projects', { size: 34, weight: 700 }));
  c.add(c.text(40, 98, 'Small tools I build for my own needs.', { size: 16, cls: 'm' }));
  const r = rng(11);
  for (let i = 0; i < 14; i++) c.add(c.sq(1000 + i * 17, 46, 13, `q${1 + Math.floor(r() * 4)}`, c.anim.cls('pop', 0.3 + i * 0.1), 2.5));
}

function project(c, p) {
  c.add(c.text(32, 56, p.name, { size: 22, weight: 700 }));
  const r = rng(seedOf(p.name));
  for (let i = 0; i < 21; i++) c.add(c.sq(500 + (i % 7) * 14, 26 + Math.floor(i / 7) * 14, 10, `q${Math.floor(r() * r() * 5)}`, c.anim.cls('pop', 0.3 + i * 0.07), 2));
  wrap(p.description, 60).slice(0, 3).forEach((l, i) => c.add(c.text(32, 96 + i * 24, l, { size: 15, cls: 'm' })));
  let x = 32;
  [...p.tags, ...(p.private ? ['private'] : [])].forEach((tag, i) => {
    const w = tag.length * 7.2 + 20;
    c.add(`<g class="${c.anim.cls('fade', 0.8 + i * 0.2)}"><rect x="${r2(x)}" y="170" width="${r2(w)}" height="26" rx="5" fill="none" stroke="${c.theme.q[3]}"/>${c.text(x + w / 2, 187, tag, { size: 12, anchor: 'middle' })}</g>`);
    x += w + 10;
  });
  c.extraCss = `.lang{fill:${p.color}}`;
  c.add(c.sq(32, 207, 12, 'lang', c.anim.cls('pop', 1.2), 2.5));
  c.add(c.text(52, 218, p.language, { size: 14 }));
}

// ---------- 8. links ----------
function link(c, l) {
  c.add(`<g class="${c.anim.cls('pop', 0.2)}">${icon(l.icon, l.fallback, 26, 28, 40)}</g>`);
  c.add(`<g class="${c.anim.cls('fade', 0.4)}">${c.text(86, 44, l.label, { size: 22, weight: 700 })}${c.text(86, 68, l.sub, { size: 12, cls: 'm' })}</g>`);
  [1, 2, 3].forEach((q, i) => c.add(c.sq(246 + i * 16, 16, 10, `q${q}`, c.anim.cls('pop', 0.5 + i * 0.15), 2)));
}

// ---------- 9. footer ----------
function footer(c) {
  const cmd = 'git push origin main';
  c.add(c.text(40, 62, `$ ${cmd}`, { size: 24 }));
  const n = cmd.length + 2, w = r2(n * 24 * CW + 6);
  c.add(`<rect class="cv or ${c.anim.cls('type', 0.3, 1.2, `steps(${n},end)`)}" x="38" y="38" width="${w}" height="34"/>`);
  const cells = Array.from({ length: 50 }, (_, i) => [41 + i * 24, 93]);
  c.add(pathSquares(cells, 18, 's0'));
  cells.forEach(([x, y], i) => c.add(c.sq(x, y, 18, i > 44 ? 'q4' : 'q3', c.anim.cls('pop', 1.8 + i * 0.045, 0.25), 3)));
  c.add(`<g class="${c.anim.cls('fade', 4.2)}">${c.text(40, 152, 'Everything up-to-date', { size: 22, weight: 700, cls: 'hi' })}</g>`);
}

// ---------- build ----------
const cards = [
  { id: 'header', w: 1280, h: 420, off: 0, title: `${config.name}, ${config.role}, ${config.location}`, draw: header },
  { id: 'about', w: 1280, h: 260, off: -1, title: 'About: recent work as a git log', draw: about },
  { id: 'stack', w: 1280, h: 540, off: 1, title: 'Tech stack', draw: stack },
  { id: 'stats', w: 630, h: 400, off: -0.5, title: 'GitHub stats as towers of blocks', draw: stats, sample: true },
  { id: 'languages', w: 630, h: 400, off: 0.5, title: 'Language share, 1 square = 1%', draw: languages, sample: true },
  { id: 'streak', w: 1280, h: 330, off: 0, title: 'Contribution graph and streaks', draw: streak, sample: true },
  { id: 'projects', w: 1280, h: 130, off: -1, title: 'Projects', draw: projectsHeading },
  ...config.projects.map((p, i) => ({ id: `project-${i + 1}`, w: 630, h: 240, off: (i % 3) - 1, title: `${p.name}: ${p.description}`, draw: (c) => project(c, p) })),
  ...config.links.map((l, i) => ({ id: `link-${i + 1}`, w: 300, h: 96, off: 0, title: `${l.label}: ${l.sub}`, draw: (c) => link(c, l) })),
  { id: 'footer', w: 1280, h: 176, off: 1, title: 'git push origin main: everything up-to-date', draw: footer },
];

fs.mkdirSync(cardsDir, { recursive: true });
for (const f of fs.readdirSync(cardsDir)) if (f.endsWith('.svg')) fs.unlinkSync(new URL(f, cardsDir));
for (const mode of ['light', 'dark']) {
  for (const k of cards) {
    const c = new Card({ w: k.w, h: k.h, period: per(k.off), theme: config.theme[mode], title: k.title, mode });
    k.draw(c);
    if (k.sample && data.sample) c.add(c.sampleLabel());
    fs.writeFileSync(new URL(`${k.id}-${mode}.svg`, cardsDir), await c.svg());
  }
}

// ---------- README ----------
const pic = (id, alt, width, href) => {
  const img = `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${id}-dark.svg"><img src="profile/cards/${id}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;
  return href ? `<a href="${href}">${img}</a>` : img;
};
const block = (...p) => `<p align="center">\n${p.join('\n')}\n</p>\n`;
const readme = [
  block(pic('header', `${config.name}, ${config.role}, ${config.location}. A pixel portrait next to the name drawn on a contribution-style grid.`, '100%')),
  block(pic('about', `Recent work shown as a git log: ${config.about.map((a) => a.message).join('; ')}.`, '100%')),
  block(pic('stack', `Tech stack: ${config.stack.map((s) => s.name).join(', ')}.`, '100%')),
  block(pic('stats', 'GitHub stats as towers of blocks: commits, pull requests, issues, stars and repositories.', '49%'), pic('languages', 'Language share of my public code, one square per percent.', '49%')),
  block(pic('streak', 'Contribution graph for the last year with total contributions, current streak and longest streak.', '100%')),
  block(pic('projects', 'Projects', '100%'), ...config.projects.map((p, i) => pic(`project-${i + 1}`, `${p.name}: ${p.description} Tags: ${p.tags.join(', ')}.`, '49%', p.private ? null : p.url))),
  block(...config.links.map((l, i) => pic(`link-${i + 1}`, `${l.label}: ${l.sub}`, '23%', l.url))),
  block(pic('footer', 'git push origin main, everything up-to-date.', '100%')),
].join('\n');
fs.writeFileSync(new URL('README.md', root), readme);
console.log(`${cards.length * 2} cards written${data.sample ? ' (sample data)' : ''}.`);
