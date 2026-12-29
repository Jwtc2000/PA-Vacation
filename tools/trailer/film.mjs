// Films the trailer. Start the dev server first: NO_HMR=1 npm run dev
//   node tools/trailer/film.mjs out/dir [from] [to] [--fps 30] [--size 1280x720] [--every 1] [--quality high] [--gpu]
// Every picture is made at its own pace and saved as out/dir/00000.jpg, numbered from the start of the film, so parts can be filmed apart and joined.
import fs from 'node:fs'; import path from 'node:path'; import { open } from './rig.mjs';
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf('--' + n); return i < 0 ? d : A.splice(i, 2)[1]; }, gpu = A.includes('--gpu') && !!A.splice(A.indexOf('--gpu'), 1), fps = +opt('fps', 30), every = +opt('every', 1), [w, h] = opt('size', '1280x720').split('x').map(Number), quality = opt('quality', 'high'), site = opt('site', 'http://127.0.0.1:5199');
const [out = 'trailer', a, b] = A; fs.mkdirSync(out, { recursive: true });
const FROM = +(a ?? 26), TO = +(b ?? 112), RUN = 4;
const { browser, page } = await open({ site, w, h, quality, gpu, when: '2026-08-22T21:30:00-07:00' }); const t0 = Date.now();
await page.evaluate(async () => { await import('/tools/trailer/reel.ts'); await reel.start(); }); await page.evaluate(([t, s]) => reel.settle(t, s), [FROM, RUN]); console.log(`on set after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
let n = 0, took = Date.now(); for (let f = Math.ceil(FROM * fps - 1e-6); f <= TO * fps; f++) {
  const draw = f % every === 0, r = await page.evaluate(([t, z, d]) => reel.frame(t, z, d), [f / fps, fps, draw]); if (!draw) continue;
  fs.writeFileSync(path.join(out, String(f).padStart(5, '0') + '.jpg'), Buffer.from(r.url.split(',')[1], 'base64')); if (r.owing) console.log(`${(f / fps).toFixed(2)}: ${r.owing} pieces of town missing`);
  if (++n % 20 === 0) { console.log(`${(f / fps).toFixed(1)} s, ${((Date.now() - took) / 20000).toFixed(2)} s a picture`); took = Date.now(); }
}
fs.writeFileSync(path.join(out, `sounds-${FROM}.json`), JSON.stringify(await page.evaluate(() => reel.sounds()))); await browser.close(); console.log('done');
