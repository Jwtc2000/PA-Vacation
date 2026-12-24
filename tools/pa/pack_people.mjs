// Packs the people made by make_people.py: a near and a far detail level for every mesh, then compression. Like tools/opt_chars.mjs, with budgets for these meshes.
// usage: CH=<cache dir>/pa node tools/pa/pack_people.mjs [name start, e.g. pw_m0]
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { simplifyPrimitive, weld, prune, dedup, meshopt } from '@gltf-transform/functions'; import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import fs from 'node:fs';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }), D = process.env.CH; let total = 0, n = 0;
/** Triangles near and far, and how far the near one may stray (share of the mesh's size). */
const BUDGET = { body: [3800, 700, .004], shoes: [800, 160, .01], eyes: [200, 0, .01], brow: [120, 0, .01], hair: [2600, 600, .01], hat: [700, 260, .01], beard: [800, 260, .01], glasses: [700, 120, .02], cloth0: [3300, 850, .005], cloth1: [1700, 520, .006], cloth2: [1500, 420, .006] };
for (const f of fs.readdirSync(D).filter(f => f.startsWith('out_' + (process.argv[2] ?? 'pw_')))) {
  const doc = await io.read(`${D}/${f}`); await doc.transform(weld()); const R = doc.getRoot(), sk = R.listSkins()[0], scene = R.listScenes()[0], under = /_u_/.test(f);
  for (const node of R.listNodes().filter(q => q.getMesh())) {
    const m = node.getMesh(), p = m.listPrimitives()[0], t = p.getIndices().getCount() / 3, [hi, lo, e] = under ? [900, 300, .02] : BUDGET[m.getName()], mk = (tri, error) => { const q = p.clone(); if (t > tri) simplifyPrimitive(q, { simplifier: MeshoptSimplifier, ratio: tri / t, error }); return q; };
    if (lo) scene.addChild(doc.createNode(m.getName() + '_lod').setMesh(doc.createMesh(m.getName() + '_lod').addPrimitive(mk(lo, .08))).setSkin(sk)); const q = mk(hi, e); m.removePrimitive(p); m.addPrimitive(q);
  }
  await doc.transform(prune({ keepAttributes: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const b = await io.writeBinary(doc); total += b.length; n++; fs.writeFileSync('public/assets/chars/' + f.slice(4), b);
}
console.log(n, 'files', (total / 1e6).toFixed(1), 'MB');
