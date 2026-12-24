// Every picture of the logo, from the one drawing in src/pa/logo.ts and the words in brand/wordmark.svg (tools/pa/make_wordmark.py): the browser's icons in public/assets/pa/,
// and the files in brand/ for use outside the game. usage: node tools/pa/make_brand.mjs
import fs from 'node:fs'; import sharp from 'sharp'; import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { mark, lines, FULL, SMALL } = await s.ssrLoadModule('/src/pa/logo.ts'), { C } = await s.ssrLoadModule('/src/pa/palette.ts'); await s.close();
const W = fs.readFileSync('brand/wordmark.svg', 'utf8'), ww = +W.match(/viewBox="0 0 (\d+)/)[1], word = id => W.match(new RegExp(`id="${id}" d="([^"]+)"`))[1];
const png = (svg, w, h, f) => sharp(Buffer.from(svg), { density: 300 }).resize(w, h, { fit: 'fill' }).flatten(f.includes('apple') ? { background: C.ink } : false).png({ compressionLevel: 9, palette: true, quality: 95 }).toFile(f);
const put = (f, t) => fs.writeFileSync(f, t + '\n'), P = 'public/assets/pa/', inner = m => m.replace(/^<svg[^>]*>|<\/svg>$/g, '');
fs.mkdirSync(P, { recursive: true });
const full = mark(FULL), small = mark(SMALL), square = mark(FULL, 0);
/** Mark and words side by side, 100 high and `116 + words` wide. */
const K = 100 / 138, words = (ink, up = C.sockeye) => `<g transform="scale(${K})"><path fill="${ink}" d="${word('strait')}"/><path fill="${up}" d="${word('up')}"/><path fill="${ink}" d="${word('place')}"/></g>`;
const lock = (ink, up) => `${inner(full)}<g transform="translate(116 0)">${words(ink, up)}</g>`;
const LW = Math.round(116 + ww * K), svg = (w, h, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${b}</svg>`;
put(P + 'icon.svg', small); await png(full, 192, 192, P + 'icon-192.png'); await png(full, 512, 512, P + 'icon-512.png'); await png(square, 180, 180, P + 'apple-touch-icon.png');
put('brand/mark.svg', full); put('brand/mark-small.svg', small); put('brand/mark-one-colour.svg', svg(100, 100, lines(FULL, C.ink)));
put('brand/logo-on-dark.svg', svg(LW, 100, lock(C.snow))); put('brand/logo-on-light.svg', svg(LW, 100, lock(C.ink, C.beacon)));
await png(full, 1024, 1024, 'brand/mark-1024.png');
// the picture a link to the project shows: the mark's own lines, as wide as the page
const wide = `<g transform="translate(65 118) scale(17.3 5.6)">${lines({ ...FULL, width: 5.5 }).replace(/<circle[^>]*>/, '')}</g>`;
await png(svg(1280, 640, `<rect width="1280" height="640" fill="${C.ink}"/><circle cx="1140" cy="190" r="58" fill="${C.sockeye}"/>${wide}<g transform="translate(70 62) scale(2.45)">${words(C.snow)}</g>`), 1280, 640, 'brand/social.png');
console.log(fs.readdirSync(P).concat(fs.readdirSync('brand')).join(' '));
