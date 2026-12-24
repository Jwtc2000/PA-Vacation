// Packs the game's numbers and formulas that the server needs (src/net/rules.ts) into server/rules.gen.js. Run `npm run rules` after changing prices, pay, fish, furniture or skills;
// tests/book.mjs fails while the two differ. Only what rules.ts names is taken, so nothing of the drawing code comes along.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { rolldown } from 'rolldown';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); export const FILE = path.join(root, 'server/rules.gen.js');
const HEAD = '// Made by `npm run rules` from src/net/rules.ts. Do not edit: change the source it names and run that again.\n';
export async function pack() {
  const b = await rolldown({
    cwd: root, input: 'src/net/rules.ts', treeshake: { moduleSideEffects: false }, external: [/^[^./\0]/, /server[\\/]market\.js$/], logLevel: 'silent',
    // the page's address picks the region; the server's formulas are Port Angeles's
    transform: { define: { 'location.search': '"?region=pa"', 'typeof location': '"object"' } },
    plugins: [{ name: 'unused-things', transform: (code, id) => id.endsWith('.ts') ? { code: code.replace(/([=(,:?]\s*)new (?=[A-Z])/g, '$1/* @__PURE__ */ new ') } : null }],
  });
  const { output } = await b.generate({ format: 'es', comments: false, paths: id => /market\.js$/.test(id) ? './market.js' : id }); await b.close(); if (output.length !== 1) throw new Error('expected one file');
  const c = output[0].code.replace(/^\/\/#(region|endregion).*\n/gm, ''), odd = [...c.matchAll(/^import .* from "([^"]+)"/gm)].map(m => m[1]).filter(m => m !== './market.js'); if (odd.length) throw new Error(`the server cannot load ${odd}: rules.ts must name things that do without them`); return HEAD + c;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const c = await pack(); fs.writeFileSync(FILE, c); console.log(`server/rules.gen.js: ${Math.round(c.length / 1024)} KB`); }
