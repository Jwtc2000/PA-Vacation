/** Builds the Port Angeles animals from two CC BY 4.0 models (see NOTICE.md): the deer of the ridge road and the bald eagle over the harbour.
 * usage: node tools/pa/make_wildlife.mjs <folder with buck.glb and eagle.glb>   Output: public/assets/models/pa/{deer,eagle}.glb
 * Both are turned to face +z and scaled to life size. The deer model has no skeleton, so it gets one here (BONES),
 * which src/regions/pa/deer.ts animates. Its antlers are a mesh of their own, so that does go without. */
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { metalRough, flatten, clearNodeTransform, weld, simplifyPrimitive, prune, dedup, meshopt, unpartition } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const SRC = process.argv[2], OUT = 'public/assets/models/pa'; fs.mkdirSync(OUT, { recursive: true });

/** Texture places a hair outside the sheet would keep the file from packing them. */
const inside = p => { const u = p.getAttribute('TEXCOORD_0'); u.setArray(u.getArray().map(v => Math.min(1, Math.max(0, v)))); };
async function open(f) { const d = await io.read(path.join(SRC, f)); await d.transform(metalRough(), flatten()); for (const n of d.getRoot().listNodes()) if (n.getMesh()) { clearNodeTransform(n); inside(n.getMesh().listPrimitives()[0]); } return d; }
const prims = d => d.getRoot().listMeshes().map(m => ({ name: m.getName(), p: m.listPrimitives()[0] }));
/** Turns by yaw about y, scales, and moves so that `mid` is above the origin and the lowest point is on the ground. */
function place(list, yaw, s, mid) {
  const c = Math.cos(yaw), q = Math.sin(yaw); let low = 1e9; for (const p of list) { const a = p.getAttribute('POSITION').getArray(); for (let i = 1; i < a.length; i += 3) low = Math.min(low, a[i]); }
  for (const p of list) for (const [k, pos] of [['POSITION', 1], ['NORMAL', 0]]) { const at = p.getAttribute(k), a = at.getArray(), o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { const x = a[i] - (pos ? mid[0] : 0), y = a[i + 1] - (pos ? low : 0), z = a[i + 2] - (pos ? mid[1] : 0), m = pos ? s : 1; o[i] = (x * c + z * q) * m; o[i + 1] = y * m; o[i + 2] = (z * c - x * q) * m; } at.setArray(o); }
}
/** Middle and heading of the vertices that pass a test, from their principal axis on the ground. */
function axis(p, ok) { const a = p.getAttribute('POSITION').getArray(), L = []; for (let i = 0; i < a.length; i += 3) if (ok(a[i], a[i + 1], a[i + 2])) L.push([a[i], a[i + 2]]); const mx = L.reduce((s, v) => s + v[0], 0) / L.length, mz = L.reduce((s, v) => s + v[1], 0) / L.length; let xx = 0, zz = 0, xz = 0; for (const [x, z] of L) { xx += (x - mx) ** 2; zz += (z - mz) ** 2; xz += (x - mx) * (z - mz); } return { mid: [mx, mz], yaw: .5 * Math.atan2(2 * xz, zz - xx) }; }
/** Splits off the triangles whose middle passes a test: its place on the texture sheet and its height. */
function split(d, p, test) { const I = p.getIndices().getArray(), U = p.getAttribute('TEXCOORD_0').getArray(), Y = p.getAttribute('POSITION').getArray(), a = [], b = []; for (let t = 0; t < I.length; t += 3) { const u = (U[I[t] * 2] + U[I[t + 1] * 2] + U[I[t + 2] * 2]) / 3, v = (U[I[t] * 2 + 1] + U[I[t + 1] * 2 + 1] + U[I[t + 2] * 2 + 1]) / 3; (test(u, v, (Y[I[t] * 3 + 1] + Y[I[t + 1] * 3 + 1] + Y[I[t + 2] * 3 + 1]) / 3) ? b : a).push(I[t], I[t + 1], I[t + 2]); } const buf = d.getRoot().listBuffers()[0], q = p.clone(), set = (e, l) => e.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(l)).setBuffer(buf)); set(p, a); set(q, b); return q; }
/** Closes the open edges that a split left below a height, with a fan over each loop. */
function cap(d, p, top) {
  const I = Array.from(p.getIndices().getArray()), P = p.getAttribute('POSITION').getArray(), key = i => [0, 1, 2].map(k => P[i * 3 + k].toFixed(4)).join(), E = new Map(); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + (k + 1) % 3]; E.set(key(a) + '|' + key(b), [a, b]); }
  const open = new Map(); for (const [k, [a, b]] of E) { const [x, y] = k.split('|'); if (!E.has(y + '|' + x)) open.set(y, [b, a, x]); } let n = 0;
  while (open.size) { const loop = []; let k = open.keys().next().value; while (open.has(k)) { const [b, , next] = open.get(k); open.delete(k); loop.push(b); k = next; } if (loop.some(q => P[q * 3 + 1] > top)) continue; for (let i = 1; i < loop.length - 1; i++) { I.push(loop[0], loop[i], loop[i + 1]); n++; } }
  p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(I)).setBuffer(d.getRoot().listBuffers()[0])); return n;
}
const thin = (p, tri, err) => { const t = p.getIndices().getCount() / 3; if (t > tri) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: tri / t, error: err }); return p.getIndices().getCount() / 3; };
async function look(d, m, colour, size, rough) {
  const img = m.getNormalTexture()?.getImage(), T = (n, b) => d.createTexture(n).setImage(b).setMimeType('image/webp'); for (const e of m.listExtensions()) m.setExtension(e.extensionName, null);
  m.setBaseColorTexture(T('colour', colour)).setBaseColorFactor([1, 1, 1, 1]).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setMetallicFactor(0).setRoughnessFactor(rough).setDoubleSided(false).setNormalTexture(img ? T('normal', await sharp(Buffer.from(img)).removeAlpha().resize(size / 2, size / 2).webp({ quality: 82 }).toBuffer()) : null);
}
/** The deer's bones: name, parent, joint, and the rounded limb that says which skin follows it (from, to, radius). Metres, front is +z, left is +x. */
const BONES = [['body', null, [0, .9, -.3], [0, .78, -.27], [0, .77, .3], .17], ['neck', 'body', [0, .87, .4], [0, .95, .46], [0, 1.16, .59], .075], ['head', 'neck', [0, 1.2, .61], [0, 1.24, .64], [0, 1.13, .84], .06], ['tail', 'body', [0, .94, -.35], [0, .945, -.4], [0, .92, -.56], .02]];
for (const [s, x] of [['L', 1], ['R', -1]]) BONES.push(['ear' + s, 'head', [x * .065, 1.275, .605], [x * .1, 1.3, .6], [x * .165, 1.33, .59], .02], ['upF' + s, 'body', [x * .08, .74, .36], [x * .08, .6, .37], [x * .08, .34, .335], .04], ['loF' + s, 'upF' + s, [x * .08, .33, .335], [x * .08, .3, .335], [x * .08, .03, .36], .025], ['upH' + s, 'body', [x * .08, .74, -.22], [x * .08, .62, -.24], [x * .08, .42, -.335], .06], ['loH' + s, 'upH' + s, [x * .08, .4, -.34], [x * .08, .37, -.335], [x * .08, .03, -.25], .025]);
/** Gives every vertex its nearest limbs, melting into each other over a few centimetres. only: one bone for the whole mesh. */
function bind(d, p, only) {
  const P = p.getAttribute('POSITION').getArray(), n = P.length / 3, J = new Uint8Array(n * 4), W = new Float32Array(n * 4), buf = d.getRoot().listBuffers()[0];
  for (let i = 0; i < n; i++) {
    const v = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], D = BONES.map(([name, , , a, b, r]) => { if (/[LR]$/.test(name) && (name.endsWith('L') ? v[0] < 0 : v[0] > 0)) return 9; const e = b.map((q, k) => q - a[k]), l = e.reduce((s, q) => s + q * q, 0), t = Math.min(1, Math.max(0, e.reduce((s, q, k) => s + q * (v[k] - a[k]), 0) / l)); return Math.hypot(...v.map((q, k) => q - a[k] - e[k] * t)) - r; });
    const lo = Math.min(...D), w = D.map((q, k) => [k, only ? +(BONES[k][0] === only) : Math.exp(-(q - lo) / .02)]).sort((x, y) => y[1] - x[1]).slice(0, 4), s = w.reduce((x, y) => x + y[1], 0); w.forEach(([k, q], j) => { J[i * 4 + j] = q ? k : 0; W[i * 4 + j] = q / s; });
  }
  p.setAttribute('JOINTS_0', d.createAccessor().setType('VEC4').setArray(J).setBuffer(buf)).setAttribute('WEIGHTS_0', d.createAccessor().setType('VEC4').setArray(W).setBuffer(buf));
}
async function save(d, f, parts, bones = false) { for (const t of d.getRoot().listTextures()) if (!['colour', 'normal'].includes(t.getName())) t.dispose(); d.createExtension(EXTTextureWebP).setRequired(true); const s = d.getRoot().listScenes()[0]; for (const n of d.getRoot().listNodes()) n.dispose(); let sk = null;
  if (bones) { sk = d.createSkin('deer'); const N = {}, ib = []; for (const [n, up, j] of BONES) { const u = up ? BONES.find(b => b[0] === up)[2] : [0, 0, 0]; N[n] = d.createNode(n).setTranslation(j.map((q, k) => q - u[k])); (up ? N[up] : s).addChild(N[n]); sk.addJoint(N[n]); ib.push(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -j[0], -j[1], -j[2], 1); } sk.setInverseBindMatrices(d.createAccessor().setType('MAT4').setArray(new Float32Array(ib)).setBuffer(d.getRoot().listBuffers()[0])); }
  for (const [name, p] of parts) { p.setAttribute('TANGENT', null); if (bones) bind(d, p, name === 'hide' ? '' : 'head'); s.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(p)).setSkin(sk)); } await d.transform(prune(), dedup(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${OUT}/${f}.glb`, d); console.log(f, parts.map(([n, p]) => `${n} ${p.getIndices().getCount() / 3}`).join(', '), (fs.statSync(`${OUT}/${f}.glb`).size >> 10) + ' KB'); }

{ // the buck: 0.95 m at the shoulder, eyes painted from one dark spot of the hide sheet, antlers apart
  const d = await open('buck.glb'); await d.transform(weld()); const L = prims(d), hide = L.find(q => /Deer/.test(q.name)).p, eyes = L.find(q => /Eyes/.test(q.name)).p, m = hide.getMaterial(), H = 7.47;
  const A = axis(hide, (x, y) => y > H * .42 && y < H * .56), head = axis(hide, (x, y) => y > H * .72 && y < H * .8), yaw = Math.atan2(head.mid[0] - A.mid[0], head.mid[1] - A.mid[1]), fw = Math.abs(Math.sin(A.yaw - yaw)) < .8 && Math.cos(A.yaw - yaw) > 0 ? A.yaw : A.yaw + Math.PI;
  place([hide, eyes], -fw, .95 / (H * .605), A.mid); const U = eyes.getAttribute('TEXCOORD_0'); U.setArray(new Float32Array(U.getArray().length).fill(4 / 1024)); eyes.setMaterial(m);
  const horn = split(d, hide, (u, v, y) => y > 1.345 || y > 1.2 && u > .545 && u < .94 && v > .775); const n = cap(d, hide, 1.345); console.log('antler stumps closed with', n, 'triangles');
  const dark = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#0d0907' } }).png().toBuffer(), c = await sharp(Buffer.from(m.getBaseColorTexture().getImage())).removeAlpha().modulate({ brightness: 1.18 }).composite([{ input: dark, left: 0, top: 0 }]).webp({ quality: 86 }).toBuffer(); await look(d, m, c, 1024, .9);
  thin(hide, 3400, .01); thin(eyes, 60, .2); thin(horn, 700, .02); await save(d, 'deer', [['hide', hide], ['eyes', eyes], ['antlers', horn]], true);
}
{ // the eagle: 2.1 m from wing tip to wing tip, already spread for gliding; its legs, which stand in the model, are folded back under the tail
  const d = await open('eagle.glb'); await d.transform(weld()); const p = prims(d)[0].p, m = p.getMaterial(), a = p.getAttribute('POSITION').getArray(); let lo = 1e9, hi = -1e9, z0 = 0, z1 = 0; for (let i = 0; i < a.length; i += 3) { if (a[i] < lo) { lo = a[i]; z0 = a[i + 2]; } if (a[i] > hi) { hi = a[i]; z1 = a[i + 2]; } }
  place([p], 0, 2.1 / (hi - lo), [(lo + hi) / 2, (z0 + z1) / 2]);
  { const q = p.getAttribute('POSITION'), v = q.getArray(); for (let i = 0; i < v.length; i += 3) { const t = Math.max(0, .29 - v[i + 1]); v[i + 1] += t * .72; v[i + 2] -= t * .95; } q.setArray(v); }
  await look(d, m, await sharp(Buffer.from(m.getBaseColorTexture().getImage())).removeAlpha().resize(512, 512).webp({ quality: 84 }).toBuffer(), 512, .85); m.setDoubleSided(true); thin(p, 2200, .01); await save(d, 'eagle', [['eagle', p]]);
}
