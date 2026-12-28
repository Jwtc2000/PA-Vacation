/** Fails when the secret car is upstream's all-rights-reserved model again (CONTRIBUTING-PA rule 4).
 *  usage: node tools/pa/check_reserved.mjs [file] [--upstream]
 *  Compares the file's git blob id with a fixed list of reserved blobs. With --upstream it also fetches upstream's main
 *  (trees only, no file data) and fails if the file matches upstream's current one; if upstream can't be read it warns and goes on.
 *  Exit 0: not reserved. Exit 1: reserved, or the file is missing. */
import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';
const ASSET = 'public/assets/models/x/uwfm.glb', UPSTREAM = 'https://github.com/TheAgencyMGE/uw-simulator.git';
// Git blob ids of upstream's reserved secret car. Add any new reserved version here.
const RESERVED = new Set([
  '39148440ecce0ba3a17082ac678a4eb99193ac66', // TheAgencyMGE/uw-simulator a0121d8, "Add the secret car and its garage mission"
  '88fce91a81e8c5adb9a10518983c9c4bfc6eded7', // TheAgencyMGE/uw-simulator adc938d, the Costco Club at UW wordmark (public/assets/tex/costco_club_logo.webp); ours is a grey square from tools/pa/blank_reserved.mjs
  '25999d6f26f264161780ff7202e5cea4f9532ffa', // TheAgencyMGE/uw-simulator d9445cd, the Peaks and Professors UW crest (public/assets/tex/pnp_logo.webp); ours is a grey square from tools/pa/blank_reserved.mjs
]);
const args = process.argv.slice(2), file = args.find(a => !a.startsWith('--')) ?? ASSET;
let data; try { data = readFileSync(file); } catch { console.error(`reserved-asset guard: ${file} is missing`); process.exit(1); }
const blob = createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
console.log(`reserved-asset guard: ${file} is blob ${blob}`);
if (RESERVED.has(blob)) { console.error(`reserved-asset guard: FAILED, ${file} is one of upstream's all-rights-reserved files. Rebuild the secret car with node tools/make_secret_car.mjs, a reserved picture with node tools/pa/blank_reserved.mjs.`); process.exit(1); }
if (args.includes('--upstream')) {
  let theirs = '';
  try {
    execFileSync('git', ['fetch', '--quiet', '--depth=1', '--no-tags', '--filter=blob:none', UPSTREAM, 'main'], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 });
    try { theirs = execFileSync('git', ['rev-parse', '--verify', '--quiet', `FETCH_HEAD:${file}`], { encoding: 'utf8' }).trim(); } catch { console.log('reserved-asset guard: upstream has no such file'); }
  } catch (e) { console.warn(`reserved-asset guard: could not read upstream (${String(e.message).split('\n')[0]}), checked the fixed list only`); }
  if (theirs) { console.log(`reserved-asset guard: upstream's is blob ${theirs}`); if (theirs === blob) { console.error(`reserved-asset guard: FAILED, ${file} is identical to upstream's all-rights-reserved file. Replace it, and add ${theirs} to the list in tools/pa/check_reserved.mjs.`); process.exit(1); } }
}
console.log('reserved-asset guard: ok');
