// FRACTURE : Dead Air. Boucle de jeu, missions, commandes et affichage.
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'; import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'; import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'; import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'; import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'; import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'; import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import * as THREE from 'three';
import { makeSky, makeGround, buildWorld, bakeNav, boxes, ray, clear, pushOut, free, path, SUN, FOG, P, map, useMap } from './world.js';
import { FX } from './fx.js';
import { buildZone } from './zones.js';
import { Soldier, ViewModel, coverSpot, loadSoldiers } from './actors.js';
import { WEAPONS, byId, ATT, canAtt } from './weapons.js';
import { Vehicle } from './vehicles.js';
import { CH, picker } from './chars.js';
import { createNet } from './net.js';
import { engine, initAudio, sfx, speak, ambience, setMute, pauseAudio, audio } from './audio.js';
import { setKind, pickKind, cinema } from './plus.js';
import { createPvp, STAGE as ARENA } from './pvp.js';
import { createOps, STAGE as OPER } from './operations.js'; import OPDATA from './ops_data.js';

const $ = i => document.getElementById(i), R = Math.random, rr = (a, b) => a + R() * (b - a), clamp = THREE.MathUtils.clamp, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const step = async (p, t) => { $('bar').firstChild.style.width = p + '%'; if (t) $('lt').textContent = t; await new Promise(r => setTimeout(r, 20)); };
const touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches; if (touch) document.body.classList.add('tch');

// ---------- moteur ----------
const cv = $('c'); let ren; try { ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { throw new Error('ce navigateur ne donne pas accès à WebGL.'); }
ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.12; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.autoClear = false; ren.info.autoReset = true;
const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(FOG, .0098); const cam = new THREE.PerspectiveCamera(72, 1, .08, 700); cam.rotation.order = 'YXZ';
await step(18, 'Le ciel après la pluie…'); const sky = makeSky(ren, scene); scene.environment = sky.env;
const sun = new THREE.DirectionalLight(0xffd6a8, 4.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 150 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x9fb0c4, 0x6b5c4e, 1.9));
await step(40, 'Les façades, les bus, le pont…'); const adria = new THREE.Group(); scene.add(adria); const W = await buildWorld(adria); const adBoxes = boxes.slice(); const ground = makeGround(ren, scene, W.T.cob); const fx = new FX(scene);
await step(75, "L'escouade s'équipe…"); await loadSoldiers(); const vm = new ViewModel(sky.env); bakeNav();

let pr = Math.min(devicePixelRatio || 1, touch ? 1.1 : 1.5), prMax = pr;
function resize() { const w = innerWidth, h = innerHeight; ren.setPixelRatio(pr); ren.setSize(w, h, false); cam.aspect = vm.cam.aspect = w / h; cam.updateProjectionMatrix(); vm.cam.fov = w < h ? 75 : 55; vm.cam.updateProjectionMatrix(); ground.size(w * pr * QS[Q].refl, h * pr * QS[Q].refl); if (post) { post.setPixelRatio(pr); post.setSize(w, h); } }
// ---------- qualité graphique : basse, moyenne, élevée ----------
const QS = [{ pr: .75, sh: 1024, fx: .6, refl: .25 }, { pr: touch ? 1 : 1.25, sh: 2048, fx: .85, refl: .5 }, { pr: 1.5, sh: 2048, fx: 1, refl: .5 }];
let Q = touch ? 0 : 1; try { const v = +localStorage.getItem('orion-q'); if (localStorage.getItem('orion-q') !== null && v >= 0 && v <= 2) Q = v; } catch (e) {}
let post = null;
const GRADE = { uniforms: { tDiffuse: { value: null }, vig: { value: .32 }, sat: { value: 1.08 }, con: { value: 1.07 }, tint: { value: new THREE.Vector3(1.02, 1, .965) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float vig, sat, con; uniform vec3 tint; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb; float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat); x = (x - .5) * con + .5; x *= tint; x *= 1. - vig * smoothstep(.35, .85, distance(vUv, vec2(.5))); gl_FragColor = vec4(clamp(x, 0., 1.), c.a); }' };
function buildPost() {
  if (post) { post.passes.forEach(p => p.dispose?.()); post.dispose(); post = null; } if (Q === 0) return;
  const w = innerWidth, h = innerHeight; post = new EffectComposer(ren); post.setPixelRatio(pr); post.setSize(w, h); post.addPass(new RenderPass(scene, cam));
  if (Q === 2) { const ao = new GTAOPass(scene, cam, w, h); ao.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1.2, scale: 1, samples: 12 }); ao.blendIntensity = .85; post.addPass(ao); post.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), .32, .45, .9)); }
  post.addPass(new OutputPass()); post.addPass(new ShaderPass(GRADE)); post.addPass(new SMAAPass(w * pr, h * pr));
}
function setQuality(q) { Q = q; try { localStorage.setItem('orion-q', q); } catch (e) {} prMax = Math.min(devicePixelRatio || 1, QS[q].pr); pr = Math.min(pr, prMax) || prMax; pr = prMax; fx.q = QS[q].fx; sun.shadow.mapSize.set(QS[q].sh, QS[q].sh); sun.shadow.map?.dispose(); sun.shadow.map = null; buildPost(); resize(); document.querySelectorAll('[data-q]').forEach(b => b.classList.toggle('on', +b.dataset.q === q)); }
addEventListener('resize', resize); resize();

// ---------- cartes ----------
const S1 = SUN.clone(); const skyOf = (v, o) => { SUN.copy(v); return makeSky(ren, null, o); };
const Sc = new THREE.Vector3(-.55, .32, .78).normalize(), Sd = new THREE.Vector3(.4, .16, .9).normalize(), St = new THREE.Vector3(-.3, .5, -.8).normalize(), Ss = new THREE.Vector3(.75, .5, .4).normalize();
const skyC = skyOf(Sc, { hor: [.82, .68, .54], zen: [.34, .42, .56], sunc: [1, .82, .62], cld: [.78, .68, .58], planet: [-.1, .3, -.95, .34], pc1: [.92, .78, .62], pc2: [.7, .52, .4], moons: 1, stars: .1 });
const skyD = skyOf(Sd, { hor: [.86, .52, .3], zen: [.25, .16, .2], sunc: [1, .62, .32], cld: [.6, .4, .3], planet: [-.5, .3, -.81, .2], pc1: [.7, .7, .85], pc2: [.4, .45, .65], moons: 1 });
const skyT = skyOf(St, { hor: [.9, .66, .42], zen: [.36, .4, .5], sunc: [1, .8, .55], cld: [.86, .66, .48], planet: [.6, .35, .72, .26], pc1: [.95, .8, .6], pc2: [.7, .5, .36], moons: 1, stars: .05 });
const skyS = skyOf(Ss, { hor: [.04, .05, .08], zen: [.0, .0, .02], sunc: [1, .9, .8], cld: [0, 0, 0], planet: [.92, .2, .3, .45], pc1: [.85, .66, .5], pc2: [.55, .36, .3], stars: 1.4, moons: 1 });
SUN.copy(S1);
const V4 = (a, b, c, d) => new THREE.Vector4(a, b, c, d), FAR = V4(1e4, 1e4, 1e4, 1e4), NOW = V4(1e4, 1e4, 0, 0);
const MAPS = {
  adria: { id: 'adria', group: adria, boxes: adBoxes, nav: [-82, -76, 98, 146], lim: [-79.5, 13.9, -74, 67], sun: S1, tex: sky.tex, env: sky.env, car: [...P.car], town: 0, view: [-84, -80, 110, 156], wt: [V4(207, 0, 192.55, 400)], sources: [] },
  colonie: { id: 'colonie', dry: 1, city: 'colonie', nav: [-56, -64, 112, 216], lim: [-53, 53, -60, 148], sun: Sc, tex: skyC.tex, env: skyC.env, car: [-2, 24], town: 1, north: 0, view: [-60, -68, 120, 224], lvl: () => 0,
    rs: [[0, 160, 0, -30, 0], [-60, 32, 60, 32, -1], [-60, 84, 60, 84, -1]], cwz: V4(1e4, 1e4, 1e4, 1e4), gzr: [], wt: [], pv0: [.30, .31, .33], pv1: [.42, .43, .45], mark: [-12, -50, 24, 24],
    sources: [{ x: -2, z: 24, fire: 1, rate: 6 }, { x: 0, z: 70, bank: 1, rate: 2, dark: 1 }, { x: -26, z: -42, bank: 1, rate: 1.6 }, { x: 20, z: 110, bank: 1, rate: 1.8 }, { x: -70, z: 40, far: 1, rate: 1 }] },
  desert: { id: 'desert', dry: 1, city: 'desert', nav: [-120, -148, 240, 298], lim: [-116, 116, -143, 146], sun: Sd, tex: skyD.tex, env: skyD.env, car: [-6, 80], town: 1, north: 0, view: [-126, -154, 252, 310], lvl: () => 0,
    rs: [[0, 150, 0, -100, 0]], cwz: V4(1e4, 1e4, 1e4, 1e4), gzr: [], wt: [], pv0: [.56, .38, .27], pv1: [.66, .47, .34], mark: [-20, -100, 40, 30],
    sources: [{ x: -6, z: 80, fire: 1, rate: 6 }, { x: -40, z: -110, bank: 1, rate: 2.4, dark: 1 }, { x: 40, z: -115, bank: 1, rate: 2.4, dark: 1 }, { x: 60, z: 20, far: 1, rate: 1 }] },
  temple: { id: 'temple', dry: 1, city: 'temple', nav: [-52, -76, 104, 200], lim: [-48, 48, -72, 120], sun: St, tex: skyT.tex, env: skyT.env, car: [6, 50], town: 1, north: 0, view: [-56, -80, 112, 208], lvl: () => 0,
    rs: [[0, 130, 0, -14, 0]], cwz: V4(1e4, 1e4, 1e4, 1e4), gzr: [], wt: [], pv0: [.30, .25, .24], pv1: [.40, .33, .31], mark: [-30, -70, 60, 56],
    sources: [{ x: 6, z: 50, fire: 1, rate: 5 }, { x: 0, z: 0, bank: 1, rate: 2, dark: 1 }, { x: -20, z: 80, bank: 1, rate: 1.6 }, { x: 40, z: -20, far: 1, rate: 1 }] },
  station: { id: 'station', dry: .35, city: 'station', nav: [-46, -76, 92, 172], lim: [-42, 42, -72, 92], sun: Ss, tex: skyS.tex, env: skyS.env, car: [-14, 34], town: 1, north: 0, view: [-50, -80, 100, 180], lvl: () => 0,
    rs: [], cwz: V4(1e4, 1e4, 1e4, 1e4), gzr: [], wt: [], pv0: [.24, .26, .28], pv1: [.32, .34, .37], mark: [-30, -72, 60, 38],
    sources: [{ x: -14, z: 34, fire: 1, rate: 4 }, { x: 0, z: -50, bank: 1, rate: 1.4, dark: 1 }] },
};
function mapBase(m) { // fond de la mini-carte
  const [X, Z, w, h] = m.view, B = 4, k = m.base = document.createElement('canvas'); k.width = w * B; k.height = h * B; const c = k.getContext('2d'); c.scale(B, B); c.translate(-X, -Z); c.fillStyle = m.town ? '#6e655a' : '#5c544b'; c.fillRect(X, Z, w, h);
  for (const w of m.wt || []) { c.fillStyle = '#24404a'; c.fillRect(w.x - w.z, w.y - w.w, w.z * 2, w.w * 2); } if (m.town) { c.strokeStyle = '#4a443e'; for (const [a, b, d, e, x] of m.rs) { c.lineWidth = 6.7 + x * 2; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } c.fillStyle = '#4c5a35'; for (const g of m.gzr) c.fillRect(g.x - g.z, g.y - g.w, g.z * 2, g.w * 2); }
  for (const b of m.boxes) { if (b === W.shBox || b.y0 > 3 || b.x1 - b.x0 > 90 || b.z1 - b.z0 > 200) continue; c.fillStyle = b.y1 < .5 ? '#6e655a' : b.y1 > 4.5 ? '#1d1916' : '#2d2722'; c.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0); }
  if (!m.town) { c.fillStyle = '#8a7f73aa'; c.fillRect(-12.5, -66.7, 24, 11); c.fillStyle = '#a5251c'; for (const [x, z, a, e] of [[-9.3, 47, 2.5, 11.6], [-9, 31, 2.5, 11.6], [-9.2, 8.5, 2.5, 11.6], [2.5, 65, 11.6, 2.5], [-6.6, -15, 2.5, 11.6], [-37, -28.4, 11.6, 2.5], [-60, -23, 11.6, 2.5], [-61, -50.5, 11.6, 2.5]]) c.fillRect(x - a / 2, z - e / 2, a, e); } else { c.fillStyle = '#d8c48f'; c.fillRect(...m.mark); }
  c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(m.car[0], m.car[1], 1.8, 0, 7); c.fill();
}
mapBase(MAPS.adria);
// les villes se construisent à l'arrivée et se libèrent au départ, pour ménager la mémoire
function ensure(m) { if (m.group) return; const t = buildZone(scene, W.kit, m.city); Object.assign(m, { group: t.group, boxes: t.boxes, pts: t.pts, clock: t.clock }); if (t.pts.ride) m.rides = t.pts.ride.map(([x, z, , k]) => [x, z, k]); mapBase(m); }
const BASE = new Set(Object.values(W.kit.MAT));
function drop(m) { if (!m.city || !m.group) return; const seen = new Set(); m.group.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const mt of [].concat(o.material)) if (!BASE.has(mt) && !seen.has(mt)) { seen.add(mt); mt.map?.dispose?.(); mt.dispose(); } } }); scene.remove(m.group); m.group = null; }
const PT = id => MAPS[id].pts || {};
let MP = null;
function setMap(id) { const m = MAPS[id]; if (MP === m) return; MP = m; ensure(m); for (const q of Object.values(MAPS)) if (q !== m) { if (q.city) drop(q); else q.group.visible = false; } m.group.visible = true; useMap(m); SUN.copy(m.sun); sky.dome.material.uniforms.t.value = m.tex; scene.environment = m.env; ground.U.town.value = m.town; ground.U.dry.value = m.dry || 0; fx.setMap(m); m.clock?.();
  const U = ground.U; U.rs.value.forEach((v, i) => { const q = m.rs?.[i]; q ? v.set(q[0], q[1], q[2], q[3]) : v.copy(FAR); U.rw.value[i] = q ? q[4] : 0; }); U.gzr.value.forEach((v, i) => v.copy(m.gzr?.[i] || NOW)); U.wt.value.forEach((v, i) => v.copy(m.wt?.[i] || NOW)); U.cwz.value.copy(m.cwz || FAR); U.pv0.value.set(...(m.pv0 || [.34, .27, .185])); U.pv1.value.set(...(m.pv1 || [.46, .385, .28])); }

// ---------- état ----------
const WAVES = [ // stage, condition, points d'apparition
  // Nouvelle-Kepler
  { s: 1, on: p => p.z < 126, at: [[-2, 96], [3, 92], [-4, 100]], l: ['Kade', 'Contacts khar dans la rue principale !'] },
  { s: 1, on: p => p.z < 100, at: [[-30, 78], [30, 82], [0, 60]], l: ['Sol', 'Ils visent les pylônes. On les active vite.'] },
  { s: 1, on: () => G.ch >= 1, at: [[-30, 50], [30, 50], [0, 38], [4, 40]], l: ['Juno', 'Le bouclier se recharge, encore deux pylônes !'] },
  { s: 1, on: () => G.ch >= 2, at: [[-30, 14], [-14, 30], [10, 18]], l: ['Kade', 'Dernier pylône, au sud-ouest de la place !'] },
  { s: 2, on: () => 1, at: [[30, 40], [28, 44], [-6, 50]], l: ['Sol', 'Des colons sont enfermés dans les modules. On les sort de là.'] },
  { s: 2, on: () => G.hs >= 2, at: [[-30, 30], [-34, 20], [0, 10]], l: ['Juno', 'Plus que deux colons, côté ouest.'] },
  { s: 4, on: () => G.hold2 < 66, at: [[-30, -20], [30, -22], [0, -54]], l: ['Kade', 'Les navettes arrivent dans une minute. Ils nous chargent !'] },
  { s: 4, on: () => G.hold2 < 44, at: [[-40, -30], [40, -30], [-20, -50], [20, -50]], l: ['Sol', 'Des deux flancs !'] },
  { s: 4, on: () => G.hold2 < 22, at: [[0, 10], [-12, 4], [12, 4], [0, -56]], l: ['Juno', 'Dernière vague, tenez !'] },
  { s: 3, on: () => 1, at: [[-30, 70], [30, 64], [0, 50]], l: ['Sol', 'Ils fouillent les modules. Plus vite qu’eux !'] },
  { s: 3, on: () => G.ic >= 2, at: [[-34, 20], [34, 30], [0, 16], [6, 12]], l: ['Kade', 'Deux caissons de récupérés, ils renforcent !'] },
  // désert de cristaux
  { s: 6, on: p => p.z < 120, at: [[-20, 80], [20, 76], [0, 70]], l: ['Kade', 'Patrouille khar. Prends un véhicule, le relais est à plus de deux cents mètres.'] },
  { s: 6, on: p => p.z < 40, at: [[-30, 0], [30, -10], [0, -14]], l: ['Sol', 'Ils sortent de derrière les cristaux !'] },
  { s: 6, on: p => p.z < -40, at: [[-20, -90], [20, -92], [0, -100]], l: ['Juno', 'Le relais est tenu. Nettoyez la zone.'] },
  { s: 8, on: () => 1, at: [[-30, -96], [30, -100], [0, -120]], l: ['Kade', 'Deux foreuses, et leur marcheur. Il faut des tirs lourds.'] },
  { s: 8, on: () => G.rl >= 1, at: [[-50, -100], [50, -104], [0, -130]], l: ['Sol', 'Une foreuse à terre ! Encore une.'] },
  { s: 8, on: () => boss && boss.hp < 600, at: [[-20, -130], [20, -130], [0, -90]], l: ['Juno', 'Le marcheur flanche !'] },
  { s: 7, on: () => 1, at: [[-50, -20], [-66, -40], [-40, -46]], l: ['Kade', 'Des guerriers sortent des terriers !'] },
  { s: 7, on: () => G.hs >= 2, at: [[58, -40], [70, -70], [50, -52]], l: ['Juno', 'L’épave est à l’est, il en reste deux.'] },
  // temple khar
  { s: 10, on: p => p.z < 104, at: [[-4, 80], [4, 76], [-30, 66]], l: ['Sol', 'Le temple. Restez entre les colonnes.'] },
  { s: 10, on: p => p.z < 64, at: [[-14, 30], [14, 30], [0, 16]], l: ['Kade', 'Gardiens devant les statues !'] },
  { s: 10, on: p => p.z < 24, at: [[-20, -6], [20, -8], [0, -12]], l: ['Juno', 'L’entrée du sanctuaire est droit devant.'] },
  { s: 11, on: () => 1, at: [[-24, -40], [24, -40], [0, -30]], l: ['Juno', 'Trois cristaux alimentent le temple. Coupez-les avant qu’il ne s’embrase.'] },
  { s: 11, on: () => G.ch >= 1, at: [[-26, -64], [26, -64], [0, -22]], l: ['Kade', 'Ils reviennent par l’entrée !'] },
  { s: 11, on: () => G.timer < 60, at: [[-10, -24], [10, -24], [-26, -50], [26, -50]], l: ['Sol', 'Une minute, Orion !'] },
  { s: 12, on: () => 1, at: [[-24, -40], [24, -40], [0, -16], [-6, -12]], l: ['Sol', 'Ils entrent par l’avenue !'] },
  { s: 12, on: () => G.hold2 < 55, at: [[-26, -64], [26, -64], [-20, -20], [20, -20]], l: ['Kade', 'Ils passent par les côtés du sanctuaire !'] },
  { s: 12, on: () => G.hold2 < 25, at: [[0, -16], [-12, -18], [12, -18], [0, 4]], l: ['Juno', 'La navette se pose, tenez encore !'] },
  // station Égide
  { s: 14, on: () => 1, at: [[-6, 60], [6, 56], [-30, 40]], l: ['Kade', 'Contacts dans le hangar. Les terminaux sont le long des vaisseaux.'] },
  { s: 14, on: () => G.ic >= 1, at: [[20, 16], [-20, 0], [0, 4]], l: ['Juno', 'Un code copié, encore deux.'] },
  { s: 15, on: p => p.z < 82, at: [[-6, 60], [6, 56], [-30, 40]], l: ['Kade', 'Hangar B. Ils ont pris la station.'] },
  { s: 15, on: p => p.z < 46, at: [[20, 16], [-20, 0], [0, 4]], l: ['Juno', 'Derrière les vaisseaux, attention !'] },
  { s: 15, on: p => p.z < 10, at: [[-30, -20], [30, -20], [0, -24]], l: ['Sol', 'Le pont de commandement est derrière la cloison.'] },
  { s: 16, on: () => 1, at: [[-26, -50], [26, -50], [0, -44]], l: ['Kade', 'Le Prélat. Et deux cœurs de balise qui appellent leur flotte.'] },
  { s: 16, on: () => G.rl >= 1, at: [[-30, -40], [30, -40], [0, -28]], l: ['Juno', 'Un cœur hors ligne !'] },
  { s: 16, on: () => varga && varga.hp < 500, at: [[-20, -64], [20, -64], [0, -40]], l: ['Sol', 'Le Prélat est blessé, il appelle sa garde !'] },
  // contre-offensive
  { s: 18, on: () => 1, at: [[-30, 110], [30, 112], [0, 96]], l: ['Sol', 'Ils descendent la piste vers le portail !'] },
  { s: 18, on: () => G.hold2 < 65, at: [[-44, 140], [44, 140], [-20, 100], [20, 100]], l: ['Kade', 'Par les flancs du portail !'] },
  { s: 18, on: () => G.hold2 < 35, at: [[0, 90], [-30, 126], [30, 126], [0, 104]], l: ['Juno', 'Dernière vague, tenez l’estrade !'] },
  { s: 19, on: () => 1, at: [[-30, 60], [30, 60], [0, 20]], l: ['Sol', 'De l’infanterie avec le marcheur.'] },
  { s: 19, on: () => boss && boss.hp < boss.t.hp * .5, at: [[-30, 90], [30, 80], [0, 10]] },
  { s: 21, on: () => 1, at: [[-50, -20], [60, -50], [-30, 60]], l: ['Kade', 'Des guerriers sortent des terriers !'] },
  { s: 21, on: () => G.ic >= 2, at: [[60, 30], [-70, 90], [70, -70], [-20, -40]], l: ['Juno', 'Deux sondes de récupérées, ils s’affolent.'] },
  { s: 23, on: () => 1, at: [[-24, -40], [24, -40], [0, -30]], l: ['Juno', 'Ils protègent les glyphes !'] },
  { s: 23, on: () => G.ch >= 1, at: [[-26, -64], [26, -64], [0, -22], [-10, -20]], l: ['Kade', 'Ils reviennent par l’avenue !'] },
  { s: 25, on: () => 1, at: [[-6, 60], [6, 56], [-30, 30]], l: ['Sol', 'Contacts près de l’abri.'] },
  { s: 25, on: () => G.hs >= 2, at: [[-26, -50], [26, -50], [0, -40]], l: ['Kade', 'Les deux autres sont sur le pont.'] },
  { s: 26, on: () => 1, at: [[-26, -40], [26, -40], [0, -20]], l: ['Juno', 'Ils montent vers le pont !'] },
  { s: 26, on: () => G.hold2 < 60, at: [[-30, -60], [30, -60], [-20, -24], [20, -24]], l: ['Sol', 'Par les côtés !'] },
  { s: 26, on: () => G.hold2 < 30, at: [[0, -20], [-12, -30], [12, -30], [0, 0]], l: ['Kade', 'Encore un peu !'] },
];
// la campagne : chaque mission a un type (activer, libérer, tenir, rejoindre, détruire)
const CAMP = {
  98: { z: 'colonie', k: 'arena', t: ['Arène en ligne', 'Chacun pour soi', ''] },
  1: { z: 'colonie', k: 'nodes', n: 'pylône', act: 'Activer le pylône', t: ['Mission 1, Nouvelle-Kepler', 'Rétablir le bouclier', 'Activez les trois pylônes du bouclier, dans la colonie.'] },
  2: { z: 'colonie', k: 'jail', t: ['Mission 2, Nouvelle-Kepler', 'Les cellules', 'Les Khar ont enfermé quatre colons dans le module des cellules. Le geôlier khar porte le badge : abattez-le, ouvrez la porte, sortez-les.'] },
  3: { z: 'colonie', k: 'collect', n: 'caisson', act: 'Récupérer les données', t: ['Mission 3, Nouvelle-Kepler', 'Sauver les données', 'Quatre caissons de données sont restés dans les modules. Récupérez-les avant que les Khar ne les détruisent.'] },
  4: { z: 'colonie', k: 'hold', hold: 75, t: ['Mission 4, Nouvelle-Kepler', 'Tenir la zone d’atterrissage', 'Protégez l’aire d’atterrissage jusqu’à l’arrivée des navettes.'] },
  5: { done: 1, t: ['Terminé', 'Nouvelle-Kepler évacuée', ''] },
  6: { z: 'desert', k: 'tower', label: 'Relais K-7', t: ['Mission 5, désert de cristaux', 'Abattre le relais K-7', 'Les Khar ont pris le relais et brouillent nos liaisons. Traversez le désert, posez une charge à son pied et éloignez-vous.'] },
  7: { z: 'desert', k: 'free', who: 'Survivant', t: ['Mission 6, désert de cristaux', 'La patrouille perdue', 'Une patrouille s’est écrasée près des ruches. Retrouvez les survivants.'] },
  8: { z: 'desert', k: 'destroy', boss: 'walker', t: ['Mission 7, désert de cristaux', 'Détruire les foreuses', 'Abattez les deux foreuses khar et leur marcheur de garde.'] },
  9: { done: 1, t: ['Terminé', 'Les foreuses sont tombées', ''] },
  10: { z: 'temple', k: 'reach', label: 'Sanctuaire', t: ['Mission 8, temple khar', 'Atteindre le sanctuaire', 'Remontez l’avenue des colonnes jusqu’au sanctuaire.'] },
  11: { z: 'temple', k: 'nodes', n: 'cristal', act: 'Couper le cristal', timer: 150, t: ['Mission 9, temple khar', 'Couper le cœur du temple', 'Coupez les trois cristaux d’énergie avant l’embrasement.'] },
  12: { z: 'temple', k: 'hold', hold: 80, label: 'Portail du sanctuaire', t: ['Mission 10, temple khar', 'Tenir le sanctuaire', 'Le cœur est coupé. Tenez le sanctuaire jusqu’à l’arrivée de la navette.'] },
  13: { done: 1, t: ['Terminé', 'Le temple s’éteint', ''] },
  14: { z: 'station', k: 'collect', n: 'code', act: 'Copier les codes d’accès', t: ['Mission 11, station Égide', 'Les codes d’accès', 'Copiez les codes d’accès sur les trois terminaux du hangar pour ouvrir le pont.'] },
  15: { z: 'station', k: 'reach', label: 'Pont de commandement', t: ['Mission 12, station Égide', 'Reprendre le hangar', 'Traversez le hangar B jusqu’au pont de commandement.'] },
  16: { z: 'station', k: 'destroy', boss: 'prelat', t: ['Mission 13, station Égide', 'Vaincre le Prélat', 'Détruisez les deux cœurs de balise et abattez le Prélat.'] },
  17: { done: 1, t: ['Terminé', 'Le Prélat est tombé', ''] },
  18: { z: 'colonie', k: 'hold', hold: 90, at: [0, 134], label: 'Portail', t: ['Mission 14, Nouvelle-Kepler', 'Défendre le portail', 'Les Khar veulent reprendre le portail de pierre. Tenez l’estrade une minute et demie.'] },
  19: { z: 'colonie', k: 'boss', t: ['Mission 15, Nouvelle-Kepler', 'Abattre le marcheur', 'Un marcheur khar remonte la piste principale. Abattez-le avant qu’il n’atteigne l’aire.'] },
  20: { done: 1, t: ['Terminé', 'Nouvelle-Kepler reprise', ''] },
  21: { z: 'desert', k: 'collect', n: 'sonde', act: 'Récupérer la sonde', t: ['Mission 16, désert de cristaux', 'Les sondes perdues', 'Quatre sondes de reconnaissance sont tombées près des ruches. Récupérez leurs données.'] },
  22: { done: 1, t: ['Terminé', 'Les sondes sont à bord', ''] },
  23: { z: 'temple', k: 'nodes', n: 'glyphe', act: 'Activer le glyphe', timer: 120, t: ['Mission 17, temple khar', 'Rallumer le sanctuaire', 'Les sondes montrent trois glyphes qui verrouillent le sanctuaire. Activez-les en deux minutes.'] },
  24: { done: 1, t: ['Terminé', 'Le sanctuaire est verrouillé', ''] },
  25: { z: 'station', k: 'free', who: 'Ingénieur', t: ['Mission 18, station Égide', 'Les ingénieurs captifs', 'Quatre ingénieurs sont retenus dans le hangar et sur le pont. Libérez-les.'] },
  26: { z: 'station', k: 'hold', hold: 90, at: [0, -50], label: 'Pont de commandement', t: ['Mission 19, station Égide', 'Tenir le pont', 'Les ingénieurs rallument les canons de la station. Tenez le pont de commandement.'] },
  27: { done: 1, t: ['Terminé', 'Égide rallumée', ''] },
  28: { z: 'colonie', k: 'rush', time: 240, t: ['Mission 20, Nouvelle-Kepler', 'L’assaut final', 'Toute la flotte khar se pose sur la colonie. Tenez le portail, la place et l’aire d’atterrissage pendant quatre minutes. Si les trois tombent, c’est fini.'] },
  29: { done: 1, t: ['Terminé', 'La ligne de front tient', ''] },
  99: { z: 'colonie', k: 'survive', t: ['Survie', 'Tenir le plus longtemps possible', 'Des vagues sans fin, de plus en plus dures. Munitions et soins entre deux vagues.'] },
};
let survMap = 'colonie';
const DIFFS = [{ n: 'Recrue', dmg: .6, hp: .8 }, { n: 'Soldat', dmg: 1, hp: 1 }, { n: 'Vétéran', dmg: 1.45, hp: 1.25 }]; let diff = 1; try { diff = +(localStorage.getItem('orion-diff') ?? 1); } catch (e) { } const DF = () => DIFFS[diff] || DIFFS[1];
const CH0 = { colonie: 1, desert: 6, temple: 10, station: 14 };
function survRec() { const k = 'orion-surv-' + survMap; let b = 0; try { b = +localStorage.getItem(k) || 0; if (G.wv > b) localStorage.setItem(k, G.wv); } catch (e) { } return G.wv > b ? 'Nouveau record pour cette zone.' : `Record ici : vague ${b}.`; }
const MIS = Object.fromEntries(Object.entries(CAMP).map(([k, v]) => [k, v.t]));
const DONE = new Set([5, 9, 13, 17, 20, 22, 24, 27, 29]), NEXT = { 5: 6, 9: 10, 13: 14, 17: 18, 20: 21, 22: 23, 24: 25, 27: 28 }, CITY = s => s === OPER ? OPS.map() : s === 99 ? survMap : CAMP[s].z || CAMP[s - 1].z;
const FLY = { 6: ['Désert de cristaux', "Les colons sont à bord. La navette survole le désert vers le relais K-7, coupé depuis l'invasion."], 10: ['Temple khar', 'Les foreuses alimentaient un temple enfoui sous les cristaux. Son cœur appelle la flotte khar.'], 14: ['Station orbitale Égide', "Le temple est éteint. Il reste la station Égide, en orbite, où le Prélat khar a pris le commandement."] , 18: ['Nouvelle-Kepler', 'Le Prélat est tombé, mais sa flotte n’a pas fui : elle redescend sur la colonie. Retour au portail.'], 21: ['Désert de cristaux', 'Le marcheur est à terre. Nos sondes ont vu quelque chose sous les ruches : il faut leurs données.'], 23: ['Temple khar', 'Les sondes montrent trois glyphes : s’ils sont rallumés, le temple ne pourra plus appeler la flotte.'], 25: ['Station Égide', 'Le temple est verrouillé. La station a encore ses canons, mais les Khar retiennent ses ingénieurs.'], 28: ['Nouvelle-Kepler', 'Les canons d’Égide tirent. La flotte khar jette tout ce qui lui reste sur la colonie : c’est l’assaut final.']};
const START = { 98: [0, 40, 0], 18: [0, 126, 0], 19: [0, 100, 0], 21: [0, 136, 0], 23: [0, -24, 0], 25: [0, 86, 0], 26: [0, -30, 0], 28: [0, 40, 0], 99: [0, 0, 0], 1: [0, 140, 0], 2: [0, 40, 0], 3: [0, 30, 0], 7: [0, -70, 0], 12: [0, -24, 0], 14: [0, 86, 0], 4: [0, -20, 0], 6: [0, 136, 0], 8: [0, -70, 0], 10: [0, 116, 0], 11: [0, -24, 0], 15: [0, 86, 0], 16: [0, -28, 0] }; let first = 1;
const save = stage => ({ stage, score: G.score, kills: G.kills, shots: G.shots, hits: G.hits, t: G.t });
const NAMES = ['Kade', 'Juno', 'Sol'];
let OPS = null; let PVP = null; const shootable = () => PVP?.on ? [...foes, ...PVP.targets()] : foes;
let G, mode = 'menu', time = 0, foes = [], allies = [], cpSave = null, best = 0; try { best = +localStorage.getItem('orion-best') || 0; } catch (e) { }
const inp = { k: {}, fire: false, aim: false, mx: 0, my: 0, jx: 0, jz: 0, use: false };

// munitions propres à chaque arme ; k = part de la réserve
// accessoires : chaque arme garde les siens ; wst donne ses réglages une fois équipée
const loadAtt = {}, atts = id => loadAtt[id] ||= new Set();
function wst(id) { const w = byId[id], a = atts(id); if (!a.size) return w; const o = { ...w }; if (a.has('ext')) o.mag = Math.round(w.mag * 1.5); if (a.has('grip')) o.rc = w.rc * .67; if (a.has('las')) o.sp = [w.sp[0] * .6, w.sp[1]]; if (a.has('sil')) { o.dmg = w.dmg * .9; o.snd = [w.snd[0] * .4, w.snd[1] * .55, w.snd[2], w.snd[3] * .25, 0]; o.sil = 1; } return o; }
const full = k => Object.fromEntries(WEAPONS.map(w => [w.id, { m: wst(w.id).mag, r: Math.round(w.res * k) }]));
let loadout = { slots: ['fa', 'pp'], s: 0 };
function equip(id, quiet) { if (G.w === id && !quiet) return; G.w = id; G.rel = 0; G.cd = .35; G.trig = inp.fire; vm.set(id); if (!quiet) sfx.swap(); hud(); }
function swap(i) { if (G.car) return; const n = i ?? 1 - loadout.s; if (n === loadout.s) return; loadout.s = n; equip(loadout.slots[n]); }
function reset(stage) {
  foes.forEach(f => f.remove()); allies.forEach(f => f.remove()); foes = []; allies = []; fx.tl = []; G?.proj.forEach(q => scene.remove(q.o)); const played = stage > 1 && cpSave && G ? G.t : 0; G?.car && engine(0, 0); OPS?.reset(); setMap(CITY(stage)); clearProps(); if (PVP?.on && stage !== ARENA) PVP.stop(); if (stage !== ARENA) spawnRides();
  const s = stage > 1 && (cpSave || { score: 0, kills: 0, shots: 0, hits: 0, t: 0 }), at = START[stage];
  G = { stage, hold: 60, hold2: 75, score: s ? s.score : 0, kills: s ? s.kills : 0, shots: s ? s.shots : 0, hits: s ? s.hits : 0, t: s ? Math.max(s.t, played) : 0, wave: WAVES.map(w => w.s < stage), jam: s ? 0 : 160, hp: 100, last: -9, am: full(s ? 1 : .67), w: loadout.slots[loadout.s], get mag() { return this.am[this.w].m; }, set mag(v) { this.am[this.w].m = v; }, get res() { return this.am[this.w].r; }, set res(v) { this.am[this.w].r = v; }, proj: [], trig: false, rel: 0, gren: 4, semi: {}, spin: 0, bl: 0, car: null, cyaw: 0, cpit: -.18, ch: 0, hs: 0, timer: 150, crate: {}, cd: 0, dryT: 0, p: { x: at[0], y: 0, z: at[1] }, vy: 0, vx: 0, vz: 0, yaw: at[2], pit: 0, cr: 0, air: false, bob: 0, rx: 0, ry: 0, spread: 0, use: 0, drops: [], late: [], keyAt: 0 };
  if (stage !== ARENA) NAMES.forEach((n, i) => { const a = new Soldier(scene, 'ally', at[0] + [-2.6, 2.6, -.8][i], at[1] + [2.4, 1.6, 3.6][i], n); a.i = i; a.yaw = a.face = G.yaw + Math.PI; allies.push(a); });
  W.led.material.color.set(s ? 0x201010 : 0xff2010); W.halo.visible = false; W.key.visible = true; W.sh.position.y = 2.5; W.shBox.y1 = 5; doorSet(0); G.jailOn = 0; if (G.towerO) { scene.remove(G.towerO); G.towerO = null; } begin(stage); G.gren = 4 + CH().gb + (OPS?.grenades() || 0); for (const k in marks) marks[k].style.display = 'none'; bars.forEach((e, i) => e.hidden = stage === ARENA && i > 0); spawnMeds(); if (stage !== ARENA) spawnCivs(); bakeNav(); if (stage === ARENA) PVP.begin(); if (stage === OPER) { OPS.begin(); OPS.after(); }
  queue.length = 0; talk = 0; $('rad').className = ''; vm.set(G.w); for (const w of WEAPONS) vm.setAtt(w.id, atts(w.id)); hud();
}
function openShutter(now) { G.sh = now ? 1 : .001; if (!now) sfx.shutter(); W.shBox.y0 = 5; W.shBox.y1 = 5.1; bakeNav(); }

// ---------- radio ----------
const queue = []; let talk = 0, gt = 0, line = '';
const say = (who, text) => { if (touch) text = text.replace('Touche F pour monter, clic pour tirer', '« Piloter » pour monter, « Tir » pour tirer').replace('clic gauche pour tirer, F pour descendre', '« Tir » pour tirer, « Sortir » pour descendre').replace('F pour monter', 'touche « Piloter » pour monter').replace('F pour descendre', '« Sortir » pour descendre'); queue.push([who, text]); if (queue.length > 4) queue.splice(0, 1); };
const once = (k, who, text) => { if (!G['r' + k]) { G['r' + k] = 1; say(who, text); } };
function radio(dt) {
  if (talk > 0) { talk -= dt; if (false && gt > 0) { gt -= dt; $('rt').textContent = [...line].map(c => c !== ' ' && R() < gt * .5 ? '#/~·:'[R() * 5 | 0] : c).join(''); if (gt <= 0) $('rt').textContent = line; } if (talk <= 0) { $('rad').className = ''; sfx.radio(0); talk = -.35; } return; }
  if (talk < 0) { talk = Math.min(0, talk + dt); return; }
  if (queue.length) { const [w, t] = queue.shift(); line = t; gt = .7; $('rw').textContent = w; $('rt').textContent = t; $('rad').className = 'on'; talk = 1.7 + t.length * .055; sfx.radio(1); speak(w, t); const a = allies.find(a => a.name === w); if (a) a.talk = talk; }
}
const banner = (a, b) => { const e = $('ban'); e.children[0].textContent = a; e.children[1].textContent = b || ''; e.className = 'on'; clearTimeout(banner.t); banner.t = setTimeout(() => e.className = '', 3400); };
const score = (n, why) => { G.score += n; $('pop').textContent = `+${n} ${why}`; clearTimeout(score.t); score.t = setTimeout(() => $('pop').textContent = '', 1600); };

// ---------- missions ----------
function intro() { brief(1); }
function setStage(n) { G.stage = n; if (MIS[n]) banner(MIS[n][0], MIS[n][1]); }
function hitJam() { }
function jailBegin() { const J = PT(MP.id).jail; G.key = 0; G.keyF = null; G.keyD = null; G.open = 0; G.jailOn = 0; if (G.keyO) { scene.remove(G.keyO); G.keyO = null; } if (!J) return; G.jailOn = 1; G.hn = J.inside.length; hostages = J.inside.map(([x, z]) => { const h = new Soldier(scene, 'civ', x, z, 'Colon'); h.yaw = h.face = R() * 6.28; h.unarmed = 1; return h; }); doorSet(1);
  const [kx, kz] = PT(MP.id).key || [0, 0], f = new Soldier(scene, 'foe', kx, kz, 'Geôlier'); f.hp = f.max = 520 * DF().hp; f.boss = 1; foes.push(f); G.keyF = f; }
function doorSet(on) { const J = PT(MP.id).jail; if (G.doorO) { scene.remove(G.doorO); const k = boxes.indexOf(G.doorB); if (k >= 0) boxes.splice(k, 1); G.doorO = G.doorB = null; } if (!on || !J) return; const [x, z, ax] = J.door, w = ax === 'x' ? 1.7 : .16, d = ax === 'x' ? .16 : 1.7;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.55, d), new THREE.MeshStandardMaterial({ color: 0x3a4046, metalness: .7, roughness: .35, emissive: 0x200800 })); m.position.set(x, 1.28, z); const bar = new THREE.Mesh(new THREE.BoxGeometry(ax === 'x' ? 1.2 : .2, .12, ax === 'x' ? .2 : 1.2), new THREE.MeshBasicMaterial({ color: 0xff5a2a })); bar.position.y = .5; m.add(bar); scene.add(m);
  G.doorO = m; G.doorB = { x0: x - w / 2, x1: x + w / 2, y0: 0, y1: 2.6, z0: z - d / 2, z1: z + d / 2 }; boxes.push(G.doorB); }
function jailTick(dt, p) { if (!G.jailOn) return; const f = G.keyF; if (f && f.dead && !G.keyD && !G.key) { G.keyD = [f.p.x, f.p.z]; const k = new THREE.Mesh(new THREE.BoxGeometry(.22, .04, .32), new THREE.MeshBasicMaterial({ color: 0xffb35a })); k.position.set(f.p.x, .6, f.p.z); scene.add(k); G.keyO = k; say('Kade', 'Le geôlier est à terre. Ramasse son badge !'); }
  if (G.keyO) G.keyO.rotation.y += dt * 2; if (G.keyD && !G.key && Math.hypot(p.x - G.keyD[0], p.z - G.keyD[1]) < 1.6) { G.key = 1; scene.remove(G.keyO); G.keyO = null; sfx.pick(); score(400, 'badge du geôlier'); banner('Badge récupéré', PT(MP.id).jailName || 'Les cellules'); say('Juno', PT(MP.id).jailSay || 'On a le badge.'); } }
function towerBegin() { const T = PT(MP.id).reach; G.tw = 0; G.twF = 0; if (G.towerO) scene.remove(G.towerO); if (!T) return; const g = new THREE.Group(), mt = new THREE.MeshStandardMaterial({ color: 0x3a2a3a, metalness: .6, roughness: .4 }), glow = new THREE.MeshBasicMaterial({ color: 0xff3aa0 }), H2 = 30;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const a = new THREE.Vector3(sx * 2.4, 0, sz * 2.4), b = new THREE.Vector3(sx * .4, H2, sz * .4), m = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, a.distanceTo(b), 6), mt); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); }
  for (let y = 3; y < H2; y += 4) { const r = 2.4 - y / H2 * 2, ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.42, .08, 6, 4), glow); ring.rotation.x = Math.PI / 2; ring.rotation.z = Math.PI / 4; ring.position.y = y; g.add(ring); }
  const top = new THREE.Mesh(new THREE.OctahedronGeometry(1.2, 0), glow); top.position.y = H2 + 1; g.add(top); const ch = new THREE.Mesh(new THREE.BoxGeometry(.5, .35, .3), new THREE.MeshStandardMaterial({ color: 0x2a3a2a, emissive: 0x220000 })); ch.position.set(0, .5, 2.6); ch.visible = false; g.add(ch); G.towerCh = ch;
  g.position.set(T[0], 0, T[1]); scene.add(g); G.towerO = g; G.towerB = { x0: T[0] - 2.5, x1: T[0] + 2.5, y0: 0, y1: 3, z0: T[1] - 2.5, z1: T[1] + 2.5 }; if (!boxes.includes(G.towerB)) boxes.push(G.towerB); }
function begin(s) { const c = CAMP[s]; if (!c || c.done) return; G.ch = 0; G.hs = 0; G.rl = 0; G.bd = 0; G.ic = 0; intel.forEach(q => scene.remove(q.o)); intel = []; if (c.k === 'collect') spawnIntel(); if (c.k === 'boss') spawnBoss(); if (c.k === 'rush') { G.rt = c.time; G.r0 = c.time; G.rc = [1, 1, 1]; G.rsp = 3; G.rel2 = 0; G.rb = 0; allies.forEach((a, i) => a.guard = PT(MP.id).rush[i]); } if (c.k === 'survive') { G.wv = 0; G.wt = 4; G.surv = 1; } if (c.k === 'nodes') { spawnCharges(); G.timer = c.timer || 0; } if (c.k === 'free') spawnHostages(); if (c.k === 'jail') jailBegin(); if (c.k === 'tower') towerBegin(); if (c.k === 'hold') G.hold2 = c.hold; if (c.k === 'destroy') { spawnRelays(); if (c.boss === 'walker') spawnBoss(); else spawnVarga(); } }
const DONE_LINES = { 18: [['Juno', 'Le portail tient !'], ['Kade', 'Marcheur en approche sur la piste principale.']], 19: [['Sol', 'Le marcheur est en feu !'], ['Kade', 'Nos sondes sont tombées dans le désert. On va les chercher.']], 21: [['Juno', 'Données récupérées : trois glyphes, sous le temple.'], ['Kade', 'Cap sur le temple.']], 23: [['Juno', 'Les trois glyphes brillent. Le temple est verrouillé.'], ['Kade', 'Il reste la station et ses ingénieurs.']], 25: [['Sol', 'Les ingénieurs sont libres, ils filent vers les canons.'], ['Kade', 'On tient le pont pendant qu’ils les rallument.']], 26: [['Juno', 'Les canons d’Égide sont en ligne !'], ['Kade', 'La flotte khar se jette sur la colonie. Tout le monde en bas.']], 28: [['Juno', 'Ils se replient… la flotte quitte l’orbite !'], ['Kade', 'Ici l’escouade Orion. Nouvelle-Kepler tient. La ligne de front tient.']], 3: [['Juno', 'Les quatre caissons sont à bord.'], ['Kade', 'Direction l’aire d’atterrissage, les navettes arrivent.']], 7: [['Sol', 'Tous les survivants sont avec nous.'], ['Juno', 'Ils ont vu où vont les foreuses. On y va.']], 12: [['Juno', 'Navette en approche, on embarque !'], ['Kade', 'Le temple est perdu pour eux. Cap sur la station.']], 14: [['Juno', 'Codes copiés. La cloison s’ouvre.'], ['Kade', 'Pont de commandement, en avant.']], 1: [['Juno', 'Bouclier à pleine puissance ! Il tient.'], ['Sol', 'Des colons appellent à l’aide depuis les modules.']], 2: [['Sol', 'Tous les colons sont dehors. Direction la zone d’atterrissage.'], ['Kade', 'Les navettes sont en route. On tient l’aire.']], 4: [['Juno', 'Navettes posées, les colons embarquent !'], ['Kade', 'Nouvelle-Kepler est évacuée. Beau travail, Orion.']],
  6: [['Juno', 'Le relais K-7 est à terre, nos liaisons reviennent. Je vois deux foreuses khar au nord.'], ['Kade', 'Et un marcheur. Lance-roquettes ou railgun, ce serait bien.']], 8: [['Sol', 'Les foreuses sont tombées !'], ['Juno', 'Elles alimentaient quelque chose sous le désert. Un temple.']],
  10: [['Juno', 'On est dans le sanctuaire. Trois cristaux, et ils montent en puissance.'], ['Sol', 'Deux minutes et demie avant l’embrasement.']], 11: [['Juno', 'Le cœur du temple s’éteint !'], ['Kade', 'Le signal vers la flotte est coupé. Il reste la station.']],
  15: [['Sol', 'Le hangar est à nous.'], ['Kade', 'Le Prélat est sur le pont de commandement, avec deux cœurs de balise.']], 16: [['Juno', 'Les balises sont muettes. La flotte khar ne nous trouvera pas.'], ['Kade', 'Ici l’escouade Orion. La ligne de front tient.']] };
const killAll = () => foes.forEach(f => { if (!f.dead) { f.hp = 0; f.dead = .001; f.fs = 1; } });
function complete(sc, why) { const s0 = G.stage, n = s0 + 1; score(sc, why); sfx.win(); queue.length = 0; (DONE_LINES[s0] || []).forEach(l => say(...l));
  if (CAMP[n].done) { setStage(n); G.keyAt = 5.5; G.late = []; killAll(); return; }
  G.am = full(1); G.gren = 4; G.hp = 100; allies.forEach(a => { a.hp = 100; a.down = false; }); setStage(n); begin(n); cpSave = save(n); setTimeout(() => { if (G.stage === n) brief(n); }, 2600); }
function spawnNear(tx, tz, n, rmin = 30, rmax = 48, delay = 0) { let made = 0; for (let k = 0; k < 60 && made < n; k++) { const a = R() * Math.PI * 2, r = rmin + R() * (rmax - rmin), x = tx + Math.cos(a) * r, z = tz + Math.sin(a) * r; const [x0, x1, z0, z1] = MP.lim; if (x < x0 + 2 || x > x1 - 2 || z < z0 + 2 || z > z1 - 2 || !free(x, z) || Math.hypot(x - G.p.x, z - G.p.z) < 18) continue; G.late.push({ t: delay + made * .8, x, z, tx, tz }); made++; } }
function elite(x, z) { const f = new Soldier(scene, 'foe', x, z, 'Garde'); f.hp = f.max = 600 * DF().hp; f.boss = 1; foes.push(f); f.go(G.p.x, G.p.z); }
function missions(dt) {
  const p = G.p, c = CAMP[G.stage] || {}, P2 = PT(MP.id); WAVES.forEach((w, i) => { if (!G.wave[i] && w.s === G.stage && w.on(p)) { G.wave[i] = true; const sw = (i > 0 && R() < .55) ? alt() : null, at = w.at.map((cc, j) => sw ? spread(sw, j) : cc); at.forEach(([x, z], j) => G.late.push({ t: (w.late || 0) + j * .7, x, z }));
    const sw2 = i > 0 && R() < .5 ? alt() : null; at.slice(0, i ? 3 : 1).forEach(([x, z], j) => { const cc = sw2 ? spread(sw2, j) : [x + .8, z]; G.late.push({ t: (w.late || 0) + 5.5 + j * 1.6, x: cc[0], z: cc[1] }); }); if (w.l) say(...w.l); } });
  G.late = G.late.filter(q => { q.t -= dt; if (q.t > 0) return true; fx.puff(q.x, q.z, 8); const f = new Soldier(scene, 'foe', q.x, q.z); f.yaw = f.face = Math.atan2(p.x - q.x, p.z - q.z); if (!q.plain) { const k = pickKind(G.stage === OPER ? 4 : G.stage === 99 ? 1 + G.wv : G.stage === ARENA ? 2 : G.stage, foes); if (k) setKind(f, k); } f.hp *= DF().hp; if (q.tx != null) f.go(q.tx + rr(-3, 3), q.tz + rr(-3, 3)); foes.push(f); return false; });
  // action E
  let u = null; const near = (x, z, d) => Math.hypot(x - p.x, z - p.z) < d;
  if (c.k === 'nodes') for (const q of charges) if (!q.done && near(q.x, q.z, 2.4)) u = { t: c.act, d: 2.4, f: () => defuse(q) };
  if (G.jailOn && !G.open && G.doorO && near(G.doorO.position.x, G.doorO.position.z, 2.4) && !G.car) u = G.key ? { t: 'Ouvrir la porte des cellules', d: 1.2, f: () => { G.open = 1; doorSet(0); sfx.pick(); score(300, 'cellules ouvertes'); say('Juno', 'Porte ouverte. Sortez-les un par un.'); } } : { t: 'Porte scellée : il faut le badge du geôlier', d: 99, f: () => { } };
  if (c.k === 'jail' && G.open) for (const h of hostages) if (!h.free && !h.dead && near(h.p.x, h.p.z, 2) && !G.car) u = { t: 'Libérer le colon', d: 1.3, f: () => freeH(h) };
  if (c.k === 'tower' && !G.tw && !G.twF && G.towerO && near(G.towerO.position.x, G.towerO.position.z + 2.6, 2.6) && !G.car) u = { t: 'Poser la charge au pied du relais', d: 2.2, f: () => { G.tw = 8; G.towerCh.visible = true; sfx.pick(); say('Kade', 'Charge posée ! Huit secondes, on dégage !'); } };
  if (c.k === 'free') for (const h of hostages) if (!h.free && !h.dead && near(h.p.x, h.p.z, 2) && !G.car) u = { t: c.who ? 'Aider le survivant' : 'Libérer le colon', d: 1.3, f: () => freeH(h) };
  for (const [x, z] of c.k === 'rush' || c.k === 'survive' ? P2.crates || [] : []) if (near(x, z, 2) && !G.car && time > (G.crate[x] || 0)) u = { t: 'Prendre des cellules et des grenades', d: .6, f: () => { for (const w of WEAPONS) G.am[w.id].r = Math.max(G.am[w.id].r, Math.round(wst(w.id).res)); G.gren = 4; G.crate[x] = time + 25; sfx.pick(); $('pop').textContent = 'Énergie refaite'; } };
  if (c.k === 'collect') for (const q of intel) if (!q.done && near(q.x, q.z, 2) && !G.car) u = { t: c.act, d: 1.6, f: () => takeIntel(q) };
  if (!G.car && !u) { const v = vehs.find(v => !v.dead && v.type !== 'foe' && near(v.p.x, v.p.z, v.t.L / 2 + 1.6)); if (v) u = { t: `Piloter : ${v.t.n.toLowerCase()}`, key: 'F' }; }
  for (const a of allies) if (a.down && Math.hypot(a.p.x - p.x, a.p.z - p.z) < 2.1) u = { t: `Relever ${a.name}`, d: 1.4, f: () => { a.down = false; a.hp = 60; score(150, `${a.name} relevé`); say(a.name, 'Merci, Orion. Je suis debout.'); } };
  $('use').hidden = !u; if (u) { $('ut').textContent = u.t; $('uk').textContent = u.key || 'E'; $('use').querySelector('i').hidden = !!u.key; if (u.key) { } else if (inp.use || inp.k.KeyE) { G.use += dt; if (G.use >= u.d * CH().use) { G.use = 0; u.f(); } } else G.use = 0; $('use').querySelector('u').style.width = G.use / (u.d * CH().use) * 100 + '%'; }
  for (let i = meds.length - 1; i >= 0; i--) { const m = meds[i]; m.o.rotation.y += dt * 1.2; if (!G.car && G.hp < 100 && Math.hypot(m.x - p.x, m.z - p.z) < 1.3) { const n = Math.min(100 - G.hp, 50) | 0; G.hp = Math.min(100, G.hp + 50); sfx.pick(); $('pop').textContent = `+${n} santé`; scene.remove(m.o); meds.splice(i, 1); } }
  if (G.civFail > 0 && (G.civFail -= dt) <= 0) { G.civLost = 1; finish(false); return; }
  for (let i = G.drops.length - 1; i >= 0; i--) { const d = G.drops[i]; if (d.o) d.o.rotation.y += dt; if (!G.car && Math.hypot(d.x - p.x, d.z - p.z) < 1.5 && (G.res < wst(G.w).res * 2 || G.gren < 4)) { const n = Math.max(1, Math.round(wst(G.w).res / 6)); for (const id of loadout.slots) if (G.am[id] && id !== G.w) G.am[id].r = Math.min(byId[id].res * 2, G.am[id].r + Math.max(1, Math.round(byId[id].res / 10))); if (G.gren < 4 && R() < .4) G.gren++; G.res = Math.min(wst(G.w).res * 2, G.res + n); sfx.pick(); $('pop').textContent = `+${n} cellules`; if (d.o) { scene.remove(d.o); ammoBoxes.splice(ammoBoxes.indexOf(d.o), 1); } G.drops.splice(i, 1); } }
  if (loadout.slots.every(i => G.am[i].m + G.am[i].r === 0)) { G.dryT += dt; if (G.dryT > 5) { G.dryT = 0; G.res = Math.ceil(byId[G.w].res / 4); say('Sol', 'Orion, attrape ! Il me reste des cellules d’énergie.'); } }
  if (G.keyAt > 0 && (G.keyAt -= dt) <= 0) { if (NEXT[G.stage]) travel(NEXT[G.stage]); else finish(true); return; }
  if (c.done) return;
  if (c.k === 'nodes' && c.timer) { G.timer -= dt; if (G.timer < 30) once('t30' + G.stage, 'Juno', 'Trente secondes !'); if (G.timer <= 0) { for (const q of charges) if (!q.done) { fx.boom(q.x, 1, q.z, 3); sfx.boom(3, 0); } G.shake = 1.2; G.blast = 1; hurtMe(999, { p: { x: 0, z: -58 } }); return; } }
  if (c.k === 'boss' && boss && boss.dead && !G.bd) { G.bd = 1; complete(3000, 'marcheur abattu'); }
  if (c.k === 'rush') { G.rt -= dt; const el = G.r0 - G.rt, R3 = P2.rush, alive = foes.filter(f => !f.dead).length + G.late.length, cap = Math.min(18, 9 + el / 25);
    if ((G.rsp -= dt) <= 0 && alive < cap && G.rt > 0) { const i = R() * 3 | 0, n = 2 + (R() * (2 + el / 80) | 0); spawnNear(R3[i][0], R3[i][1], n); G.rsp = Math.max(2.6, 7.5 - el / 45); }
    if (el > 50 && !G.rb) { G.rb = 1; spawnBoss(); say('Juno', 'Un marcheur se pose au nord de la piste !'); }
    if (el > 150 && G.rb === 1) { G.rb = 2; elite(R3[0][0] + 30, R3[0][1] - 30); elite(R3[2][0] - 30, R3[2][1] - 20); spawnNear(R3[1][0], R3[1][1], 3); say('Kade', 'Deux gardes du Prélat avec leur escorte !'); }
    if ((G.rel2 -= dt) <= 0) { G.rel2 = 2; allies.forEach(a => { if (a.down || !a.guard) return; if (Math.hypot(a.p.x - a.guard[0], a.p.z - a.guard[1]) > 6 && !a.path) a.go(a.guard[0] + rr(-2, 2), a.guard[1] + rr(-2, 2)); }); }
    R3.forEach((q, i) => { const fn = foes.filter(f => !f.dead && Math.hypot(f.p.x - q[0], f.p.z - q[1]) < 9).length, fr = (Math.hypot(p.x - q[0], p.z - q[1]) < 9 ? 1 : 0) + allies.filter(a => !a.down && Math.hypot(a.p.x - q[0], a.p.z - q[1]) < 9).length, was = G.rc[i], N = q[2][0].toUpperCase() + q[2].slice(1);
      if (fn && !fr) G.rc[i] = Math.max(0, G.rc[i] - dt * .05 * Math.min(3, fn)); else if (fr && !fn) G.rc[i] = Math.min(1, G.rc[i] + dt * .08);
      if (was > 0 && G.rc[i] <= 0) say('Sol', `On a perdu ${q[2]} !`); if (was <= 0 && G.rc[i] > 0) say('Kade', `${N} : on le reprend !`); if (was > .3 && G.rc[i] <= .3) say('Juno', `${N} va tomber, il faut du renfort !`); });
    if (G.rc.every(v => v <= 0)) { G.rushLost = 1; finish(false); return; }
    if (G.rt <= 0) { if (boss && !boss.dead) once('bossend', 'Kade', 'Le temps est écoulé, mais le marcheur tient encore. Abattez-le !'); else if (!G.bd) { G.bd = 1; complete(5000 + 1500 * G.rc.filter(v => v > 0).length, 'assaut final repoussé'); } } }
  if (c.k === 'survive') { const alive = foes.filter(f => !f.dead).length + G.late.length;
    if (alive === 0) { if (G.wt === 4 && G.wv > 0) { G.am = full(1); G.gren = 4 + CH().gb; G.hp = Math.min(100, G.hp + 40); allies.forEach(a => { a.hp = 100; a.down = false; }); score(500 * G.wv, `vague ${G.wv} repoussée`); say('Kade', `Vague ${G.wv} repoussée. Rechargez.`); }
      if ((G.wt -= dt) <= 0) { G.wv++; G.wt = 4; const n = Math.min(26, 3 + G.wv * 2); spawnNear(p.x, p.z, Math.min(n, 12), 28, 55); if (n > 12) spawnNear(p.x, p.z, n - 12, 30, 60, 12); if (G.wv % 5 === 0 && P2.boss) { boss = null; spawnBoss(); say('Juno', 'Un marcheur avec cette vague !'); } if (G.wv % 3 === 0) elite(p.x + 40, p.z - 40); banner('Survie', `Vague ${G.wv}`); } } }
  if (c.k === 'hold') { const h = c.at || P2.hold; if (Math.hypot(p.x - h[0], p.z - h[1]) < 20 || G.car) G.hold2 -= dt; else once('back' + G.stage, 'Kade', c.label ? 'Reviens au sanctuaire, Orion !' : 'Reviens sur l’aire d’atterrissage, Orion !'); if (G.hold2 <= 0) complete(2500, 'zone tenue'); }
  jailTick(dt, p);
  if (c.k === 'tower' && G.tw > 0) { const was = G.tw; G.tw -= dt; if (G.towerCh) G.towerCh.material.emissive.setHex(((G.tw * 4) | 0) % 2 ? 0xff2000 : 0x200000); if ((was | 0) !== (G.tw | 0) && G.tw > 0) sfx.pick();
    if (G.tw <= 0) { const T = P2.reach; fx.boom(T[0], 1, T[1], 4); sfx.boom(4, 0); G.shake = 1.4; const dd = Math.hypot(p.x - T[0], p.z - T[1]); if (dd < 12) hurtMe(Math.round(95 - dd * 7), { p: { x: T[0], z: T[1] } }); G.twF = .001; G.tw = 0; G.towerCh.visible = false; } }
  if (c.k === 'tower' && G.twF > 0) { G.twF += dt; const k = Math.min(1, G.twF / 2.6); G.towerO.rotation.z = -k * k * 1.45; if (k >= 1 && !G.bd) { G.bd = 1; fx.boom(P2.reach[0] + 26, 1, P2.reach[1], 3); sfx.boom(3, 0); complete(2500, 'relais abattu'); } }
  if (c.k === 'reach') { const r = P2.reach; if (Math.hypot(p.x - r[0], p.z - r[1]) < r[2]) complete(1000, c.label.toLowerCase()); }
  if (c.k === 'destroy') { const bb = c.boss === 'walker' ? boss : varga; if (varga && !varga.dead && c.boss === 'prelat') { const a = P2.varga; if (Math.hypot(varga.p.x - a[0], varga.p.z - a[1]) > 9 && !varga.path) varga.go(a[0] + rr(-3, 3), a[1] + rr(-2, 2)); } if (bb?.dead) once('bdead' + G.stage, 'Kade', c.boss === 'walker' ? 'Le marcheur est en feu !' : 'Le Prélat est à terre !');
    if (bb?.dead && (G.rl || 0) >= relays.length && !G.bd) { G.bd = 1; complete(c.boss === 'walker' ? 3500 : 5000, c.boss === 'walker' ? 'foreuses détruites' : 'Prélat abattu'); } }
}
function travel(n) { // le vol entre deux zones
  cpSave = save(n); mode = 'fly'; inp.fire = inp.aim = false; inp.k = {}; ambience(0, 0); engine(0, 0); sfx.whoosh(); $('fh').textContent = FLY[n][0]; $('fp').textContent = FLY[n][1]; $('fly').style.background = `linear-gradient(#0a0814aa, #0a0814ee), url(img/${{ 6: 'e6', 10: 'khar', 14: 'e5', 21: 'e6', 23: 'khar', 25: 'e5' }[n] || 'e4'}.jpg) center/cover`; { let v = $('fly').querySelector('video'); if (!v) { v = document.createElement('video'); v.muted = v.loop = v.playsInline = true; $('fly').prepend(v); } const f = { 6: 'vol_desert', 21: 'vol_desert', 10: 'vol_temple', 23: 'vol_temple', 14: 'vol_station', 25: 'vol_station' }[n]; v.hidden = !f; if (f) { v.src = `img/${f}.mp4`; v.play().catch(() => { }); } } $('fly').hidden = false; $('hud').style.visibility = 'hidden';
  setTimeout(() => { reset(n); brief(n); fx.update(.05, cam.position, 0); cam.position.set(START[n][0], 1.66, START[n][1]); cam.rotation.set(0, START[n][2], 0); draw(); setTimeout(() => { $('fly').hidden = true; $('hud').style.visibility = ''; mode = 'play'; prev = performance.now(); if (!locked && hadLock) pause(); }, 1800); }, 900);
}
const BRIEF = { 18: [['Kade', 'Ils visent le portail. On tient l’estrade.'], ['Sol', 'Une minute et demie, et les renforts seront là.']], 19: [['Juno', 'Le marcheur remonte la piste. Il faut du lourd : Comète, Orbe ou un glisseur armé.']], 21: [['Kade', 'Quatre sondes autour des ruches. Ne restez pas devant les terriers.']], 23: [['Juno', 'Trois glyphes dans le sanctuaire. Deux minutes avant qu’il ne se referme.']], 25: [['Kade', 'Deux ingénieurs dans l’abri du hangar, deux près des consoles du pont.']], 26: [['Juno', 'Les canons ont besoin d’une minute et demie. Tenez le pont.']], 28: [['Kade', 'Trois positions : le portail, la place, l’aire d’atterrissage. Juno, Sol et moi en prenons chacun une. Orion, tu tournes.'], ['Sol', 'Caisses d’énergie sur chaque position. Un marcheur viendra.'], ['Juno', 'Quatre minutes. Tenez.']], 99: [['Kade', 'Mode survie. Ils vont venir par vagues.'], ['Sol', 'Entre deux vagues : énergie et soins.']], 3: [['Juno', 'Les archives de la colonie sont dans quatre caissons. Si les Khar les trouvent, ils sauront où sont nos autres colonies.'], ['Kade', 'On les récupère, module par module.']], 7: [['Sol', 'Balise de détresse au milieu des ruches. Une patrouille s’est écrasée.'], ['Kade', 'On ne laisse personne. Attention aux terriers.']], 12: [['Juno', 'Le temple se réveille, ils arrivent de partout !'], ['Kade', 'La navette est à quatre-vingts secondes. On tient le sanctuaire.']], 14: [['Kade', 'Station Égide. La cloison du pont est verrouillée.'], ['Juno', 'Trois terminaux dans le hangar. Copiez les codes et elle s’ouvrira.']], 1: [['Kade', 'Orion, ici Kade. Les Khar ont percé le bouclier de Nouvelle-Kepler.'], ['Juno', 'Trois pylônes peuvent le relancer. Je te les marque.'], ['Sol', 'Contacts devant, entre les modules !']],
  2: [['Sol', 'Des colons sont enfermés dans deux modules. On les sort.']], 4: [['Kade', 'Aire d’atterrissage au nord. Les navettes arrivent dans un peu plus d’une minute.']],
  6: [['Kade', 'Désert de cristaux. Le relais K-7 est loin au nord.'], ['Juno', 'Prends un véhicule au campement, F pour monter.']], 8: [['Juno', 'Deux foreuses, une de chaque côté du relais. Le marcheur patrouille entre elles.']],
  10: [['Sol', 'Le temple khar. L’avenue des colonnes mène au sanctuaire.'], ['Juno', 'Leur énergie brouille nos visées, restez groupés.']], 11: [['Juno', 'Trois cristaux. Coupez-les, deux minutes et demie !']],
  15: [['Kade', 'Station Égide, hangar B. Ils ont pris le contrôle.'], ['Sol', 'Le pont de commandement est au fond, derrière la cloison.']], 16: [['Juno', 'Deux cœurs de balise, de part et d’autre de l’estrade. Et le Prélat.']] };
function brief(n) { if (n === OPER) { banner(MIS[n][1], MIS[n][2]); return; } const m = MIS[n]; if (m) banner(m[0], m[1]); (BRIEF[n] || []).forEach(l => say(...l)); }
let lastWin = false;
function arenaEnd() { PVP.over = true; const e = PVP.result(); lastWin = e.win; mode = 'end'; document.exitPointerLock?.(); inp.fire = false; ambience(0, 0); $('end').className = 'scr' + (e.win ? '' : ' lost'); $('et').textContent = e.t; $('ep').textContent = e.p; const S = $('es'); S.innerHTML = ''; e.r.slice(0, 6).forEach(r => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = `${r.k} / ${r.d}`; d.append(b, r.n); S.append(d); }); $('again').textContent = NET.guest ? 'En attente de la revanche…' : 'Revanche'; $('again').disabled = NET.guest; $('again').dataset.s = ARENA; $('again').dataset.n = 1; $('full').hidden = true; $('hud').hidden = true; $('vs').hidden = $('pause').hidden = $('arm').hidden = true; $('end').hidden = false; if (NET.role === 'host') NET.hostTick(1); }
function finish(win) { if (G.stage === ARENA) { if (mode === 'end') return; arenaEnd(); return; } $('again').disabled = false; lastWin = win;
  mode = 'end'; document.exitPointerLock?.(); inp.fire = false; ambience(0, 0); const acc = G.shots ? Math.round(G.hits / G.shots * 100) : 0, tb = win ? Math.max(0, Math.round((({ 1: 5200, 6: 4200, 10: 3500, 14: 2700, 18: 1500, 21: 1200, 23: 900, 25: 700, 28: 300 })[first] || 0 - G.t) / 10) * 10) : 0; G.score += tb; const rec = win && G.score > best; if (rec) { best = G.score; try { localStorage.setItem('orion-best', best); } catch (e) { } }
  $('end').className = 'scr' + (win ? '' : ' lost'); $('et').textContent = win ? 'Mission accomplie' : 'Orion ne répond plus'; $('ep').textContent = G.surv ? `Survie terminée à la vague ${G.wv}. ${survRec()}` : G.rushLost ? 'Le portail, la place et l’aire sont tombés. Nouvelle-Kepler est perdue.' : G.civLost ? 'Un colon a été tué. La mission est un échec.' : win ? `L’assaut final s’est brisé sur Nouvelle-Kepler et la flotte khar quitte l’orbite. La ligne de front tient.${rec ? ' Nouveau record.' : best ? ` Record : ${best.toLocaleString('fr')}.` : ''}` : G.blast ? 'Le cœur du temple s’est embrasé avant la fin du compte à rebours.' : ({ colonie: "L'escouade se replie entre les modules.", desert: "L'escouade se replie vers le campement.", temple: "L'escouade se replie sous les colonnes.", station: "L'escouade se replie dans le hangar." })[MP.id] || "L'escouade se replie.";
  { const t = OPS.result(win); if (G.stage === OPER) { $('et').textContent = win ? 'Opération réussie' : 'Opération manquée'; $('ep').textContent = t || (win ? 'L’escouade a rempli l’opération.' : 'L’opération a échoué.'); } else if (t) $('ep').textContent += ' ' + t; }
  $('es').innerHTML = stats([['Score', G.score.toLocaleString('fr')], ['Éliminations', G.kills], ['Précision', acc + ' %'], ['Temps', clock(G.t)], ...(win ? [['Bonus de temps', '+' + tb]] : [])]);
  $('again').textContent = win ? 'Rejouer' : cpSave ? 'Reprendre au point de contrôle' : 'Réessayer'; $('again').dataset.s = win ? first : cpSave ? cpSave.stage : first; $('again').dataset.n = win ? 1 : 0; $('full').hidden = win || !cpSave; if (NET.role === 'host') { NET.sendT = 0; NET.hostTick(0); } $('hud').hidden = true; $('end').hidden = false; $('again').focus();
}

// ---------- tirs ----------
const o = V(), d = V(), q = V(), q2 = V();
// ---------- véhicules, charges, otages ----------
let vehs = [], boss = null, charges = [], hostages = [], meds = [], relays = [], varga = null, claire = null, ammoBoxes = [], civs = [];
const ammoG = new THREE.BoxGeometry(.42, .24, .22), ammoM = new THREE.MeshStandardMaterial({ color: 0x4e5a34, roughness: .7, emissive: 0x1c2410, emissiveIntensity: .6 }), ammoS = new THREE.Mesh(new THREE.BoxGeometry(.43, .04, .225), new THREE.MeshBasicMaterial({ color: 0xe8c040 }));
function addAmmo(x, z) { const o = new THREE.Mesh(ammoG, ammoM); o.add(ammoS.clone()); o.position.set(x, (map.lvl ? map.lvl(x, z) : 0) + .12, z); o.rotation.y = R() * 6; o.castShadow = true; scene.add(o); ammoBoxes.push(o); return o; }
function clearProps() { vehs.forEach(v => v.remove()); vehs = []; boss = null; charges.forEach(c => scene.remove(c.o)); charges = []; hostages.forEach(h => h.remove()); hostages = []; meds.forEach(m => scene.remove(m.o)); meds = []; ammoBoxes.forEach(o => scene.remove(o)); ammoBoxes = []; relays.forEach(r => scene.remove(r.o)); relays = []; varga = null; claire?.remove(); claire = null; civs.forEach(c => c.remove()); civs = []; }
// trousses de soin : posées dans chaque ville, parfois lâchées par un ennemi
const medG = (() => { const l = [{ g: rbox2(.42, .2, .3), c: 0x8a2a22 }, { g: new THREE.BoxGeometry(.24, .012, .07), c: 0xf3efe6, m: new THREE.Matrix4().makeTranslation(0, .104, 0) }, { g: new THREE.BoxGeometry(.07, .012, .24), c: 0xf3efe6, m: new THREE.Matrix4().makeTranslation(0, .104, 0) }]; return l; })();
function rbox2(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
const medM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, emissive: 0x401010, emissiveIntensity: .4 });
function addMed(x, z) { const o = new THREE.Group(); for (const p of medG) { const m = new THREE.Mesh(p.g, medM.clone()); m.material.color.set(p.c); if (p.m) m.applyMatrix4(p.m); m.castShadow = true; o.add(m); } o.position.set(x, map.lvl ? map.lvl(x, z) + .11 : .11, z); o.rotation.y = R() * 6; scene.add(o); meds.push({ x, z, o }); }
// habitants cachés dans les rues : ils fuient quand le combat approche
function spawnCivs() { if (MP.id !== 'colonie') return; const L = MP.lim; for (let n = 0, k = 0; n < 6 && k < 200; k++) { const x = rr(L[0] + 3, L[1] - 3), z = rr(L[2] + 3, L[3] - 3); if (!free(x, z) || Math.hypot(x - G.p.x, z - G.p.z) < 30 || !path(x, z, G.p.x, G.p.z)) continue; const c = new Soldier(scene, 'civ', x, z, 'Habitant'); c.unarmed = 1; c.wantC = 1; c.amb = 1; c.yaw = c.face = R() * 6; civs.push(c); n++; } }
function tickCivs(dt) { civs = civs.filter(c => { if (c.dead) { c.dead += dt; c.pose(dt); if (c.dead > 14) { c.remove(); return false; } return true; } const near = [G, ...foes.filter(f => !f.dead)].some(u => Math.hypot(u.p.x - c.p.x, u.p.z - c.p.z) < 13);
  if (near && !c.flee) { const L = MP.lim; let best = null, bd = 0; for (let k = 0; k < 20; k++) { const x = rr(L[0] + 2, L[1] - 2), z = rr(L[2] + 2, L[3] - 2), d0 = Math.hypot(x - G.p.x, z - G.p.z); if (d0 > bd && free(x, z)) { bd = d0; best = [x, z]; } } if (best && c.go(...best)) { c.flee = best; c.wantC = 0; c.run = true; if (R() < .35) say('Sol', 'Des habitants s’enfuient, attention à vos tirs !'); } }
  if (c.flee) { if (c.walk(dt, 5) || Math.hypot(c.p.x - c.flee[0], c.p.z - c.flee[1]) < 2) { c.flee = null; c.wantC = 1; c.path = null; } c.face = c.dir ?? c.face; }
  c.far = Math.hypot(c.p.x - G.p.x, c.p.z - G.p.z) > 70; c.pose(dt); return true; }); }
function spawnMeds() { for (const [x, z] of PT(MP.id).med || []) addMed(x, z); }
// un autre point d'entrée pour une vague, différent à chaque partie
function alt() { const p = G.p, L = MP.lim; for (let i = 0; i < 40; i++) { const a = R() * 6.283, r = rr(18, 42), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (x < L[0] + 1.5 || x > L[1] - 1.5 || z < L[2] + 1.5 || z > L[3] - 1.5 || !free(x, z)) continue; if (i < 28 && clear(p.x, p.y + 1.6, p.z, x, 1.5, z)) continue; if (allies.some(s => Math.hypot(s.p.x - x, s.p.z - z) < 9)) continue; const pt = path(x, z, p.x, p.z); if (!pt || pt.length > r * 2.3) continue; return [x, z]; } return null; }
function spread(c, j) { for (let k = 0; k < 8; k++) { const x = c[0] + rr(-2.5, 2.5) * (j ? 1 : 0), z = c[1] + rr(-2.5, 2.5) * (j ? 1 : 0); if (free(x, z)) return [x, z]; } return c; }
// otages civils, génériques pour Montbéliard et Ornans
function defuse(c, who) { if (c.done) return; const cc = CAMP[G.stage]; c.done = 1; c.led.material.color.set(0x30ff60); G.ch++; score(who ? 300 : 600, who ? `${cc.n} : ${who.name}` : `${cc.n} activé`); sfx.pick(); if (G.ch >= charges.length) complete(cc.timer ? Math.round(G.timer) * 20 + 1500 : 2000, cc.timer ? 'cœur coupé' : 'bouclier rétabli'); else say(who ? who.name : 'Juno', `${cc.n[0].toUpperCase() + cc.n.slice(1)} ${G.ch} sur ${charges.length}${who ? ', c’est fait' : ''}.`); }
function freeH(h, who) { if (h.free || h.dead) return; h.free = 1; h.wantC = 0; G.hs++; score(who ? 250 : 500, who ? `colon libéré par ${who.name}` : 'colon libéré'); sfx.pick(); const n = G.hn || 4; if (G.hs < n) { say(who ? who.name : 'Sol', `Colon ${G.hs} sur ${n} en sécurité. ${['Courez vers l’aire d’atterrissage !', 'Restez baissé et suivez les balises.', 'Allez, on vous couvre !'][G.hs % 3]}`); return; } complete(1500, 'colons libérés'); }
function civHit(h, dm) { if (h.dead || h.free) return; h.hp -= dm; h.flinch = 1; if (h.hp <= 0) { h.dead = .001; h.fs = 1; G.score = Math.max(0, G.score - 1500); if (h.amb) say('Kade', 'Un habitant est mort. Contrôle tes tirs !'); else { say('Kade', 'Un civil est touché ! Mission compromise.'); G.civFail = 2.5; } } else say('Sol', 'Attention, tu as touché un civil !'); }
function spawnClaire() { }
// Belfort : les relais et le colonel Varga
function spawnRelays() { const big = MP.id === 'desert'; relays = (PT(MP.id).relays || []).map(([x, z]) => { const o = new THREE.Group(), orb = new THREE.Mesh(new THREE.SphereGeometry(big ? 1.4 : .5, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff2fd0, toneMapped: false })); if (!big) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.6, .8, 2, 12), chg.m); b.position.y = 1; b.castShadow = true; o.add(b); orb.position.y = 2.6; } else orb.position.y = 12; o.add(orb); o.position.set(x, 0, z); scene.add(o); return { x, z, o, orb, hp: big ? 700 : 300, done: 0, rad: big ? 6.5 : 1.3, h: big ? 18 : 3.2 }; }); }
function spawnVarga() { const [x, z] = PT(MP.id).varga; varga = new Soldier(scene, 'foe', x, z, 'Prélat'); varga.hp = varga.max = 900; varga.boss = 1; varga.yaw = varga.face = 0; foes.push(varga); for (const [dx, dz] of [[-4, 2], [4, 2]]) { const f = new Soldier(scene, 'foe', x + dx, z + dz); foes.push(f); } }
function hitRelay(r, d) { if (r.done) return; if (NET.guest) { NET.hitRelay(relays.indexOf(r), d); return; } r.hp -= d; sfx.zap(); r.orb.material.color.set(r.hp % 60 < 30 ? 0xffd0f0 : 0xff2fd0); if (r.hp <= 0) { r.done = 1; G.rl = (G.rl || 0) + 1; fx.boom(r.x, r.rad > 2 ? 6 : 1.5, r.z, r.rad > 2 ? 4 : 1.6); sfx.boom(); r.orb.material.color.set(0x201018); r.orb.scale.setScalar(.6); score(1200, r.rad > 2 ? 'foreuse détruite' : 'cœur détruit'); G.shake = .7; } }
const nearRelay = (x, y, z) => relays.find(r => !r.done && Math.hypot(x - r.x, z - r.z) < r.rad && y < r.h && y > .05);
// autonomie des coéquipiers : annonces, contournement, grenades, soins, éclaireur vers l'objectif
function autonomy(s, t, seen, me, D, dt) {
  const foeT = t && t !== G && t.team === 'foe' && !t.dead;
  if (seen && foeT) { G.lastFight = time; if (time > (G.callT || 0)) { G.callT = time + 9; const dx = t.p.x - me.x, dz = t.p.z - me.z, L = Math.hypot(dx, dz) || 1, f = (-Math.sin(G.yaw) * dx - Math.cos(G.yaw) * dz) / L, r = (Math.cos(G.yaw) * dx - Math.sin(G.yaw) * dz) / L; say(s.name, `Contact ${f > .7 ? 'devant' : f < -.6 ? 'derrière nous' : r > 0 ? 'à droite' : 'à gauche'}, ${Math.round(L / 5) * 5} mètres !`); } }
  // grenade sur un groupe d'ennemis
  if (seen && foeT && time > (s.gcd || 0) && time > (G.agcd || 0) && (s.gl ?? 3) > 0) { const d0 = Math.hypot(t.p.x - s.p.x, t.p.z - s.p.z), n = foes.filter(f => !f.dead && Math.hypot(f.p.x - t.p.x, f.p.z - t.p.z) < 4.5).length; if (d0 > 9 && d0 < 26 && n >= 3 && Math.hypot(t.p.x - me.x, t.p.z - me.z) > 8) { s.gcd = time + rr(45, 70); G.agcd = time + 25; s.gl = (s.gl ?? 3) - 1; o.set(s.p.x, s.headY(), s.p.z); const T = d0 / 16; d.set((t.p.x - s.p.x) / T, (13 * T * T / 2 - 1.4) / T - 2.6, (t.p.z - s.p.z) / T); const sp = d.length(); d.normalize(); launch({ ...HAND, v: sp }); sfx.throw(); say(s.name, 'Grenade !'); } }
  // contourner l'ennemi quand l'équipe est fixée
  if (seen && foeT && s.i === 1 && s.tm <= 0 && time > (s.flk || 0) && R() < .04) { const sd = R() < .5 ? 1 : -1, ang = Math.atan2(t.p.x - me.x, t.p.z - me.z) + sd * 1.25; for (const k of [12, 9, 15]) { const x = t.p.x - Math.sin(ang) * k, z = t.p.z - Math.cos(ang) * k; if (free(x, z) && s.go(x, z)) { s.tm = rr(4, 6); s.flk = time + 14; say(s.name, `Je les prends à revers par la ${sd > 0 ? 'gauche' : 'droite'}.`); break; } } }
  // se soigner seul avec une trousse proche
  if (!seen && s.hp < 45 && meds.length) { let m = null, bd = 24; for (const q of meds) { const dd = Math.hypot(q.x - s.p.x, q.z - s.p.z); if (dd < bd) { bd = dd; m = q; } } if (m) { if (bd < 1.3) { s.hp = Math.min(100, s.hp + 50); scene.remove(m.o); meds.splice(meds.indexOf(m), 1); say(s.name, 'Je me suis soigné, je reprends ma place.'); return false; } s.tm -= dt; if (!s.path || s.tm <= 0) { s.go(m.x, m.z); s.tm = 1; } s.wantC = 0; s.run = true; if (s.walk(dt, 5.6)) s.path = null; return true; } }
  // éclaireur : quand tout est calme, Rook ouvre la marche vers l'objectif
  const gl = goal(); if (s.i === 0 && gl && !seen && time - (G.lastFight || 0) > 5 && D < 20) { const dx = gl[0] - me.x, dz = gl[2] - me.z, L = Math.hypot(dx, dz); if (L > 16) { const k = Math.min(11, L - 5), lx = me.x + dx / L * k, lz = me.z + dz / L * k; if (free(lx, lz)) { s.tm -= dt; if ((!s.path || s.tm <= 0) && Math.hypot(lx - s.p.x, lz - s.p.z) > 2.5) { s.go(lx, lz); s.tm = rr(.9, 1.4); } if (s.path) { s.wantC = 0; s.run = Math.hypot(lx - s.p.x, lz - s.p.z) > 8; if (s.walk(dt, s.run ? 6 : 3.4)) s.path = null; } else s.wantC = 0; if (time > (G.leadT || 0)) { G.leadT = time + 40; say('Kade', 'Je passe devant, suis-moi.'); } return true; } } }
  return false;
}
// initiative des coéquipiers : relever un camarade, désamorcer une charge, libérer un civil
function task(s) {
  const live = t => t && (t.team === 'ally' ? t.down : t.led ? !t.done : !t.free && !t.dead); if (live(s.job)) return s.job; s.job = null; s.work = 0; s.said = 0;
  if ((s.jt = (s.jt || 0) - .3) > 0) return null; s.jt = 1.5; const taken = new Set(allies.filter(a => a !== s && a.job).map(a => a.job)); let best = null, bd = 50;
  const see = (t, x, z, far) => { if (taken.has(t)) return; const d = Math.hypot(x - s.p.x, z - s.p.z), dp = Math.hypot(x - G.p.x, z - G.p.z); if (d < (far ? 220 : bd) && (far !== 2 || dp < 60) && dp > 2.5) { bd = Math.min(bd, d); best = t; } };
  for (const a of allies) if (a !== s && a.down) see(a, a.p.x, a.p.z);
  const ck = CAMP[G.stage] || {}; if (ck.k === 'nodes' && allies.filter(a => a.job && a.job.led).length < 2) for (const c of charges) if (!c.done) see(c, c.x, c.z, ck.timer && G.timer < 80 ? 1 : 2);
  if (ck.k === 'free') for (const h of hostages) if (!h.free && !h.dead) see(h, h.p.x, h.p.z, 2);
  return s.job = best;
}
function doTask(s, j, dt) {
  const jx = j.x ?? j.p.x, jz = j.z ?? j.p.z, dd = Math.hypot(jx - s.p.x, jz - s.p.z);
  if (dd > 1.6) { s.tm -= dt; if (!s.path || s.tm <= 0) { if (!s.go(jx, jz)) { s.job = null; return; } s.tm = 1.2; } s.wantC = 0; s.run = dd > 6; if (s.walk(dt, s.run ? 5.8 : 3.4)) s.path = null; return; }
  s.path = null; s.wantC = 1; s.work = (s.work || 0) + dt; s.face = Math.atan2(jx - s.p.x, jz - s.p.z);
  if (!s.said) { s.said = 1; say(s.name, j.led ? 'Je prends cette charge. Couvre-moi !' : j.team === 'ally' ? `Je relève ${j.name}.` : 'Je m’occupe de ce civil.'); }
  if (s.work > (j.led ? 6 : j.team === 'ally' ? 4 : 3.4)) { if (j.led) defuse(j, s); else if (j.team === 'ally') { j.down = false; j.hp = 60; say(j.name, `Merci, ${s.name}.`); } else freeH(j, s); s.job = null; s.work = 0; s.said = 0; }
}
function spawnRides() { for (const [x, z, t] of MP.rides || []) vehs.push(new Vehicle(scene, t, x, z, Math.PI / 2)); }
const chg = { g: new THREE.BoxGeometry(.55, .38, .32), m: new THREE.MeshStandardMaterial({ color: 0x4a5236, roughness: .6, metalness: .3 }) };
function spawnCharges() { charges.forEach(c => scene.remove(c.o)); const cry = MP.id === 'temple'; charges = (PT(MP.id).nodes || []).map(([x, z]) => { const o = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(cry ? .7 : .35, cry ? .9 : .55, cry ? 1 : 2.4, 10), chg.m), led = new THREE.Mesh(cry ? new THREE.OctahedronGeometry(.7) : new THREE.TorusGeometry(.5, .09, 8, 24), new THREE.MeshBasicMaterial({ color: cry ? 0xff3fd0 : 0xff4020, toneMapped: false })); base.position.y = cry ? .5 : 1.2; base.castShadow = true; led.position.y = cry ? 2 : 2.7; if (!cry) led.rotation.x = Math.PI / 2; o.add(base, led); o.position.set(x, 0, z); scene.add(o); return { x, z, o, led, done: 0 }; }); }
let intel = [];
function spawnIntel() { intel.forEach(q => scene.remove(q.o)); const pts = PT(MP.id).intel || []; intel = pts.map(([x, z]) => { const o = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(.7, .45, .45), new THREE.MeshStandardMaterial({ color: 0x3a3e42, metalness: .6, roughness: .4 })), l = new THREE.Mesh(new THREE.BoxGeometry(.5, .05, .47), new THREE.MeshBasicMaterial({ color: 0xffb040, toneMapped: false })), beam = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .35, toneMapped: false, depthWrite: false })); b.position.y = .25; l.position.y = .5; beam.position.y = 3.3; o.add(b, l, beam); o.position.set(x, 0, z); scene.add(o); return { x, z, o, done: false }; }); G.in = intel.length; }
function takeIntel(q) { q.done = true; scene.remove(q.o); G.ic++; sfx.pick(); score(300, CAMP[G.stage].n + ' récupéré'); if (G.ic >= intel.length) complete(G.stage === 3 ? 1800 : 2200, CAMP[G.stage].n === 'code' ? 'codes copiés' : 'données sauvées'); }
function spawnHostages() { G.hn = PT(MP.id).hostages.length; hostages = PT(MP.id).hostages.map(([x, z]) => { const h = new Soldier(scene, 'civ', x, z, 'Otage'); h.yaw = h.face = R() * 6.28; h.wantC = 0; h.crouch = 0; h.unarmed = 1; return h; }); }
function spawnBoss() { if (boss) return; const [x, z] = PT(MP.id).boss[0]; boss = new Vehicle(scene, 'foe', x, z, Math.PI / 2); boss.wi = 1; boss.burst = 0; boss.bt = 2.5; boss.ct = 6; vehs.push(boss); }
function hurtCar(v, dm) { if (v.dead) return; if (NET.guest && v === boss) { NET.hitBoss(dm); return; } v.hp -= dm; if (v.hp <= 0) carDie(v); }
function carDie(v) {
  if (v.dead) return; v.hp = 0; v.wreck(); fx.boom(v.p.x, 1.2, v.p.z, 2.4); sfx.boom(2.4, Math.hypot(v.p.x - G.p.x, v.p.z - G.p.z)); fx.sources.push({ x: v.p.x, z: v.p.z, bank: 1, rate: 1.4, dark: 1 }); G.shake = Math.max(G.shake || 0, .5);
  for (const f of foes) if (!f.dead && Math.hypot(f.p.x - v.p.x, f.p.z - v.p.z) < 5) hurtFoe(f, 220, 'x', v !== G.car);
  if (G.car === v) { exitCar(true); G.hp -= 35; G.last = time; say('Sol', 'Orion, ton véhicule a sauté ! Tu es touché ?'); if (G.hp <= 0) { G.hp = 0; finish(false); } }
}
function enterCar() { if (G.car || DONE.has(G.stage)) return; const v = vehs.find(v => !v.dead && v.type !== 'foe' && Math.hypot(v.p.x - G.p.x, v.p.z - G.p.z) < v.t.L / 2 + 1.6); if (!v) return; G.car = v; G.cyaw = v.yaw - Math.PI / 2; G.cpit = -.18; G.camd = 0; G.rel = 0; inp.aim = false; G.vx = G.vz = 0; sfx.swap(); once('car' + v.type, 'Kade', v.t.turret ? 'Tourelle prête : clic gauche pour tirer, F pour descendre.' : 'Fonce, Orion. On te suit à pied.'); hud(); }
function exitCar(force) {
  const v = G.car; if (!v) return; const f = v.fwd, sx = -f.z, sz = f.x; let ok = false; for (const s of [1, -1]) { const x = v.p.x + sx * s * (v.t.W / 2 + 1), z = v.p.z + sz * s * (v.t.W / 2 + 1); if (free(x, z)) { G.p.x = x; G.p.z = z; ok = true; break; } } if (!ok) { G.p.x = v.p.x - f.x * (v.t.L / 2 + 1.2); G.p.z = v.p.z - f.z * (v.t.L / 2 + 1.2); }
  G.p.y = v.p.y; G.yaw = G.cyaw; G.pit = 0; G.car = null; engine(0, 0); if (!force) v.sp *= .25; vm.set(G.w); vm.setAtt(G.w, atts(G.w)); hud();
}
const TUR = { dmg: 40, rg: 90 };
function drive(dt) { // conduite, caméra à la troisième personne, tourelle
  const v = G.car, k = inp.k, c = x => k[x] ? 1 : 0, th = c('KeyW') + c('ArrowUp') - c('KeyS') - c('ArrowDown') - Math.round(inp.jz), st = c('KeyD') + c('ArrowRight') - c('KeyA') - c('ArrowLeft') + inp.jx;
  v.drive(dt, Math.sign(th), clamp(st, -1, 1), k.Space); G.p.x = v.p.x; G.p.z = v.p.z; G.p.y = v.p.y; const f = v.fwd; G.vx = f.x * v.sp; G.vz = f.z * v.sp; engine(1, v.sp);
  if (v.bump > 6) { sfx.crash(v.bump); G.shake = Math.max(G.shake || 0, v.bump * .03); hurtCar(v, v.bump * 1.2); if (!G.car) return; }
  if (Math.abs(v.sp) > 3.5) { const sg = Math.sign(v.sp), fx0 = v.p.x + f.x * v.t.L * .32 * sg, fz0 = v.p.z + f.z * v.t.L * .32 * sg; for (const s of foes) if (!s.dead && Math.hypot(s.p.x - fx0, s.p.z - fz0) < v.t.W * .8) { hurtFoe(s, 500, 'v', true); s.kv = { x: f.x * v.sp * .6, y: 3, z: f.z * v.sp * .6 }; fx.impact(s.p.x, 1, s.p.z, 0, 0, 0, 1); v.hp -= 6; G.shake = Math.max(G.shake || 0, .2); sfx.crash(6); } }
  G.cyaw -= inp.mx * .0024 * (touch ? 2 : 1); G.cpit = clamp(G.cpit - inp.my * .0024 * (touch ? 2 : 1), -.75, .42); inp.mx = inp.my = 0;
  const dist = v.t.cam, ty = v.p.y + 2.4, back = V(Math.sin(G.cyaw) * Math.cos(G.cpit), -Math.sin(G.cpit), Math.cos(G.cyaw) * Math.cos(G.cpit)); v.hide(); const hit = ray(v.p.x, ty, v.p.z, back.x, back.y, back.z, dist); v.sync();
  const L = Math.max(2.4, hit.t - .35); G.camd = G.camd ? G.camd + (L - G.camd) * Math.min(1, dt * (L < G.camd ? 20 : 3)) : L;
  G.shake = Math.max(0, (G.shake || 0) - dt * .8); const sh = G.shake * .05; cam.position.set(v.p.x + back.x * G.camd, ty + back.y * G.camd + .5, v.p.z + back.z * G.camd); cam.rotation.set(G.cpit + rr(-sh, sh), G.cyaw + rr(-sh, sh), 0); cam.fov = (innerWidth < innerHeight ? 80 : 68) + Math.min(10, Math.abs(v.sp) * .35); cam.updateProjectionMatrix();
  if (v.tur) { v.aim(G.cyaw + Math.PI / 2, G.cpit + .1, dt); v.cd -= dt; v.heat = Math.max(0, v.heat - dt * .22); if (v.heat > .98) v.lock = 1; if (v.heat < .35) v.lock = 0; if (inp.fire && v.cd <= 0 && !v.lock && !DONE.has(G.stage)) turret(v); }
  else { v.cd = (v.cd || 0) - dt; v.heat = Math.max(0, (v.heat || 0) - dt * .25); if (v.heat > .98) v.lock = 1; if (v.heat < .35) v.lock = 0; if (inp.fire && v.cd <= 0 && !v.lock && !DONE.has(G.stage)) carGun(v); }
}
// véhicule sans tourelle : mitrailleuse de capot (ou arme de poing pour les deux-roues), tir dans l'axe de la caméra
function carGun(v) { const two = v.t.L < 2.5; v.cd = two ? .16 : .1; v.heat += two ? .025 : .035; G.shots++; const f = v.fwd; q2.set(v.p.x + f.x * v.t.L * .45, v.p.y + (v.t.h || 1.6) * .7, v.p.z + f.z * v.t.L * .45); cam.getWorldPosition(o); d.set(rr(-1, 1) * .012, rr(-1, 1) * .012, -1).normalize().applyQuaternion(cam.quaternion); const t0 = ray(o.x, o.y, o.z, d.x, d.y, d.z, 120).t; o.set(o.x + d.x * Math.min(t0, 120), o.y + d.y * Math.min(t0, 120), o.z + d.z * Math.min(t0, 120)); d.copy(o).sub(q2).normalize(); o.copy(q2); fx.mflash(q2.x, q2.y, q2.z); sfx.shot(two ? [2200, .1, 260, .5, .25] : [3800, .12, 140, .7, .3]); v.hide(); const k = bullet(two ? Object.assign({}, TUR, { dmg: TUR.dmg * .6 }) : TUR, 0); v.sync(); if (k) { G.hits++; mark(k === 2 ? '#ff4433' : '#fff'); } }
function turret(v) { v.cd = .085; v.heat += .03; G.shots++; cam.getWorldPosition(o); d.set(rr(-1, 1) * .007, rr(-1, 1) * .007, -1).normalize().applyQuaternion(cam.quaternion); v.muzzle(q2); fx.mflash(q2.x, q2.y, q2.z); fx.muzzle(q2.x, q2.y, q2.z, 40, .05); sfx.shot([4600, .14, 120, .8, .35]); v.hide(); const k = bullet(TUR, 0); v.sync(); if (k) { G.hits++; mark(k === 2 ? '#ff4433' : '#fff'); } G.shake = Math.max(G.shake || 0, .05); }
const HAND = { proj: 1, v: 18, g: 13, dmg: 160, rad: 5.5, size: 1 }, SHELL = { proj: 2, v: 34, g: 0, dmg: 90, rad: 5, size: 1.3, enemy: 1 };
function throwG() { if (G.car || G.gren <= 0 || time < (G.gcd || 0) || DONE.has(G.stage)) return; G.gren--; G.gcd = time + .8; cam.getWorldPosition(o); d.set(0, .14, -1).normalize().applyQuaternion(cam.quaternion); launch(HAND); sfx.throw(); hud(); }
function tickBoss(dt) {
  const b = boss; if (!b || b.dead) return; const path = PT(MP.id).boss, wp = path[b.wi], dx = wp[0] - b.p.x, dz = wp[1] - b.p.z; if (Math.hypot(dx, dz) < 3) b.wi = (b.wi + 1) % path.length;
  const want = Math.atan2(-dz, dx), diff = Math.atan2(Math.sin(want - b.yaw), Math.cos(want - b.yaw)), pd = Math.hypot(G.p.x - b.p.x, G.p.z - b.p.z); if ((b.chk = (b.chk || 0) - dt) <= 0) { b.chk = 1.5; const m = Math.hypot(b.p.x - (b.lx ?? 1e9), b.p.z - (b.lz ?? 1e9)); if (m < .6 && pd >= 13) b.rev = 1.6; b.lx = b.p.x; b.lz = b.p.z; } if (b.rev > 0) { b.rev -= dt; b.drive(dt, -1, clamp(diff * 3, -1, 1), 0); } else b.drive(dt, pd < 13 ? 0 : 1, clamp(-diff * 2, -1, 1), pd < 13);
  const tx = G.p.x, ty = G.p.y + (G.car ? 2 : 1.3), tz = G.p.z; b.muzzle(q); const ya = Math.atan2(-(tz - b.p.z), tx - b.p.x), pa = Math.atan2(ty - q.y, pd); b.aim(ya, pa, dt);
  b.hide(); const see = pd < 55 && clear(q.x, q.y, q.z, tx, ty, tz); b.sync(); b.bt -= dt; b.ct -= dt; const aimed = Math.abs(Math.atan2(Math.sin(ya - b.ty), Math.cos(ya - b.ty))) < .14;
  if (see && aimed && b.bt <= 0 && b.burst <= 0) { b.burst = 6; b.bt = 2.6; } if (b.burst > 0 && (b.sh = (b.sh || 0) - dt) <= 0) { b.burst--; b.sh = .14; bossShot(b, tx, ty, tz, pd); }
  if (see && aimed && b.ct <= 0 && pd > 8) { b.ct = 7; b.muzzle(q2); const n = V(tx - q2.x, ty - .6 - q2.y, tz - q2.z).normalize(), m = new THREE.Mesh(shellG[2], shellMat); m.position.copy(q2); scene.add(m); G.proj.push({ o: m, p: q2.clone().addScaledVector(n, .8), v: n.multiplyScalar(SHELL.v), w: SHELL, t: 0, s: 0 }); fx.muzzle(q2.x, q2.y, q2.z, 300, .2, 26); fx.puff(q2.x, q2.z, 4); sfx.boom(.5, pd); }
}
function bossShot(b, tx, ty, tz, pd) { b.muzzle(q2); const hit = R() < clamp(.34 - pd * .006, .06, .3) * (G.cr > .5 ? .7 : 1), e = V(tx, ty, tz); if (!hit) e.add(V(rr(-1.2, 1.2), rr(-.6, 1), rr(-1.2, 1.2))); const n = e.clone().sub(q2), L = n.length(); n.divideScalar(L); b.hide(); G.car?.hide(); const w = ray(q2.x, q2.y, q2.z, n.x, n.y, n.z, hit ? L : 90); b.sync(); G.car?.sync(); const end = q2.clone().addScaledVector(n, w.t); fx.tracer(q2.clone(), end); fx.mflash(q2.x, q2.y, q2.z); sfx.far(pd, 0, false); if (hit && w.t >= L - .4) hurtMe(rr(4, 7), b); else if (w.hit) fx.impact(end.x, end.y, end.z, w.nx, w.ny, w.nz); }
function props(dt) {
  if (!NET.guest) tickBoss(dt); for (const v of vehs) if (v !== G.car && v !== boss && Math.abs(v.sp) > .05) v.drive(dt, 0, 0, 0);
  for (const c of charges) if (!c.done) c.led.visible = Math.sin(time * (G.timer < 30 ? 22 : 9)) > 0;
  for (const r of relays) if (!r.done) r.o.visible = Math.sin(time * 6) > -.4; if (claire) { claire.far = 0; claire.pose(dt); } tickCivs(dt);
  if (charges.length && !charges.every(c => c.done) && (props.b = (props.b || 0) - dt) <= 0) { props.b = G.timer < 30 ? .25 : .9; if (charges.some(c => !c.done && Math.hypot(c.x - G.p.x, c.z - G.p.z) < 25)) sfx.beep(); }
  hostages = hostages.filter(h => { if (h.dead) { h.dead += dt; h.pose(dt); if (h.dead > 14) { h.remove(); return false; } return true; } if (h.free) { const e = PT(MP.id).evac || [0, 112]; h.run = true; h.unarmed = 1; if (!h.path && !h.go(e[0], e[1])) h.path = [e]; if (h.walk(dt, 4.6) || Math.hypot(h.p.x - e[0], h.p.z - e[1]) < 4) { h.remove(); return false; } h.face = h.dir ?? h.face; } h.far = Math.hypot(h.p.x - G.p.x, h.p.z - G.p.z) > 34; h.pose(dt); return true; });
}

function shoot() {
  const w = wst(G.w), a = vm.aim;
  if (w.flame) { // lance-flammes : un cône de feu, pas de balle
    G.mag--; G.shots++; G.cd = 60 / w.rpm; G.trig = true; cam.getWorldPosition(o); d.set(0, 0, -1).applyQuaternion(cam.quaternion); q2.set(.13 * (1 - a), -.1, -.62).applyQuaternion(cam.quaternion).add(o); fx.flame(q2, d); if (R() < .3) sfx.flame(); let hit = 0;
    for (const f of shootable()) { if (f.dead) continue; const dx = f.p.x - o.x, dy = f.p.y + 1.1 - o.y, dz = f.p.z - o.z, L = Math.hypot(dx, dy, dz); if (L < w.rg && (dx * d.x + dy * d.y + dz * d.z) / L > .88 && clear(o.x, o.y, o.z, f.p.x, f.p.y + 1.1, f.p.z)) { hurtFoe(f, w.dmg, 'f', true); f.burn = 2.6; hit = 1; } }
    for (const v of vehs) if (!v.dead && v.type === 'foe' && Math.hypot(v.p.x - o.x, v.p.z - o.z) < w.rg) { hurtCar(v, 2); hit = 1; }  if (hit) G.hits++; return;
  }
  G.mag--; G.shots++; G.cd = 60 / (w.rpm * (w.spin ? Math.max(.3, G.spin) : 1)); G.trig = true; vm.silent = !!w.sil; vm.fire(); sfx.shot(w.snd); if (w.bolt) sfx.rack(); if (w.proj === 2) sfx.whoosh();
  const sp = (w.sp[0] * (1 - a) + w.sp[1]) * CH().acc * (1 + G.spread * .8 + Math.hypot(G.vx, G.vz) * .12 * (1 - a)) * (1 - G.cr * .3); G.spread = Math.min(2, G.spread + .28 * w.rc);
  cam.getWorldPosition(o); const rc = w.rc, c = vm.cur; q2.set((.13 + c.off[0]) * (1 - a), -.09, c.mz - .25).applyQuaternion(cam.quaternion).add(o); if (w.proj !== 1 && !w.sil) fx.muzzle(q2.x, q2.y, q2.z, 30, .05);
  const aim = () => d.set(rr(-1, 1) * sp, rr(-1, 1) * sp, -1).normalize().applyQuaternion(cam.quaternion);
  if (w.proj) { aim(); launch(w); } else { let hit = 0, dead = 0, jam = 0; for (let i = 0; i < (w.pel || 1); i++) { aim(); const k = bullet(w, a); if (k) { hit = 1; if (k === 2) dead = 1; if (k === 3) jam = 1; } } if (hit) { G.hits++; mark(jam ? '#ffd080' : dead ? '#ff4433' : '#fff'); } }
  G.ry += (.0088 + R() * .005) * (1 - a * .35) * rc; G.rx += rr(-.0055, .0055) * (1 - a * .3) * Math.min(2, rc); if (rc > 2.5) G.shake = Math.max(G.shake || 0, .12);
}
function bullet(g, a) { // une balle ou un plomb : 1 touché, 2 éliminé, 3 brouilleur
  const w = ray(o.x, o.y, o.z, d.x, d.y, d.z, 160); let h = null, max = w.t, cv = null; for (const f of shootable()) if (!f.dead) { const t = f.hit(o, d, max); if (t) { h = t; max = t.t; } } for (const c of [...hostages, claire, ...civs]) if (c && !c.dead && !c.free) { const t = c.hit(o, d, max); if (t) { cv = c; h = null; max = t.t; } }
  q.copy(o).addScaledVector(d, max); if (max > 6 && R() < (g.pel ? .35 : .7)) fx.tracer(q2, q); const dm = g.dmg * rr(.92, 1.1) * clamp(1.5 - max / g.rg * .5, .45, 1);
  if (cv) { fx.impact(q.x, q.y, q.z, -d.x, .2, -d.z, 1); civHit(cv, dm); return 0; }
  { const r = !h && nearRelay(q.x, q.y, q.z); if (r) { fx.impact(q.x, q.y, q.z, w.nx, w.ny, w.nz); hitRelay(r, g.pel ? 8 : Math.max(18, g.dmg * .6)); return 3; } }
  if (!h && nearJam(q.x, q.y, q.z)) { fx.impact(q.x, q.y, q.z, w.nx, w.ny, w.nz); hitJam(g.pel ? 6 : Math.max(20, g.dmg * .7)); return 3; }
  if (h) { fx.impact(q.x, q.y, q.z, -d.x, .2, -d.z, 1); hurtFoe(h.s, dm * (h.head ? 3 : 1), h.head, true); return h.s.dead ? 2 : 1; }
  if (w.hit) for (const v of vehs) { const b = v.box; if (!v.dead && q.x > b.x0 - .3 && q.x < b.x1 + .3 && q.z > b.z0 - .3 && q.z < b.z1 + .3 && q.y < b.y1 + .5) { fx.impact(q.x, q.y, q.z, w.nx, w.ny, w.nz); hurtCar(v, dm * (g.heavy ? .95 : v.t.armor)); return v.type === 'foe' ? 1 : 0; } }
  if (w.hit) { fx.impact(q.x, q.y, q.z, w.nx, w.ny, w.nz); if (!g.sil) for (const f of foes) if (!f.dead && Math.hypot(f.p.x - q.x, f.p.z - q.z) < 1.8) f.sup = 1; } return 0;
}
const nearJam = () => false;

// ---------- grenades et roquettes ----------
const shellMat = new THREE.MeshStandardMaterial({ color: 0x4c5638, roughness: .5, metalness: .4 }), shellG = [null, new THREE.SphereGeometry(.06, 12, 8), new THREE.CylinderGeometry(.02, .07, .5, 12).rotateX(-Math.PI / 2)];
function launch(w) { const m = new THREE.Mesh(shellG[w.proj], shellMat), p = o.clone().addScaledVector(d, .5); m.position.copy(p); m.lookAt(p.x - d.x, p.y - d.y, p.z - d.z); scene.add(m); G.proj.push({ o: m, p, v: d.clone().multiplyScalar(w.v).add(V(0, w.g ? 2.6 : 0, 0)), w, t: 0, s: 0 }); }
function shells(dt) {
  G.proj = G.proj.filter(b => {
    b.t += dt; b.v.y -= b.w.g * dt; const L = b.v.length() * dt; d.copy(b.v).normalize(); const w = ray(b.p.x, b.p.y, b.p.z, d.x, d.y, d.z, L); let t = w.t, hit = w.hit && w.t < L; for (const f of shootable()) if (!f.dead) { const k = f.hit(b.p, d, t); if (k) { t = k.t; hit = true; } } if (b.w.enemy && Math.hypot(b.p.x - G.p.x, b.p.y - G.p.y - 1.2, b.p.z - G.p.z) < (G.car ? 2.6 : 1.3)) hit = true;
    for (b.s += L; b.s > (b.w.proj === 2 ? .55 : .8); b.s -= b.w.proj === 2 ? .55 : .8) fx.trail(b.p.x, b.p.y, b.p.z, b.w.proj === 2); b.p.addScaledVector(d, Math.min(t, L)); b.o.position.copy(b.p); b.o.lookAt(b.p.x - d.x, b.p.y - d.y, b.p.z - d.z);
    if (!hit && b.t < 5) return true; scene.remove(b.o); b.p.addScaledVector(d, -.15); explode(b.p, b.w); return false;
  });
}
function explode(p, w) {
  const me = G.p, D = Math.hypot(p.x - me.x, p.y - 1 - me.y, p.z - me.z); fx.boom(p.x, Math.max(.15, p.y), p.z, w.size, w.enemy ? 'khar' : w.boom || 'feu'); sfx.boom(w.size, D); G.shake = Math.max(G.shake || 0, clamp(w.size * 5 / (D + 4), .08, 1.1)); let hit = false; if (!w.enemy) NET.boom(p, w.size);
  for (const f of shootable()) { if (f.dead) continue; const dx = f.p.x - p.x, dz = f.p.z - p.z, dd = Math.hypot(dx, dz, f.p.y + 1 - p.y); if (dd > w.rad) continue; const open = clear(p.x, p.y + .25, p.z, f.p.x, 1.2 + f.p.y, f.p.z), dm = w.dmg * (1 - (dd / w.rad) ** 1.4 * .85) * (open ? 1 : .3); hit = true; hurtFoe(f, dm, 'x', !w.enemy); f.sup = 1; if (f.dead) { const k = w.size * 4.2 * (1 - dd / w.rad * .7), h = Math.hypot(dx, dz) || 1; f.kv = { x: dx / h * k, y: 2.5 + k * .55, z: dz / h * k }; } }
  
  for (const r of relays) if (!r.done && Math.hypot(p.x - r.x, p.z - r.z) < w.rad * .7 + r.rad) { hit = true; hitRelay(r, w.dmg * .8); }
  for (const c of [...hostages, claire, ...civs]) if (c && !c.dead && !c.free && Math.hypot(c.p.x - p.x, c.p.z - p.z) < w.rad * .8 && !w.enemy) civHit(c, w.dmg * .6);
  for (const v of vehs) { if (v.dead || v === G.car || (w.enemy && v === boss)) continue; const dd = Math.hypot(v.p.x - p.x, v.p.z - p.z, v.p.y + 1 - p.y); if (dd < w.rad + 2.2) { hurtCar(v, w.dmg * (1 - dd / (w.rad + 2.2)) * (v.type === 'foe' ? 1 : .7)); if (v.type === 'foe') hit = true; } }
  if (hit && !w.enemy) { G.hits++; mark('#ff4433'); } if (D < w.rad * .85) hurtMe(Math.min(70, 62 * w.size * (1 - D / (w.rad * .85))), { p: { x: p.x, z: p.z } });
}
const mark = c => { const e = $('hm'); e.style.setProperty('--h', c); e.className = ''; void e.offsetWidth; e.className = 'on'; sfx.hit(); };
function hurtFoe(f, dm, head, me) { if (f.dead) return; if (f.peer) { if (me && PVP.hit(f, dm)) G.hits++; return; }
  if (f.K?.shield && head !== 'x' && head !== 'f' && head !== 'v' && f.hp > 0) { const sx = me ? G.p.x - f.p.x : 0, sz = me ? G.p.z - f.p.z : 0, L = Math.hypot(sx, sz) || 1; if (me && (Math.sin(f.yaw) * sx + Math.cos(f.yaw) * sz) / L > .45) { dm *= .18; if (time - (f.sht || 0) > .09) { f.sht = time; fx.spr.add('bouclier', f.p.x + sx / L * .7, f.p.y + 1.15, f.p.z + sz / L * .7, 1.7, 2.1, .2, { r: 0, k: .7 }); } once('kb', 'Juno', 'Porte-bouclier ! Contourne-le, ou envoie une grenade.'); } } if (NET.guest && f.puppet) { if (f.team === 'foe') { NET.hit(f, dm); f.flinch = 1; f.see = 1; if (me) { G.hits++; } } return; } f.hp -= dm; f.flinch = 1; f.sup = 1; f.see = 1; if (f.hp <= 0) { f.dead = .001; f.fs = R() < .75 ? 1 : -1; f.path = null; if (f.ki) fx.spr.add('khar', f.p.x, f.p.y + 1.1, f.p.z, .8, f.K.sc * 3, .4, { k: .9 }); if (me) { G.kills++; score({ x: 120, v: 120, f: 110 }[head] || (head ? 150 : 100), { x: 'explosion', v: 'écrasé', f: 'brûlé' }[head] || (head ? 'tir à la tête' : 'élimination')); sfx.kill(); } else G.score += 25; if (R() < .8) G.drops.push({ x: f.p.x, z: f.p.z, o: addAmmo(f.p.x - .4, f.p.z) }); if (R() < .12 || f.boss) addMed(f.p.x + .5, f.p.z); } }
function hurtMe(dm, fr) { if ((mode !== 'play' && !(PVP.on && mode !== 'end')) || DONE.has(G.stage) || (PVP.on && (PVP.out > 0 || PVP.safe > 0 || PVP.over))) return; if (G.car && dm < 900) { G.car.hp -= dm * (1 + G.car.t.armor * 2.5); G.last = time; sfx.hit(); if (G.car.hp <= 0) carDie(G.car); return; } G.hp -= dm < 900 ? dm * (fr.peer ? 1 : DF().dmg) / CH().arm * OPS.arm() : dm; G.last = time; sfx.hurt(); G.shake = Math.max(G.shake || 0, .16); $('dmg').style.opacity = Math.min(1, .22 + (100 - G.hp) / 130); const i = document.createElement('i'); i.fr = [fr.p.x, fr.p.z]; i.t = 1.1; $('dir').append(i); if (G.hp < 35 && !PVP.on && time - (G.warn || -30) > 22) { G.warn = time; say('Sol', 'Orion, tu es touché ! Mets-toi à couvert.'); } if (G.hp <= 0) { if (PVP.on) { hud(); PVP.die(fr.peer); return; } if (NET.guest) { G.hp = 100; const o = NET.others()[0]; if (o) { G.p.x = o.p.x + 1.5; G.p.z = o.p.z + 1.5; } say('Kade', 'On t’a relevé. Reste près de nous.'); return; } G.hp = 0; hud(); finish(false); } }
function volley(s, tx, ty, tz, tgt) { // un tir d'un soldat
  s.o.updateMatrixWorld(true); const m = s.muzzle(V()), D = Math.hypot(tx - m.x, tz - m.z), me = tgt === G, sp = me ? Math.hypot(G.vx, G.vz) : tgt.v || 0; let c = clamp((s.team === 'foe' ? .47 : .36) - D * .0095 / (s.K?.rg > 60 ? 4 : 1), .05, .42) * (s.K?.ac || 1) * (1 - Math.min(.45, sp * .075)) * (me && G.cr > .5 ? .72 : 1) * (s.sup > .3 ? .5 : 1); const hit = R() < c; const e = V(tx, ty, tz); if (!hit) e.add(V(rr(-.9, .9), rr(-.5, .9), rr(-.9, .9)));
  const n = e.clone().sub(m), L = n.length(); n.divideScalar(L); const w = ray(m.x, m.y, m.z, n.x, n.y, n.z, hit ? L : 90), end = m.clone().addScaledVector(n, w.t); fx.tracer(m, end, s.team === 'foe'); fx.mflash(m.x, m.y, m.z, s.team === 'foe'); s.kick = 1; const dx = m.x - G.p.x, dz = m.z - G.p.z, dist = Math.hypot(dx, dz), pan = (dx * Math.cos(G.yaw) - dz * Math.sin(G.yaw)) / (dist + 1); sfx.far(dist, pan, s.team !== 'foe'); if (dist > 4) fx.muzzle(m.x, m.y, m.z, 22, .05);
  if (hit && w.t >= L - .3) { if (me) hurtMe(rr(5.5, 9) * (s.K?.dm || 1), s); else if (s.team === 'foe') { if (!tgt.down) { tgt.hp -= rr(4, 7); tgt.flinch = 1; if (tgt.hp <= 0) { tgt.hp = 0; tgt.down = true; tgt.path = null; tgt.dt = 0; say(NAMES[(tgt.i + 1) % 3], `${tgt.name} est à terre ! Orion, relève ${tgt.name === 'Kade' ? 'Kade' : tgt.name}.`); } } } else hurtFoe(tgt, rr(12, 18), false, false); if (!me) fx.impact(tx, ty, tz, -n.x, .2, -n.z, 1); }
  else if (w.hit && w.t < 90) { fx.impact(end.x, end.y, end.z, w.nx, w.ny, w.nz); if (me && R() < .5) sfx.whiz(pan); }
}

// ---------- intelligence ----------
function brain(s, dt) {
  s.cd -= dt; s.think -= dt; s.sup *= Math.exp(-dt * 1.4); const foe = s.team === 'foe', me = G.p;
  if (s.think <= 0) { // choix de la cible
    s.think = rr(.25, .45); let b = null, bd = 1e9; const list = foe ? [G, ...allies] : foes; for (const t of list) { if (t.dead || t.down) continue; const tp = t.p, ty = t === G ? (G.car ? 2 : 1.62 - G.cr * .55) : t.headY() - .25, dd = Math.hypot(tp.x - s.p.x, tp.z - s.p.z); if (dd > (foe ? s.K?.rg || 62 : 44)) continue; const c = clear(s.p.x, s.headY() - .1, s.p.z, tp.x, ty + tp.y, tp.z); const sc = dd * (foe && t === G ? .75 : 1) + (c ? 0 : 60); if (sc < bd) { bd = sc; b = t; s.vis = c; } } s.tg = b;
  }
  const t = s.tg, seen = t && s.vis; s.see = clamp(s.see + (seen ? dt * 1.6 : -dt * .5), 0, 1); s.run = false;
  if (foe) {
    if (s.K?.heal && (s.ht = (s.ht ?? 2) - dt) <= 0) { s.ht = 2.4; let n = 0; for (const f of foes) if (!f.dead && f !== s && !f.boss && f.hp < f.max && Math.hypot(f.p.x - s.p.x, f.p.z - s.p.z) < 13) { f.hp = Math.min(f.max, f.hp + 30); n++; fx.spr.add('portail', f.p.x, f.p.y + 1.1, f.p.z, 2.2, .7, .7, { vr: 4, k: .6 }); } if (n) { fx.spr.add('portail', s.p.x, s.p.y + 1.6, s.p.z, .6, 3.4, .8, { vr: -3, k: .8 }); once('kp', 'Sol', 'Un prêtre khar soigne les autres. Abats-le en premier !'); } }
    if (s.ki === 3 && seen && s.cd < .75 && s.cd > 0) { if ((s.gl = (s.gl || 0) - dt) <= 0) { s.gl = .16; const g = s.muzzle(V()); fx.spr.add('eclair', g.x, g.y, g.z, .5, 1.9 - s.cd, .2, { k: .8 }); } once('ks', 'Kade', 'Reflet au loin, tireur d’élite ! À couvert.'); }
    s.tm -= dt; const tp = t ? t.p : me;
    if (s.path) { s.wantC = 0; s.run = !seen && s.path.length - s.pi > 5; if (s.walk(dt, (s.run ? 4.6 : 3) * (s.K?.sp || 1))) { s.path = null; s.tm = rr(3, 6.5) * (s.ki === 1 ? .45 : 1); } }
    else if (s.tm <= 0) { const far = Math.hypot(me.x - s.p.x, me.z - s.p.z); const c = coverSpot(s, tp.x, tp.z, s.ki === 3 ? 26 : s.ki === 2 ? 4 : 8, s.ki === 3 ? 46 : s.ki === 2 ? 11 : far > 34 ? 24 : 18); if (c) s.go(...c); else if (far > 14) s.go(me.x + rr(-6, 6), me.z + rr(-6, 6)); s.tm = 1.2; }
    else s.wantC = (s.sup > .35 || (s.cd > .7 && s.b <= 0)) ? 1 : 0;
  } else {
    const a = G.yaw, back = [[-2.8, 1.4], [2.9, 1.0], [-1.2, 3.4]][s.i], gx = me.x + Math.cos(a) * back[0] + Math.sin(a) * back[1], gz = me.z - Math.sin(a) * back[0] + Math.cos(a) * back[1], D = Math.hypot(me.x - s.p.x, me.z - s.p.z); s.tm -= dt;
    const j = task(s); if (j) { doTask(s, j, dt); } else if (!autonomy(s, t, seen, me, D, dt)) {
    if (D > 45) { for (let i = 0; i < 12; i++) { const x = me.x + Math.sin(a) * 6 + rr(-3, 3), z = me.z + Math.cos(a) * 6 + rr(-3, 3); if (free(x, z)) { s.p.x = x; s.p.z = z; s.path = null; break; } } }
    if (s.tm <= 0 && Math.hypot(gx - s.p.x, gz - s.p.z) > (seen ? 6 : 2.4)) { s.go(gx, gz); s.tm = rr(.7, 1.1); }
    if (s.tm <= 0 && seen && t && R() < .08) { const c = coverSpot(s, t.p.x, t.p.z, 6, 16); if (c && Math.hypot(c[0] - me.x, c[1] - me.z) < 14) { s.go(...c); s.tm = rr(2.5, 4); } }
    if (s.path) { s.wantC = 0; s.run = !seen && D > 9; if (s.walk(dt, s.run ? 6.4 : 3.6)) s.path = null; } else s.wantC = (G.cr > .5 || (seen && s.cd > .5)) ? 1 : 0;
    }
  }
  for (const u of [...foes, ...allies]) if (u !== s && !u.dead) { const dx = s.p.x - u.p.x, dz = s.p.z - u.p.z, dd = dx * dx + dz * dz; if (dd < .5 && dd > 1e-4) { const k = dt * 1.6 / Math.sqrt(dd); if (free(s.p.x + dx * k, s.p.z + dz * k)) { s.p.x += dx * k; s.p.z += dz * k; } } }
  { const dx = s.p.x - me.x, dz = s.p.z - me.z, dd = Math.hypot(dx, dz); if (dd < .8 && dd > .01 && free(s.p.x + dx / dd * .1, s.p.z + dz / dd * .1)) { s.p.x += dx / dd * dt * 3; s.p.z += dz / dd * dt * 3; } }
  for (const v of vehs) { const b = v.box, m = .38; if (!b || s.p.y > b.y1 - .3) continue; const x0 = b.x0 - m, x1 = b.x1 + m, z0 = b.z0 - m, z1 = b.z1 + m; if (s.p.x > x0 && s.p.x < x1 && s.p.z > z0 && s.p.z < z1) { const o = [s.p.x - x0, x1 - s.p.x, s.p.z - z0, z1 - s.p.z], i = o.indexOf(Math.min(...o)); if (i === 0) s.p.x = x0; else if (i === 1) s.p.x = x1; else if (i === 2) s.p.z = z0; else s.p.z = z1; } }
  const lvl = map.lvl(s.p.x, s.p.z); s.p.y += (lvl - s.p.y) * Math.min(1, dt * 12);
  if (t && s.see > .15) { const tp = t.p, ty = t === G ? (G.car ? 1.8 : 1.45 - G.cr * .55) : t.headY() - .42; s.face = Math.atan2(tp.x - s.p.x, tp.z - s.p.z); s.pitch = Math.atan2(ty + tp.y - (s.headY() - .2), Math.hypot(tp.x - s.p.x, tp.z - s.p.z)); if (seen && s.see > .75 && !s.run && s.crouch < .75 && s.cd <= 0) { if (s.b <= 0) s.b = foe ? s.K?.b || 2 + R() * 3 | 0 : 2 + R() * 2 | 0; volley(s, tp.x, tp.y + ty, tp.z, t); s.b--; s.cd = s.b > 0 ? .11 : (foe ? rr(1.1, 2.4) * (s.K?.cd || 1) : rr(1.8, 3.6)); } }
  else { s.pitch *= .9; if (s.path) s.face = s.dir ?? s.yaw; else if (!foe) s.face = G.yaw + Math.PI + [-.5, .5, 2.6][s.i]; }
}

// ---------- joueur ----------
let stepT = 0;
function player(dt) {
  const k = inp.k, p = G.p, code = c => k[c] ? 1 : 0; let f = code('KeyW') + code('ArrowUp') - code('KeyS') - code('ArrowDown') - inp.jz, r = code('KeyD') + code('ArrowRight') - code('KeyA') - code('ArrowLeft') + inp.jx; const L = Math.hypot(f, r); if (L > 1) { f /= L; r /= L; }
  if (PVP.on && PVP.out > 0) { G.vx = G.vz = 0; inp.mx = inp.my = 0; inp.fire = false; cam.position.y += (p.y + .5 - cam.position.y) * Math.min(1, dt * 4); cam.rotation.z += (.5 - cam.rotation.z) * Math.min(1, dt * 3); return; }
  if (G.car) { drive(dt); if (time - G.last > 5 && G.hp < 100) G.hp = Math.min(100, G.hp + dt * 11); return; }
  const wp = wst(G.w), sens = .0021 * (1 - vm.aim * (1 - wp.fov / 72) * .97) * (touch ? 2.1 : 1); G.yaw -= inp.mx * sens; G.pit = clamp(G.pit - inp.my * sens, -1.45, 1.45);
  const wantC = k.KeyC ? 1 : 0; G.cr += (wantC - G.cr) * (1 - Math.exp(-dt * 12)); const sprint = (k.ShiftLeft || k.ShiftRight || (touch && L > .96)) && f > .3 && !inp.aim && !inp.fire && !wantC && !G.rel, sp = (sprint ? 6.6 : 4.3) * wp.mv * CH().spd * (1 - G.cr * .5) * (1 - vm.aim * .42), s = Math.sin(G.yaw), c = Math.cos(G.yaw), ac = 1 - Math.exp(-dt * (G.air ? 2.5 : 12));
  G.vx += ((-s * f + c * r) * sp - G.vx) * ac; G.vz += ((-c * f - s * r) * sp - G.vz) * ac; p.x += G.vx * dt; p.z += G.vz * dt;
  const fl = pushOut(p, .36, 1.7 - G.cr * .6); if (k.Space && !G.air) { G.vy = 5; G.air = true; } G.vy -= 14 * dt; p.y += G.vy * dt; if (p.y <= fl) { if (G.air && G.vy < -4) { sfx.step(1); G.shake = Math.max(G.shake || 0, .07); } p.y += (fl - p.y) * (fl > p.y + .05 ? Math.min(1, dt * 16) : 1); G.vy = 0; G.air = false; } else if (p.y > fl + .1) G.air = true;
  p.x = clamp(p.x, map.lim[0], map.lim[1]); p.z = clamp(p.z, map.lim[2], map.lim[3]);
  const v = Math.hypot(G.vx, G.vz); if (!G.air && v > 1) { stepT += dt * v; if (stepT > (sprint ? 2.5 : 1.9)) { stepT = 0; sfx.step(sprint); } }
  // arme
  G.cd -= dt; G.spread *= Math.exp(-dt * 5); if (G.rel > 0) { G.rel += dt / wp.rl * OPS.reload(); if (G.rel >= 1) { const n = Math.min(wp.mag - G.mag, G.res); G.mag += n; G.res -= n; G.rel = 0; } }
  if ((k.KeyR || (inp.fire && G.mag === 0 && G.cd <= 0)) && !G.rel && G.mag < wp.mag && G.res > 0) { G.rel = .001; sfx.reload(wp.rl); if (foes.some(f => !f.dead)) k.KeyR = 0; }
  if (!inp.fire) G.trig = false; let pull = false; if (wp.burst) { if (inp.fire && !G.trig && G.bl <= 0 && G.cd <= 0) G.bl = wp.burst; pull = G.bl > 0; } else pull = inp.fire && ((wp.auto && !G.semi[G.w]) || !G.trig);
  G.spin = clamp(G.spin + (wp.spin && inp.fire && !G.rel ? dt * 1.5 : -dt * 1.1), 0, 1); if (wp.spin && G.spin < .5) pull = false;
  if (pull && G.cd <= 0 && !G.rel && !DONE.has(G.stage)) { if (G.mag > 0) { shoot(); if (wp.burst && --G.bl <= 0) G.cd = .3; } else { G.bl = 0; sfx.dry(); G.cd = .3; } }
  if (mode !== 'play') return;
  if (time - G.last > 5 && G.hp < 100) G.hp = Math.min(100, G.hp + dt * 11);
  G.ry *= Math.exp(-dt * 7); G.rx *= Math.exp(-dt * 7); G.shake = Math.max(0, (G.shake || 0) - dt * .8); G.bob += v * dt * 1.75;
  const sh = G.shake * .06, b = Math.min(1, v / 5) * (1 - vm.aim * .8); cam.position.set(p.x, p.y + 1.66 - G.cr * .62 + Math.abs(Math.cos(G.bob)) * .035 * b, p.z); cam.rotation.set(clamp(G.pit + G.ry + rr(-sh, sh), -1.5, 1.5), G.yaw + G.rx + rr(-sh, sh), -r * .008 * b); const fv = innerWidth < innerHeight ? 84 : 72; cam.fov = fv - vm.aim * (fv - wp.fov) + (sprint ? 4 : 0) * b; cam.updateProjectionMatrix();
  vm.update(dt, { aim: inp.aim && !G.rel, sprint: sprint && v > 4, speed: v, mx: inp.mx, my: inp.my, reload: G.rel, mag: G.mag, sunCam: q.copy(SUN).applyQuaternion(cam.quaternion.clone().invert()) }); inp.mx = inp.my = 0;
}

// ---------- affichage ----------
const mc = $('map').getContext('2d'); 
const goal = () => { if (G.stage === OPER) return OPS.goal(); const c = CAMP[G.stage]; if (!c || c.done) return null; const P2 = PT(MP.id); if (c.k === 'jail') { if (!G.key) return G.keyD ? [G.keyD[0], 1, G.keyD[1], 'Badge'] : G.keyF && !G.keyF.dead ? [G.keyF.p.x, 2.4, G.keyF.p.z, 'Geôlier'] : null; if (!G.open && G.doorO) return [G.doorO.position.x, 2.6, G.doorO.position.z, 'Cellules']; return near(hostages.filter(h => !h.free && !h.dead).map(h => ({ x: h.p.x, z: h.p.z })), 'Colon', 1.6); } if (c.k === 'tower') return G.tw || G.twF ? null : [P2.reach[0], 3, P2.reach[1] + 2.6, c.label]; if (c.k === 'nodes') return near(charges.filter(q => !q.done), c.n[0].toUpperCase() + c.n.slice(1), 2.6); if (c.k === 'free') return near(hostages.filter(h => !h.free && !h.dead).map(h => ({ x: h.p.x, z: h.p.z })), c.who || 'Colon', 1.6); if (c.k === 'collect') return near(intel.filter(q => !q.done), c.n[0].toUpperCase() + c.n.slice(1), 1.4); if (c.k === 'hold') { const h = c.at || P2.hold; return [h[0], 2, h[1], c.label || 'Zone d’atterrissage']; } if (c.k === 'boss') return boss && !boss.dead ? [boss.p.x, 4, boss.p.z, 'Marcheur'] : null; if (c.k === 'rush') { let bi = 0; G.rc.forEach((v, i) => { if (v > 0 && (G.rc[bi] <= 0 || v < G.rc[bi])) bi = i; }); const q = P2.rush[bi]; return [q[0], 2, q[1], q[2][0].toUpperCase() + q[2].slice(1)]; } if (c.k === 'reach') return [P2.reach[0], 3, P2.reach[1], c.label]; if (c.k === 'destroy') { const r = near(relays.filter(q => !q.done), MP.id === 'desert' ? 'Foreuse' : 'Cœur de balise', MP.id === 'desert' ? 12 : 2.8); if (r) return r; const bb = c.boss === 'walker' ? boss : varga; return bb && !bb.dead ? [bb.p.x, c.boss === 'walker' ? 4 : 2.4, bb.p.z, c.boss === 'walker' ? 'Marcheur' : 'Prélat'] : null; } return null; };
const near = (l, t, y) => { let b = null, bd = 1e9; for (const c of l) { const d = Math.hypot(c.x - G.p.x, c.z - G.p.z); if (d < bd) { bd = d; b = c; } } return b ? [b.x, y, b.z, t] : null; };
function tactile() { const c = document.body.classList, a = !!G.car, v = !a && !G.down && vehs.find(v => !v.dead && v.type !== 'foe' && Math.hypot(v.p.x - G.p.x, v.p.z - G.p.z) < v.t.L / 2 + 1.6); c.toggle('vise', vm.aim > .4); c.toggle('auto', a); c.toggle('pres', !!v); const t = a ? 'Sortir' : 'Piloter'; if ($('tV').textContent !== t) { $('tV').textContent = t; $('tJ').textContent = a ? 'Frein' : 'Saut'; } }
function minimap() {
  const c = mc, S = 344, z = 5.2, p = G.p; c.save(); c.clearRect(0, 0, S, S); c.beginPath(); c.arc(S / 2, S / 2, S / 2, 0, 7); c.clip(); c.fillStyle = '#1d1916'; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2); c.rotate(G.yaw); c.scale(z, z); c.translate(-p.x, -p.z); c.globalAlpha = .94; c.drawImage(MP.base, ...MP.view); c.globalAlpha = 1;
  const dot = (x, y, r, k) => { c.fillStyle = '#000a'; c.beginPath(); c.arc(x, y, r + .4, 0, 7); c.fill(); c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }; for (const d of G.drops) dot(d.x, d.z, .6, '#f3ece1'); for (const f of foes) if (!f.dead && (OPS.scan() || f.see > .4 || Math.hypot(f.p.x - p.x, f.p.z - p.z) < 14)) dot(f.p.x, f.p.z, 1.15, '#ff4433'); for (const a of allies) dot(a.p.x, a.p.z, 1.15, a.down ? '#ffb347' : '#8fd0dc'); for (const v of vehs) { c.save(); c.translate(v.p.x, v.p.z); c.rotate(-v.yaw); c.fillStyle = v.dead ? '#333' : v.type === 'foe' ? '#ff4433' : '#e8d38a'; c.fillRect(-v.t.L / 2, -v.t.W / 2, v.t.L, v.t.W); c.restore(); } for (const q of charges) if (!q.done) dot(q.x, q.z, 1, '#ffd23a'); for (const h of hostages) if (!h.free && !h.dead) dot(h.p.x, h.p.z, 1.1, '#ffffff'); if (claire) dot(claire.p.x, claire.p.z, 1.1, '#ffffff'); for (const m of meds) dot(m.x, m.z, .8, '#5fd06a'); for (const h of PT(MP.id).huts || []) { c.fillStyle = '#e8c04a'; c.fillRect(h[0][0] - 1.6, h[0][1] - 1.6, 3.2, 3.2); } for (const r of relays) if (!r.done) dot(r.x, r.z, 1.2, '#ffd23a'); if (varga && !varga.dead) dot(varga.p.x, varga.p.z, 1.6, '#ff4433'); c.restore();
  const g = goal(); if (g) { let dx = g[0] - p.x, dz = g[2] - p.z, X = (dx * Math.cos(G.yaw) - dz * Math.sin(G.yaw)) * z, Y = (dx * Math.sin(G.yaw) + dz * Math.cos(G.yaw)) * z; const L = Math.hypot(X, Y), m = S / 2 - 16; if (L > m) { X *= m / L; Y *= m / L; } c.save(); c.translate(S / 2 + X, S / 2 + Y); c.rotate(.785); c.fillStyle = '#fff'; c.fillRect(-10, -10, 20, 20); c.fillStyle = '#ff4433'; c.fillRect(-7, -7, 14, 14); c.restore(); }
  c.save(); c.translate(S / 2, S / 2); c.fillStyle = '#f3ece133'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 110, -Math.PI / 2 - .6, -Math.PI / 2 + .6); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -13); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fill(); c.stroke(); const n = S / 2 - 16; c.font = '700 24px "Barlow Condensed",Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; for (const [l, a] of [['N', MP.north || 0], ['O', (MP.north || 0) - Math.PI / 2]]) { const x = Math.sin(a + G.yaw) * n, y = -Math.cos(a + G.yaw) * n; c.strokeText(l, x, y); c.fillText(l, x, y); } c.restore();
}
$('bl').innerHTML = [CH().n, ...NAMES].map(n => `<div class="m"><span>${n}</span><i><u></u></i><em></em></div>`).join(''); const bars = [...$('bl').children]; picker($('pick'), c => { $('bl').children[0].querySelector('span').textContent = c.n; });
const marks = {}; const mk = (id, cls) => marks[id] || (marks[id] = $('marks').appendChild(Object.assign(document.createElement('div'), { className: 'w ' + cls })));
function place(id, cls, x, y, z, text, edge) { const e = mk(id, cls); q.set(x, y, z).project(cam); let X = q.x, Y = q.y, bh = q.z > 1; if (bh) { X = -X; Y = -Y; } if (!edge && (bh || Math.abs(X) > 1 || Math.abs(Y) > 1)) { e.style.display = 'none'; return; } if (edge && (bh || Math.abs(X) > .9 || Math.abs(Y) > .72)) { const s = Math.max(Math.abs(X) / .9, Math.abs(Y) / .72, .001); X /= s; Y /= s; if (bh) Y = -.6; } e.style.display = ''; e.style.transform = `translate(${(X + 1) / 2 * innerWidth}px,${(1 - Y) / 2 * innerHeight}px) translate(-50%,-50%)`; if (e.textContent !== text) e.textContent = text; }
const last = {}; const put = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
function hud() {
  const m = MIS[G.stage]; put('mk', m[0]); put('mt', m[1]); put('md', G.stage === OPER ? OPS.text() : (() => { const c = CAMP[G.stage]; if (!c || c.done) return m[2]; if (c.k === 'jail') return !G.key ? 'Abattez le geôlier et prenez son badge' : !G.open ? 'Ouvrez la porte des cellules' : `Colons libérés : ${G.hs} sur ${G.hn || 4}`; if (c.k === 'tower') return G.tw > 0 ? `Explosion dans ${Math.ceil(G.tw)} s — éloignez-vous !` : G.twF ? 'Le relais tombe…' : 'Posez la charge au pied du relais'; if (c.k === "nodes") return `${c.n === "cristal" ? "Cristaux" : c.n[0].toUpperCase() + c.n.slice(1) + "s"} : ${G.ch} sur ${charges.length}${c.timer ? `, ${Math.max(0, Math.ceil(G.timer))} s` : ''}`; if (c.k === 'collect') return `${c.n[0].toUpperCase() + c.n.slice(1)}s : ${G.ic} sur ${intel.length}`; if (c.k === 'free') return `${c.who ? c.who + 's' : 'Colons'} libérés : ${G.hs} sur ${G.hn || 4}`; if (c.k === 'boss') return `Marcheur : ${boss && !boss.dead ? Math.ceil(boss.hp / boss.t.hp * 100) + ' %' : 'abattu'}`; if (c.k === 'rush') return PT(MP.id).rush.map((q, i) => `${'ABC'[i]} ${Math.round(G.rc[i] * 100)} %`).join(' · ') + (G.rt > 0 ? ` — ${clock(G.rt)}` : ' — abattez le marcheur'); if (c.k === 'arena') return 'Limite : 15 éliminations ou 8 minutes'; if (c.k === 'survive') return `Vague ${G.wv} · ennemis : ${foes.filter(f => !f.dead).length + G.late.length}`; if (c.k === 'hold') return `Tenez la zone : ${Math.max(0, Math.ceil(G.hold2))} s`; if (c.k === 'destroy') { const w = c.boss === 'walker', bb = w ? boss : varga, mx = w ? (boss?.t.hp || 1500) : 900; return `${w ? 'Foreuses' : 'Cœurs'} : ${G.rl || 0} sur ${relays.length}, ${w ? 'marcheur' : 'Prélat'} : ${bb && !bb.dead ? Math.ceil(bb.hp / mx * 100) + ' %' : 'abattu'}`; } return m[2]; })()); put('sc', G.score.toLocaleString('fr')); const wp = wst(G.w), low = G.mag <= wp.mag * .27; put('gr', `Grenades ${G.gren}`); if (G.car) { const v = G.car; put('ammo', Math.round(Math.abs(v.sp) * 3.6)); put('res', 'km/h'); put('gun', `${v.t.n} ${Math.max(0, Math.round(v.hp / v.t.hp * 100))} %${v.tur ? (v.lock ? ', tourelle en surchauffe' : ', tourelle : clic gauche') : ''}, ${touch ? 'touchez Sortir pour descendre' : 'F pour sortir'}`); $('ammo').className = v.hp < v.t.hp * .3 ? 'low' : ''; } else { put('ammo', G.mag); put('res', G.res); put('gun', G.rel ? 'Rechargement…' : G.mag === 0 && !G.res ? 'Vide : B pour changer d\'arme' : low && G.res && wp.mag > 1 ? 'R pour recharger' : `${wp.n}, ${wp.k.toLowerCase()}${G.semi[G.w] ? ', coup par coup' : ''}`); $('ammo').className = low ? 'low' : ''; } loadout.slots.forEach((id, i) => { put('sl' + i, `${i + 1}  ${byId[id].n}`); $('sl' + i).className = i === loadout.s ? 'on' : ''; });
  [G, ...allies].forEach((a, i) => { const h = Math.ceil(a.hp), e = bars[i]; e.children[1].firstChild.style.width = h + '%'; e.children[2].textContent = a.down ? 'KO' : h; e.className = 'm' + (h < 35 ? ' bad' : ''); });
}
function overlay(dt) { if (touch) tactile(); OPS.overlay();
  const g = goal(); if (g) place('g', 'obj', g[0], g[1], g[2], `${g[3]}, ${Math.round(Math.hypot(g[0] - G.p.x, g[2] - G.p.z))} m`, true); else if (marks.g) marks.g.style.display = 'none';
  for (const a of allies) { const D = Math.hypot(a.p.x - G.p.x, a.p.z - G.p.z); place(a.name, 'al', a.p.x, a.p.y + (a.down ? .8 : 2.1 - a.crouch * .5), a.p.z, a.down ? `${a.name} à terre` : a.name, a.down && D < 40); if (marks[a.name]) marks[a.name].style.opacity = vm.aim > .5 ? .2 : D > 24 && !a.down ? .35 : 1; }
  const s = 7 + (G.spread * 9 + Math.hypot(G.vx, G.vz) * 1.6 + (G.air ? 9 : 0) + byId[G.w].sp[0] * 260 - 5.5) * (1 - G.cr * .3), x = $('x').children; { const sc = byId[G.w].scope && vm.aim > .86; $('scope').hidden = !sc; $('bl').style.opacity = $('br').style.opacity = sc ? .55 : 1; } $('x').style.opacity = clamp(1 - vm.aim * 2 - vm.spr, 0, .9); x[0].style.left = s + 'px'; x[1].style.left = -s - 9 + 'px'; x[2].style.top = s + 'px'; x[3].style.top = -s - 9 + 'px';
  const dm = $('dmg'), tg = G.hp < 40 ? .3 + (40 - G.hp) / 60 : 0; dm.style.opacity = +dm.style.opacity + (tg - +dm.style.opacity) * Math.min(1, dt * 2.4);
  for (const i of [...$('dir').children]) { i.t -= dt; if (i.t <= 0) { i.remove(); continue; } const dx = i.fr[0] - G.p.x, dz = i.fr[1] - G.p.z; i.style.opacity = Math.min(1, i.t * 1.6); i.style.transform = `rotate(${Math.atan2(dx * Math.cos(G.yaw) - dz * Math.sin(G.yaw), -(dx * Math.sin(G.yaw) + dz * Math.cos(G.yaw)))}rad)`; }
}

// ---------- boucle ----------
let prev = performance.now(), slow = 0, fast = 0, fr = 0, moy = 16;
function draw() {
  sun.target.position.set(Math.round((cam.position.x - Math.sin(cam.rotation.y) * 14) / 2) * 2, 0, Math.round((cam.position.z - Math.cos(cam.rotation.y) * 14) / 2) * 2); sun.position.copy(sun.target.position).addScaledVector(SUN, 80); sky.dome.position.set(cam.position.x, 0, cam.position.z); W.red.intensity = (Math.sin(time * 31) > .96 || Math.sin(time * 1.7) > .995) ? 12 : 60; W.signs.forEach((m, i) => m.color.setScalar(W.red.intensity > 20 || i ? 2.4 : .5));
  ren.shadowMap.autoUpdate = true; ground.render(cam, time); ren.setRenderTarget(null); ren.clear(); if (post) post.render(); else ren.render(scene, cam); if (mode !== 'menu' && !G?.car && !(byId[G.w].scope && vm.aim > .86)) { ren.clearDepth(); ren.shadowMap.autoUpdate = false; ren.render(vm.scene, vm.cam); }
}
const dot = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a10 })); dot.material.color.multiplyScalar(3); dot.visible = false; scene.add(dot);
function laser() { dot.visible = !G.car && atts(G.w).has('las') && vm.aim < .5 && !G.rel; if (!dot.visible) return; cam.getWorldPosition(o); d.set(0, 0, -1).applyQuaternion(cam.quaternion); let t = ray(o.x, o.y, o.z, d.x, d.y, d.z, 60).t; for (const f of foes) if (!f.dead) { const h = f.hit(o, d, t); if (h) t = h.t; } dot.position.copy(o).addScaledVector(d, t - .03); dot.scale.setScalar(.6 + t * .04); }
function tick(dt) {
  time += dt; G.t += dt; player(dt); if (mode !== 'play') return; if (NET.guest) NET.guestTick(dt); else { missions(dt); if (mode === 'play' && OPS.on) OPS.tick(dt); NET.hostTick(dt); } PVP.tick(dt); if (mode !== 'play') return; OPS.frame(dt); radio(dt); shells(dt); props(dt); if (mode !== 'play') return; G.car?.hide();
  for (const s of [...foes, ...allies]) { if (s.burn > 0 && !s.dead) { s.burn -= dt; if (R() < .6) fx.burn(s.p.x, s.p.y, s.p.z); hurtFoe(s, dt * 28, 'f', true); } if (s.dead) { s.dead += dt; s.v = 0; if (s.kv) { const k = s.kv; s.p.x += k.x * dt; s.p.z += k.z * dt; const fl = pushOut(s.p, .3, .6); k.y -= 13 * dt; s.p.y += k.y * dt; if (s.p.y <= fl && k.y < 0) { s.p.y = fl; s.kv = null; } } } else if (s.down) { s.v = 0; s.dt += dt; if (s.dt > 28) { s.down = false; s.hp = 40; say(s.name, "C'est bon, je me relève."); } } else { if (!s.puppet) brain(s, dt); if (mode !== 'play') return; if (s.team === 'ally' && s.hp < 100) s.hp = Math.min(100, s.hp + dt * 1.2); } s.far = Math.hypot(s.p.x - G.p.x, s.p.z - G.p.z) > 34; s.pose(dt); } G.car?.sync(); laser();
  foes = foes.filter(f => { if (f.dead > 14) { f.remove(); return false; } return true; });
  const cd = Math.hypot(MP.car[0] - G.p.x, MP.car[1] - G.p.z); ambience(clamp(1 - cd / 32, 0, 1), 0); if (cd < 2.6) hurtMe(dt * 9, { p: { x: MP.car[0], z: MP.car[1] } });
  W.key.rotation.y = time * 1.4; W.key.position.y = 1.08 + Math.sin(time * 2.4) * .05; W.halo.material.uniforms.t.value = time; if (G.stage === 1) W.led.visible = Math.sin(time * 9) > -.3; else W.led.visible = true;
}
function loop(now) {
  requestAnimationFrame(loop); const raw = now - prev; prev = now; const dt = clamp(raw / 1000, 0, .05); gamepad(dt); if (PVP.on && (mode === 'pause' || mode === 'arm')) { time += dt; if (NET.guest) NET.guestTick(dt); else NET.hostTick(dt); PVP.tick(dt); } if (mode === 'pause' || mode === 'fly' || mode === 'arm' || mode === 'end' || document.hidden) return;
  if (mode === 'play') { tick(dt); if (mode !== 'play') return; } else { time += dt; }
  fx.update(dt, cam.position, time); draw(); if (mode === 'play') { overlay(dt); if (fr++ % 2 === 0) minimap(); if (fr % 4 === 0) hud(); }
  // netteté adaptée à la machine
  moy += (raw - moy) * .05; if (moy > 26) slow += dt; else slow = 0; if (moy < 17.5 && pr < prMax) fast += dt; else fast = 0; if (slow > 1.6 && pr > .55) { pr = Math.max(.55, pr * .82); fx.q = Math.max(.55, fx.q * .85); slow = 0; moy = 20; resize(); } if (fast > 8) { pr = Math.min(prMax, pr * 1.12); fast = 0; resize(); }
}

// ---------- manette (API Gamepad, disposition standard Xbox / PlayStation) ----------
const pad = { on: false, b: [], k: [], fire: false, aim: false, mv: false };
const PADK = { 0: 'Space', 1: 'KeyC', 2: ['KeyR', 'KeyE'], 10: 'ShiftLeft' };
function padFocus(d) { const scr = [...document.querySelectorAll('.scr')].find(e => !e.hidden && e.id !== 'fly'); if (!scr) return; const l = [...scr.querySelectorAll('button')].filter(b => !b.hidden && b.offsetParent && !b.disabled); if (!l.length) return; const i = l.indexOf(document.activeElement); l[(i < 0 ? 0 : i + d + l.length) % l.length].focus(); }
function gamepad(dt) {
  const all = navigator.getGamepads ? [...navigator.getGamepads()].filter(g => g && g.connected) : [], gp = all.find(g => g.mapping === 'standard') || all[0];
  if (!gp) { if (pad.on) { pad.on = false; document.body.classList.remove('pad'); for (const c of pad.k) inp.k[c] = 0; pad.k = []; if (pad.mv) inp.jx = inp.jz = 0; if (pad.fire) inp.fire = false; if (pad.aim) inp.aim = false; pad.mv = pad.fire = pad.aim = false; } return; }
  const now = gp.buttons.map(b => b.pressed || b.value > .5), was = pad.b, hit = i => now[i] && !was[i]; pad.b = now;
  const ax = i => { const v = gp.axes[i] || 0, a = Math.abs(v); return a < .14 ? 0 : Math.sign(v) * ((a - .14) / .86); };
  if (!pad.on) { pad.on = true; document.body.classList.add('pad'); if (mode === 'play') banner('Manette connectée', 'Start pour la pause, Select pour l’armurerie'); else padFocus(0); return; }
  if (mode !== 'play') {
    if (pad.k.length) { for (const c of pad.k) inp.k[c] = 0; pad.k = []; }
    if (mode === 'fly') return;
    if (hit(12) || hit(14)) padFocus(-1); if (hit(13) || hit(15)) padFocus(1);
    if (hit(0)) { const e = document.activeElement; if (e && e.tagName === 'BUTTON' && e.offsetParent) e.click(); else padFocus(0); }
    if (mode === 'pause' && (hit(9) || hit(1))) resume(); else if (mode === 'pause' && (hit(8) || hit(3))) openArm();
    else if (mode === 'arm') { if (hit(1) || hit(9) || hit(8)) resume(); if (hit(4)) $('as0').click(); if (hit(5)) $('as1').click(); }
    return;
  }
  // déplacement : stick gauche
  const lx = ax(0), ly = ax(1); if (!touch || lx || ly || pad.mv) { inp.jx = lx; inp.jz = ly; pad.mv = !!(lx || ly); }
  // regard : stick droit, courbe progressive, plus lent en visant
  const rx = ax(2), ry = ax(3), cv2 = v => v * Math.abs(v) * .65 + v * .35, look = (G.car ? 1250 : 1430) * dt;
  inp.mx += cv2(rx) * look; inp.my += cv2(ry) * look * .8;
  // gâchettes
  const rt = (gp.buttons[7]?.value || 0) > .35, lt = (gp.buttons[6]?.value || 0) > .35;
  if (rt !== pad.fire) { inp.fire = rt; pad.fire = rt; } if (lt !== pad.aim) { inp.aim = lt; pad.aim = lt; }
  // boutons maintenus : A saut, B accroupi, X recharger / agir, L3 courir
  const held = []; for (const [i, c] of Object.entries(PADK)) if (now[i]) held.push(...[].concat(c)); if (now[11]) held.push('ShiftLeft');
  for (const c of pad.k) if (!held.includes(c)) inp.k[c] = 0; for (const c of held) inp.k[c] = 1; pad.k = held;
  // boutons à une pression
  if (hit(9)) { pause(); return; } if (hit(8) && !G.car) { openArm(); return; }
  if (hit(3)) swap(); if (hit(14)) swap(0); if (hit(15)) swap(1); if (hit(5)) throwG(); if (hit(12)) G.car ? exitCar() : enterCar();
  if ((hit(4) || hit(13)) && byId[G.w].auto && !G.car) { G.semi[G.w] = !G.semi[G.w]; sfx.swap(); hud(); }
  if (G.car && hit(1)) exitCar();
}
addEventListener('gamepadconnected', () => { if (mode !== 'play') setTimeout(() => padFocus(0), 50); });

// ---------- commandes ----------
let locked = false, hadLock = false, dragLook = false;
const lock = () => { if (touch) return; try { const r = cv.requestPointerLock?.(); r?.catch?.(() => { dragLook = true; }); } catch (e) { dragLook = true; } };
document.addEventListener('pointerlockerror', () => { dragLook = true; });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (locked) { hadLock = true; dragLook = false; } else if (hadLock && mode === 'play') pause(); });
function start(stage) { $('hud').style.visibility = ''; initAudio(); pauseAudio(false); reset(stage); mode = 'play'; prev = performance.now(); for (const i of ['menu', 'end', 'pause']) $(i).hidden = true; $('hud').hidden = false; document.activeElement?.blur(); lock(); brief(stage); }
const clock = t => `${t / 60 | 0} min ${String(t % 60 | 0).padStart(2, '0')}`, accuracy = () => G.shots ? Math.round(G.hits / G.shots * 100) + ' %' : '0 %';
const stats = a => a.map(([l, v]) => `<div><b>${v}</b>${l}</div>`).join('');
function hold() { $('hud').style.visibility = 'hidden'; inp.k = {}; inp.fire = inp.aim = false; pauseAudio(true); document.exitPointerLock?.(); }
function pause() { if (mode !== 'play') return; mode = 'pause'; hold(); $('ps').innerHTML = stats([['Temps de jeu', clock(G.t)], ['Ennemis éliminés', G.kills], ['Précision', accuracy()], ['Score', G.score.toLocaleString('fr')]]); const m = MIS[G.stage]; $('ph').textContent = PVP.on ? 'La partie en ligne continue pendant la pause.' : `${m[0]} : ${m[1].toLowerCase()}.`; $('quit').hidden = PVP.on && NET.guest; $('pause').hidden = false; $('res2').focus(); }
function resume() { $('hud').style.visibility = ''; mode = 'play'; prev = performance.now(); pauseAudio(false); $('pause').hidden = $('arm').hidden = true; G.trig = true; document.activeElement?.blur(); lock(); }
// armurerie : le combat est arrêté pendant le choix
const BARS = [['Dégâts', w => w.flame ? .85 : w.proj ? (w.proj === 2 ? 1 : .8) : Math.min(1, w.dmg * (w.pel || 1) / 180)], ['Portée', w => w.flame ? .08 : w.proj ? .55 : Math.min(1, Math.sqrt(w.rg / 200))], ['Cadence', w => Math.min(1, w.rpm / 1150)], ['Précision', w => w.pel ? .2 : clamp(1 - w.sp[1] * 95, .12, 1)], ['Mobilité', w => clamp((w.mv - .7) / .5, .08, 1)]];
const cards = $('cards'); cards.innerHTML = WEAPONS.map(w => `<button class="card" id="w-${w.id}" data-w="${w.id}"><canvas width="360" height="132"></canvas><b>${w.n}</b><span>${w.k}</span><em></em></button>`).join('');
function detail(id) { const w = byId[id]; $('dn').textContent = w.n; $('dk').textContent = `${w.k}. ${w.d}`; $('db').innerHTML = BARS.map(([n, f]) => `<div><span>${n}</span><i><u style="width:${Math.round(f(w) * 100)}%"></u></i></div>`).join(''); $('da').textContent = `Chargeur ${w.mag}, réserve ${G.am[id].r}`; }
function attUI() { const w = byId[G.w], a = atts(G.w), l = ATT.filter(x => canAtt(w, x.id)); $('atn').textContent = l.length ? `Accessoires de l'arme en main : ${w.n}` : `Pas d'accessoire pour le ${w.n}`; $('atts').innerHTML = l.map(x => `<button class="alt att" data-a="${x.id}" aria-pressed="${a.has(x.id)}" title="${x.d}">${x.n}</button>`).join(''); }
$('atts').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = atts(G.w), k = b.dataset.a; a.has(k) ? a.delete(k) : a.add(k); const m = wst(G.w).mag, am = G.am[G.w]; if (am.m > m) { am.r += am.m - m; am.m = m; } vm.setAtt(G.w, a); sfx.swap(); attUI(); hud(); };
function armory() { attUI(); [0, 1].forEach(i => { const b = $('as' + i); b.textContent = `Emplacement ${i + 1} : ${byId[loadout.slots[i]].n}`; b.setAttribute('aria-pressed', i === loadout.s); }); for (const c of cards.children) { const id = c.dataset.w, k = loadout.slots.indexOf(id); c.classList.toggle('on', G.w === id); c.querySelector('em').textContent = k >= 0 ? `Emplacement ${k + 1}` : `${G.am[id].m} / ${G.am[id].r}`; } detail(G.w); }
function openArm() { if (mode !== 'play' && mode !== 'pause') return; if (PVP.on && PVP.out > 0) return; if (mode === 'play') { mode = 'arm'; hold(); } mode = 'arm'; $('pause').hidden = true; $('arm').hidden = false; armory(); $('w-' + G.w).focus({ preventScroll: true }); }
cards.onclick = e => { const c = e.target.closest('.card'); if (!c) return; const id = c.dataset.w, k = loadout.slots.indexOf(id); if (k >= 0 && k !== loadout.s) loadout.slots[k] = loadout.slots[loadout.s]; loadout.slots[loadout.s] = id; equip(id); armory(); };
for (const ev of ['pointerover', 'focusin']) cards.addEventListener(ev, e => { const c = e.target.closest('.card'); if (c && mode === 'arm') detail(c.dataset.w); }); cards.addEventListener('pointerleave', () => { if (mode === 'arm') detail(G.w); });
[0, 1].forEach(i => $('as' + i).onclick = () => { if (loadout.s !== i) { loadout.s = i; equip(loadout.slots[i]); armory(); } }); $('ax').onclick = resume; $('pa').onclick = openArm; $('tW').onclick = openArm;
addEventListener('wheel', e => { if (mode === 'play' && Math.abs(e.deltaY) > 3 && performance.now() - (swap.t || 0) > 260) { swap.t = performance.now(); swap(); } }, { passive: true });
const r1n = v => Math.round(v * 10) / 10;
const pseudo = () => ($('nick').value.trim() || CH().n).slice(0, 16);
{ const e = $('nick'); try { e.value = localStorage.getItem('orion-nom') || ''; } catch (x) { } e.oninput = () => { try { localStorage.setItem('orion-nom', e.value.trim()); } catch (x) { } }; e.onchange = () => NET.room?.presence({ name: pseudo() }); }
OPS = createOps({ game: 'orion', $, scene, touch, G: () => G, MP: () => MP, PVP: () => PVP, net: () => NET, mode: () => mode, foes: () => foes, allies: () => allies, boss: () => boss, free, path, spawnNear, say, banner, score, finish, full, enterCar, place,
  hide: id => { if (marks[id]) marks[id].style.display = 'none'; }, lvl: (x, z) => map.lvl ? map.lvl(x, z) : 0, pick: () => sfx.pick(), win: () => sfx.win(), pop: t => { $('pop').textContent = t; clearTimeout(score.t); score.t = setTimeout(() => $('pop').textContent = '', 1600); }, fresh: n => fresh(n),
  prepare: (map, t) => { CAMP[OPER] = { z: map, k: 'oper', t }; MIS[OPER] = t; START[OPER] = [...(START[CH0[map]] || [0, 0, 0])]; }, elite: (x, z) => { elite(x, z); return foes[foes.length - 1]; }, spawnBoss: () => spawnBoss(), nextBoss: () => { boss = null; spawnBoss(); },
  addVeh: (t, x, z, yaw) => { const v = new Vehicle(scene, t, x, z, yaw); vehs.push(v); return v; }, blast: (x, y, z) => explode(V(x, y, z), { ...HAND, dmg: 260, rad: 7, size: 2 }),
  aim: L => { cam.getWorldPosition(o); d.set(0, 0, -1).applyQuaternion(cam.quaternion); const w = ray(o.x, o.y, o.z, d.x, d.y, d.z, L); let t = w.hit ? w.t : d.y < -.01 ? Math.min(L, o.y / -d.y) : 0; return t ? { x: o.x + d.x * t, z: o.z + d.z * t } : null; } }, OPDATA);
const NET = createNet({ game: 'orion', name: () => pseudo(), G: () => G, foes: () => foes, allies: () => allies, hostages: () => hostages, charges: () => charges, intel: () => intel, relays: () => relays, boss: () => boss, scene, Soldier, mode: () => mode, won: () => lastWin, survMap: () => G?.stage === OPER ? OPS.code() : G?.stage === 99 ? survMap : G?.stage === ARENA ? PVP.map : null, setKind: (f, k) => setKind(f, k, false), extra: () => PVP.extra(), boomFx: (x, y, z, s = .5) => fx.boom(x, y, z, s, 'plasma'),
  hurtFoe: (f, d) => hurtFoe(f, d, false, false), hitRelay, hurtCar, freeH: h => freeH(h), defuse: c => defuse(c), takeIntel: q => takeIntel(q), clear, hurtMe, carDie, finish, say,
  me: () => [r1n(G.p.x), r1n(G.p.y), r1n(G.p.z), r1n(G.yaw), r1n(G.pit), G.cr > .5 ? 1 : 0, inp.fire && !G.car && !G.rel && mode === 'play' ? 1 : 0, G.down ? 1 : 0],
  shotFx: (s, m) => { const a = s.muzzle(V()), c = Math.cos(m[4]); fx.tracer(a, V(a.x - Math.sin(m[3]) * c * 40, a.y + Math.sin(m[4]) * 40, a.z - Math.cos(m[3]) * c * 40), false); },
  foeShot: (f, me) => { fx.tracer(f.muzzle(V()), V(me.x + rr(-.4, .4), me.y + 1.3, me.z + rr(-.4, .4)), true); },
  markCharge: c => { c.done = 1; c.led?.material.color.set(0x30ff60); G.ch++; }, markIntel: q => { q.done = true; scene.remove(q.o); G.ic++; }, markRelay: r => { r.done = 1; r.o?.material?.color?.set(0x201010); G.rl = (G.rl || 0) + 1; },
  sinceHit: () => time - G.last, autoAmmo: () => { for (const id of loadout.slots) if (G.am[id] && G.am[id].r < byId[id].res * .4) G.am[id].r = Math.round(byId[id].res); if (G.gren < 2) G.gren = 2; },
  follow: (st, sm) => { if (st === OPER) { first = st; cpSave = null; OPS.select(sm); reset(st); brief(st); mode = 'play'; return; } if (st === ARENA) { first = st; cpSave = null; arenaMap(sm); reset(st); mode = 'play'; return; } if (sm) { survMap = sm; if (typeof CAMP !== 'undefined' && CAMP[99]) CAMP[99].z = sm; START[99] = [...(START[CH0[sm]] || [0, 0, 0])]; } const keep = CITY(st) === MP.id ? { x: G.p.x, z: G.p.z, yaw: G.yaw } : null; first = st; cpSave = null; reset(st); if (keep) { G.p.x = keep.x; G.p.z = keep.z; G.yaw = keep.yaw; } else brief(st); mode = 'play'; },
  guestUse: (dt, req) => { const p = G.p; let u = null; const near = (x, z, d) => Math.hypot(x - p.x, z - p.z) < d;
    hostages.forEach((h, i) => { if (!h.free && !h.dead && near(h.p.x, h.p.z, 2)) u = { t: 'Libérer', d: 1.3, f: () => req('h', i) }; }); charges.forEach((c, i) => { if (!c.done && near(c.x, c.z, 2.2)) u = { t: 'Désamorcer / activer', d: 2, f: () => req('c', i) }; }); intel.forEach((q, i) => { if (!q.done && near(q.x, q.z, 2)) u = { t: 'Récupérer', d: 1.4, f: () => req('i', i) }; });
    $('use').hidden = !u; if (u) { $('ut').textContent = u.t; $('uk').textContent = 'E'; $('use').querySelector('i').hidden = false; if (inp.use || inp.k.KeyE) { G.use += dt; if (G.use >= u.d * CH().use) { G.use = 0; u.f(); } } else G.use = 0; $('use').querySelector('u').style.width = G.use / (u.d * CH().use) * 100 + '%'; } } });
const arenaMap = z => { if (!START[CH0[z]]) z = 'colonie'; PVP.map = z; CAMP[ARENA].z = z; };
PVP = createPvp({ net: NET, G: () => G, name: () => pseudo(), foes: () => foes, inp: () => inp, lim: () => MP.lim, free, indoor: (x, z) => !clear(x, 1.5, z, x, 7, z), box: () => $('vs'), finish, ended: () => mode === 'end', rejoin: H => { arenaMap(H.sm); start(ARENA); },
  refill: () => { G.am = full(1); G.gren = 3; G.rel = 0; cam.rotation.z = 0; hud(); }, hurt: (dm, s, peer) => { hurtMe(dm, { p: s.p, peer }); }, killed: n => { G.kills++; score(100, `${n} éliminé`); sfx.kill(); mark('#ff4433'); }, boomFx: (x, y, z) => fx.spr.add('plasma', x, y, z, .8, 3.4, .5, { k: 1.2 }), khar: (x, z) => G.late.push({ t: .1, x, z }) });
{ const coop = $('coop'); if (coop) { const st = $('coopst'), list = $('hosts'); $('host').onclick = () => { const on = $('host').getAttribute('aria-pressed') !== 'true'; $('host').setAttribute('aria-pressed', on); if (on) NET.hostGame(); else NET.leave(); $('host').textContent = on ? 'Partie ouverte : lancez une mission' : 'Créer une partie'; };
  NET.init(hosts => { if (!hosts) { st.textContent = 'Multijoueur indisponible ici : il faut ouvrir le jeu depuis un partage à votre nom (pas par le lien public).'; $('host').hidden = true; list.textContent = ''; return; } st.textContent = hosts.length ? 'Parties ouvertes :' : 'Aucune partie ouverte pour l’instant.'; list.textContent = '';
    for (const h of hosts) { const b = document.createElement('button'); b.className = 'alt'; b.textContent = `Rejoindre ${String(h.presence.name || 'Joueur').slice(0, 24)}` + (h.presence.st === ARENA ? ` · Arène ${h.presence.vs?.m === 'tdm' ? 'par équipes' : 'chacun pour soi'}` : MIS[h.presence.st] ? ` · ${MIS[h.presence.st][0]}` : '') + ` · ${NET.count(h.peer)} joueur${NET.count(h.peer) > 1 ? 's' : ''}`; b.onclick = () => { NET.joinGame(h.peer); const pr = h.presence; if (pr.st === ARENA) { arenaMap(pr.sm); PVP.mid = 0; first = ARENA; start(ARENA); return; } if (pr.st === OPER) { OPS.select(pr.sm); fresh(OPER); return; } if (pr.sm) { survMap = pr.sm; if (typeof CAMP !== 'undefined' && CAMP[99]) CAMP[99].z = pr.sm; START[99] = [...(START[CH0[pr.sm]] || [0, 0, 0])]; } cpSave = null; first = pr.st || 1; start(first); }; list.append(b); } }); } }
$('arena').onclick = () => { const z = $('am').value; NET.hostGame(); PVP.mode = $('at').value; arenaMap(z); CAMP[ARENA].t[1] = PVP.mode === 'tdm' ? 'Deux équipes' : 'Chacun pour soi'; fresh(ARENA); };
const fresh = n => { cpSave = null; first = n; start(n); }; { const dd = () => document.querySelectorAll('[data-d]').forEach(b => b.classList.toggle('on', +b.dataset.d === diff)); document.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { diff = +b.dataset.d; try { localStorage.setItem('orion-diff', diff); } catch (e) { } dd(); }); dd(); $('svgo').onclick = () => { survMap = $('sv').value; CAMP[99].z = survMap; const c0 = START[CH0[survMap]] || [0, 0, 0]; START[99] = [...c0]; fresh(99); }; } $('play').onclick = () => { initAudio(); cinema('intro_colonie', () => fresh(1)); }; document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => +b.dataset.c === 18 ? cinema('intro_flotte', () => fresh(18)) : fresh(+b.dataset.c)); document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => setQuality(+b.dataset.q)); setQuality(Q); $('tG').onclick = throwG; $('tC').onclick = () => { inp.k.KeyC = inp.k.KeyC ? 0 : 1; $('tC').classList.toggle('on', !!inp.k.KeyC); }; $('tJ').onpointerdown = e => { e.preventDefault(); inp.k.Space = 1; if (G.car) addEventListener('pointerup', () => inp.k.Space = 0, { once: true }); else setTimeout(() => inp.k.Space = 0, 180); }; $('tV').onclick = () => G.car ? exitCar() : enterCar(); $('cont').onclick = () => start(cpSave.stage || 3); $('res2').onclick = resume; $('quit').onclick = $('full').onclick = () => fresh(first); $('again').onclick = e => { const d = e.target.dataset; if (+d.n) cpSave = null; start(+d.s); };
const vx = () => document.querySelectorAll('.vx').forEach(b => { b.textContent = `Voix radio : ${audio.voice ? 'oui' : 'non'}`; b.setAttribute('aria-pressed', audio.voice); }); document.querySelectorAll('.vx').forEach(b => b.onclick = () => { audio.voice = !audio.voice; vx(); }); vx();
addEventListener('keydown', e => { if (e.target.id === 'nick') return; if (e.code === 'KeyM' && !e.repeat) setMute(!audio.mute); if (mode === 'pause' && e.code === 'KeyP') { resume(); return; } if (mode === 'arm') { if (e.code === 'KeyB' || e.code === 'Escape') { e.preventDefault(); resume(); } else if (e.code === 'Digit1' || e.code === 'Digit2') $('as' + (e.code === 'Digit1' ? 0 : 1)).click(); return; } if (mode === 'pause' && e.code === 'KeyB') { openArm(); return; } if (mode !== 'play') return; if (e.code === 'KeyP' || e.code === 'Escape') { pause(); return; } if (e.code === 'KeyB' && !e.repeat && !G.car) { e.preventDefault(); openArm(); return; } if (e.code === 'Digit1' || e.code === 'Digit2') swap(e.code === 'Digit1' ? 0 : 1); if (!e.repeat) { if (e.code === 'KeyF') G.car ? exitCar() : enterCar(); if (e.code === 'KeyG') throwG(); OPS.key(e.code); if (e.code === 'KeyV' && byId[G.w].auto && !G.car) { G.semi[G.w] = !G.semi[G.w]; sfx.swap(); hud(); } } if (!e.ctrlKey && !e.metaKey) e.preventDefault(); if (!e.repeat) inp.k[e.code] = 1; });
addEventListener('keyup', e => { inp.k[e.code] = 0; }); addEventListener('blur', () => { inp.k = {}; inp.fire = false; if (mode === 'play' && !navigator.webdriver) pause(); });
cv.addEventListener('mousedown', e => { if (mode !== 'play' || touch) return; if (!locked) lock(); if (e.button === 0) inp.fire = true; if (e.button === 2) inp.aim = true; }); addEventListener('mouseup', e => { if (e.button === 0) inp.fire = false; if (e.button === 2) inp.aim = false; }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (mode === 'play' && !touch && (locked || dragLook)) { const k = dragLook ? 1.9 : 1; if (Math.abs(e.movementX) < 400) { inp.mx += e.movementX * k; inp.my += e.movementY * k; } } });
{ // écran tactile : pouce gauche pour bouger, droit pour regarder
  let mv = null, lk = null; const J = $('joy'); const hold = (id, f) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); f(true); b.lx = e.clientX; b.ly = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => f(false)); return b; };
  const F = hold('tF', v => inp.fire = v); F.addEventListener('pointermove', e => { if (inp.fire) { inp.mx += e.clientX - F.lx; inp.my += e.clientY - F.ly; F.lx = e.clientX; F.ly = e.clientY; } }); $('tA').onclick = () => inp.aim = !inp.aim; $('tR').onclick = () => { inp.k.KeyR = 1; setTimeout(() => inp.k.KeyR = 0, 120); }; hold('tE', v => inp.use = v); $('tP').onclick = pause;
  cv.addEventListener('pointerdown', e => { if (!touch || mode !== 'play') return; if (e.clientX < innerWidth * .45 && !mv) { mv = { i: e.pointerId, x: e.clientX, y: e.clientY }; J.hidden = false; J.style.left = e.clientX - 55 + 'px'; J.style.top = e.clientY - 55 + 'px'; } else if (!lk) lk = { i: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (mv?.i === e.pointerId) { let x = (e.clientX - mv.x) / 50, y = (e.clientY - mv.y) / 50; const L = Math.max(1, Math.hypot(x, y)); inp.jx = x /= L; inp.jz = y /= L; J.firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else if (lk?.i === e.pointerId) { inp.mx += e.clientX - lk.x; inp.my += e.clientY - lk.y; lk.x = e.clientX; lk.y = e.clientY; } });
  const up = e => { if (mv?.i === e.pointerId) { mv = null; inp.jx = inp.jz = 0; J.hidden = true; } if (lk?.i === e.pointerId) lk = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

// ---------- démarrage ----------
await step(86, "L'armurerie…"); for (const w of WEAPONS) vm.thumb(ren, w.id, cards.querySelector(`#w-${w.id} canvas`)); resize();
await step(92, 'Compilation des lumières…'); reset(1); cam.position.set(1, 1.7, 52); fx.update(.05, cam.position, 0); for (let i = 0; i < 90; i++) fx.update(.1, cam.position, i * .1); ren.compile(scene, cam); draw(); await step(100);
$('ld').hidden = true; $('go').hidden = false;
const boot = d => { if (d?.cp) { cpSave = d.cp; $('cont').hidden = false; } }; const hot = window.claude?.hot; hot?.snapshot?.(() => ({ cp: cpSave })); if (hot?.ready) hot.ready(boot); else boot(hot?.data);
window.FRACTURE = { get OPS() { return OPS; }, hurtCar, place, goal, get marks() { return marks; }, PT, get PVP() { return PVP; }, NET, setKind, set late(q) { G.late.push(q); }, get G() { return G; }, get vehs() { return vehs; }, get boss() { return boss; }, get charges() { return charges; }, get hostages() { return hostages; }, get relays() { return relays; }, get meds() { return meds; }, get varga() { return varga; }, get claire() { return claire; }, enterCar, exitCar, throwG, hurtFoe, goal, hitRelay, get post() { return post; }, setQuality, get foes() { return foes; }, get allies() { return allies; }, get mode() { return mode; }, get ms() { return moy; }, inp, cam, start, equip, explode, openArm, tick, draw, vm, ren, scene, hitJam, fx, hud, minimap, overlay, setMap, save, set cp(v) { cpSave = v; }, get MP() { return MP; }, freeze() { mode = 'pause'; }, play() { mode = 'play'; } };
requestAnimationFrame(loop);
