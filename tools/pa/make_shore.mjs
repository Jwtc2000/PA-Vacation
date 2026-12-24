/** Builds what lies and lives on the Port Angeles shore from downloaded models (see NOTICE.md): driftwood logs and armour rocks from Poly Haven (CC0),
 * an orca and a gull from Sketchfab (CC BY 4.0, read from the Objaverse mirror, which needs no account).
 * usage: node tools/pa/make_shore.mjs <folder to keep downloads in>   Output: public/assets/models/pa/{shore,orca,gull}.glb
 * Everything ends up in metres, facing +z, with a plain mesh and no skeleton: src/regions/pa/shore.ts, orcas.ts and gulls.ts draw them in numbers and
 * bend them on the graphics card. Logs lie along z. Each log and rock comes twice, the second time ("_far") in a few triangles for a distance. */
import { Document, NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { weldPrimitive, simplifyPrimitive, prune, dedup, meshopt, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const SRC = process.argv[2], OUT = 'public/assets/models/pa', UA = { headers: { 'User-Agent': 'uw-sim-data-fetch/0.1' } }; if (!SRC) throw new Error('usage: node tools/pa/make_shore.mjs <folder to keep downloads in>'); fs.mkdirSync(OUT, { recursive: true });
const get = async u => { const r = await fetch(u, UA); if (!r.ok) throw new Error(`${r.status} ${u}`); return Buffer.from(await r.arrayBuffer()); };
async function keep(f, u) { const p = path.resolve(SRC, f); if (!p.startsWith(path.resolve(SRC) + path.sep)) throw new Error('bad path ' + f); if (!fs.existsSync(p)) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, await get(await u())); } return p; }
async function haven(id) { const f = await keep(`${id}/files.json`, () => 'https://api.polyhaven.com/files/' + id), g = JSON.parse(fs.readFileSync(f, 'utf8')).gltf['1k'].gltf; for (const [k, v] of Object.entries(g.include)) await keep(`${id}/${k}`, () => v.url); return io.read(await keep(`${id}/${id}.gltf`, () => g.url)); }
const mirror = async (name, p) => io.read(await keep(name + '.glb', () => 'https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/' + p));

/** A primitive as loose arrays in the scene's own space, with any skeleton held in the pose it was saved in. */
function flat(node) {
  const mul = (m, v, w) => [0, 1, 2].map(r => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * w), skin = node.getSkin(), J = skin?.listJoints().map(j => j.getWorldMatrix()), I = skin?.getInverseBindMatrices(), own = node.getWorldMatrix();
  return node.getMesh().listPrimitives().map(p => {
    const at = n => p.getAttribute(n), n = at('POSITION').getCount(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), e = [];
    for (let i = 0; i < n; i++) { const v = at('POSITION').getElement(i, []), q = at('NORMAL').getElement(i, []); let a = [0, 0, 0], b = [0, 0, 0]; if (skin) { const js = at('JOINTS_0').getElement(i, []), ws = at('WEIGHTS_0').getElement(i, []); for (let k = 0; k < 4; k++) if (ws[k]) { const B = I.getElement(js[k], []), x = mul(J[js[k]], mul(B, v, 1), 1), y = mul(J[js[k]], mul(B, q, 0), 0); a = a.map((c, r) => c + x[r] * ws[k]); b = b.map((c, r) => c + y[r] * ws[k]); } } else { a = mul(own, v, 1); b = mul(own, q, 0); } const l = Math.hypot(...b) || 1; pos.set(a, i * 3); nor.set(b.map(c => c / l), i * 3); if (at('TEXCOORD_0')) uv.set(at('TEXCOORD_0').getElement(i, e), i * 2); }
    return { pos, nor, uv, ix: Uint32Array.from(p.getIndices().getArray()), m: p.getMaterial(), name: node.getName() };
  });
}
const meshes = d => d.getRoot().listNodes().filter(n => n.getMesh()).flatMap(flat);
const box = p => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); } return { lo, hi, size: hi.map((v, k) => v - lo[k]), mid: hi.map((v, k) => (v + lo[k]) / 2) }; };
/** Moves `mid` to the origin, turns by a rotation given as where x, y and z go, and scales. */
function place(q, mid, [X, Y, Z], s) { for (const [a, o] of [[q.pos, mid], [q.nor, [0, 0, 0]]]) for (let i = 0; i < a.length; i += 3) { const v = [a[i] - o[0], a[i + 1] - o[1], a[i + 2] - o[2]], k = a === q.pos ? s : 1; for (let r = 0; r < 3; r++) a[i + r] = (X[r] * v[0] + Y[r] * v[1] + Z[r] * v[2]) * k; } return q; }
const AS_IS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], X_TO_Z = [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], Y_TO_Z = [[1, 0, 0], [0, 0, 1], [0, -1, 0]];

const doc = () => { const d = new Document(); d.createBuffer(); d.createExtension(EXTTextureWebP).setRequired(true); d.createScene(); return d; };
function add(d, name, q, m, tri, err) {
  const b = d.getRoot().listBuffers()[0], acc = (t, a) => d.createAccessor().setType(t).setArray(a).setBuffer(b), p = d.createPrimitive().setMaterial(m).setIndices(acc('SCALAR', q.ix)).setAttribute('POSITION', acc('VEC3', q.pos)).setAttribute('NORMAL', acc('VEC3', q.nor)); if (q.col) p.setAttribute('COLOR_0', acc('VEC3', q.col)); else p.setAttribute('TEXCOORD_0', acc('VEC2', q.uv.map(v => Math.min(1, Math.max(0, v)))));
  weldPrimitive(p); if (tri) for (let k = 0; k < 4 && p.getIndices().getCount() / 3 > tri * 1.1; k++) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: tri / (p.getIndices().getCount() / 3), error: err });
  if (tri && p.getIndices().getCount() / 3 > tri * 1.5) { /* made of loose pieces: let them run together */ const [ix] = MeshoptSimplifier.simplifySloppy(Uint32Array.from(p.getIndices().getArray()), p.getAttribute('POSITION').getArray(), 3, null, tri * 3, 1); p.setIndices(acc('SCALAR', ix)); }
  d.getRoot().listScenes()[0].addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(p))); return `${name} ${p.getIndices().getCount() / 3}`;
}
/** A log as a plain six-sided pipe that follows its middle and thickness: cut down any further, the scan itself falls apart. */
function tube(q) {
  const b = box(q.pos), N = 5, S = 6, R = [], pos = [], nor = [], ix = []; for (let j = 0; j < N; j++) { const z0 = b.lo[2] + b.size[2] * j / (N - 1), v = []; for (let i = 0; i < q.pos.length; i += 3) if (Math.abs(q.pos[i + 2] - z0) < b.size[2] * .07) v.push([q.pos[i], q.pos[i + 1]]); const c = [0, 1].map(k => v.reduce((s, p) => s + p[k], 0) / v.length); R.push([...c, z0, v.reduce((s, p) => s + Math.hypot(p[0] - c[0], p[1] - c[1]), 0) / v.length]); }
  for (const [x, y, z, r] of R) for (let i = 0; i < S; i++) { const a = i / S * 6.2832, c = Math.cos(a), s = Math.sin(a); pos.push(x + c * r, y + s * r, z); nor.push(c, s, 0); }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < S; i++) { const a = j * S + i, c = j * S + (i + 1) % S; ix.push(a, c, a + S, c, c + S, a + S); } for (let i = 1; i < S - 1; i++) { const e = (N - 1) * S; ix.push(0, i + 1, i, e, e + i, e + i + 1); }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(pos.length / 3 * 2), ix: new Uint32Array(ix) };
}
/** A photograph brought to an average colour, with some of its own colour left out: weathered wood is silver, wet rock is grey. */
async function tone(src, mean, sat, size) { const o = await sharp(Buffer.from(src)).removeAlpha().resize(size, size).raw().toBuffer(), s = [0, 0, 0]; for (let i = 0; i < o.length; i++) s[i % 3] += o[i]; const g = s.reduce((a, b) => a + b) / o.length, k = s.map((v, c) => { const own = v / (o.length / 3); return mean[c] / (g + (own - g) * sat); }); for (let i = 0; i < o.length; i += 3) { const l = (o[i] + o[i + 1] + o[i + 2]) / 3; for (let c = 0; c < 3; c++) o[i + c] = Math.max(0, Math.min(255, (l + (o[i + c] - l) * sat) * k[c])); } return sharp(o, { raw: { width: size, height: size, channels: 3 } }).webp({ quality: 82 }).toBuffer(); }
async function skin(d, name, colour, bump, size, rough) { const T = (n, b) => d.createTexture(n).setImage(b).setMimeType('image/webp'), m = d.createMaterial(name).setMetallicFactor(0).setRoughnessFactor(rough); if (colour) m.setBaseColorTexture(T(name, colour)); if (bump) m.setNormalTexture(T(name + '_n', await sharp(Buffer.from(bump)).removeAlpha().resize(size, size).webp({ quality: 80 }).toBuffer())); return m; }
async function save(d, f, said) { await d.transform(prune(), dedup(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${OUT}/${f}.glb`, d); console.log(f, said.join(', '), (fs.statSync(`${OUT}/${f}.glb`).size >> 10) + ' KB'); }

{ // driftwood and rocks: centred on their own middle, a log as long as it was scanned and a rock 1 m across, sized in the game
  const d = doc(), said = [], pick = (m, k) => m[k]()?.getImage();
  for (const [name, id, turn, mean] of [['log0', 'dead_tree_trunk', X_TO_Z, [158, 151, 140]], ['log1', 'dead_tree_trunk_02', X_TO_Z, [150, 142, 130]], ['log2', 'dead_quiver_trunk', Y_TO_Z, [172, 166, 156]]]) {
    const q = meshes(await haven(id))[0], m = await skin(d, name, await tone(pick(q.m, 'getBaseColorTexture'), mean, .4, 512), pick(q.m, 'getNormalTexture'), 256, .92); place(q, box(q.pos).mid, turn, 1); const far = d.createMaterial('log_far').setMetallicFactor(0).setRoughnessFactor(.95).setBaseColorFactor([...mean.map(v => (v / 255) ** 2.2), 1]); said.push(add(d, name, q, m, 620, .02), add(d, name + '_far', tube(q), far));
  }
  const R = meshes(await haven('rock_moss_set_01')), m = await skin(d, 'rock', await tone(pick(R[0].m, 'getBaseColorTexture'), [84, 84, 82], .3, 1024), pick(R[0].m, 'getNormalTexture'), 512, .88);
  R.forEach((q, i) => { const b = box(q.pos); place(q, b.mid, AS_IS, 1 / Math.max(...b.size)); said.push(add(d, 'rock' + i, q, m, 340, .03), add(d, `rock${i}_far`, q, m, 80, .2)); }); await save(d, 'shore', said);
}
{ // the orca: 7 m from nose to flukes, its nose towards +z, the origin in the middle of its back half so that it arches about its fin
  const q = meshes(await mirror('whale', '000-056/63b680d7e58f463a9868ed7bf163094a.glb'))[0], b = box(q.pos), d = doc(), m = await skin(d, 'orca', await sharp(Buffer.from(q.m.getBaseColorTexture().getImage())).removeAlpha().resize(1024, 1024).webp({ quality: 86 }).toBuffer(), null, 0, .28); place(q, [b.mid[0], 0, b.mid[2]], AS_IS, 7 / b.size[2]); await save(d, 'orca', [add(d, 'orca', q, m, 2600, .01)]);
}
{ // the gull: 1.36 m between wing tips, coloured as a glaucous-winged gull, once flying and once standing with its wings shut
  const L = meshes(await mirror('gull', '000-091/bff3cd3d48e249e8b5afa7416c6c39f8.glb')), all = box(L.flatMap(q => Array.from(q.pos))), s = 1.36 / all.size[2], hex = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const body = L.find(q => q.m.getName() === 'lambert2'), bb = box(body.pos), mid = [bb.mid[0], bb.mid[1], all.mid[2]]; const T = { fly: { pos: [], nor: [], col: [] }, stand: { pos: [], nor: [], col: [] } }, W = .11 /* half the body's width: beyond it is wing */;
  for (const q of L) { place(q, mid, X_TO_Z, s); q.kind = { lambert5: 'beak', lambert4: 'leg', lambert2: 'body', lambert3: 'wing', lambert6: 'eye' }[q.m.getName()]; }
  const put = (o, v, c) => { const [a, b, d] = v, n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])], l = Math.hypot(...n) || 1; for (const p of v) { o.pos.push(...p); o.nor.push(...n.map(k => k / l)); o.col.push(...hex(c)); } };
  const tip = Math.max(...L.filter(q => q.kind === 'wing').flatMap(q => Array.from(q.pos).filter((_, i) => i % 3 === 0).map(Math.abs))), front = Math.max(...L.filter(q => q.kind === 'wing').flatMap(q => Array.from(q.pos).filter((_, i) => i % 3 === 2 && Math.abs(q.pos[i - 2]) > W)));
  /* a shut wing lies back along the flank: the way along the wing becomes the way to the tail, and its width stands up against the body */
  const shut = ([x, y, z]) => { const u = Math.abs(x); if (u < W * .8) return [x, y, z]; const k = (u - W * .8) / (tip - W * .8); return [Math.sign(x) * (W * (1.02 - .75 * k * k)), .035 + (z - front) * .28 * (1 - k * .6) + .03 + k * .045, front - .03 - k * .44 + (z - front) * .12]; };
  for (const q of L) for (let i = 0; i < q.ix.length; i += 3) {
    const v = [0, 1, 2].map(k => Array.from(q.pos.slice(q.ix[i + k] * 3, q.ix[i + k] * 3 + 3))), x = v.reduce((a, p) => a + Math.abs(p[0]), 0) / 3, c = q.kind === 'wing' ? x < W * .9 && v.every(p => p[2] < -.12) ? '#dcdfde' : x > tip * .82 ? '#6f787e' : '#a0abb3' : { beak: '#e2b13c', leg: '#d99a9a', body: '#dfe1df', eye: '#1c1a18' }[q.kind];
    put(T.fly, v, c); if (q.kind !== 'leg') put(T.stand, v.map(p => q.kind === 'wing' ? shut(p) : p), c);
  }
  const low = Math.min(...Array.from(body.pos).filter((_, i) => i % 3 === 1)), leg = (x, a, b, w) => { const [p, r] = [[x, ...a], [x, ...b]], n = [[-w, 0, -w], [w, 0, -w], [0, 0, w]]; for (let k = 0; k < 3; k++) { const e = n[k], f = n[(k + 1) % 3], P = (o, g) => o.map((t, j) => t + g[j]); put(T.stand, [P(p, e), P(p, f), P(r, f)], '#d99a9a'); put(T.stand, [P(p, e), P(r, f), P(r, e)], '#d99a9a'); } }, foot = low - .085;
  for (const g of [1, -1]) { const x = g * .035; leg(x, [low + .03, -.02], [foot, 0], .006); put(T.stand, [[x, foot + .004, -.01], [x - .028, foot + .003, .05], [x + .028, foot + .003, .05]], '#d99a9a'); }
  { const p = T.stand.pos; const c = Math.cos(.2), s = Math.sin(.2); for (const a of [p, T.stand.nor]) for (let i = 0; i < a.length; i += 3) { const at = a === p; if (at && a[i + 1] < low + .02) { a[i + 1] -= foot; continue; } const y = a[i + 1], z = a[i + 2]; a[i + 1] = y * c + z * s - (at ? foot : 0); a[i + 2] = z * c - y * s; } } /* feet on the ground, chest up */
  /* the model is long in the body for its wings: 0.7 m from beak to tail, and the wings keep their span */ for (const [n, o] of Object.entries(T)) for (let i = 0; i < o.pos.length; i++) { const v = o.pos[i] * .74; o.pos[i] = n === 'fly' && i % 3 === 0 && Math.abs(v) > W * .74 ? Math.sign(v) * (W * .74 + (Math.abs(v) - W * .74) * 1.42) : v; }
  const d = doc(), m = (await skin(d, 'gull', null, null, 0, .8)).setDoubleSided(true), said = Object.entries(T).map(([n, o]) => add(d, n, { pos: new Float32Array(o.pos), nor: new Float32Array(o.nor), col: new Float32Array(o.col), ix: Uint32Array.from({ length: o.pos.length / 3 }, (_, i) => i) }, m)); await save(d, 'gull', said);
}
