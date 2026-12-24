/** The skate test park on a page of its own: run `npm run dev` and open /src/skate/lab/index.html. It is not part of the built game. It loads no town, so it starts at once.
 *  Fly about, throw balls to feel the shapes, and read the frame rate. ?rapier asks the game's physics instead of plain triangles. The rider joins through lab(). */
import * as THREE from 'three';
import type { SkateSpace, Vec3 } from '../contracts';
import { type Built, MeshSpace, RapierSpace } from '../space';
import { draw } from '../space/draw';
import { HALF, park, START } from './park';

export interface Lab { space: SkateSpace; built: Built; scene: THREE.Scene; camera: THREE.PerspectiveCamera; canvas: HTMLCanvasElement; /** Called once a frame. Returning true means the camera is taken, and flying stops. */ frame: ((dt: number) => boolean | void)[] }
const $ = (id: string) => document.getElementById(id)!, params = new URLSearchParams(location.search);
const VIEWS: Record<string, [Vec3, Vec3]> = { Overview: [[34, 38, 74], [-2, 0, 0]], Bowl: [[-7, 9, -26], [-21, .5, -38]], Hip: [[2, 6, 8], [-14, .5, -10]], Spine: [[-4, 6, 28], [-18, .5, 18]], Dock: [[-14, 6, 54], [-26, 1, 45]], Rails: [[17, 6, -34], [5, .5, -42]], 'Box and hill': [[20, 8, 32], [8, 1, 4]], 'Speed lane': [[27, 4.6, -58], [27, 0, -10]] };

export async function lab(): Promise<Lab> {
  const built = park(), scene = new THREE.Scene(), canvas = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), camera = new THREE.PerspectiveCamera(62, 1, .1, 400); document.body.prepend(canvas);
  r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; scene.background = new THREE.Color('#9fb6c4'); scene.add(new THREE.HemisphereLight('#dcebf5', '#7d7568', 1.6)); const sun = new THREE.DirectionalLight('#fff0d8', 3); sun.position.set(40, 60, 25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 170 }); scene.add(sun, draw(built));
  const lines: number[] = []; for (let x = -HALF.x; x <= HALF.x; x += 2) lines.push(x, .012, -HALF.z, x, .012, HALF.z); for (let z = -HALF.z; z <= HALF.z; z += 2) lines.push(-HALF.x, .012, z, HALF.x, .012, z); // squares of 2 m
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)), new THREE.LineBasicMaterial({ color: '#8f8b82', transparent: true, opacity: .45 })));
  let space: SkateSpace; if (params.has('rapier')) { const R = (await import('@dimforge/rapier3d-compat')).default; await R.init(); const w = new R.World({ x: 0, y: -9.81, z: 0 }), s = new RapierSpace(R, w); s.solids(built.solids); s.put('lab', built.set); w.step(); space = s; } else { const s = new MeshSpace(built.solids); s.put('lab', built.set); space = s; }
  const L: Lab = { space, built, scene, camera, canvas, frame: [] }, size = () => { r.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; addEventListener('resize', size); size();

  // Flying
  const down = new Set<string>(); let yaw = 0, pitch = 0; const look = () => camera.rotation.set(pitch, yaw, 0, 'YXZ'), go = ([p, t]: [Vec3, Vec3]) => { camera.position.set(...p); const d = [t[0] - p[0], t[1] - p[1], t[2] - p[2]]; yaw = Math.atan2(-d[0], -d[2]); pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); look(); };
  for (const [n, v] of Object.entries(VIEWS)) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => go(v); $('views').append(b); } go(VIEWS[params.get('view') ?? ''] ?? VIEWS.Overview); const start = document.createElement('button'); start.textContent = 'Throw a ball'; $('views').append(start);
  addEventListener('keydown', e => { down.add(e.code); if (e.code === 'KeyB' && !e.repeat) toss(); if (e.code === 'KeyG' && !e.repeat) gaps.visible = !gaps.visible; }); addEventListener('keyup', e => down.delete(e.code)); addEventListener('blur', () => down.clear());
  canvas.addEventListener('pointerdown', e => canvas.setPointerCapture(e.pointerId)); canvas.addEventListener('pointermove', e => { if (!canvas.hasPointerCapture(e.pointerId)) return; yaw += e.movementX * .004; pitch = Math.max(-1.5, Math.min(1.5, pitch + e.movementY * .004)); look(); });
  $('help').textContent = 'Drag to look, W A S D to fly, Q and E for down and up, Shift to go faster. B throws a ball. G shows the named gaps.';

  // The named gaps: green to leave, orange to reach
  const gaps = new THREE.Group(); gaps.visible = params.has('gaps'); scene.add(gaps); for (const g of built.set.gaps) for (const [b, c] of [[g.from, '#2f9e5b'], [g.to, '#d9822b']] as const) { const m = new THREE.Mesh(new THREE.BoxGeometry(b[3] - b[0], b[4] - b[1], b[5] - b[2]), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .25, depthWrite: false })); m.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); gaps.add(m); }

  // Balls: rolled through the space the rider will feel, so a hole shows up as a lost ball
  const R = .2, balls: { m: THREE.Mesh; p: THREE.Vector3; v: THREE.Vector3 }[] = [], shape = new THREE.SphereGeometry(R, 24, 16), H = 1 / 120; let left = 0;
  const toss = () => { const m = new THREE.Mesh(shape, new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(), .7, .5), roughness: .4 })); m.castShadow = true; scene.add(m); balls.push({ m, p: camera.position.clone(), v: camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(16) }); if (balls.length > 60) balls.shift()!.m.removeFromParent(); }; start.onclick = toss;
  const roll = (b: typeof balls[0]) => { b.v.y -= 9.81 * H; let t = H; for (let k = 0; k < 4 && t > 1e-6; k++) { const d = b.v.clone().multiplyScalar(t), l = d.length(); if (l < 1e-7) break; const h = space.ball(b.p.toArray(), b.p.clone().add(d).toArray(), R), g = h ? Math.max(0, h.dist - 1e-4) : l; b.p.addScaledVector(d, g / l); if (!h) break; t *= 1 - g / l; const n = new THREE.Vector3(...h.normal), w = b.v.dot(n); if (w < 0) b.v.addScaledVector(n, w < -.6 ? -1.5 * w : -w); } b.m.position.copy(b.p); };

  let was = performance.now(); const times: number[] = []; r.setAnimationLoop(now => {
    const ms = now - was, dt = Math.min(.1, ms / 1000); was = now; times.push(ms); if (times.length === 120) { const s = [...times].sort((a, b) => a - b), mean = times.reduce((a, b) => a + b) / 120; $('fps').textContent = `${(1000 / mean).toFixed(0)} frames a second, slowest in twenty ${s[113].toFixed(1)} ms`; times.length = 0; }
    let taken = false; for (const f of L.frame) if (f(dt)) taken = true; if (!taken) { const k = (down.has('ShiftLeft') ? 30 : 10) * dt, a = (p: string, q: string) => (down.has(p) ? 1 : 0) - (down.has(q) ? 1 : 0); camera.translateX(a('KeyD', 'KeyA') * k); camera.translateZ(a('KeyS', 'KeyW') * k); camera.position.y = Math.max(.2, camera.position.y + a('KeyE', 'KeyQ') * k); }
    for (left += dt; left >= H; left -= H) for (const b of balls) roll(b); const c = camera.position; $('at').textContent = `${c.x.toFixed(1)}, ${c.y.toFixed(1)}, ${c.z.toFixed(1)}, start ${START.pos.join(', ')}`; r.render(scene, camera);
  }); return L;
}
export const ready = lab(); Object.assign(window, { lab: ready });
