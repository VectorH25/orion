// Ressources de la banque d'images : matières, effets animés, classes khar et cinématiques.
import * as THREE from 'three';
import { habille, aKit } from './troupes.js';
let low = false; try { low = localStorage.getItem('orion-q') === '0'; } catch (e) { }
const TL = new THREE.TextureLoader(), cache = {};
export function tex(n, color = true) { const k = n + color; if (cache[k]) return cache[k]; const t = cache[k] = TL.load(`img/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// couleur + relief ; en qualité basse, la couleur seule
export const surf = (n, k = 1) => low ? { map: tex(n) } : { map: tex(n), normalMap: tex(n + '_n', false), normalScale: new THREE.Vector2(k, -k) };

// ---------- effets : un atlas de 4 × 2 images, dessiné en une seule passe ----------
export const CELL = { feu: 0, plasma: 1, khar: 2, eclair: 3, etincelles: 4, bouclier: 5, portail: 6 };
export class Sprites {
  constructor(scene, cap = 36) {
    this.cap = cap; this.list = []; const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new Float32Array(cap * 4); this.b = new Float32Array(cap * 4); for (const [n, arr] of [['iA', this.a], ['iB', this.b]]) { const t = new THREE.InstancedBufferAttribute(arr, 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); } g.instanceCount = 0;
    const at = TL.load('img/effets.webp'); at.colorSpace = THREE.SRGBColorSpace; at.generateMipmaps = false; at.minFilter = THREE.LinearFilter;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: at } },
      vertexShader: 'attribute vec4 iA,iB;varying vec2 u;varying float k;void main(){float c=iB.y;u=(uv+vec2(mod(c,4.),1.-floor(c/4.)))*vec2(.25,.5);k=iB.x;float s=sin(iB.z),o=cos(iB.z);vec4 mv=viewMatrix*vec4(iA.xyz,1.);mv.xy+=mat2(o,s,-s,o)*position.xy*iA.w;mv.z+=iB.w;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D t;varying vec2 u;varying float k;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(c*c*(1.+c)*k*1.7,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
  }
  add(cell, x, y, z, s0, s1, life, o = {}) { if (this.list.length >= this.cap) this.list.shift(); this.list.push({ c: CELL[cell], x, y, z, s0, s1, life, t: 0, r: o.r ?? Math.random() * 6.28, vr: o.vr || 0, k: o.k || 1, f: o.f ?? .3 }); }
  update(dt) {
    this.list = this.list.filter(p => (p.t += dt) < p.life); this.list.forEach((p, i) => { const k = p.t / p.life, e = 1 - (1 - k) ** 3; this.a.set([p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * e], i * 4); this.b.set([p.k * Math.min(1, (1 - k) / .7), p.c, p.r + p.vr * p.t, p.f], i * 4); });
    this.g.instanceCount = this.list.length; this.mesh.visible = !!this.list.length; if (this.list.length) this.g.attributes.iA.needsUpdate = this.g.attributes.iB.needsUpdate = true;
  }
}

// ---------- classes khar ----------
// hp santé, sc taille, sp vitesse, dm dégâts, ac précision, cd pause entre rafales, b balles par rafale, rg portée
export const KINDS = [null,
  { id: 'ecl', n: 'Éclaireur', hp: 65, sc: .93, sp: 1.45, dm: .75, ac: .95, cd: .7, b: 3, rg: 55 },
  { id: 'brute', n: 'Brute', hp: 330, sc: 1.24, sp: .74, dm: 1.25, ac: .8, cd: .85, b: 7, rg: 45 },
  { id: 'snip', n: 'Tireur d’élite', hp: 75, sc: 1.02, sp: .9, dm: 4.2, ac: 1.5, cd: 2.3, b: 1, rg: 95 },
  { id: 'boucl', n: 'Porte-bouclier', hp: 150, sc: 1.06, sp: .85, dm: .9, ac: .85, cd: 1, b: 3, rg: 50, shield: 1 },
  { id: 'pretre', n: 'Prêtre', hp: 120, sc: 1.08, sp: .95, dm: .7, ac: .8, cd: 1.4, b: 2, rg: 50, heal: 1 }];

// ---------- silhouettes khar : chaque classe porte son équipement, fixé aux os ----------
const GL = { ecl: 0x30ffd0, brute: 0xff3a1c, snip: 0x8cff3a, boucl: 0x4aa8ff, pretre: 0xb46cff }, SHP = { ecl: [.9, 1, .9], brute: [1.2, 1, 1.16], snip: [.92, 1.05, .92], boucl: [1.06, 1, 1.06], pretre: [1, 1.02, 1] }, gm = {};
function kitKhar(id) {
  if (gm[id]) return gm[id]; const g = GL[id], A = new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: .45, metalness: .7, envMapIntensity: .9 }), E = new THREE.MeshStandardMaterial({ color: g, emissive: g, emissiveIntensity: 1.6, roughness: .3 }), T = new THREE.MeshStandardMaterial({ color: new THREE.Color(0x18191c).lerp(new THREE.Color(g), .045), roughness: .95, side: 2 }), S = new THREE.MeshStandardMaterial({ color: g, emissive: g, emissiveIntensity: .7, transparent: true, opacity: .35, side: 2, depthWrite: false });
  const P = []; // [os, géométrie, matière, x, y, z, rx, ry, rz, sx, sy, sz]
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), C = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n), K = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), Sp = (r, a = Math.PI) => new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, a);
  if (id === 'ecl') { // éclaireur : lames de crâne rabattues, propulseur dorsal
    for (const s of [-1, 1]) { P.push(['Head', B(.022, .05, .4), A, s * .055, 1.76, -.15, .5, s * .15, 0]); P.push(['Head', B(.006, .01, .3), E, s * .066, 1.78, -.14, .5, s * .15, 0]); P.push(['Spine2', C(.05, .065, .24), A, s * .09, 1.32, -.25, .15, 0, 0]); P.push(['Spine2', C(.045, .045, .02), E, s * .09, 1.2, -.235, .15, 0, 0]); P.push(['Spine2', B(.02, .26, .16), A, s * .2, 1.45, -.24, 0, 0, s * -.5]); }
    P.push(['Spine2', B(.26, .3, .12), A, 0, 1.4, -.19]); P.push(['Spine2', B(.16, .02, .02), E, 0, 1.47, -.135]); P.push(['LeftForeArm', B(.2, .012, .05), E, -.62, 1.46, .05, 0, 0, 0]);
  } else if (id === 'brute') { // brute : énormes épaulières à pointes, bosse blindée, cornes
    for (const s of [-1, 1]) { P.push([s < 0 ? 'LeftArm' : 'RightArm', Sp(.15, 1.7), A, s * .27, 1.5, .03, 0, 0, s * -.35, 1.15, .8, 1.05]); P.push([s < 0 ? 'LeftArm' : 'RightArm', K(.035, .16), A, s * .33, 1.63, .03, 0, 0, s * -.6]); P.push([s < 0 ? 'LeftArm' : 'RightArm', K(.03, .13), A, s * .26, 1.66, -.04, -.3, 0, s * -.2]); P.push([s < 0 ? 'LeftArm' : 'RightArm', B(.16, .015, .02), E, s * .28, 1.44, .17, 0, 0, s * -.35]); P.push(['Head', K(.03, .15), A, s * .07, 1.76, .02, -.5, 0, s * -.5]); }
    P.push(['Spine2', B(.4, .32, .16), A, 0, 1.4, -.19, -.15]); for (const x of [-.11, 0, .11]) P.push(['Spine2', K(.035, .16), A, x, 1.55, -.24, -.7]); P.push(['Spine1', B(.34, .22, .06), A, 0, 1.27, .15]); P.push(['Spine1', B(.24, .018, .02), E, 0, 1.3, .185]);
    P.push(['RightForeArm', C(.075, .085, .26, 10), A, .58, 1.48, .06, 0, 0, Math.PI / 2]); P.push(['RightForeArm', C(.05, .05, .02, 10), E, .715, 1.48, .06, 0, 0, Math.PI / 2]);
  } else if (id === 'snip') { // tireur d'élite : capuche, cape, lunette lumineuse, antenne
    P.push(['Head', Sp(.135, 1.9), T, 0, 1.66, -.02, -.25, 0, 0, 1, 1.15, 1.15]); P.push(['Head', C(.022, .028, .07, 10), A, .055, 1.67, .12, Math.PI / 2, 0, 0]); P.push(['Head', C(.019, .019, .01, 10), E, .055, 1.67, .158, Math.PI / 2, 0, 0]); P.push(['Head', C(.004, .006, .34, 4), A, -.07, 1.88, -.08, -.2, 0, .1]); P.push(['Head', Sp(.012), E, -.04, 2.04, -.115]);
    P.push(['Spine2', B(.44, .7, .012), T, 0, 1.13, -.2, .12]); P.push(['Spine2', B(.48, .07, .2), T, 0, 1.49, -.06]);
  } else if (id === 'boucl') { // porte-bouclier : plastron lourd, bouclier d'énergie au bras
    P.push(['Spine2', B(.38, .3, .07), A, 0, 1.38, .15]); P.push(['Spine2', C(.13, .16, .08, 10), A, 0, 1.53, .04]); P.push(['Spine2', B(.2, .02, .02), E, 0, 1.34, .19]);
    P.push(['Spine2', B(.5, .8, .03), S, -.22, 1.2, .36, 0, .25, 0]); for (const y of [.81, 1.59]) P.push(['Spine2', B(.5, .025, .04), E, -.22, y, .36, 0, .25, 0]); for (const k of [-1, 1]) P.push(['Spine2', B(.025, .8, .04), E, -.22 + k * .242, 1.2, .36 - k * .062, 0, .25, 0]);
  } else if (id === 'pretre') { // prêtre : auréole, crête en éventail, tabards, amulette
    P.push(['Head', new THREE.TorusGeometry(.2, .012, 6, 28), E, 0, 1.76, -.17]); for (const [x, rz, h] of [[0, 0, .26], [-.06, .35, .2], [.06, -.35, .2]]) P.push(['Head', B(.012, h, .07), A, x, 1.76 + h / 2 - .06, -.03, -.25, 0, rz]);
    P.push(['Hips', B(.3, .52, .012), T, 0, .76, .17, -.08]); P.push(['Hips', B(.34, .56, .012), T, 0, .74, -.17, .08]); P.push(['Hips', B(.3, .02, .016), E, 0, .52, .19, -.08]);
    P.push(['Spine2', Sp(.04), E, 0, 1.38, .17]); P.push(['Spine2', B(.5, .06, .26), T, 0, 1.5, .02]);
  }
  return gm[id] = { P };
}
function gearKhar(s, K) {
  s.r.children.filter(n => n.name === 'kg').forEach(n => s.r.remove(n)); (s.kg || []).forEach(n => n.parent?.remove(n)); s.kg = []; const sh = SHP[K.id] || [1, 1, 1]; s.r.scale.set(sh[0], sh[1], sh[2]);
  let body; s.r.traverse(n => { if (n.name === 'body_foe') body = n; }); if (!body) return; const sk = body.skeleton, bones = {}; for (const b of sk.bones) bones[b.name.replace('mixamorig', '')] = b;
  const save = sk.bones.map(b => [b.position.clone(), b.quaternion.clone(), b.scale.clone()]), sc = s.r.scale.clone(); s.r.scale.set(1, 1, 1); sk.pose(); s.r.updateMatrixWorld(true);
  for (const [os, g, m, x, y, z, rx = 0, ry = 0, rz = 0, a = 1, b = 1, c = 1] of kitKhar(K.id).P) { const bn = bones[os]; if (!bn) continue; const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.scale.set(a, b, c); q.castShadow = m.transparent ? false : true; q.name = 'kg'; s.r.add(q); q.updateMatrixWorld(true); bn.attach(q); s.kg.push(q); }
  sk.bones.forEach((b, i) => { b.position.copy(save[i][0]); b.quaternion.copy(save[i][1]); b.scale.copy(save[i][2]); }); s.r.scale.copy(sc); s.r.updateMatrixWorld(true);
}
const mats = {};
export function setKind(s, i, stats = true) {
  const K = KINDS[i]; if (!K || s.ki === i) return s; s.ki = i; s.K = K; s.sc = K.sc; s.o.scale.setScalar(K.sc); s.name = K.n;
  if (s.troupe && aKit('k_' + K.id)) { habille(s, 'k_' + K.id); if (stats) s.hp = s.max = K.hp; return s; }
  if (!mats[i]) { const t = TL.load(`img/khar_${K.id}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mats[i] = new THREE.MeshStandardMaterial({ map: t, roughness: .8, metalness: .05, envMapIntensity: .65 }); }
  s.r.traverse(n => { if (n.isMesh && n.name === 'body_foe') n.material = mats[i]; }); try { gearKhar(s, K); } catch (e) { } if (stats) s.hp = s.max = K.hp; return s;
}
// tirage : les classes arrivent peu à peu, avec un plafond de chacune en même temps
export function pickKind(level, foes) {
  const n = i => foes.filter(f => !f.dead && f.ki === i).length, r = Math.random(); const pool = [];
  if (level >= 1 && n(1) < 3) pool.push([1, .17]); if (level >= 2 && n(4) < 2) pool.push([4, .11]); if (level >= 3 && n(2) < 1 + (level > 8)) pool.push([2, .09]); if (level >= 3 && n(3) < 1 + (level > 10)) pool.push([3, .09]); if (level >= 4 && n(5) < 1) pool.push([5, .08]);
  let a = 0; for (const [i, p] of pool) if (r < (a += p)) return i; return 0;
}

// ---------- cinématique plein écran, que l'on peut passer ----------
export function cinema(src, done, muted) {
  const d = document.createElement('div'); d.id = 'cine'; d.innerHTML = `<video src="img/${src}.mp4" playsinline></video><button type="button">Passer</button>`; const v = d.firstChild; let end = 0; v.muted = !!muted; v.volume = .7;
  const fin = () => { if (end) return; end = 1; removeEventListener('keydown', key, true); clearInterval(pd); v.pause(); v.removeAttribute('src'); d.remove(); done(); };
  const key = e => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); fin(); } }; const t0 = performance.now(), pd = setInterval(() => { const g = [...(navigator.getGamepads?.() || [])].find(g => g); if (g && performance.now() - t0 > 600 && g.buttons.some((b, i) => i < 10 && b.pressed)) fin(); else if (performance.now() - t0 > 12000 || (v.readyState < 2 && performance.now() - t0 > 5000)) fin(); }, 80);
  v.onended = v.onerror = fin; d.lastChild.onclick = fin; addEventListener('keydown', key, true); document.body.append(d); v.play().catch(() => { v.muted = true; v.play().catch(fin); });
}
