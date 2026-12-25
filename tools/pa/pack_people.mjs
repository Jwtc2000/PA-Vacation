// Packs the people made by make_people.py: a near and a far detail level for every mesh, then compression. Like tools/opt_chars.mjs, with budgets for these meshes.
// Corners are dropped where neither the shape, the shading nor the folds' shadow would show it, and a face has a budget of its own: it is what people look at.
// usage: CH=<cache dir>/pa node tools/pa/pack_people.mjs [name start, e.g. pw_m0]
import { NodeIO, Logger } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { weld, prune, dedup, meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import fs from 'node:fs';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.SILENT)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }), D = process.env.CH; let total = 0, n = 0;
/** Triangles near and far, and how far the near one may stray (share of the mesh's size). */
const BUDGET = { body: [2300, 420, .006], face: [3400, 420, .004], shoes: [900, 160, .01], eyes: [200, 64, .01], brow: [600, 0, .01], hair: [3000, 600, .01], hat: [700, 260, .01], beard: [800, 260, .01], glasses: [700, 120, .02], cloth0: [3600, 850, .006], cloth1: [2000, 520, .006], cloth2: [1500, 420, .006] };
/** index: triangles to keep to, of a mesh with these corners. hold: corners that must stay. */
function fewer(p, index, tri, error, hold) {
  if (index.length / 3 <= tri) return index; const P = new Float32Array(p.getAttribute('POSITION').getArray()), N = p.getAttribute('NORMAL').getArray(), C = p.getAttribute('COLOR_0')?.getArray(), c = P.length / 3, k = C ? 4 : 3, A = new Float32Array(c * k); for (let i = 0; i < c; i++) { A.set(N.subarray(i * 3, i * 3 + 3), i * k); if (C) A[i * k + 3] = C[i * 4]; }
  return MeshoptSimplifier.simplifyWithAttributes(index, P, 3, A, k, C ? [.45, .45, .45, .3] : [.3, .3, .3], hold ?? null, tri * 3, error)[0];
}
/** The face (all corners on the head) and the rest, each to its budget. They meet along corners that both keep. */
function person(p, index, far) {
  const J = p.getAttribute('JOINTS_0').getArray(), W = p.getAttribute('WEIGHTS_0').getArray(), on = v => { let s = 0; for (let k = 0; k < 4; k++) if (J[v * 4 + k] === 6) s += W[v * 4 + k]; return s > .55; }, a = [], b = [], side = new Uint8Array(J.length / 4), hold = new Uint8Array(J.length / 4);
  for (let i = 0; i < index.length; i += 3) { const t = [index[i], index[i + 1], index[i + 2]], f = t.every(on); (f ? a : b).push(...t); for (const v of t) side[v] |= f ? 1 : 2; } side.forEach((s, i) => hold[i] = s === 3 ? 1 : 0);
  const cut = (l, k) => fewer(p, new Uint32Array(l), BUDGET[k][far ? 1 : 0], far ? .08 : BUDGET[k][2], hold), x = cut(a, 'face'), y = cut(b, 'body'), o = new Uint32Array(x.length + y.length); o.set(x); o.set(y, x.length); return o;
}
for (const f of fs.readdirSync(D).filter(f => f.startsWith('out_' + (process.argv[2] ?? 'pw_')))) {
  const doc = await io.read(`${D}/${f}`); doc.setLogger(new Logger(Logger.Verbosity.SILENT)); await doc.transform(weld()); const R = doc.getRoot(), sk = R.listSkins()[0], scene = R.listScenes()[0], under = /_u_/.test(f), near = {};
  for (const node of R.listNodes().filter(q => q.getMesh())) {
    const m = node.getMesh(), p = m.listPrimitives()[0], nm = m.getName(), ix = new Uint32Array(p.getIndices().getArray()), [hi, lo, e] = under ? [900, 300, .02] : BUDGET[nm], mk = far => { const q = p.clone(), a = nm === 'body' ? person(p, ix, far) : fewer(p, ix, far ? lo : hi, far ? .08 : e); q.setIndices(doc.createAccessor().setType('SCALAR').setArray(a).setBuffer(R.listBuffers()[0])); if (!far) near[nm] = a.length / 3; return q; };
    if (lo) scene.addChild(doc.createNode(nm + '_lod').setMesh(doc.createMesh(nm + '_lod').addPrimitive(compact(doc, mk(true)))).setSkin(sk)); const q = compact(doc, mk(false)); m.removePrimitive(p); m.addPrimitive(q);
  }
  if (/_0\.glb/.test(f)) console.log(f, near);
  await doc.transform(prune({ keepAttributes: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const b = await io.writeBinary(doc); total += b.length; n++; fs.writeFileSync('public/assets/chars/' + f.slice(4), b);
}
/** Only the corners that are still used. */
function compact(doc, p) {
  const ix = p.getIndices().getArray(), map = new Map(), o = new Uint32Array(ix.length); ix.forEach((v, i) => { let k = map.get(v); if (k === undefined) map.set(v, k = map.size); o[i] = k; }); const L = [...map.keys()], B = doc.getRoot().listBuffers()[0];
  for (const s of p.listSemantics()) { const a = p.getAttribute(s), S = a.getElementSize(), A = a.getArray(), z = new A.constructor(L.length * S); L.forEach((v, i) => { for (let k = 0; k < S; k++) z[i * S + k] = A[v * S + k]; }); p.setAttribute(s, doc.createAccessor().setType(a.getType()).setNormalized(a.getNormalized()).setArray(z).setBuffer(B)); }
  p.setIndices(doc.createAccessor().setType('SCALAR').setArray(o).setBuffer(B)); return p;
}
console.log(n, 'files', (total / 1e6).toFixed(1), 'MB');
