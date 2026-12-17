import sharp from 'sharp';

export const N = 40;

// Stand-in portrait used until a real photo exists (drawn, not invented data).
const PLACEHOLDER = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><defs><radialGradient id="g" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#f1c9ae"/><stop offset="1" stop-color="#b9805f"/></radialGradient></defs><rect width="200" height="200" fill="#cfcfcf"/><path d="M25 200C25 150 65 128 100 128S175 150 175 200z" fill="#3b3f4a"/><rect x="86" y="105" width="28" height="30" fill="#c58f6e"/><ellipse cx="100" cy="82" rx="36" ry="43" fill="url(#g)"/><path d="M62 78C60 40 85 32 102 33S142 42 138 78C130 58 115 52 100 52S70 58 62 78z" fill="#2a2018"/></svg>`);

// photo (Buffer | path | null) -> array of N*N cells: null (background) or t in 0..1 (brightness).
export async function faceGrid(input) {
  const { data } = await sharp(input || PLACEHOLDER)
    .rotate().flatten({ background: '#ffffff' })
    .resize(N, N, { fit: 'cover', position: sharp.strategy.attention })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  const border = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) border.push(px(y * N + x));
  const med = [0, 1, 2].map((c) => border.map((p) => p[c]).sort((a, b) => a - b)[border.length >> 1]);
  const near = (i) => Math.hypot(...px(i).map((v, c) => v - med[c])) < 42;
  // Background = pixels like the border colour that connect to the border.
  const bg = new Uint8Array(N * N);
  const stack = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x === 0 || y === 0 || x === N - 1 || y === N - 1) && near(y * N + x)) { bg[y * N + x] = 1; stack.push([x, y]); }
  while (stack.length) {
    const [x, y] = stack.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || bg[ny * N + nx] || !near(ny * N + nx)) continue;
      bg[ny * N + nx] = 1; stack.push([nx, ny]);
    }
  }
  const lum = (i) => { const [r, g, b] = px(i); return 0.299 * r + 0.587 * g + 0.114 * b; };
  const ys = [...Array(N * N).keys()].filter((i) => !bg[i]).map(lum).sort((a, b) => a - b);
  if (!ys.length) return Array(N * N).fill(null);
  const lo = ys[Math.floor(ys.length * 0.03)], hi = ys[Math.floor(ys.length * 0.97)] || lo + 1;
  return Array.from({ length: N * N }, (_, i) => (bg[i] ? null : Math.min(1, Math.max(0, (lum(i) - lo) / Math.max(1, hi - lo)))));
}
