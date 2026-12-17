import * as si from 'simple-icons';
import { r2 } from './svg.mjs';

// Line icons for brands simple-icons no longer ships. 24x24 grid, stroked.
const LINE = {
  cloud: 'M6.5 18h11a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 8.9 4.6 4.6 0 0 0 6.5 18z',
  in: 'M4 4h16v16H4z M8 10.5v5.5 M8 7.6v.01 M12 16v-5.5 M12 13c0-1.6 1-2.5 2.5-2.5S17 11.4 17 13v3',
  code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M13.5 5l-3 14',
};

// -> svg fragment drawing the icon in a size x size box at (x, y)
export function icon(key, fallback, x, y, size) {
  const s = r2(size / 24);
  const brand = si[key];
  const tf = `transform="translate(${r2(x)} ${r2(y)}) scale(${s})"`;
  if (brand) return `<path class="ic" ${tf} d="${brand.path}"/>`;
  return `<path class="il" ${tf} d="${LINE[fallback] || LINE.code}"/>`;
}
