// Vaisseaux d'ORION : modèles inventés d'après les concepts générés (img/coque.jpg, img/chitine.jpg).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TL = new THREE.TextureLoader(), H = Math.PI / 2;
function tex(u) { const t = TL.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const T = { hull: null, alien: null };
// plaques de coque : panneaux de tailles variées, joints fins, rivets, salissures (palette tirée de img/coque.jpg)
function hullTex() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#c9cbcc'; x.fillRect(0, 0, N, N);
  const split = (a, b, w, h, d) => { if (d > 0 && (w > 90 || h > 90) && R() < .92) { if (w > h) { const k = Math.round((.3 + R() * .4) * w / 32) * 32 || 32; split(a, b, k, h, d - 1); split(a + k, b, w - k, h, d - 1); } else { const k = Math.round((.3 + R() * .4) * h / 32) * 32 || 32; split(a, b, w, k, d - 1); split(a, b + k, w, h - k, d - 1); } return; }
    const v = 196 + R() * 22 | 0; x.fillStyle = `rgb(${v},${v + 1},${v + 3})`; x.fillRect(a + 2, b + 2, w - 4, h - 4); x.strokeStyle = 'rgba(30,32,36,.55)'; x.lineWidth = 2.2; x.strokeRect(a + 1, b + 1, w - 2, h - 2);
    x.fillStyle = 'rgba(20,22,26,.45)'; if (w > 60 && h > 60) for (const [p, q] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) { x.beginPath(); x.arc(a + p, b + q, 2.2, 0, 7); x.fill(); }
    if (R() < .18) { x.fillStyle = 'rgba(40,44,50,.25)'; x.fillRect(a + w * .2, b + h * .4, w * .5, 6); } if (R() < .1) { x.fillStyle = 'rgba(60,90,130,.35)'; x.fillRect(a + 3, b + 3, w - 6, Math.min(18, h * .2)); } };
  split(0, 0, N, N, 6);
  for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(R() * N, R() * N, 0, R() * N, R() * N, 40 + R() * 160); g.addColorStop(0, 'rgba(70,60,50,.10)'); g.addColorStop(1, 'rgba(70,60,50,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); }
  for (let i = 0; i < 20000; i++) { const v = R() * 255 | 0; x.fillStyle = `rgba(${v},${v},${v},.04)`; x.fillRect(R() * N, R() * N, 2, 2); }
  for (let i = 0; i < 120; i++) { x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); const p = R() * N, q = R() * N; x.moveTo(p, q); x.lineTo(p + (R() - .5) * 40, q + (R() - .5) * 10); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const mats = {};
function M(k) {
  if (mats[k]) return mats[k];
  if (!T.hull) { T.hull = hullTex(); T.alien = tex('img/chitine.jpg'); }
  const S = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .5, metalness: .22, envMapIntensity: 1.1 }, o));
  const G = (c, o = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: o < 1, opacity: o, depthWrite: o >= 1 }); m.color.multiplyScalar(o < 1 ? .9 : 1.15); if (o < 1) m.blending = THREE.AdditiveBlending; return m; };
  const d = {
    white: () => S({ map: T.hull, color: 0xe6e8ea }), grey: () => S({ map: T.hull, color: 0x9aa0a6 }), olive: () => S({ map: T.hull, color: 0x7d8466 }), dark: () => S({ map: T.hull, color: 0x55595d }),
    orange: () => S({ map: T.hull, color: 0xd98a4a }), blue: () => S({ color: 0x2f5f8f, roughness: .6 }), metal: () => S({ color: 0x2c3034, roughness: .45, metalness: .75 }), black: () => S({ color: 0x121416, roughness: .5, metalness: .6 }),
    glass: () => S({ color: 0x0c1820, roughness: .05, metalness: .8, envMapIntensity: 1.6 }),
    alien: () => S({ map: T.alien, color: 0x9a8270, roughness: .3, metalness: .55, emissiveMap: T.alien, emissive: 0xff40c0, emissiveIntensity: .12 }),
    glow: () => G(0x6fd6ff), glowA: () => G(0x3f8fd0, .16), pink: () => G(0xff3fc0), pinkA: () => G(0xc02a90, .16), red: () => G(0xff3020), amber: () => G(0xffb040),
  };
  return mats[k] = d[k]();
}
// UV « boîte » en coordonnées locales : la texture garde la même échelle sur toutes les pièces
function boxUV(g, s = .45) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ax >= ay && ax >= az) { u = p.getZ(i); v = p.getY(i); } else if (ay >= az) { u = p.getX(i); v = p.getZ(i); } else { u = p.getX(i); v = p.getY(i); } uv[i * 2] = u * s; uv[i * 2 + 1] = v * s; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
class Kit {
  constructor() { this.parts = {}; }
  add(g, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    if (g.userData.deformed) g.computeVertexNormals(); g = g.index ? g.toNonIndexed() : g.clone(); g.clearGroups(); if (!g.attributes.normal) g.computeVertexNormals(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    (this.parts[k] ||= []).push(g); return this;
  }
  build() {
    const o = new THREE.Group();
    for (const [k, l] of Object.entries(this.parts)) { let g = mergeGeometries(l); if (!/glow|pink|red|amber/.test(k)) boxUV(g); const m = new THREE.Mesh(g, M(k)); m.castShadow = !/A$/.test(k); m.receiveShadow = true; if (/A$/.test(k)) m.renderOrder = 2; o.add(m); }
    return o;
  }
}
// --- pièces ---
// fuselage : boîte biseautée qui s'affine vers le nez (+x) et un peu vers l'arrière
function fus(L, W, Hh, nose = .35, tail = .8, top = 1) {
  const g = new THREE.BoxGeometry(L, Hh, W, 6, 2, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (L / 2); let y = p.getY(i), z = p.getZ(i); const f = x > 0 ? 1 - x * x * (1 - nose) : 1 - x * x * (1 - tail); z *= f; if (y > 0) y *= (x > 0 ? 1 - x * (1 - nose) * .9 : 1) * top; else y *= x > 0 ? 1 - x * .5 : 1; p.setXYZ(i, p.getX(i), y, z); }
  g.userData.deformed = 1; return g;
}
function wing(chord, span, sweep, th = .09) { const g = new THREE.BoxGeometry(chord, th, span, 2, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), t = (z + span / 2) / span; p.setX(i, p.getX(i) * (1 - t * .45) - t * sweep); } g.userData.deformed = 1; return g; }
function engine(k, x, y, z, r, len, glowK = 'glow', down = false) {
  const rot = down ? [0, 0, 0] : [0, 0, H];
  k.add(new THREE.CylinderGeometry(r * .92, r, len, 14, 1), 'metal', x, y, z, ...rot);
  k.add(new THREE.CylinderGeometry(r * 1.06, r * 1.06, len * .55, 14, 1, true), 'dark', x, y, z, ...rot);
  if (down) { k.add(new THREE.CircleGeometry(r * .72, 16), glowK, x, y - len / 2 - .01, z, H, 0, 0); k.add(new THREE.ConeGeometry(r * .55, r * 1.4, 14, 1, true), glowK + 'A', x, y - len / 2 - r * .7, z, Math.PI, 0, 0); }
  else { k.add(new THREE.CircleGeometry(r * .72, 16), glowK, x - len / 2 - .01, y, z, 0, -H, 0); k.add(new THREE.ConeGeometry(r * .55, r * 1.8, 14, 1, true), glowK + 'A', x - len / 2 - r * .9, y, z, 0, 0, H); }
}
const box = (a, b, c) => new THREE.BoxGeometry(a, b, c);
const cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
const sph = (r, ws = 16, hs = 10) => new THREE.SphereGeometry(r, ws, hs);

// coque lissée : sections superellipse le long de x. st = [[x, demi-largeur, haut, bas], ...]
function loft(st, n = 14, e = 2.8) {
  const P = [], I = [], ring = n + 1;
  for (const [x, w, t, b, zc = 0] of st) { const cy = (t + b) / 2, ry = Math.max(.005, (t - b) / 2); for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a); P.push(x, cy + ry * Math.sign(sn) * Math.abs(sn) ** (2 / e), zc + Math.max(.005, w) * Math.sign(c) * Math.abs(c) ** (2 / e)); } }
  for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * ring + k, b2 = a + ring; I.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
  for (const [si, flip] of [[0, 1], [st.length - 1, 0]]) { const [x, , t, b, zc = 0] = st[si], c = P.length / 3; P.push(x, (t + b) / 2, zc); for (let k = 0; k < n; k++) { const a = si * ring + k; if (flip) I.push(c, a + 1, a); else I.push(c, a, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// nacelle tournée : profil [rayon, x] de l'avant vers l'arrière, axe le long de x
function nacelle(k, x, y, z, r, len, glowK = 'glow', mk = 'grey') {
  const pr = [[.02, len / 2], [r * .82, len / 2], [r, len * .38], [r, -len * .3], [r * .86, -len / 2], [r * .62, -len / 2 + .02]].map(([a, b]) => new THREE.Vector2(a, b));
  const lg = new THREE.LatheGeometry(pr, 16); lg.rotateZ(-H); k.add(lg, mk, x, y, z);
  k.add(new THREE.TorusGeometry(r * .9, r * .1, 6, 16), 'dark', x + len / 2 - .03, y, z, 0, H, 0);
  k.add(new THREE.CircleGeometry(r * .6, 16), glowK, x - len / 2 + .01, y, z, 0, -H, 0);
  k.add(new THREE.ConeGeometry(r * .5, r * 1.6, 14, 1, true), glowK + 'A', x - len / 2 - r * .8, y, z, 0, 0, H);
}
// aile profilée en flèche, de la racine (z=0) au saumon (z=span·s)
function wingT(k, mk, x, y, z, root, tip, span, sweep, th, s, dih = 0) {
  const g = loft([[0, root / 2, th / 2, -th / 2, s * sweep * 0], [span, tip / 2, th * .25 + span * dih, -th * .25 + span * dih, s * sweep]], 8, 1.6); g.rotateY(-s * H); k.add(g, mk, x, y, z);
}
function greeble(k, mk, x0, x1, y, zw, n, seed = 1) { let r = seed; const R = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < n; i++) { const w = .1 + R() * .35, d = .08 + R() * .25; k.add(box(w, .05 + R() * .08, d), mk, x0 + R() * (x1 - x0), y, (R() - .5) * zw * 2); } }
const stripe = (k, x, y, z, l, w, ry = 0, mk = 'blue') => k.add(box(l, .012, w), mk, x, y, z, 0, ry, 0);

const BUILD = {
  // Intercepteur léger (concept v1) : canopée, ailes en flèche, deux réacteurs
  jeep(k) {
    k.add(loft([[2.15, .03, .66, .56], [1.7, .2, .78, .46], [1.0, .44, .96, .36], [.2, .58, 1.04, .32], [-.8, .6, 1.0, .34], [-1.7, .46, .9, .44], [-2.05, .36, .84, .5]]), 'white', 0, 0, 0);
    k.add(loft([[1.1, .02, .98, .9], [.75, .22, 1.24, .9], [.2, .3, 1.36, .92], [-.35, .26, 1.3, .94], [-.75, .05, 1.08, .96]], 14, 2.2), 'glass');
    stripe(k, -.9, 1.0, .22, 1.2, .08); stripe(k, -.9, 1.0, -.22, 1.2, .08);
    for (const s of [-1, 1]) {
      wingT(k, 'grey', -.35, .55, s * .5, 1.7, .6, 1.55, .9, .14, s, .04);
      nacelle(k, -.95, .78, s * .98, .34, 1.9);
      k.add(box(.85, .55, .06), 'grey', -1.6, 1.25, s * .42, s * .32, 0, -.55);
      k.add(box(.14, .06, .3), 'red', -1.25, .63, s * 2.0);
      k.add(cyl(.045, .045, .9, 8), 'black', 1.6, .48, s * .22, 0, 0, H);
    }
    greeble(k, 'dark', -1.4, .2, 1.02, .3, 10, 3);
  },
  // Speeder monoplace
  moto(k) {
    k.add(loft([[1.1, .02, .55, .46], [.7, .2, .7, .38], [0, .3, .82, .34], [-.6, .26, .78, .38], [-1.05, .16, .7, .46]]), 'orange');
    k.add(loft([[.55, .02, .76, .7], [.3, .16, .98, .7], [-.05, .18, 1.0, .72], [-.3, .04, .84, .74]], 12, 2.2), 'glass');
    nacelle(k, -.7, .62, 0, .22, .9); stripe(k, .2, .83, 0, 1.4, .08, 0, 'dark');
    for (const s of [-1, 1]) { wingT(k, 'dark', -.2, .5, s * .28, .7, .3, .45, .3, .07, s, .1); k.add(box(.45, .3, .04), 'dark', -.85, .98, s * .14, s * .2, 0, -.6); }
  },
  // Éclaireur biplace : deux nacelles latérales
  quad(k) {
    k.add(loft([[1.1, .03, .58, .46], [.6, .3, .76, .38], [-.3, .42, .86, .36], [-1.05, .26, .76, .44]]), 'grey');
    k.add(loft([[.6, .02, .8, .74], [.3, .28, 1.02, .74], [-.25, .3, 1.04, .76], [-.5, .05, .86, .78]], 12, 2.2), 'glass');
    for (const s of [-1, 1]) { nacelle(k, -.15, .52, s * .62, .23, 1.4); k.add(box(.5, .06, .3), 'dark', .2, .52, s * .45); }
    k.add(box(.45, .38, .05), 'dark', -.85, .98, 0, 0, 0, -.5); stripe(k, -.1, .87, 0, 1.2, .12, 0, 'orange');
  },
  // Navette de colonie
  sedan(k) {
    k.add(loft([[2.2, .2, .95, .55], [1.7, .7, 1.4, .4], [.8, .88, 1.65, .36], [-1.2, .88, 1.62, .38], [-2.15, .7, 1.4, .5]], 14, 3.4), 'white');
    k.add(loft([[2.0, .25, 1.12, .9], [1.65, .66, 1.52, .95], [1.15, .78, 1.7, 1.0], [1.0, .1, 1.62, 1.1]], 12, 3), 'glass');
    for (const s of [-1, 1]) { k.add(box(2.6, .3, .03), 'glass', -.3, 1.2, s * .88); nacelle(k, -1.9, .78, s * .78, .3, 1.0); wingT(k, 'grey', -1.0, .6, s * .85, 1.0, .45, .55, .3, .1, s); }
    stripe(k, -.1, 1.66, 0, 3.4, .3, 0, 'orange'); greeble(k, 'dark', -1.6, .4, 1.66, .5, 8, 5);
  },
  // Cargo
  van(k) {
    k.add(loft([[2.55, .3, 1.3, .55], [2.1, .9, 2.0, .3], [1.2, .98, 2.25, .26], [-1.8, .98, 2.25, .26], [-2.6, .85, 2.0, .4]], 14, 4), 'grey');
    k.add(loft([[2.45, .35, 1.5, 1.2], [2.15, .8, 1.95, 1.25], [1.75, .86, 2.15, 1.35], [1.6, .1, 2.1, 1.5]], 12, 3), 'glass');
    for (const s of [-1, 1]) { for (const x of [-1.5, 1.3]) { k.add(cyl(.34, .38, .45, 14), 'metal', x, .35, s * 1.0); k.add(new THREE.CircleGeometry(.26, 14), 'glow', x, .12, s * 1.0, H, 0, 0); k.add(new THREE.ConeGeometry(.24, .5, 14, 1, true), 'glowA', x, -.1, s * 1.0, Math.PI, 0, 0); } k.add(box(3.4, .4, .02), 'orange', -.4, 1.0, s * .99); }
    greeble(k, 'dark', -2, 1, 2.28, .7, 12, 7); k.add(box(.06, .4, .4), 'amber', -2.62, 1.9, 0);
  },
  // Canonnière (concept v0) : tourelle sur le dos
  pick(k) {
    k.add(loft([[2.5, .08, 1.05, .8], [2.0, .5, 1.35, .5], [1.0, .78, 1.7, .4], [-.8, .82, 1.75, .42], [-2.0, .6, 1.6, .62], [-2.5, .42, 1.5, .8]], 14, 3), 'olive');
    k.add(loft([[2.25, .05, 1.3, 1.15], [1.85, .45, 1.6, 1.2], [1.3, .5, 1.78, 1.3], [1.1, .1, 1.74, 1.4]], 12, 2.4), 'glass');
    for (const s of [-1, 1]) { wingT(k, 'dark', -.4, 1.05, s * .75, 1.4, .8, 1.0, .5, .2, s, .05); nacelle(k, -.7, 1.15, s * 1.85, .44, 2.0); k.add(box(.7, .65, .07), 'dark', -2.2, 2.0, s * .5, s * .25, 0, -.4); k.add(box(3.2, .06, .08), 'metal', 0, .12, s * .7); for (const x of [-1.1, 1.1]) k.add(box(.07, .5, .07), 'metal', x, .38, s * .62); stripe(k, -.4, 1.12, s * 1.45, .9, .12, 0, 'orange'); }
    greeble(k, 'dark', -1.8, .8, 1.76, .5, 12, 11);
  },
  // Blindé Titan (concept v2) : char volant à quatre propulseurs
  vbl(k) {
    k.add(loft([[2.45, .7, 1.1, .65], [1.9, 1.1, 1.55, .5], [.5, 1.2, 1.85, .45], [-1.6, 1.18, 1.85, .48], [-2.45, 1.0, 1.6, .6]], 8, 1.6), 'dark');
    k.add(loft([[1.4, .9, 2.1, 1.75], [-1.4, .9, 2.1, 1.75]], 8, 1.4), 'grey');
    for (const s of [-1, 1]) { for (const x of [1.5, -1.6]) { k.add(loft([[.6, .2, .3, -.05], [-.6, .24, .32, -.05]], 10, 2.5), 'dark', x, .55, s * 1.25); k.add(new THREE.CircleGeometry(.3, 14), 'glow', x, .48, s * 1.25, H, 0, 0); k.add(new THREE.ConeGeometry(.28, .6, 14, 1, true), 'glowA', x, .18, s * 1.25, Math.PI, 0, 0); } k.add(box(.7, .8, .06), 'dark', -2.2, 2.0, s * .85, s * .2, 0, -.3); k.add(box(.12, .08, .3), 'glow', 2.42, 1.15, s * .7); }
    greeble(k, 'metal', -2, 1.4, 1.87, .9, 16, 13);
  },
  // Transport Atlas (concept v0) : gros transport de troupes
  truck(k) {
    k.add(loft([[3.6, .1, 1.6, 1.2], [3.0, .8, 2.2, .7], [1.6, 1.15, 2.7, .5], [-1.5, 1.2, 2.8, .5], [-3.0, 1.0, 2.6, .7], [-3.6, .9, 2.5, .8]], 14, 3), 'olive');
    k.add(loft([[3.3, .1, 2.0, 1.75], [2.75, .7, 2.45, 1.8], [2.0, .75, 2.75, 1.9], [1.8, .1, 2.7, 2.0]], 12, 2.4), 'glass');
    for (const s of [-1, 1]) { wingT(k, 'dark', -.6, 1.9, s * 1.1, 2.0, 1.1, 1.3, .6, .26, s, .05); nacelle(k, -.8, 2.05, s * 2.65, .64, 2.8); k.add(box(1.0, .9, .08), 'dark', -3.2, 3.1, s * .8, s * .25, 0, -.4); k.add(box(5.0, .08, .1), 'metal', 0, .12, s * .95); for (const x of [-2, 2]) k.add(box(.1, .5, .1), 'metal', x, .38, s * .95); stripe(k, -1, 2.0, s * 1.75, 1.2, .16, 0, 'orange'); }
    greeble(k, 'dark', -3, 1.6, 2.82, .9, 18, 17);
  },
  // Marcheur khar (concept v3) : scarabée cuirassé à six pattes
  foe(k, legs) {
    k.add(loft([[2.9, .3, 2.0, 1.6], [2.4, .9, 2.6, 1.2], [1.4, 1.35, 3.0, 1.05], [0, 1.5, 3.15, 1.0], [-1.6, 1.4, 3.0, 1.1], [-2.7, .9, 2.6, 1.4], [-3.0, .3, 2.2, 1.7]], 18, 2.2), 'alien');
    for (const [x, w] of [[1.6, 1.4], [.2, 1.56], [-1.3, 1.46]]) k.add(loft([[.75, w * .7, 3.0, 2.2], [0, w + .08, 3.32, 2.3], [-.75, w * .8, 3.1, 2.3]], 16, 2.2), 'alien', x, 0, 0);
    k.add(loft([[3.7, .1, 1.9, 1.7], [3.4, .5, 2.2, 1.35], [2.8, .7, 2.4, 1.3]], 12, 2.2), 'alien');
    for (const s of [-1, 1]) { const m = new THREE.TorusGeometry(.7, .09, 6, 12, 1.9); k.add(m, 'black', 3.6, 1.45, s * .45, H, 0, s > 0 ? 0 : 0); k.add(box(2.6, .05, .04), 'pink', 0, 1.35, s * 1.48); k.add(sph(.09, 8, 6), 'pink', 3.55, 2.05, s * .3); }
    k.add(new THREE.CircleGeometry(.3, 12), 'pink', -3.02, 1.95, 0, 0, -H, 0);
    for (const s of [-1, 1]) for (const x of [1.5, 0, -1.5]) legs.push({ x, s });
  },
};
// tourelle de la canonnière / du char / du marcheur
export function shipTurret(type) {
  const k = new Kit(), big = type === 'foe', mk = big ? 'alien' : type === 'vbl' ? 'dark' : 'olive';
  k.add(cyl(big ? .6 : .55, big ? .75 : .65, .4, 16), mk, 0, .2, 0); k.add(box(big ? 1.1 : 1.0, .45, big ? 1.1 : .95), mk, .1, .55, 0);
  const g = new THREE.Group(); g.add(k.build());
  const gk = new Kit(), gun = new THREE.Group();
  for (const s of type === 'pick' ? [0] : [-1, 1]) { gk.add(cyl(big ? .09 : .07, big ? .11 : .08, big ? 2.4 : 1.4, 10), 'metal', big ? 1.4 : .9, 0, s * .2, 0, 0, H); gk.add(cyl(.1, .1, .2, 10), big ? 'pink' : 'glow', big ? 2.65 : 1.65, 0, s * .2, 0, 0, H); }
  gun.add(gk.build()); gun.position.set(.2, .58, 0); g.add(gun); g.gun = gun; g.tip = big ? 2.8 : 1.75; return g;
}
export const SHIP_H = { jeep: 1.7, moto: 1.3, quad: 1.3, sedan: 2.0, van: 2.6, pick: 2.2, vbl: 2.4, truck: 3.4, foe: 3.2 };
export const HOVER_Y = { jeep: .55, moto: .45, quad: .45, sedan: .4, van: .3, pick: .5, vbl: .35, truck: .35, foe: 0 };
export const TUR_POS = { pick: [-.4, 2.25], vbl: [-.3, 2.05], foe: [-.3, 2.95] };
export function buildShip(type) {
  const k = new Kit(), legs = []; if (!BUILD[type]) return null; BUILD[type](k, legs);
  const o = new THREE.Group(), body = k.build(); o.add(body); o.legs = [];
  for (const L of legs) { const g = new THREE.Group(), lk = new Kit(); const hip = new THREE.Vector3(0, 0, 0), knee = new THREE.Vector3(0, .35, L.s * 1.6), foot = new THREE.Vector3(0, -1.6, L.s * 2.5);
    const seg = (a, b, r0, r1, mk) => { const d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), e = new THREE.Euler().setFromQuaternion(q), m = a.clone().add(b).multiplyScalar(.5); lk.add(cyl(r1, r0, d.length(), 8), mk, m.x, m.y, m.z, e.x, e.y, e.z); };
    seg(hip, knee, .2, .14, 'alien'); seg(knee, foot, .13, .03, 'black'); lk.add(sph(.2, 10, 8), 'alien', knee.x, knee.y, knee.z); g.add(lk.build()); g.position.set(L.x, 1.6, L.s * 1.15); g.ph = (L.x * .7 + (L.s > 0 ? 0 : Math.PI)); o.add(g); o.legs.push(g); }
  return o;
}
