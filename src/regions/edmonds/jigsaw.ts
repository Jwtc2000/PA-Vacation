/** The jigsaw on the lounge table: its pictures, how it is cut, and the window it is done in. What is in place comes from the server when playing with others and from
 *  a local copy of the same class (server/jigsaw.js) when alone. All pictures are drawn here. */
import { G } from '../../core/ctx';
import { h } from '../../ui/dom';
import { COLS, Jigsaw, PICTURES, PIECES, ROWS, type JigsawState } from '../../../server/jigsaw.js';

/** One cell, the picture, and the window's canvas: the picture on the left, loose pieces on the right. */
const C = 96, W = COLS * C, H = ROWS * C, PAD = 26, TX = W + PAD * 2, CW = TX + 330, CH = H + PAD * 2, S = .6;
/** What finishing one pays everybody who placed a piece. */ export const PAY = { cash: 30, xp: 40 };
export const TITLES = ['Crossing at sunset', 'Light on the hook', 'Meadow above the clouds'];
/** A number from 0 up to 1 that is the same for everyone. */
const roll = (a: number, b: number) => { let q = Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35); q = Math.imul(q ^ q >>> 15, 0x2c1b3c6d); q = Math.imul(q ^ q >>> 12, 0x297a2d39); return ((q ^ q >>> 15) >>> 0) / 4294967296; };
/** Which tray place each piece lies in, for puzzle n. */
export function shuffle(n: number) { const a = Array.from({ length: PIECES }, (_, i) => i); for (let i = PIECES - 1; i > 0; i--) { const j = Math.floor(roll(n, i) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Tab direction on each side of piece i: top, right, bottom, left. 0 is the straight outer edge; neighbours always have opposite signs. */
export function tabs(n: number, i: number): [number, number, number, number] {
  const x = i % COLS, y = Math.floor(i / COLS), v = (a: number, b: number) => roll(n * 131 + 7, a * 17 + b) < .5 ? 1 : -1, w = (a: number, b: number) => roll(n * 131 + 11, a * 17 + b) < .5 ? 1 : -1;
  return [y ? -w(x, y - 1) : 0, x < COLS - 1 ? v(x, y) : 0, y < ROWS - 1 ? w(x, y) : 0, x ? -v(x - 1, y) : 0];
}
/** A piece's outline around its top left corner. */
function outline(n: number, i: number) {
  const p = new Path2D(), t = tabs(n, i); p.moveTo(0, 0); const P: [number, number][] = [[0, 0], [C, 0], [C, C], [0, C]];
  for (let s = 0; s < 4; s++) { const [ax, ay] = P[s], [bx, by] = P[(s + 1) % 4], ux = (bx - ax) / C, uy = (by - ay) / C, at = (a: number, o: number): [number, number] => [ax + ux * a * C + uy * o * C, ay + uy * a * C - ux * o * C], k = t[s] * .23; if (!t[s]) { p.lineTo(bx, by); continue; }
    p.lineTo(...at(.36, 0)); p.bezierCurveTo(...at(.46, 0), ...at(.4, k * .3), ...at(.37, k * .5)); p.bezierCurveTo(...at(.32, k), ...at(.68, k), ...at(.63, k * .5)); p.bezierCurveTo(...at(.6, k * .3), ...at(.54, 0), ...at(.64, 0)); p.lineTo(bx, by); }
  p.closePath(); return p;
}

// ---------------- the pictures
const made = new Map<number, HTMLCanvasElement>();
export function picture(k: number) {
  const was = made.get(k); if (was) return was; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, R = (i: number) => roll(k + 90, i);
  const sky = (...s: string[]) => { const q = g.createLinearGradient(0, 0, 0, H * .62); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  const ridge = (y: number, a: number, col: string, seed: number, step = 24) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); let v = y; for (let x = 0; x <= W + step; x += step) { v = y - a * (.5 + .5 * Math.sin(x / 83 + seed * 2)) * (.55 + .45 * R(seed * 40 + x / step)); g.lineTo(x, v); } g.lineTo(W, H); g.fill(); };
  const fir = (x: number, y: number, s: number, col: string) => { g.fillStyle = col; for (let i = 0; i < 4; i++) { const w = s * (.16 + i * .08), t = y - s + i * s * .21; g.beginPath(); g.moveTo(x, t); g.lineTo(x + w, t + s * .34); g.lineTo(x - w, t + s * .34); g.fill(); } g.fillRect(x - s * .03, y - s * .1, s * .06, s * .1); };
  const cloud = (x: number, y: number, s: number, col: string) => { g.fillStyle = col; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + (i - 2.5) * s * .5, y - Math.sin(i / 5 * Math.PI) * s * .3, s * .52, s * .3, 0, 0, 7); g.fill(); } };
  if (k === 0) { // the ferry against a low sun
    sky('#33406f', '#a8587a', '#f08f5e', '#ffd58a'); g.fillStyle = '#fff1bd'; g.beginPath(); g.arc(400, 188, 34, 0, 7); g.fill(); for (const [x, y, s] of [[90, 70, 34], [250, 40, 26], [520, 84, 40]]) cloud(x, y, s, '#ffb18a88'); ridge(218, 78, '#5d4a78', 1); ridge(226, 34, '#3d3559', 2);
    const q = g.createLinearGradient(0, 220, 0, H); q.addColorStop(0, '#e58c62'); q.addColorStop(.35, '#80587f'); q.addColorStop(1, '#23305c'); g.fillStyle = q; g.fillRect(0, 222, W, H); for (let i = 0; i < 90; i++) { const y = 226 + R(i) ** 1.4 * 155, near = Math.abs(R(i + 200) * W - 400) < 120; g.fillStyle = near ? '#ffdca0aa' : '#ffffff22'; g.fillRect(R(i + 200) * W, y, 14 + (y - 220) * .3, 2); }
    g.save(); g.translate(150, 250); g.fillStyle = '#16211f'; g.beginPath(); g.moveTo(-104, 0); g.lineTo(-88, 24); g.lineTo(88, 24); g.lineTo(104, 0); g.fill(); g.fillStyle = '#1c5a46'; g.fillRect(-100, -6, 200, 8); g.fillStyle = '#f7ead7'; g.fillRect(-92, -26, 184, 20); g.fillRect(-78, -44, 156, 18); for (const s of [-1, 1]) g.fillRect(s * 52 - 13, -60, 26, 16); g.fillStyle = '#1c5a46'; g.fillRect(-14, -66, 28, 22); g.fillStyle = '#f7ead7'; g.fillRect(-14, -60, 28, 8); for (const s of [-1, 1]) { g.fillStyle = '#1f7455'; g.fillRect(s * 52 - 16, -63, 32, 4); } g.fillStyle = '#ffcf6b'; for (let i = -9; i <= 9; i++) { g.fillRect(i * 8 - 2.5, -39, 5, 7); if (Math.abs(i) < 9) g.fillRect(i * 9.6 - 3, -20, 6, 7); } g.restore();
    g.strokeStyle = '#2b2440'; g.lineWidth = 3; for (const [x, y, s] of [[300, 90, 12], [330, 110, 9], [470, 140, 10], [70, 140, 8]]) { g.beginPath(); g.arc(x - s, y, s, -2.6, -.3); g.arc(x + s, y, s, -2.8, -.5); g.stroke(); }
  } else if (k === 1) { // a lighthouse on a sand spit under the mountains
    sky('#4f94c4', '#8cc3dc', '#d8ecea'); for (const [x, y, s] of [[110, 60, 40], [410, 46, 48], [540, 110, 26]]) cloud(x, y, s, '#ffffffcc'); ridge(212, 128, '#8ca7bd', 3); ridge(206, 60, '#e9f1f4', 3, 18); ridge(222, 70, '#4e7389', 4); ridge(226, 32, '#2f5648', 5, 12);
    g.fillStyle = '#2f7f96'; g.fillRect(0, 226, W, H); for (let i = 0; i < 80; i++) { g.fillStyle = '#ffffff2e'; g.fillRect(R(i) * W, 230 + R(i + 100) * 70, 26, 2); } g.fillStyle = '#d9c79c'; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(160, 268, 330, 268, 470, 280); g.lineTo(478, 288); g.bezierCurveTo(400, 322, 420, 360, 520, H); g.lineTo(0, H); g.fill(); g.strokeStyle = '#fffbe9'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(160, 268, 330, 268, 470, 280); g.stroke();
    g.fillStyle = '#fbfaf4'; g.beginPath(); g.moveTo(320, 286); g.lineTo(329, 158); g.lineTo(361, 158); g.lineTo(370, 286); g.fill(); g.fillStyle = '#c2452d'; g.fillRect(323, 216, 44, 24); g.fillRect(322, 152, 46, 8); g.fillStyle = '#ffe9a0'; g.fillRect(333, 130, 24, 22); g.fillStyle = '#c2452d'; g.beginPath(); g.moveTo(328, 131); g.lineTo(345, 112); g.lineTo(362, 131); g.fill(); g.fillStyle = '#fbfaf4'; g.fillRect(238, 252, 70, 34); g.fillStyle = '#a03a27'; g.beginPath(); g.moveTo(230, 254); g.lineTo(273, 228); g.lineTo(316, 254); g.fill(); g.fillStyle = '#31576a'; for (const x of [250, 268, 286]) g.fillRect(x, 262, 10, 11);
    for (let i = 0; i < 16; i++) { g.strokeStyle = i % 2 ? '#8d7b60' : '#b3a284'; g.lineWidth = 5 + R(i) * 5; const x = R(i + 50) * 420, y = 330 + R(i + 70) * 44, a = R(i + 90) - .5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 50 * Math.cos(a), y + 50 * Math.sin(a) * .4); g.stroke(); } g.fillStyle = '#c9482f'; g.beginPath(); g.moveTo(500, 262); g.lineTo(566, 262); g.lineTo(556, 280); g.lineTo(510, 280); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(532, 258); g.lineTo(532, 196); g.lineTo(562, 258); g.fill();
  } else { // flowers and a deer over a sea of cloud
    sky('#2d6fae', '#74b0d8', '#f3e2cf'); ridge(190, 140, '#6f8fb0', 6); ridge(186, 78, '#eef4f8', 6, 18); ridge(214, 66, '#41658a', 7); for (let i = 0; i < 12; i++) cloud(i * 56 - 10, 236 + R(i) * 18, 44, '#f6f8fbee'); g.fillStyle = '#5e8f3e'; g.beginPath(); g.moveTo(0, 262); g.bezierCurveTo(180, 238, 360, 300, W, 250); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    for (let i = 0; i < 9; i++) fir(20 + i * 24 + R(i) * 12, 276 + R(i + 9) * 14, 70 + R(i + 20) * 50, i % 2 ? '#214d3a' : '#2c5f45'); for (let i = 0; i < 5; i++) fir(470 + i * 26, 268 + R(i + 40) * 10, 50 + R(i + 50) * 40, '#27573f');
    for (let i = 0; i < 230; i++) { const y = 282 + R(i + 300) ** .8 * 102, s = 1.5 + (y - 270) * .035; g.fillStyle = ['#7b53b8', '#f2f0ff', '#e0503c', '#f3c63f'][Math.floor(R(i + 600) * 4)]; g.beginPath(); g.arc(R(i + 900) * W, y, s, 0, 7); g.fill(); }
    g.save(); g.translate(350, 268); g.fillStyle = '#8f6034'; g.beginPath(); g.ellipse(0, 0, 33, 15, -.05, 0, 7); g.fill(); for (const x of [-24, -16, 14, 23]) g.fillRect(x, 6, 5, 34); g.beginPath(); g.moveTo(20, -8); g.lineTo(38, -42); g.lineTo(48, -36); g.lineTo(34, 4); g.fill(); g.beginPath(); g.ellipse(50, -42, 14, 7, .3, 0, 7); g.fill(); g.beginPath(); g.ellipse(37, -52, 4, 11, -.5, 0, 7); g.fill(); g.fillStyle = '#fff4e2'; g.beginPath(); g.ellipse(-32, -4, 5, 8, 0, 0, 7); g.fill(); g.restore();
  } made.set(k, c); return c;
}
/** The puzzle as it stands, without the loose pieces, for the window and for the table top. */
export function drawBoard(g: CanvasRenderingContext2D, s: JigsawState) {
  const pic = picture(s.n % PICTURES); g.fillStyle = '#cbb48c'; g.fillRect(0, 0, W, H); g.globalAlpha = .13; g.drawImage(pic, 0, 0); g.globalAlpha = 1; for (const i of s.on) piece(g, s.n, i, i % COLS * C, Math.floor(i / COLS) * C, 1, .35);
}
const cut = new Map<number, Path2D>(); let cutN = -1;
const path = (n: number, i: number) => { if (cutN !== n) { cut.clear(); cutN = n; } let p = cut.get(i); if (!p) cut.set(i, p = outline(n, i)); return p; };
function piece(g: CanvasRenderingContext2D, n: number, i: number, x: number, y: number, s = 1, line = .6) { g.save(); g.translate(x, y); g.scale(s, s); const p = path(n, i); g.save(); g.clip(p); g.drawImage(picture(n % PICTURES), -(i % COLS) * C, -Math.floor(i / COLS) * C); g.restore(); g.strokeStyle = `rgba(20,16,10,${line})`; g.lineWidth = 1.4; g.stroke(p); g.restore(); }

/** The local puzzle for playing alone, and one place to ask for the state and place a piece. */
const mine = new Jigsaw(Math.floor(Math.random() * 1000)); let mineS = mine.state();
export const table = {
  get s(): JigsawState { return G.net.on && G.net.ferry ? G.net.ferry.jig : mineS; },
  put(i: number) { if (G.net.on) { void G.net.sail({ op: 'put', i }); return; } if (mine.put('me', G.s.name, i, Date.now())) mineS = mine.state(); },
  tick() { if (!G.net.on && mine.tick(Date.now())) mineS = mine.state(); },
};
const me = () => G.net.on ? G.net.pid : 'me';
let paid = -1;
/** Pays everyone who helped, once for each puzzle. */
export function finished(s: JigsawState) {
  if (!s.full || paid === s.n) return; paid = s.n; const w = s.by[me()]; if (!w) return; const L = Object.entries(s.by).filter(([k]) => k !== me()).map(([, q]) => q[0]);
  const why = `Jigsaw: ${TITLES[s.n % PICTURES]}`; G.econ.money(PAY.cash, why, { t: 'jig', w: why }); G.econ.xp(PAY.xp, false); G.s.stats.jigsaws = (G.s.stats.jigsaws ?? 0) + 1; G.snd.ui('found'); G.ui.toast(`“${TITLES[s.n % PICTURES]}” is done${L.length ? `, with ${names(L)}` : ''}. You placed ${w[1]} of ${PIECES}.`, 'note', 'Jigsaw finished');
}
/** Ann, Ben and 2 more. */
export const names = (L: string[], max = 3) => { const A = L.slice(0, max), n = L.length - A.length; if (n) A.push(`${n} more`); return A.length < 2 ? A.join('') : `${A.slice(0, -1).join(', ')} and ${A.at(-1)}`; };

// ---------------- the window
/** What the others hold over the table. */
const hands = new Map<string, { i: number; x: number; y: number; at: number }>();
export function solve() {
  let live = true, held = -1, hx = 0, hy = 0, from = [0, 0], tapped = false, sentT = 0, sel = 0, last = ''; const { b } = G.ui.paper('jigsaw', 'Lounge jigsaw', false, () => { live = false; G.net.emit('ferryh', null); });
  const c = h('canvas', 'jig'), who = h('p', 'sub'); c.width = CW; c.height = CH; c.tabIndex = 0; c.style.cssText = `display:block;width:100%;max-height:62vh;object-fit:contain;touch-action:none;cursor:grab;border-radius:10px;aspect-ratio:${CW}/${CH}`; c.setAttribute('role', 'application'); c.ariaLabel = 'Jigsaw. Arrow keys choose a piece, Enter picks it up, arrow keys move it, Enter puts it down.'; who.setAttribute('role', 'status'); b.append(c, who); const g = c.getContext('2d')!; c.focus();
  hands.clear(); G.net.onHand = d => { if (d.h) hands.set(d.from, { i: d.h[0], x: d.h[1] * CW, y: d.h[2] * CH, at: performance.now() }); else hands.delete(d.from); };
  const loose = () => { const on = new Set(table.s.on); return shuffle(table.s.n).filter(i => !on.has(i)); }, slot = (i: number): [number, number] => { const k = shuffle(table.s.n).indexOf(i); return [TX + 12 + k % 4 * 80, PAD - 8 + Math.floor(k / 4) * 68]; };
  /** From the page to the canvas, which keeps its shape inside its box. */
  const at = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(), k = Math.min(r.width / CW, r.height / CH); return [(e.clientX - r.left - (r.width - CW * k) / 2) / k, (e.clientY - r.top - (r.height - CH * k) / 2) / k]; };
  const hit = (x: number, y: number) => loose().find(i => { const [a, q] = slot(i); return x > a - 8 && x < a + C * S + 8 && y > q - 6 && y < q + C * S + 6; }) ?? -1;
  const tell = (force = false) => { const t = performance.now(); if (!force && t - sentT < 110) return; sentT = t; G.net.emit('ferryh', held < 0 ? null : [held, Math.min(1, Math.max(0, hx / CW)), Math.min(1, Math.max(0, hy / CH))]); };
  const drop = () => { const i = held; held = -1; tell(true); c.style.cursor = 'grab'; if (i < 0 || table.s.on.includes(i)) return; const x = PAD + (i % COLS + .5) * C, y = PAD + (Math.floor(i / COLS) + .5) * C; if (Math.hypot(hx - x, hy - y) < C * .42) { G.snd.ui('click'); table.put(i); } else if (hx < TX) G.snd.ui('fail'); };
  const pick = (i: number, x: number, y: number) => { held = i; hx = x; hy = y; c.style.cursor = 'grabbing'; tell(true); };
  c.onpointerdown = e => { e.preventDefault(); c.focus(); const [x, y] = at(e); if (held >= 0) { hx = x; hy = y; drop(); tapped = false; return; } const i = hit(x, y); if (i < 0) return; c.setPointerCapture(e.pointerId); from = [x, y]; tapped = true; pick(i, x, y); };
  c.onpointermove = e => { if (held < 0) return; [hx, hy] = at(e); if (Math.hypot(hx - from[0], hy - from[1]) > 14) tapped = false; tell(); };
  /** A drag ends here. A tap keeps hold of the piece, and the next tap puts it down. */
  c.onpointerup = () => { if (held >= 0 && !tapped) drop(); };
  c.onkeydown = e => { const D: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, d = D[e.key], L = loose(); if (d) { e.preventDefault(); e.stopPropagation(); if (held >= 0) { hx = Math.min(PAD + W - C / 2, Math.max(PAD + C / 2, hx + d[0] * C)); hy = Math.min(PAD + H - C / 2, Math.max(PAD + C / 2, hy + d[1] * C)); tell(true); } else sel = (sel + d[0] + d[1] + L.length) % Math.max(1, L.length); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); if (held >= 0) drop(); else if (L.length) pick(L[sel % L.length], PAD + C / 2, PAD + C / 2); } };
  const draw = () => {
    if (!live) return; requestAnimationFrame(draw); const s = table.s, t = performance.now(); if (held >= 0 && s.on.includes(held)) { held = -1; tell(true); }
    g.fillStyle = '#6d4a2f'; g.fillRect(0, 0, CW, CH); g.fillStyle = '#5d3e27'; for (let y = 0; y < CH; y += 74) g.fillRect(0, y, CW, 2); g.save(); g.translate(PAD, PAD); drawBoard(g, s); g.restore(); const L = loose(), taken = new Set([...hands].filter(([k, q]) => t - q.at < 6000 && !G.others?.blocked.has(k)).map(([, q]) => q.i));
    L.forEach((i, k) => { if (i === held) return; const [x, y] = slot(i); g.globalAlpha = taken.has(i) ? .3 : 1; piece(g, s.n, i, x, y, S); g.globalAlpha = 1; if (held < 0 && document.activeElement === c && k === sel % L.length) { g.strokeStyle = '#ffe08a'; g.lineWidth = 3; g.strokeRect(x - 5, y - 5, C * S + 10, C * S + 10); } });
    for (const [k, q] of hands) { if (t - q.at > 6000 || G.others?.blocked.has(k) || s.on.includes(q.i)) { hands.delete(k); continue; } g.globalAlpha = .8; piece(g, s.n, q.i, q.x - C / 2, q.y - C / 2); g.globalAlpha = 1; g.font = "700 17px 'Figtree Variable',system-ui,sans-serif"; const n = G.net.members.get(k)?.name ?? '', w = g.measureText(n).width; g.fillStyle = '#1c2b26'; g.fillRect(q.x - w / 2 - 7, q.y + C * .56, w + 14, 24); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(n, q.x, q.y + C * .56 + 18); }
    if (held >= 0) { g.shadowColor = '#000a'; g.shadowBlur = 14; piece(g, s.n, held, hx - C / 2, hy - C / 2); g.shadowBlur = 0; }
    const B = Object.values(s.by).sort((p, q) => q[1] - p[1]), line = s.full ? `“${TITLES[s.n % PICTURES]}”, finished by ${names(B.map(q => q[0]), 6)}. The next one is on its way.` : `${s.on.length} of ${PIECES} in place. ${B.length ? B.slice(0, 5).map(q => `${q[0]} ${q[1]}`).join(', ') : 'Drag a piece onto the picture, or tap it and then tap where it goes'}.`; if (line !== last) who.textContent = last = line;
  }; draw();
}
