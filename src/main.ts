/** Boot, main loop and quality control. */
import { lampMist } from './regions/pa/veil';
import { startCounting } from './net/counts';
import { Gear } from './game/gear';
import { trails } from './vehicles/trail';
import { Trials } from './game/trials';
import { Neighbors } from './game/neighbors';
import { Thieves } from './game/thieves';
import { Pets } from './game/pets';
import { Extras } from './game/extras';
import { Transit } from './vehicles/transit';
import { Errands } from './mission/errands';
import { Secret } from './mission/secret';
import { Jobs } from './game/jobs';
import { Carry } from './game/carry';
import { Security } from './game/security';
import { Papd } from './regions/pa/police/papd';
import { Econ } from './game/econ';
import { hideSmall, showSmall } from './core/small';
import { setNear } from './core/near';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { G, clamp } from './core/ctx';
import { Input } from './core/input';
import { loadSettings } from './core/state';
import { World } from './world/world';
import { Suz } from './world/suzzallo/suz';
import { Ode } from './world/odegaard/ode';
import { MccartyHall } from './world/mccarty/mccarty';
import { U } from './world/materials';
import { initChars } from './npc/chars';
import { Player } from './player/player';
import { Vehicles } from './vehicles/vehicles';
import { Crowd } from './npc/crowd';
import { Game, campus } from './game/game';
import { Sound } from './audio/sound';
import { Post } from './core/post';
import { edge, spread } from './game/edge';
import { SS } from './hero/ss';
import { Mog } from './mog/mog';
import { Chess } from './chess/chess';
import { Pals } from './pals/pals';
import { Geese } from './npc/geese';
import { UI } from './ui/ui';
import { Net } from './net/net';
import { Others, readState } from './net/others';
import { Voice } from './net/voice';
import { Races } from './game/race';
import { Kart } from './game/kart';
import { PizzaRun } from './game/pizza';
import { Barber } from './game/barber';
import { Foot } from './game/foot';
import { Kitchen } from './game/kitchen/kitchen';
import { ROY, UWRoyale } from './game/royale';
import { Tumbling } from './titan/tumbling';
import { Undead } from './undead/undead';
import { Rags } from './ragdoll/ragdoll';
import { Duels } from './net/duel';
import { SideMissions } from './mission/missions';
import { skids } from './vehicles/skid';
import { applySettings, Loading /* PA-Vacation: our own loading screen, not the original's picture show (src/ui/loading.ts) */, title as campusTitle } from './ui/menu'
import { capTextures } from './core/texcap';
import { Loop } from './world/loop/loop';
import { loadMap } from './ui/map';
import { REGION } from './core/region';
import { deer } from './regions/pa/deer';
import { ridgeSigns } from './regions/pa/ridgesigns';
import { eagle } from './regions/pa/eagle';
import { posts } from './regions/pa/posts';
import { fences } from './regions/pa/fencecrash';
import { isXbox } from './controls/console';
import { controls } from './controls/controls';
import { harbour } from './regions/pa/fleet/harbour';
import { past } from './regions/pa/past';
import { shoreLife } from './regions/pa/shore';
import { creative } from './creative/creative';
import { offCampus } from './regions/campus';
import { edmonds } from './regions/edmonds/crossing';
import { landing } from './regions/stand';
import { WORDS } from './regions/words';
import { FarShade, teach } from './world/farshade';
import { detail, sharpTex } from './settings/detail';
import { bench } from './settings/best';
import { shadowsDue } from './core/shadows';
import { pace, pictureChanged, skipFrame } from './settings/apply';
import { hint, redraw, size, stands } from './settings/heat';
import { onlyShown } from './core/matrices';
import { arriving, ashore, settled } from './regions/travel';
import { update as life } from './regions/pa/life/life';
import { HOUR, titleCamera } from './pa/titleCam';
import { title } from './pa/title';
import './pa/theme';
import { cab } from './regions/pa/duty';
import { riders } from './regions/pa/planes/riders';
document.getElementById('slow')?.remove(); // the code arrived; index.html shows this when it never does

const cv = document.querySelector<HTMLCanvasElement>('#c')!, root = document.querySelector<HTMLElement>('#ui')!;
const V = new THREE.Vector3(); const post = new Post(); let ratio = 1, slow = 0, quick = 0; const perf = { cpu: 0, frame: 16, calls: 0, tris: 0 };

function resize() { const r = G.r, w = innerWidth, h = innerHeight; r.setPixelRatio(clamp(Math.min(devicePixelRatio, 1.5) * size() * (post.on ? 1 : ratio), .4, 2)); post.scale = ratio; r.setSize(w, h, false); G.cam.aspect = w / h; G.cam.updateProjectionMatrix(); redraw(); }
function quality() {
  const s = G.set, w = G.world, D = detail(s), S = D.shadows; w.view = s.view; w.nearD = D.ground; w.sky.shadowR = S?.near ?? w.sky.shadowR; G.r.shadowMap.enabled = !!S; w.sky.sun.castShadow = !!S;
  const m = S?.map ?? 1024, q = w.sky.sun.shadow; if (q.mapSize.x !== m) { q.mapSize.set(m, m); q.map?.dispose(); q.map = null; } shade.set(S?.far ?? 0, S?.farMap ?? 0); if (!s.auto) ratio = 1; post.quality(s.quality); post.glow = s.glow; if (w.trees) { w.trees.near = D.trees; w.trees.full = D.whole; } if (w.grass) w.grass.dens = D.grass; G.cam.far = Math.max(2600, s.view * 2.4); resize();
}
/** Trades resolution for frame rate, aiming at 60. A drop that does not help (the processor is the limit) is taken back; a rise that fails waits longer before the next try. */
const AD = { was: 0, from: 0, wait: 240, rose: -1e9, n: 0 };
function adapt(ms: number) {
  perf.frame = perf.frame * .94 + ms * .06; if (!G.set.auto || document.hidden || ms > 250 || !G.playing) return; AD.n++; const f = perf.frame;
  if (AD.was && AD.n === AD.from + 90) { if (f > AD.was * .97 && ratio < 1) { ratio = Math.min(1, ratio + .1); resize(); slow = -900; } AD.was = 0; return; }
  if (f > 18.6) { slow++; quick = 0; } else if (f < 17.4) { quick++; if (slow > 0) slow = 0; } else quick = 0;
  if (slow > 45 && ratio > .65) { if (AD.n - AD.rose < 400) AD.wait = Math.min(7200, AD.wait * 3); AD.was = f; AD.from = AD.n; ratio = Math.max(.65, ratio - .1); slow = 0; resize(); } else if (quick > AD.wait && ratio < 1) { AD.rose = AD.n; ratio = Math.min(1, ratio + .1); quick = 0; resize(); }
}

let last = performance.now(), titleT = 0, tick = 0; /** Where the player was last frame. */ const was = new THREE.Vector3();
function frame(now: number) {
  const ms = now - last, dt = clamp(ms / 1000, .001, .1); last = now; const c0 = performance.now(); const w = G.world; G.t += dt; U.uTime.value = G.t;
  if (!G.playing) {
    titleT += G.set.calm ? 0 : dt; const [tx, tz] = REGION.title; if (!REGION.uw) titleCamera(G.cam, titleT, w.meta.lake, dt); else { const [R, up, look, a0] = REGION.orbit ?? [44, 19, 11, 2.2], a = titleT * .035 + a0, x = tx + Math.sin(a) * R, z = tz + Math.cos(a) * R; /* 44 m keeps the campus circle clear of buildings and trees */
      G.cam.position.set(x, (REGION.orbit ? Math.max(w.T.at(tx, tz), w.T.at(x, z)) : w.T.at(tx, tz)) + up, z); G.cam.lookAt(tx, w.T.at(tx, tz) + look, tz); }
    G.cam.updateMatrixWorld(); w.update(G.cam.position, G.cam, G.t, 2); w.sky.update(REGION.uw ? 19.1 : HOUR, dt, V.set(tx, 60, tz), G.cam.position); if (G.ui) { G.input.poll(dt); controls.update(dt); G.ui.update(dt); G.input.end(); } G.snd.menu();
  } else {
    const I = G.input, ui = G.ui, P = G.player; I.poll(dt); I.sync(dt); controls.update(dt); ui.update(dt); const hold = ui.paused && !G.net.on; P.frozen = ui.blocking || G.game.scene || G.royale.hold || !!G.barber?.sit || G.veh.hold && !G.veh.cur /* at the line of a race on foot */; if (ui.photoMode) I.enabled = false; else if (!ui.blocking) I.enabled = !G.game.scene;
    if (!hold) { const n = clamp(Math.ceil(dt / (1 / 50)), 1, 4); G.phys.timestep = dt / n; for (let i = 0; i < n; i++) { G.veh.pre(dt / n); G.phys.step(); } const sd = dt * G.mog.rate * G.chess.rage.rate; G.transit.update(dt); G.suz?.update(dt); G.ode.update(dt); G.mcc.update(dt); G.loop.update(dt); P.update(sd); G.undead.update(sd); G.veh.update(dt); G.crowd.update(sd); G.carry.update(sd); G.duel.update(sd); G.game.update(dt); G.ss.update(dt); G.mog.update(dt); G.sec.update(dt); G.errands.update(dt); G.secret.update(dt); G.trials.update(dt); G.hood.update(dt); G.thieves.update(dt); G.pets.update(dt); G.extras.update(dt); G.chess.update(dt); G.pals.update(sd); edge(dt); G.geese.update(dt); G.rag.update(dt); posts.update(dt); fences.update(dt); deer.update(dt); eagle.update(dt); /* Port Angeles only: deer along the road to Hurricane Ridge */ harbour.update(dt); /* and its ferry, marina and ships */ shoreLife(dt); /* driftwood, rocks, gulls and orcas */ creative.update(dt); /* flying and spawning, alone only */ }
    if (!hold) life(dt); // Port Angeles only: skills and the day's three things
    if (!hold) ridgeSigns(); // and the signs on the road to Hurricane Ridge
    G.race.update(dt); G.kart.update(dt); G.pizza.update(dt); G.barber.update(dt); G.foot.update(dt); G.jobs.update(dt); G.kitchen.update(dt); G.royale.update(dt); G.titan.update(dt); G.mission.update(dt); skids.update(G.t); trails.update();
    G.barber.late(dt); G.net.update(dt, readState); G.others.update(dt); G.foot.late(); G.mission.late(dt); G.pizza.late(dt); cab.late(dt); /* a passenger in another player's car */ riders.late(dt); /* or helicopter */ G.carry.late(); P.person.stands(P.mode === 'foot' && P.ground && P.wr.k < .02 && !P.flip.on && !G.veh.cur && !G.ss.flying);
    if (G.rag.slip.camera(dt)) { /* the wet-brick fall */ } else if (G.royale.camera(dt)) { /* the bus or the winner's moment */ } else if (G.titan.camera(dt)) { /* the Tumbling */ } else if (G.secret.camera(dt)) { /* the garage on Jefferson Road */ } else if (G.mission.camera(dt)) { /* a side mission */ } else if (G.undead.camera(dt)) { /* the dance */ } else if (G.barber.camera(dt)) { /* a haircut */ } else if (G.foot.camera(dt)) { /* a football match */ } else if (G.mog.on) G.mog.camera(dt); else if (G.chess.on) G.chess.camera(dt); else G.ss.camera(dt); past.view?.(); w.update(P.p, G.cam, G.t, 1); w.sky.sunny = G.royale.on || G.titan.air || past.on; w.sky.red = Math.max(G.titan.red, G.mission.red); w.sky.update(G.royale.on ? 13 : G.titan.air ? 14 : G.mog.on ? G.mog.hour : G.mission.hour ?? G.s.hour, dt, G.foot.focus ?? P.p, G.cam.position); if (w.far.clear > .01) (G.scene.fog as THREE.FogExp2).density *= 1 - w.far.clear * .9; G.mog.light(); G.barber.light(); G.others.labels(dt); G.voice.update(dt); G.snd.update(dt); I.end();
  }
  const sm = G.r.shadowMap; sm.autoUpdate = false; { const p = G.playing ? G.player.p : V.set(0, 0, 0); if (shade.update(w, G.playing ? p : G.cam.position, G.t) || shadowsDue(++tick, G.set.quality === 'low', perf.frame, p.distanceTo(was) / dt)) sm.needsUpdate = true; was.copy(p); }
  if (G.playing) hint(dt); if (stands(now)) return; // behind a menu
  const rg = G.chess?.rage, sp = rg?.view ?? G.jobs?.view; post.night = sp ? 0 : w.sky.night; post.mist = sp ? 0 : lampMist((w.scene.fog as THREE.FogExp2).density, w.sky.night); post.ao = !sp && G.set.ao; { const S = w.sky, m = S.sun; post.sun.dir.copy(S.dir); { const cv = S.cur.cloud; post.clouds.cover = cv; post.clouds.dark = sp ? 0 : (1 - S.night) * .42 * (1 - THREE.MathUtils.smoothstep(cv, .7, .95)); post.clouds.t = U.uTime.value; post.clouds.field = S.clouds.noise; } post.sun.color.copy(m.color); post.sun.k = sp || G.mog?.on ? 0 : Math.max(0, 1 - S.cur.cloud * 1.05) * THREE.MathUtils.smoothstep(S.dir.y, -.03, .08) * (1 - S.red); } post.fx = G.mog?.on ? G.mog.fx : rg?.on ? rg.fx : null; if (sp) post.render(G.r, sp.scene, sp.cam, G.t); else if (past.scene) { past.frame(); post.render(G.r, past.scene, G.cam, G.t, w.far); } else if (!G.ui?.covered) { if (G.playing) { G.suz?.late(); G.ode.late(); G.mcc.late(); G.loop.late(); } setNear(G.cam, dt); hideSmall(G.cam); if (G.suz) (G.ode.shut ? G.ode : G.mcc.shut ? G.mcc : G.loop.closed ?? G.suz).draw(post, w.far); else post.render(G.r, G.scene, G.cam, G.t, w.far); showSmall(); } G.ui?.afterRender(); G.mog?.after(); perf.cpu = perf.cpu * .95 + (performance.now() - c0) * .05; perf.calls = post.calls; perf.tris = post.tris;
}

let shade!: FarShade;
async function boot() {
  const load = new Loading(root);
  // Character and model textures: full size only when sharp textures are on. Takes effect on the next load.
  capTextures(sharpTex(loadSettings()) ? 0 : 512);
  try {
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: loadSettings().quality === 'low', /* otherwise the scene target is multisampled */ powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95;
    { const gl = r.getContext(), e = gl.getExtension('WEBGL_provoking_vertex') as { provokingVertexWEBGL(m: number): void; FIRST_VERTEX_CONVENTION_WEBGL: number } | null; e?.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL); } // Windows browsers run WebGL on Direct3D, which takes flat values from the first corner. The default asks for the last one, and then every wall goes through an extra geometry shader: 15 ms a frame on integrated graphics.
    G.r = r; teach(); G.scene = new THREE.Scene(); onlyShown(G.scene); G.cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .08, 3200); G.set = loadSettings(); G.t = 0; G.playing = false; G.R = RAPIER; await RAPIER.init(); G.phys = new RAPIER.World({ x: 0, y: -9.81, z: 0 }); G.snd = new Sound(); G.input = new Input(cv, G.set.keys);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); r.setAnimationLoop(null); const l = new Loading(root); l.fail('The graphics driver reset. Reload the page to carry on .'); });
    const w = G.world = new World(G.scene, r, G.phys, RAPIER); await w.init(() => { }); shade = new FarShade(G.scene); bench.draw = () => { post.render(r, G.scene, G.cam, G.t, w.far); const gl = r.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }; await initChars(); quality(); resize(); addEventListener('resize', resize); addEventListener('uw-settings', () => { if (pictureChanged()) quality(); });
    w.onChunk = (c, near) => { G.veh?.addChunk(c.key, c.data, near); G.crowd?.addSeats(c.key, c.data); }; w.onDrop = k => { G.veh?.dropChunk(k); G.crowd?.dropSeats(k); };
    G.net = new Net(); G.voice = new Voice(); const ui = G.ui = new UI(); controls.init(ui); applySettings(); G.input.gate = () => G.playing && !G.ui.blocking && !G.ui.hidden && !G.chess?.on && document.hasFocus(); last = performance.now(); r.setAnimationLoop(t => { if (skipFrame(t)) return; adapt((t - last) * pace()); frame(t); }); await ui.wait(() => w.stats().chunks > 12, 9000); load.done();
    if (REGION.id === 'edmonds') edmonds.early(); /* the ferry is there behind the title screen */
    if (!await arriving(ui)) await (REGION.uw ? campusTitle : title)(ui); ashore(); /* PA-Vacation: a trip from another map skips the title screen (src/regions/travel.ts) */ G.snd.start(); applySettings(); await start();
  } catch (e) { console.error(e); load.fail(e instanceof Error && /webgl/i.test(e.message) ? isXbox ? 'This console’s browser has no WebGL 2, which the game needs. Xbox One consoles may not have it. Try an Xbox Series X or S, or a computer.' : 'This browser could not start WebGL 2. Try a current Chrome, Edge or Firefox with hardware acceleration on.' : `Could not start: ${e instanceof Error ? e.message : e}`); }
}
async function start() {
  loadMap(); const l = new Loading(root), w = G.world, s = G.s; try {
    l.set(.05, 'Loading'); G.crowd = new Crowd(); G.veh = new Vehicles(); await G.veh.init(); l.set(.2, 'Loading'); G.player = new Player(); await G.player.init(); l.set(.35, 'Loading'); if (REGION.uw) G.suz = new Suz(); /* PA-Vacation: the campus library stays on the campus */ G.ode = new Ode(); G.mcc = new MccartyHall(); G.loop = new Loop(); G.game = new Game(); G.econ = new Econ(); G.sec = REGION.uw ? new Security() : new Papd() /* src/regions/pa/police */; G.carry = new Carry(); G.jobs = new Jobs(); G.errands = new Errands(); G.secret = new Secret(); G.transit = new Transit(); G.trials = new Trials(); G.hood = new Neighbors(); G.thieves = new Thieves(); G.pets = new Pets(); G.gear = new Gear(); trails.init(); G.extras = new Extras(); G.ss = new SS(); G.mog = new Mog(); G.chess = new Chess(); G.pals = new Pals(); await G.chess.init(); await G.game.init(); G.others = new Others(); G.geese = new Geese(); await G.geese.init(); skids.init(); G.kart = new Kart(); G.kart.init(); G.pizza = new PizzaRun(); G.pizza.init(); G.kitchen = new Kitchen(); G.barber = new Barber(); G.barber.init(); G.foot = new Foot(); G.foot.init(); G.race = new Races(); G.royale = new UWRoyale(); G.titan = new Tumbling(); await G.titan.init(); G.mission = new SideMissions(); await G.mission.init(); G.undead = new Undead(); await G.undead.init(); G.rag = new Rags(); G.duel = new Duels(); G.net.caughtUp(); await G.crowd.init(p => l.set(.35 + p * .3, 'Loading')); if (G.net.on) { const c = campus(G.net.now()); s.day = c.day; s.hour = c.hour; } G.game.weather();
    for (const c of w.chunks.values()) { G.veh.addChunk(c.key, c.data, c.near); G.crowd.addSeats(c.key, c.data); } const y = Math.max(w.T.at(s.x, s.z), w.meta.lake) + .3; G.player.teleport(s.x, y, s.z, s.yaw); G.player.cy = s.yaw + Math.PI; w.sky.set(s.weather as 'clear'); w.sky.update(s.hour, 5, G.player.p, G.cam.position);
    G.others.sync(); await G.ui.wait(() => { w.update(G.player.p, G.cam, G.t, 4); return w.ready(s.x, s.z); }, 45000);
    { const [x, z] = spread(s.x, s.z); G.phys.step(); /* so that floors just loaded are found */ G.player.teleport(x, landing(x, z, x === s.x && s.y !== 50 /* a new game */ ? s.y : undefined), z, s.yaw); } G.phys.step(); G.game.begin(); await G.veh.initTraffic();
    // Shaders for everything already in the scene are built now, in parallel where the browser allows, instead of in the first frames of play.
    await Promise.all([G.pals.init(), G.ss.init(), G.sec.init(), G.errands.init(), G.secret.init()]); G.jobs.init(); G.transit.init(); G.trials.init(); G.thieves.init(); G.extras.init(); void G.pets.init().catch(e => console.warn('pets', e)); void G.hood.init().catch(e => console.warn('neighbors', e)); G.playing = true;
    // A few real frames behind the loading screen: shaders, shadow shaders and texture uploads happen here, not in the first second of play.
    // (renderer.compileAsync over the whole scene was tried and made it worse: it builds variants for things never drawn, and a later frame waits for all of them.)
    // The students who are not out yet stand 40 m under the player for those frames too, so their shaders are ready when they walk up.
    const wait = G.crowd.list.filter(n => !n.p.root.visible), was = wait.map(n => n.p.root.position.clone()); for (const n of wait) { n.p.root.position.set(G.player.p.x, G.player.p.y - 40, G.player.p.z); n.p.root.visible = true; }
    if (!REGION.uw) G.veh.smash.warm(); /* PA-Vacation: the dust of a first crash, too */
    for (let i = 0; i < 3; i++) { last = performance.now() - 1000 / 30; frame(performance.now()); await new Promise(ok => setTimeout(ok, 0)); } if (G.ss.hero && !G.ss.on) G.ss.hero.visible = false;
    wait.forEach((n, i) => { if (!n.on) { n.p.root.visible = false; n.p.root.position.copy(was[i]); } }); G.net.flush(readState()); G.ui.show(true); G.ui.netChanged(); if (G.net.on) G.ui.banner(`${WORDS.One} ${G.net.code}`, G.ui.soc.here()); G.input.enabled = true; l.done(); setTimeout(settled, 20000); /* PA-Vacation: the trip is over once play has held for a while */ if (ROY.want === 'practice') G.royale.begin('practice'); else if (!s.onboard) { s.onboard = 1; onboard(); } ROY.want = '';
  } catch (e) { console.error(e); l.fail(`Could not load ${REGION.name}: ${e instanceof Error ? e.message : e}`); }
}
function onboard() { const L = (a: 'use') => G.input.label(a), T = [`Click the world to look around. ${L('fwd' as 'use')} ${L('left' as 'use')} ${L('back' as 'use')} ${L('right' as 'use')} to walk, ${L('sprint' as 'use')} to run. ${L('jump' as 'use')} + ${L('flip' as 'use')} does a backflip, on wheels too.`, `Sprint and jump alongside a wall to run on it. ${L('jump' as 'use')} again kicks off it.`, `${L('use')} talks to students and sits down. ${L('ride' as 'use')} gets on anything with wheels.`, `${L('race' as 'use')} joins a scooter race. Hold ${L('sprint' as 'use')} and steer to drift.`, `${L('phone' as 'use')} opens your phone. ${L('map' as 'use')} opens the map.`, `${L('mic' as 'use')} turns on voice chat. Walk up to people to hear them. ${L('chat' as 'use')} writes to everyone.`, `${L('emote' as 'use')} waves, dances and worse. ${L('people' as 'use')} shows who is here and invites friends.`, `${L('hero' as 'use')} calls Siddarth. He flies. He lands. He does whatever you ask.`, `${L('pals' as 'use')} asks Husk and Bob for something when they are near. They are somewhere on campus.`]; void T; [].forEach((t: string, i) => setTimeout(() => G.ui.toast(t, 'note', 'How to'), 1500 + i * 7000)); }

// A tab in the background draws no frames. This keeps its player in the world for everyone else.
setInterval(() => { if (G.playing && performance.now() - last > 1500) G.net.flush(readState()); }, 1000);
addEventListener('beforeunload', () => { if (G.playing) void G.game.save(); }); document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden && G.playing) { G.net.flush(readState()); void G.game.save(); } });
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
  const tick = () => new Promise(q => { const c = new MessageChannel(); c.port1.onmessage = () => q(0); c.port2.postMessage(0); });
  Object.assign(window, { G, D: { post, get shade() { return shade; }, THREE, perf, U, frame, async pump(ms = 1000) { const e = performance.now() + ms; let n = 0; while (performance.now() < e) { frame(performance.now()); n++; await tick(); } return { n, ...perf, ...G.world.stats() }; }, /** Deterministic stepping at a fixed rate, for tests. */ async step(sec: number, hz = 30) { const n = Math.round(sec * hz); for (let i = 0; i < n; i++) { last = performance.now() - 1000 / hz; frame(performance.now()); if (i % 4 === 0) await tick(); } return n; } } });
}
offCampus(); // PA-Vacation: campus-only jobs, missions and props stay on the campus
startCounting();
void boot();
