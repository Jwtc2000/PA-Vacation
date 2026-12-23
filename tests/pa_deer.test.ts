// The Port Angeles animals (tools/pa/make_wildlife.mjs): life size, standing on the ground, and with the bones that src/regions/pa/deer.ts moves.
import fs from 'node:fs';
const ok = (c: boolean, m: string) => { if (!c) throw new Error(m); };
interface Doc { nodes: { name?: string; mesh?: number; skin?: number; translation?: number[]; scale?: number[] }[]; skins?: { joints: number[] }[]; meshes: { primitives: { attributes: Record<string, number>; indices: number }[] }[]; accessors: { min: number[]; max: number[]; count: number }[]; images: { mimeType: string }[] }
const read = (f: string) => { const b = fs.readFileSync(`public/assets/models/pa/${f}.glb`); ok(b.toString('latin1', 0, 4) === 'glTF', f + ' is not a GLB'); return { kb: b.length / 1024, d: JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) as Doc }; };
const tris = (d: Doc) => d.meshes.reduce((a, m) => a + m.primitives.reduce((s, p) => s + d.accessors[p.indices].count / 3, 0), 0);

/** One skeleton, every bone the deer is animated by, and antlers that can be left off for a doe. */
export function deerHasItsBonesAndAntlers() {
  const { d, kb } = read('deer'), J = d.skins![0].joints.map(j => d.nodes[j].name);
  for (const n of ['body', 'neck', 'head', 'tail', 'earL', 'earR', 'upFL', 'loFL', 'upFR', 'loFR', 'upHL', 'loHL', 'upHR', 'loHR']) ok(J.includes(n), 'no bone ' + n);
  for (const n of ['hide', 'eyes', 'antlers']) { const q = d.nodes.find(e => e.name === n); ok(q?.mesh !== undefined && q.skin !== undefined, `no skinned ${n}`); ok('JOINTS_0' in d.meshes[q!.mesh!].primitives[0].attributes, n + ' has no weights'); }
  const body = d.nodes.find(n => n.name === 'body')!.translation!; ok(Math.abs(body[1] - .9) < .01, `the body bone is at ${body[1]} m, and deer.ts bounces it around 0.9`);
  ok(tris(d) < 4500 && kb < 220, `${tris(d)} triangles, ${kb | 0} KB`); return `${tris(d)} triangles, ${kb | 0} KB`;
}
export function eagleIsSmallEnough() { const { d, kb } = read('eagle'); ok(tris(d) < 2500 && kb < 120, `${tris(d)} triangles, ${kb | 0} KB`); return `${tris(d)} triangles, ${kb | 0} KB`; }
