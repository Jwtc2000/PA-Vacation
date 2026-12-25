/** The creative menu: pictures of everything that can be spawned, a paint row for vehicles, and buttons to fly, undo and clear. */
import * as THREE from 'three';
import { G } from '../core/ctx';
import { CARS, PAINT, rideMesh } from '../vehicles/models';
import { isBoat } from '../regions/pa/boats/float';
import { isPlane } from '../regions/pa/planes/flight';
import { btn, h, paged } from '../ui/dom';
import type { UI } from '../ui/ui';
import { alone } from './alone';
import { creative } from './creative';
import { fly } from './fly';
import { SPECS, props } from './props';

type Tab = 'Vehicles' | 'Props';
const W = 200, H = 130, pics = new Map<string, string>(), last: Record<Tab, string> = { Vehicles: '', Props: '' }; let tab: Tab = 'Vehicles', paint = 4;
let stage: { sc: THREE.Scene; cam: THREE.PerspectiveCamera; rt: THREE.WebGLRenderTarget } | undefined;
const LUT = Uint8ClampedArray.from({ length: 256 }, (_, i) => { const v = i / 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); });
/** Draws a model once with the game's own renderer, so nothing is loaded twice. */
function picture(o: THREE.Object3D) {
  if (!stage) { const sc = new THREE.Scene(), a = new THREE.DirectionalLight(0xfff4e2, 2.6), b = new THREE.DirectionalLight(0xc8d8ff, .9); a.position.set(2, 4, 3); b.position.set(-3, 2, -1); sc.add(a, b, new THREE.HemisphereLight(0xffffff, 0x8a8478, 1.7)); stage = { sc, cam: new THREE.PerspectiveCamera(24, W / H, .1, 200), rt: new THREE.WebGLRenderTarget(W * 2, H * 2, { samples: 4 }) }; }
  const { sc, cam, rt } = stage, r = G.r, was = r.getRenderTarget(), c0 = r.getClearColor(new THREE.Color()), a0 = r.getClearAlpha(), w = W * 2, ht = H * 2; sc.add(o); o.updateMatrixWorld(true); const g = (o as THREE.Mesh).geometry; g.computeBoundingBox(); const b = g.boundingBox!, m = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), d = Math.max(s.length() * .5 / Math.sin(cam.fov * Math.PI / 360) * .86, .5);
  cam.position.set(m.x + d * .72, m.y + d * .36, m.z + d * .6); cam.lookAt(m); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(sc, cam); const px = new Uint8Array(w * ht * 4); r.readRenderTargetPixels(rt, 0, 0, w, ht, px); r.setRenderTarget(was); r.setClearColor(c0, a0); o.removeFromParent();
  const cv = h('canvas'); cv.width = w; cv.height = ht; const x = cv.getContext('2d')!, im = x.createImageData(w, ht); for (let y = 0; y < ht; y++) for (let i = 0; i < w * 4; i += 4) { const f = (ht - 1 - y) * w * 4 + i, t = y * w * 4 + i, al = px[f + 3]; for (let k = 0; k < 3; k++) im.data[t + k] = LUT[al ? Math.min(255, px[f + k] * 255 / al | 0) : 0]; im.data[t + 3] = al; } x.putImageData(im, 0, 0); return cv.toDataURL();
}
function shot(t: Tab, id: string) {
  const car = t === 'Vehicles' && CARS[id]?.paint, key = `${t}:${id}${car ? paint : ''}`; let p = pics.get(key); if (!p) { if (t === 'Props') p = picture(props.mesh(id)); else { const m = rideMesh(G.veh.baked(id) ?? CARS[id].b, car ? PAINT[paint] : id === 'scooter' ? '#f2d31b' : id === 'bike' ? '#2c5a78' : '#ffffff'); p = picture(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } pics.set(key, p); } return p;
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Every vehicle in the game: cars and trucks first, the odd ones, then two wheels. */
export const vehicles = () => [...Object.keys(CARS).filter(k => !isBoat(k) && !isPlane(k)), 'scooter', 'bike'];

export function creativeMenu(ui: UI) {
  if (!alone()) { ui.toast('Creative mode is for playing alone, outside races and missions.', 'note'); return; }
  let live = 0; const { b, hd, p } = ui.paper('creative', 'Creative', false, () => clearTimeout(live)), tabs = h('div', 'tabs'), sw = h('div', 'sw'), box = h('div', 'pbox'), foot = h('div', 'crf'); p.classList.add('tall', 'wide', 'crm'); hd.insertBefore(tabs, hd.lastChild); b.append(sw, box, foot);
  const pick = (id: string) => { last[tab] = id; ui.dropTop(); if (tab === 'Props') creative.prop(id); else creative.vehicle(id, paint); };
  const show = (t: Tab) => {
    clearTimeout(live); tab = t; tabs.replaceChildren(...(['Vehicles', 'Props'] as Tab[]).map(k => btn(k, () => show(k), k === t ? 'on' : ''))); sw.style.display = t === 'Vehicles' ? '' : 'none';
    sw.replaceChildren(h('b', '', 'Paint'), ...PAINT.map((c, i) => { const k = btn('', () => { paint = i; show(t); }, i === paint ? 'on' : ''); k.style.background = c; k.ariaLabel = `Paint ${i + 1}`; return k; }));
    const ids = t === 'Props' ? Object.keys(SPECS) : vehicles(), todo: [string, HTMLImageElement][] = [], rows = ids.map(id => { const k = h('button', 'crc'), im = h('img'); im.alt = ''; im.width = W; im.height = H; todo.push([id, im]); k.append(im, h('span', '', t === 'Props' ? SPECS[id].n : cap(CARS[id]?.name ?? id))); k.onclick = () => pick(id); k.dataset.id = id; return k; });
    // the page with the last pick opens first, with that pick chosen, so the same thing again is one more key press
    paged(box, rows, 0, undefined, 'crg'); const again = rows.find(r => r.dataset.id === last[t]); if (again) { for (let i = 0; i < 9 && !again.isConnected; i++) box.querySelector<HTMLButtonElement>('.pgr button:last-child')?.click(); again.focus(); }
    const draw = () => { todo.sort((x, y) => +y[1].isConnected - +x[1].isConnected); const n = todo.shift(); if (!n) return; n[1].src = shot(t, n[0]); live = window.setTimeout(draw, 0); }; live = window.setTimeout(draw, 0);
  };
  foot.append(btn(fly.on ? 'Stop flying' : 'Fly', () => { ui.dropTop(); fly.toggle(); }), btn('Undo last', () => creative.undo(), 'btn alt'), btn('Clear everything', () => { creative.clear(); ui.toast('Cleared everything you spawned.'); }, 'btn alt')); show(tab);
}
