// Arc, épée et dague : modèles tirés de l'image des armes, port à la ceinture et dans le dos, ramassage, tir et coups.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// ---------- modèles 3D des armes (géométrie réelle, textures dessinées) ----------
// Repère commun : prise à l'origine, l'arme pointe vers +y ; lame à plat dans le plan xy (tranchant vers -x), épaisseur en z.
const geo = {}; let M = null;
function toile(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); f(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; }
const bruit = (g, w, h, a, n = 900) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1); } };
function mats() {
  if (M) return M; const S = (o) => new THREE.MeshStandardMaterial(o);
  const acier = toile(64, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, w, 0); d.addColorStop(0, '#9aa0a6'); d.addColorStop(.5, '#dfe3e6'); d.addColorStop(1, '#8a9096'); g.fillStyle = d; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '40,44,50' : '255,255,255'},${Math.random() * .12})`; g.fillRect(Math.random() * w, 0, 1, h); } bruit(g, w, h, .1); });
  const cuir = toile(64, 128, (g, w, h) => { g.fillStyle = '#4a2a16'; g.fillRect(0, 0, w, h); for (let y = -w; y < h + w; y += 14) { g.strokeStyle = '#2a170b'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 10); g.stroke(); g.strokeStyle = 'rgba(160,110,70,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y + 5); g.lineTo(w, y + 15); g.stroke(); } bruit(g, w, h, .18); });
  const peau = toile(128, 128, (g, w, h) => { g.fillStyle = '#6b4024'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(30,15,5,${Math.random() * .15})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 14, 0, 7); g.fill(); } g.strokeStyle = '#d9b77a'; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(10, 0); g.lineTo(10, h); g.stroke(); bruit(g, w, h, .2, 1500); });
  const bois = toile(64, 256, (g, w, h) => { g.fillStyle = '#5c3a1e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(${Math.random() < .5 ? '30,16,6' : '140,95,55'},${Math.random() * .35})`; g.fillRect(x + Math.sin(x) * 2, 0, 1 + Math.random() * 2, h); } bruit(g, w, h, .15); });
  const corde = toile(32, 64, (g, w, h) => { g.fillStyle = '#b89462'; g.fillRect(0, 0, w, h); for (let y = -w; y < h + w; y += 8) { g.strokeStyle = '#6e5230'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 14); g.stroke(); g.strokeStyle = 'rgba(240,215,170,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, y + 3); g.lineTo(w, y + 17); g.stroke(); } });
  return M = { acier: S({ map: acier, metalness: .88, roughness: .26, envMapIntensity: 1.3 }), or: S({ color: 0xc9a04a, metalness: .92, roughness: .32, envMapIntensity: 1.2 }), fer: S({ color: 0x8a8e94, metalness: .85, roughness: .4 }), cuir: S({ map: cuir, roughness: .8 }), peau: S({ map: peau, roughness: .85 }), bois: S({ map: bois, roughness: .6, metalness: .05 }), corde: S({ map: corde, roughness: 1 }), plume: S({ color: 0x9c1f1a, roughness: .9, side: 2 }), plumeB: S({ color: 0xe8e0d0, roughness: .9, side: 2 }) };
}
// lame : n tranches le long de la courbe ; sec(u) rend la section [[x, z], …] en largeur unitaire
function lame(L, w0, k, ep, sec, larg) {
  const n = 28, P = [], UV = [], I = [], S = sec.length;
  for (let i = 0; i <= n; i++) { const s = i / n, cx = k * s * s * L, cy = s * L, tx = 2 * k * s * L, ty = L, tl = Math.hypot(tx, ty), nx = ty / tl, ny = -tx / tl, w = w0 * larg(s), e = ep * Math.max(.15, larg(s) / (larg(0) || 1)) ** .6;
    for (let j = 0; j < S; j++) { const [a, b] = sec[j]; P.push(cx + nx * a * w, cy + ny * a * w, b * e); UV.push(j / (S - 1), s * 3); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = a + S, d = b + S; I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); const r = g.toNonIndexed(); r.computeVertexNormals(); return r;
}
// tube effilé le long d'une courbe du plan xy ; section elliptique (rx dans le plan, rz hors plan)
function tube(pts, r, rz = 1, seg = 8) {
  const P = [], UV = [], I = [], n = pts.length;
  for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1, nx = ty / tl, ny = -tx / tl, R = r(i / (n - 1));
    for (let j = 0; j <= seg; j++) { const t = j / seg * Math.PI * 2; P.push(pts[i][0] + nx * Math.cos(t) * R, pts[i][1] + ny * Math.cos(t) * R, Math.sin(t) * R * rz); UV.push(j / seg, i / (n - 1) * 6); } }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, c = a + seg + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const sabre = [[-1, 0], [-.2, .5], [.42, 1], [.5, .55], [.5, -.55], [.42, -1], [-.2, -.5]], losange = [[-1, 0], [0, 1], [1, 0], [0, -1]];
function poignee(g, m, y0, y1, r, tg, tl) { // garde, fusée, pommeau
  const f = new THREE.Mesh(new THREE.CylinderGeometry(r * .9, r, y1 - y0, 10).translate(0, (y0 + y1) / 2, 0), m.cuir); f.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = v * 3; });
  const gd = new THREE.Mesh(new THREE.BoxGeometry(tl, tg, tg * 1.4).translate(0, y1 + tg / 2, 0), m.or), b1 = new THREE.Mesh(new THREE.SphereGeometry(tg * .75, 10, 8), m.or), b2 = b1.clone(); b1.position.set(tl / 2, y1 + tg / 2, 0); b2.position.set(-tl / 2, y1 + tg / 2, 0);
  const po = new THREE.Mesh(new THREE.SphereGeometry(r * 1.55, 12, 10).scale(1, 1.2, 1), m.or); po.position.y = y0 - r * 1.2; const ba = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, r * .28, 6, 14).rotateX(Math.PI / 2), m.or); ba.position.y = y1 - .004; g.add(f, gd, b1, b2, po, ba);
}
function modele(n) {
  const m = mats(), g = new THREE.Group();
  if (n === 'epee') { // cimeterre : lame courbe d'un seul tranchant
    const b = new THREE.Mesh(geo.epee ||= lame(.63, .036, .13, .009, sabre, s => (1 + .35 * s) * Math.min(1, (1 - s) / .16) ** .75 + (s > .97 ? 0 : 0)), m.acier); b.position.y = .118; g.add(b);
    const fu = new THREE.Mesh(new THREE.BoxGeometry(.004, .5, .003).translate(.006, .36, .0048), m.fer); g.add(fu); poignee(g, m, -.15, .1, .015, .018, .15);
  } else if (n === 'dague') { // dague droite à arête centrale
    const b = new THREE.Mesh(geo.dague ||= lame(.29, .042, 0, .011, losange, s => Math.min(1, (1 - s) / .5) ** .9 * (1 - .15 * s)), m.acier); b.position.y = .085; g.add(b); poignee(g, m, -.075, .07, .013, .015, .09);
  } else if (n === 'arc') { // arc recourbé : branches effilées, poignée gainée
    const pts = []; for (let i = 0; i <= 40; i++) { const y = -.62 + i / 40 * 1.24, u = Math.abs(y) / .62; pts.push([.34 * u ** 1.8 - .045 * Math.max(0, (u - .8) / .2) ** 2, y]); }
    g.add(new THREE.Mesh(geo.arc ||= tube(pts, s => { const u = Math.abs(s - .5) * 2; return .021 - .012 * u ** .8; }, 1.45, 8), m.bois));
    const gr = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .15, 10).scale(1, 1, 1.4), m.cuir); g.add(gr);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.011, 8, 6), m.or); e.position.set(.296, .62 * s, 0); const bd = new THREE.Mesh(new THREE.TorusGeometry(.027, .005, 5, 12).rotateX(Math.PI / 2).scale(1, 1, 1.4), m.or); bd.position.y = .075 * s; g.add(e, bd); }
  } else if (n === 'carquois') { // carquois de cuir et ses flèches
    const pr = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pr.push(new THREE.Vector2(.058 + .012 * Math.sin(t * Math.PI) - .006 * t, -.35 + t * .52)); } pr.unshift(new THREE.Vector2(0, -.35)); const c = new THREE.Mesh(new THREE.LatheGeometry(pr, 14), m.peau); g.add(c);
    for (const y of [-.3, .14]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y > 0 ? .066 : .063, .007, 6, 18).rotateX(Math.PI / 2), y > 0 ? m.or : m.cuir); r.position.y = y; g.add(r); }
    const sang = new THREE.Mesh(new THREE.BoxGeometry(.03, .5, .006).translate(0, -.08, .072), m.cuir); g.add(sang);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, rr = .03 * Math.sqrt((i + .5) / 7), f = new THREE.Group(); f.position.set(Math.cos(a) * rr, .2 + (i % 3) * .015, Math.sin(a) * rr); f.rotation.z = Math.cos(a) * .08; f.rotation.x = Math.sin(a) * .08;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .12, 5).translate(0, 0, 0), m.bois); f.add(t); for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(.018, .07).translate(.009, .02, 0), k ? m.plume : m.plumeB); p.rotation.y = k * 2.094; f.add(p); } g.add(f); }
  } else if (n === 'grappin') { // grappin à trois griffes, anneau vers -z, griffes vers +z
    const ax = new THREE.Mesh(new THREE.CylinderGeometry(.011, .013, .17, 8).rotateX(Math.PI / 2).translate(0, 0, .085), m.fer), an = new THREE.Mesh(new THREE.TorusGeometry(.022, .006, 6, 14).rotateY(Math.PI / 2), m.fer); an.position.z = -.015; g.add(ax, an);
    const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * 2.5; pts.push([.075 * Math.sin(t) * 1.1, .17 - .075 * (1 - Math.cos(t))]); } const gg = geo.griffe ||= tube(pts, s => .0105 - .007 * s, 1, 6);
    for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(gg, m.fer), h = new THREE.Group(); p.rotation.x = Math.PI / 2; h.add(p); h.rotation.z = k * 2.094; g.add(h); } const bo = new THREE.Mesh(new THREE.SphereGeometry(.016, 10, 8), m.fer); bo.position.z = .17; g.add(bo);
  } else if (n === 'rouleau') { // corde enroulée portée à la ceinture
    for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.075 - i * .004, .013, 6, 20), m.corde); t.position.z = i * .016 - .016; t.rotation.z = i; g.add(t); }
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
export function arme(n) { return modele(n); }
export const corde = () => mats().corde;
// flèche : pointe vers +z
let fl = null; export function fleche() { if (!fl) { fl = { f: new THREE.CylinderGeometry(.006, .006, .74, 6).rotateX(Math.PI / 2), p: new THREE.ConeGeometry(.014, .05, 6).rotateX(Math.PI / 2).translate(0, 0, .39), e: new THREE.PlaneGeometry(.026, .1).rotateX(Math.PI / 2).translate(.012, 0, -.31), mb: new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: .7 }), mm: new THREE.MeshStandardMaterial({ color: 0xc8ccd0, metalness: .9, roughness: .3 }), mr: new THREE.MeshStandardMaterial({ color: 0x9c1f1a, roughness: .8, side: 2 }) }; } const g = new THREE.Group(); g.add(new THREE.Mesh(fl.f, fl.mb), new THREE.Mesh(fl.p, fl.mm)); for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(fl.e, fl.mr); e.rotation.z = i * 2.094; g.add(e); } return g; }

// ---------- port sur le personnage ----------
const _q = new THREE.Quaternion(), _w = new THREE.Quaternion(), _m = new THREE.Matrix4(), _a = V(), _b = V(), _c = V(), _d = V();
export function equipe(p) { // p : Perso héros
  const X = p.K.X, met = (os, o, x, y, z, rx, ry, rz) => { const k = X[os]; o.position.set(x - k.x, y - k.y, z - k.z); o.rotation.set(rx, ry, rz); p.B[os].add(o); return o; }, A = p.armes = { a: {} };
  A.carq = met('Spine2', arme('carquois'), -.045, 1.2, -.2, .04, Math.PI, -.42); A.arcD = met('Spine2', arme('arc'), .1, 1.17, -.185, .06, Math.PI, .62);
  A.epeeC = met('Hips', arme('epee'), X.LeftUpLeg.x + .125, 1.0, .06, .55, 1.45, 0); A.epeeC.rotation.set(-2.35, 0, .12); A.dagueC = met('Hips', arme('dague'), X.RightUpLeg.x - .1, .97, -.07, 0, 0, 0); A.dagueC.rotation.set(Math.PI - .35, .5, -.1);
  A.grapC = met('Hips', arme('rouleau'), -.1, .98, -.14, 0, .25, 0); const ho = arme('grappin'); ho.scale.setScalar(.8); ho.position.set(.02, -.1, .03); ho.rotation.set(Math.PI / 2, 0, .2); A.grapC.add(ho);
  A.main = { epee: arme('epee'), dague: arme('dague') }; for (const k in A.main) { A.main[k].visible = false; p.B.RightHand.add(A.main[k]); }
  const g = A.arcM = new THREE.Group(), b = arme('arc'); b.rotation.y = Math.PI / 2; g.add(b); const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); A.corde = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: 0xe8d8b8 })); A.corde.frustumCulled = false; g.add(A.corde); A.fl = fleche(); g.add(A.fl); g.visible = false; p.scene.add(g);
}
// appelé après la pose : ce qui est au dos, à la ceinture ou en main
export function portArmes(p, dt, F, U, R) {
  const A = p.armes; if (!A) return; A.grapC.visible = p.st !== 'grappin'; const v = p.o.visible && p.r.visible, tir = !!p.arme, L = p.lame; A.carq.visible = A.a.arc; A.arcD.visible = A.a.arc && !tir; A.arcM.visible = A.a.arc && tir && v; A.epeeC.visible = A.a.epee && L !== 'epee'; A.dagueC.visible = A.a.dague && L !== 'dague';
  for (const k in A.main) A.main[k].visible = L === k;
  if (L) { const m = A.main[L], h = p.B.RightHand; h.getWorldQuaternion(_w); _a.setFromMatrixPosition(h.matrixWorld); _b.setFromMatrixPosition(p.B.RightHandMiddle1.matrixWorld); const u = p.frappeU; if (u >= 0) { _c.setFromMatrixPosition(p.B.RightArm.matrixWorld); _d.copy(_a).sub(_c).normalize().addScaledVector(F, .35).normalize(); } else _d.copy(F).multiplyScalar(.8).addScaledVector(U, .62).addScaledVector(R, .12).normalize(); // tranchant tourné dans le sens du geste
    const z = u >= 0 ? _c.copy(U) : _c.copy(R), x = V().crossVectors(_d, z).normalize(); z.crossVectors(x, _d); _q.setFromRotationMatrix(_m.makeBasis(x, _d, z)); (m.qs ||= _q.clone()).slerp(_q, Math.min(1, dt * 22)); m.quaternion.copy(_w.invert()).multiply(m.qs); m.position.copy(h.worldToLocal(_a.lerp(_b, .8))); }
  if (A.arcM.visible) { const g = A.arcM; _a.setFromMatrixPosition(p.B.LeftHandMiddle1.matrixWorld); _b.setFromMatrixPosition(p.B.RightHandIndex1.matrixWorld); g.position.copy(_a); const f = p.vise || F; _c.copy(f).normalize(); const x = V().crossVectors(U, _c).normalize(), y = V().crossVectors(_c, x); g.quaternion.setFromRotationMatrix(_m.makeBasis(x, y, _c)); g.updateMatrixWorld(true); const t = Math.min(1, p.tend ?? 0), c = A.corde.geometry.attributes.position; _d.set(0, 0, -.305 - t * .3); c.setXYZ(0, 0, .62, -.305); c.setXYZ(1, 0, 0, _d.z); c.setXYZ(2, 0, -.62, -.305); c.needsUpdate = true; A.fl.visible = p.charge !== 0; A.fl.position.set(0, .02, _d.z + .38); }
}
export function retire(p) { if (p.armes) p.scene.remove(p.armes.arcM); }

// ---------- partie ----------
export const NOM = { dague: 'La dague', arc: 'L’arc', epee: 'L’épée' };
export function creeArmes(x) { // x : store, scene, son, eclat, note, H, Z, G, gardes, assomme, touche, MAT, cam, camS, CP, $, touch, time, banniere, bruit
  const lit = () => { try { return JSON.parse(x.store.get('armes', '{}')); } catch (e) { return {}; } }, S = Object.assign({ a: {}, f: 0, l: '' }, lit()), sauve = () => x.store.set('armes', JSON.stringify(S));
  const N = { S, vise: false, sol: [], vol: [], tCombat: -9 }, max = () => x.CP().a('carq') ? 20 : 12;
  N.max = max; N.nette = () => { for (const q of N.sol) x.scene.remove(q.g); for (const q of N.vol) x.scene.remove(q.m); N.sol = []; N.vol = []; N.vise = false; };
  N.remet = () => { S.a = {}; S.f = 0; S.l = ''; sauve(); };
  const pose = (k, p, n = 1, haut = .75) => { const g = new THREE.Group(), o = k === 'fl' ? new THREE.Group() : arme(k);
    // présentation des objets à ramasser : lames et arc couchés sur un socle de pierre, flèches debout dans un panier ;
    // ce qui tombe d'un garde est posé à plat au sol (plus rien ne flotte ni n'est planté dans le dallage)
    const panier = k === 'fl' && haut >= .4;
    if (k === 'fl') for (let i = 0; i < Math.min(5, n); i++) { const f = fleche(); if (panier) { f.rotation.set(-Math.PI / 2 - .08 + (i % 3) * .07, 0, (i - 2) * .07); f.position.set((i - 2) * .03, .44, (i % 2) * .03 - .015); } else { f.rotation.set(0, (i - 2) * .12, 0); f.position.set((i - 2) * .05, .02, 0); } /* la flèche est modélisée couchée (axe z), centrée */ o.add(f); }
    if (k === 'fl') o.position.y = panier ? .02 : .01;
    else { o.rotation.set(-Math.PI / 2, 0, 0); o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o), c0 = bb.getCenter(V()); o.position.set(-c0.x, (haut > .5 ? .34 : .03) - bb.min.y, -c0.z); if (haut <= .5) o.rotation.z = .6; }
    g.add(o);
    if (k !== 'fl' && haut > .5) { const c = new THREE.Mesh(N.socleG ||= new THREE.BoxGeometry(.5, .34, 1.15).translate(0, .17, 0), N.socle ||= new THREE.MeshStandardMaterial({ color: 0x9c8462, roughness: .92 })); c.receiveShadow = c.castShadow = true; g.add(c); }
    if (panier) { const c = new THREE.Mesh(N.panG ||= new THREE.CylinderGeometry(.15, .12, .34, 10, 1, true).translate(0, .17, 0), N.pan ||= new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: .95, side: THREE.DoubleSide })); c.castShadow = true; g.add(c); }
    if (haut > .5 || panier) { const h = new THREE.Mesh(N.anG ||= new THREE.RingGeometry(.62, .7, 32).rotateX(-Math.PI / 2), N.an ||= new THREE.MeshBasicMaterial({ color: 0xffc060, transparent: true, opacity: .4, depthWrite: false })); h.position.y = .03; if (panier) h.scale.setScalar(.5); g.add(h); } g.position.set(...p); x.scene.add(g); N.sol.push({ g, o, k, n, p: V(...p), haut }); return g; };
  // un endroit libre et plat autour d'un point
  function libre(b, r0 = 2, r1 = 5) { const C = x.Z().C; for (let i = 0; i < 90; i++) { const a = i * 2.4 + (b[3] || 0), r = r0 + (r1 - r0) * ((i * .37) % 1), X = b[0] + Math.sin(a) * r, Y = b[2] + Math.cos(a) * r, f = C.floor(X, Y, b[1] + .3, .1, .8)[0]; if (!(Math.abs(f - b[1]) < .5)) continue; if (C.blocked(X, Y, f + .15, f + 1.6, .55)) continue; if ([0, 1, 2, 3].some(j => Math.abs(C.floor(X + Math.sin(j * 1.57) * .6, Y + Math.cos(j * 1.57) * .6, f + .3, .1, .8)[0] - f) > .25)) continue; if (N.sol.some(q => Math.hypot(q.p.x - X, q.p.z - Y) < 1.6)) continue; return [X, f, Y]; } return null; }
  N.installe = seul => { N.nette(); const Z = x.Z(), H = x.H(); N.tCombat = -9; H.lame = ''; H.arme = 0; maj(); if (seul) return; const pts = [Z.start, ...Z.buts.filter(b => b.at).map(b => b.at)]; let n = 0; for (const k of ['dague', 'arc', 'epee']) if (!S.a[k]) { const p = libre(pts[Math.min(n, pts.length - 1)], n ? 2.5 : 2.2, 6) || libre(Z.start, 2, 9); n++; if (p) pose(k, p); }
    for (const b of [Z.start, ...Z.retours]) { const p = libre(b, 1.6, 4.5); if (p) pose('fl', p, 5, .42); } };
  // ce que laisse un garde à terre
  N.butin = g => { if (g.boss || g.pille) return; g.pille = 1; const p = g.o.p, b = [p.x, p.y, p.z, Math.random() * 6]; const q = libre(b, .7, 1.6); if (!q) return; if (!S.a.arc) pose('arc', q, 1, .12); else pose('fl', q, 3 + (Math.random() * 3 | 0), .3); if (!S.a.epee && Math.random() < .5) { const r = libre(b, .8, 2); if (r) pose('epee', r, 1, .12); } };
  function maj() { const H = x.H(); if (!H?.armes) return; H.armes.a = { ...S.a }; const $ = x.$; $('tA').hidden = !S.a.arc; $('tL').hidden = !(S.a.epee || S.a.dague); $('tL').textContent = { epee: 'Épée', dague: 'Dague' }[S.l] || 'Poings'; }
  N.maj = maj; N.change = () => { const l = ['', 'dague', 'epee'].filter(k => !k || S.a[k]); if (l.length < 2) { x.note('', 'Aucune lame pour l’instant'); return; } S.l = l[(l.indexOf(S.l) + 1) % l.length]; sauve(); maj(); N.tCombat = x.time(); x.son('garde'); x.note(S.l ? NOM[S.l] : 'Poings nus', S.l === 'epee' ? 'Longue portée, frappe plusieurs gardes' : S.l === 'dague' ? 'Très rapide, à bout portant' : ''); };
  function prend(q) { if (q.k === 'fl') { if (S.f >= max()) return false; const n = Math.min(q.n, max() - S.f); S.f += n; x.son('pierre'); x.note(`+${n} flèche${n > 1 ? 's' : ''}`, `${S.f} sur ${max()}`); } else { if (S.a[q.k]) return true; S.a[q.k] = 1; if (q.k === 'arc') S.f = Math.max(S.f, 6); else S.l = q.k; N.tCombat = x.time(); x.son('relique'); x.banniere(NOM[q.k], q.k === 'arc' ? (x.touch ? 'Bouton Arc pour viser, Frapper pour tirer' : 'Clic droit maintenu pour viser, clic gauche pour tirer') : x.touch ? 'Frapper pour porter un coup, bouton de lame pour changer' : 'Clic ou F pour frapper, T pour changer de lame'); x.eclat(q.p.x, q.p.y + .8, q.p.z, 18, 0xffd080, 1.5, 2, 1); } sauve(); maj(); return true; }
  N.peutViser = () => S.a.arc && ['sol', 'air'].includes(x.H().st) && !x.H().roul;
  // tir : droit vers le point visé par la caméra
  N.tire = () => { const H = x.H(), G = x.G(); if (S.f <= 0) { x.note('Carquois vide', 'Ramassez des flèches, ou celles des gardes'); x.son('vent'); return; } if ((H.tend || 0) < .45) return; S.f--; sauve(); const c = x.cam, d = c.getWorldDirection(V()), o = c.position, C = x.Z().C; let t = C.ray(o.x, o.y, o.z, d.x, d.y, d.z, 60, true); for (const g of x.gardes()) if (g.st !== 'ko') { const k = V(g.o.p.x, g.o.p.y + 1.1, g.o.p.z).sub(o), s = k.dot(d); if (s > 2.5 && s < t && k.addScaledVector(d, -s).length() < .75) t = s; } const but = o.clone().addScaledVector(d, Math.max(4, t)), a = H.p.clone(); a.y += H.wantC ? 1.05 : 1.45; a.x += Math.sin(H.yaw) * .55; a.z += Math.cos(H.yaw) * .55; const v = but.sub(a), D = v.length(); v.divideScalar(D); v.y += D * 4.5 / (46 * 46) * .5; const m = fleche(); m.position.copy(a); x.scene.add(m); N.vol.push({ m, v: v.normalize().multiplyScalar(46), t: 0 }); x.son('arc'); H.tend = 0; H.charge = 0; N.recharge = .45; x.camS.shake = .08; G.tirs = (G.tirs || 0) + 1; };
  // coup de lame : rend les gardes touchés, et la force
  N.coup = () => { const H = x.H(), L = S.l; if (!L) return null; N.tCombat = x.time(); const p = H.p, l = []; for (const g of x.gardes()) { if (g.st === 'ko') continue; const dx = g.o.p.x - p.x, dz = g.o.p.z - p.z, D = Math.hypot(dx, dz); if (D > (L === 'epee' ? 2.7 : 1.9) || Math.abs(g.o.p.y - p.y) > 1.5) continue; l.push([D, g]); } l.sort((a, b) => a[0] - b[0]); return { l: l.map(q => q[1]).filter((g, i) => !i || L === 'epee' && Math.sin(H.yaw) * (g.o.p.x - p.x) + Math.cos(H.yaw) * (g.o.p.z - p.z) > -.4), f: L === 'epee' ? 2 : 1.5, v: L === 'dague' ? 3.6 : 2.1 }; };
  N.tick = dt => { const H = x.H(), Z = x.Z(), C = Z.C, t = x.time(); N.recharge = Math.max(0, (N.recharge || 0) - dt); H.lame = !H.arme && S.l && S.a[S.l] && t - N.tCombat < 5 && ['sol', 'air'].includes(H.st) ? S.l : ''; if (N.vise) { if (!N.peutViser()) N.vise = false; else { H.arme = 1; if (!N.recharge) { H.charge = S.f > 0 ? 1 : 0; H.tend = Math.min(1, (H.tend || 0) + dt * 2.2); } } } else { H.arme = 0; H.tend = 0; }
    for (let i = N.sol.length - 1; i >= 0; i--) { const q = N.sol[i]; if (N.an) N.an.opacity = .28 + .16 * Math.sin(t * 2.4); /* l'objet reste posé : seul l'anneau au sol respire */ if (Math.hypot(q.p.x - H.p.x, q.p.z - H.p.z) < 1.15 && Math.abs(q.p.y - H.p.y) < 1.4 && prend(q)) { x.scene.remove(q.g); N.sol.splice(i, 1); } }
    N.vol = N.vol.filter(q => { q.t += dt; if (q.fixe) { if (H.p.distanceTo(q.m.position) < 1.7 && S.f < max()) { S.f++; sauve(); x.son('pierre'); x.scene.remove(q.m); return false; } if (q.t > 90) { x.scene.remove(q.m); return false; } return true; } q.v.y -= 4.5 * dt; const s = q.v.length() * dt, d = q.v.clone().normalize(), p = q.m.position, r = C.ray(p.x, p.y, p.z, d.x, d.y, d.z, s + .3, true); let g0 = null, gs = Math.min(r, s); for (const g of x.gardes()) { if (g.st === 'ko') continue; const k = V(g.o.p.x - p.x, 0, g.o.p.z - p.z), u = Math.max(0, Math.min(gs, k.x * d.x + k.z * d.z)); if (Math.hypot(k.x - d.x * u, k.z - d.z * u) < .42) { const y = p.y + d.y * u - g.o.p.y; if (y > 0 && y < 1.95) { gs = u; g0 = g; } } }
      if (g0) { p.addScaledVector(d, gs); x.scene.remove(q.m); const tete = p.y - g0.o.p.y > 1.45, surpris = g0.st !== 'alerte'; x.eclat(p.x, p.y, p.z, 8, 0xffe0a0, 1.5, 1, .4); x.touche(g0, tete || surpris ? 9 : 2, tete ? 'En pleine tête' : surpris ? 'Tir discret' : ''); return false; }
      p.addScaledVector(d, Math.min(r, s)); q.m.lookAt(p.x + d.x, p.y + d.y, p.z + d.z); if (r < s + .02) { p.addScaledVector(d, -.22); q.fixe = 1; q.t = 0; x.son('caillou'); x.bruit(p, 7); return true; } if (q.t > 4 || p.y < -60) { x.scene.remove(q.m); return false; } return true; }); };
  return N;
}
