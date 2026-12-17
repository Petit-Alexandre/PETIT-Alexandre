// Local preview: README.md shown in light and dark at GitHub's README width (~830px).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const port = Number(process.env.PORT) || 4173;

const page = () => {
  const md = fs.readFileSync(path.join(root, 'README.md'), 'utf8').replace(/<picture>[\s\S]*?(<img[^>]*>)[\s\S]*?<\/picture>/g, '$1');
  const panel = (mode, html) => `<section class="${mode}"><h2>${mode}</h2><article>${mode === 'dark' ? html.replaceAll('-light.svg', '-dark.svg') : html}</article></section>`;
  return `<!doctype html><meta charset="utf-8"><title>Profile preview</title><style>
body{margin:0;font:14px system-ui;display:flex;flex-wrap:wrap}section{flex:1 1 50%;min-width:900px;padding:16px 24px}
.light{background:#fff;color:#1f2328}.dark{background:#0d1117;color:#e6edf3}h2{margin:0 0 8px;font-size:12px;text-transform:uppercase;opacity:.6}
article{width:830px;margin:0 auto;line-height:0}article img{max-width:100%}article p{margin:0 0 8px;line-height:0}</style>
${panel('light', md)}${panel('dark', md)}`;
};

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(page());
  const file = path.normalize(path.join(root, url));
  if (!file.startsWith(root + 'profile/cards/') || !file.endsWith('.svg') || !fs.existsSync(file)) return res.writeHead(404).end('not found');
  res.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end(fs.readFileSync(file));
}).listen(port, () => console.log(`Preview: http://localhost:${port}`));
