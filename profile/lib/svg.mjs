// Card builder: SVG + CSS keyframes + a font subset embedded as base64.
import fs from 'node:fs';
import subsetFont from 'subset-font';

const fontDir = new URL('../../node_modules/@fontsource/jetbrains-mono/files/', import.meta.url);
const fontFile = (w) => fs.readFileSync(new URL(`jetbrains-mono-latin-${w}-normal.woff2`, fontDir));
const FONTS = { 400: fontFile(400), 700: fontFile(700) };

export const CW = 0.6; // JetBrains Mono advance width, in em
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const r2 = (n) => Math.round(n * 100) / 100;
const cs = (s) => Math.round(s * 100);

// Each effect: hidden state, visible state, easing of the build step.
const EFFECTS = {
  pop: { id: 'po', hid: 'opacity:0;transform:scale(0)', vis: 'opacity:1;transform:scale(1)', ease: 'cubic-bezier(.3,1.5,.5,1)' },
  drop: { id: 'dr', hid: 'opacity:0;transform:translateY(-30px)', vis: 'opacity:1;transform:translateY(0)', ease: 'cubic-bezier(.3,1.3,.5,1)' },
  flip: { id: 'fl', hid: 'opacity:0;transform:scaleX(0)', vis: 'opacity:1;transform:scaleX(1)', ease: 'ease-out' },
  fade: { id: 'fa', hid: 'opacity:0;transform:translateX(-14px)', vis: 'opacity:1;transform:translateX(0)', ease: 'ease-out' },
  grow: { id: 'gr', hid: 'transform:scaleY(0)', vis: 'transform:scaleY(1)', ease: 'linear' },
  type: { id: 'ty', hid: 'transform:scaleX(1)', vis: 'transform:scaleX(0)', ease: 'linear' },
};

// Every card loops: build (ripple), hold, clear (faster ripple), short empty gap, build again.
export class Anim {
  constructor(period) {
    this.T = period;
    this.items = new Map();
    this.eases = [];
  }

  cls(effect, start, dur = 0.35, ease = null) {
    const fx = EFFECTS[effect];
    const s = Math.round(start / 0.04) * 0.04;
    let e = 0;
    if (ease) { e = this.eases.indexOf(ease) + 1 || this.eases.push(ease); }
    const name = `${fx.id}${cs(s)}${dur !== 0.35 ? 'd' + cs(dur) : ''}${e ? 'e' + e : ''}`;
    if (!this.items.has(name)) this.items.set(name, { kind: 'b', fx, s, dur, ease: ease || fx.ease });
    return `a ${name}`;
  }

  // One soft pulse, no clear phase; rests invisible.
  glow(start) {
    const s = Math.round(start / 0.04) * 0.04;
    const name = `gl${cs(s)}`;
    if (!this.items.has(name)) this.items.set(name, { kind: 'g', s });
    return `a ${name}`;
  }

  css() {
    const T = this.T;
    const p = (t) => `${r2((t / T) * 100)}%`;
    const bmax = Math.max(0, ...[...this.items.values()].filter((i) => i.kind === 'b').map((i) => i.s));
    const holdEnd = T - 0.8 - 0.15 * bmax - 0.3;
    let out = `.a{animation-duration:${T}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:linear;transform-box:fill-box;transform-origin:50% 50%}.ot{transform-origin:50% 0}.or{transform-origin:100% 50%}`;
    for (const [name, it] of this.items) {
      out += `.${name}{animation-name:${name}}`;
      if (it.kind === 'g') {
        out += `@keyframes ${name}{0%,${p(it.s)}{opacity:0}${p(it.s + 0.3)}{opacity:.75}${p(it.s + 1)},100%{opacity:0}}`;
        continue;
      }
      const { hid, vis } = it.fx;
      const cb = holdEnd + 0.15 * it.s;
      out += `@keyframes ${name}{0%${it.s > 0 ? ',' + p(it.s) : ''}{${hid};animation-timing-function:${it.ease}}${p(it.s + it.dur)}{${vis}}${p(cb)}{${vis};animation-timing-function:ease-in}${p(cb + 0.3)},100%{${hid}}}`;
    }
    return out + '@media (prefers-reduced-motion:reduce){.a{animation:none!important}}';
  }
}

export class Card {
  constructor({ w, h, period, theme, title, mode }) {
    Object.assign(this, { w, h, theme, title, mode });
    this.anim = new Anim(period);
    this.body = [];
    this.chars = { 400: new Set(), 700: new Set() };
  }

  add(s) { this.body.push(s); return this; }

  text(x, y, str, { size = 16, weight = 400, cls = 't', anchor = 'start', anim = '' } = {}) {
    for (const ch of str) this.chars[weight].add(ch);
    return `<text x="${r2(x)}" y="${r2(y)}" class="${cls}${anim ? ' ' + anim : ''}" font-size="${size}"${weight === 700 ? ' font-weight="700"' : ''}${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}>${esc(str)}</text>`;
  }

  // Rounded square with a palette class; `anim` is the class string from Anim.cls.
  sq(x, y, size, cls, anim = '', rx = 2) {
    return `<rect class="${cls}${anim ? ' ' + anim : ''}" x="${r2(x)}" y="${r2(y)}" width="${size}" height="${size}" rx="${rx}"/>`;
  }

  sampleLabel() {
    return this.text(this.w - 28, 34, 'Sample data', { size: 11, cls: 'm', anchor: 'end' });
  }

  async svg() {
    const { theme: t, w, h } = this;
    let fontCss = '';
    for (const wt of [400, 700]) {
      const chars = [...this.chars[wt]].join('');
      if (!chars) continue;
      const buf = await subsetFont(FONTS[wt], chars, { targetFormat: 'woff2' });
      fontCss += `@font-face{font-family:J;font-weight:${wt};src:url(data:font/woff2;base64,${buf.toString('base64')}) format('woff2')}`;
    }
    let css = fontCss + `text{font-family:J,ui-monospace,Menlo,monospace}.t{fill:${t.text}}.m{fill:${t.muted}}.ac{fill:${t.q[3]}}.hi{fill:${t.q[4]}}.ink{fill:${t.text}}.cv{fill:${t.card}}.sw{fill:#fff;opacity:0}`;
    t.q.forEach((c, i) => { css += `.q${i}{fill:${c}}.s${i}{fill:${c};stroke:${c};stroke-width:2;stroke-linejoin:round}`; });
    css += `.ic{fill:${t.text}}.il{fill:none;stroke:${t.text};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}`;
    css += (this.extraCss || '') + this.anim.css();
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(this.title)}"><title>${esc(this.title)}</title><style>${css}</style><rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.card}" stroke="${t.border}"/>${this.body.join('')}</svg>\n`;
  }
}

// Static squares of one level in a single path (rounded through the stroke join).
export function pathSquares(cells, size, cls) {
  if (!cells.length) return '';
  const k = size - 2;
  return `<path class="${cls}" d="${cells.map(([x, y]) => `M${r2(x + 1)} ${r2(y + 1)}h${k}v${k}h${-k}z`).join('')}"/>`;
}

export function wrap(str, max) {
  const lines = [];
  let cur = '';
  for (const word of str.split(/\s+/)) {
    if (cur && (cur + ' ' + word).length > max) { lines.push(cur); cur = word; } else cur = cur ? cur + ' ' + word : word;
  }
  if (cur) lines.push(cur);
  return lines;
}

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function ramp(stops, n) {
  const rgb = stops.map(hex);
  return Array.from({ length: n }, (_, i) => {
    const f = (i / (n - 1)) * (rgb.length - 1);
    const a = Math.min(Math.floor(f), rgb.length - 2);
    const m = f - a;
    return '#' + rgb[a].map((v, k) => Math.round(v + (rgb[a + 1][k] - v) * m).toString(16).padStart(2, '0')).join('');
  });
}
