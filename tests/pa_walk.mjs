// Runs one walk of tests/pa_walker.ts in a process of its own, because it stands in for the browser.   node tests/pa_walk.mjs doors
import { createServer } from 'vite';
const s = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } }); let bad = 0;
try { const m = await s.ssrLoadModule('/tests/pa_walker.ts'); console.log(await m.walks[process.argv[2]]()); } catch (e) { bad = 1; console.error(e.stack); } await s.close(); process.exit(bad);
