// ORION : habillage « plasma » des armes en main. Chaque arme garde sa poignée, ses positions de visée et ses accessoires ;
// la carcasse classique est remplacée par une coque profilée, des bobines lumineuses, une chambre d'énergie et un émetteur.
import * as THREE from 'three';

import { chargeMaillage } from './silhouette.js';
const H = Math.PI / 2;
// fusils modélisés d'après les planches Gemini (profil + dessus) : longueur 0,9 m, crosse en z=0, bouche en z=0,9, canon à y=0,03
export const ARMES = {};
export async function chargeArmes() {
  for (const n of ['colon', 'khar']) { const M = await chargeMaillage('arme_' + n); if (!M) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(M.P, 3)); const nn = new Float32Array(M.N.length); for (let i = 0; i < nn.length; i++) nn[i] = M.N[i] / 127; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(M.UV, 2)); g.setIndex(new THREE.BufferAttribute(M.I, 1));
    const e = await new THREE.TextureLoader().loadAsync(`img/m_arme_${n}_e.jpg`).catch(() => null); if (e) e.colorSpace = THREE.SRGBColorSpace;
    ARMES[n] = { g, m: new THREE.MeshStandardMaterial({ map: M.tex, roughness: n === 'khar' ? .55 : .38, metalness: n === 'khar' ? .1 : .45, envMapIntensity: 1.1, emissive: e ? 0xffffff : 0, emissiveMap: e, emissiveIntensity: 2.2 }) }; }
}
// famille de silhouette par arme
const KIND = { fa: 'rifle', fl: 'heavy', pm: 'smg', pc: 'smg', fp: 'sniper', fs: 'sniper', pp: 'spread', pa: 'spread', ml: 'heavy', pi: 'pistol', lg: 'orb', lr: 'tube', rv: 'pistol', bp: 'smg', fr: 'rifle', am: 'sniper', mn: 'gatling', lf: 'flame' };
const GLOW = { rifle: 0x48c0ff, heavy: 0x6a8cff, smg: 0x40e0ff, sniper: 0xb070ff, spread: 0x50ff90, pistol: 0x48c0ff, orb: 0xff40d0, tube: 0xff7a30, gatling: 0x40e0ff, flame: 0xff6a20 };
const SIZE = { rifle: .043, heavy: .056, smg: .036, sniper: .038, spread: .05, pistol: .028, orb: .058, tube: .062, gatling: .05, flame: .05 };

let M = null;
function mats() {
  if (M) return M;
  const S = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: .32, metalness: .62, envMapIntensity: 1.2 }, o));
  M = { hull: S({ color: 0xdfe3e8 }), dark: S({ color: 0x2a2f36, roughness: .45 }), grip: S({ color: 0x1c1f24, roughness: .8, metalness: .2 }), trim: S({ color: 0x8a939e }) };
  return M;
}
const glowMat = c => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); m.color.multiplyScalar(2.2); return m; };
const softGlow = c => { const m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }); m.color.multiplyScalar(1.4); return m; };
const glassMat = c => new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: .9, roughness: .05, metalness: 0, transmission: 0, transparent: true, opacity: .8, toneMapped: false });

function add(g, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
// coque tournée le long de z (de l'arrière z0 vers la bouche z1), profil [rayon relatif, position relative 0..1]
function shell(prof, r, z0, z1, seg = 20) { const pts = prof.map(([a, t]) => new THREE.Vector2(Math.max(.0005, a * r), z0 + (z1 - z0) * t)); const g = new THREE.LatheGeometry(pts, seg); g.rotateX(-H); g.scale(1, .82, 1); return g; }

// remplace la carcasse d'un fusil par sa version plasma ; c = entrée de ViewModel.guns
export function plasmaGun(id, c) {
  const kind = KIND[id] || 'rifle', col = GLOW[kind], r = SIZE[kind], m = mats(), gm = glowMat(col), sg = softGlow(col);
  const body = c.grp.children[0]; body.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(body);
  const z0 = Math.min(bb.max.z, kind === 'pistol' ? .09 : .3), z1 = Math.max(bb.min.z, (c.mz ?? -.6) + .02), L = z0 - z1, y0 = .012;
  if (kind === 'rifle' && ARMES.colon) { // le fusil plasma colon modélisé remplace la coque procédurale
    body.visible = false; c.mag.visible = false; const k = (z0 + .08 - z1) / .9, o = new THREE.Mesh(ARMES.colon.g, ARMES.colon.m); o.scale.setScalar(k); o.rotation.y = Math.PI; o.position.set(0, y0 - .03 * k, z0 + .08); o.renderOrder = 1; const g = new THREE.Group(); g.name = 'plasma'; g.add(o); c.grp.add(g); c.plasma = g; c.glow = col; return; }
  if (kind !== 'gatling') body.visible = false;
  c.mag.material = glassMat(col); // la cellule d'énergie remplace le chargeur
  const g = new THREE.Group(); g.name = 'plasma';
  // coque principale
  const prof = { rifle: [[0, 0], [.75, 0], [1, .12], [1.15, .45], [.95, .7], [.7, .9], [.55, 1]], heavy: [[0, 0], [.8, 0], [1.1, .15], [1.25, .5], [1.05, .78], [.8, 1]], smg: [[0, 0], [.85, 0], [1.1, .25], [1, .6], [.7, .85], [.6, 1]], sniper: [[0, 0], [.7, 0], [1, .1], [1, .4], [.65, .55], [.5, 1]], spread: [[0, 0], [.8, 0], [1.1, .2], [1.2, .55], [1.1, .8], [1.35, 1]], pistol: [[0, 0], [.9, 0], [1.1, .3], [1, .7], [.75, 1]], orb: [[0, 0], [.8, 0], [1.2, .3], [1.3, .6], [1.1, .9], [.9, 1]], tube: [[0, 0], [1, 0], [1.05, .1], [1.05, .9], [1.2, 1]], gatling: [[0, 0], [.9, 0], [1.1, .3], [1, .6]], flame: [[0, 0], [.85, 0], [1.1, .3], [1.15, .6], [.8, .85], [1.1, 1]] }[kind];
  add(g, shell(prof, r, z0, kind === 'gatling' ? z0 - L * .45 : z1), m.hull, 0, y0, 0);
  // épine dorsale sombre et liseré
  add(g, new THREE.BoxGeometry(r * .7, r * .35, L * .7), m.dark, 0, y0 + r * .78, z0 - L * .42);
  for (const s of [-1, 1]) add(g, new THREE.BoxGeometry(.003, r * .22, L * .55), gm, s * r * .95, y0 + r * .1, z0 - L * .45);
  // bobines lumineuses sur l'avant
  const nc = { rifle: 4, heavy: 5, smg: 3, sniper: 6, spread: 3, pistol: 2, orb: 3, tube: 0, gatling: 0, flame: 3 }[kind];
  for (let i = 0; i < nc; i++) { const t = .55 + i * (.38 / Math.max(1, nc)), z = z0 - L * t, rr = r * (kind === 'sniper' ? .62 : .85); add(g, new THREE.TorusGeometry(rr, r * .13, 6, 18), gm, 0, y0, z); add(g, new THREE.TorusGeometry(rr * 1.12, r * .06, 4, 18), m.trim, 0, y0, z + r * .25); }
  // chambre d'énergie (globe vitré) et ses ailettes
  const ch = add(g, new THREE.SphereGeometry(r * (kind === 'orb' ? .9 : .55), 16, 12), glassMat(col), 0, y0 + r * .55, z0 - L * .3); ch.scale.set(1, .8, 1.4);
  for (const s of [-1, 1]) { add(g, new THREE.BoxGeometry(r * .9, .004, r * 2.2), m.trim, s * r * 1.1, y0 + r * .3, z0 - L * .18, 0, 0, s * .35); add(g, new THREE.BoxGeometry(.004, r * .8, r * 1.6), m.dark, s * r * .9, y0 - r * .3, z0 - L * .12); }
  // émetteur à la bouche
  const zf = z1;
  if (kind === 'spread' || kind === 'flame') { add(g, new THREE.CylinderGeometry(r * 1.45, r * .9, r * 1.4, 18, 1, true), m.dark, 0, y0, zf + r * .7, H); add(g, new THREE.CircleGeometry(r * 1.2, 18), gm, 0, y0, zf + r * .9, 0, Math.PI); }
  else if (kind === 'orb') { add(g, new THREE.SphereGeometry(r * .75, 16, 12), glassMat(col), 0, y0, zf + r * .4); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; add(g, new THREE.BoxGeometry(.006, .006, r * 2.4), m.trim, Math.cos(a) * r * .95, y0 + Math.sin(a) * r * .95, zf + r * .5); } }
  else if (kind === 'tube') { add(g, new THREE.TorusGeometry(r * 1.1, r * .16, 6, 20), gm, 0, y0, zf + .01); add(g, new THREE.CircleGeometry(r * .9, 18), sg, 0, y0, zf + .05, 0, Math.PI); }
  else if (kind !== 'gatling') { const np = kind === 'sniper' ? 2 : 3; for (let i = 0; i < np; i++) { const a = np === 2 ? (i ? 0 : Math.PI) : i / 3 * Math.PI * 2 + H, d = r * .62; add(g, new THREE.BoxGeometry(.006, .006, r * (kind === 'sniper' ? 5 : 2.2)), m.trim, Math.cos(a) * d, y0 + Math.sin(a) * d, zf - r * (kind === 'sniper' ? 2.2 : .9)); } add(g, new THREE.SphereGeometry(r * .32, 10, 8), gm, 0, y0, zf - r * .3); }
  if (kind === 'gatling') for (let i = 0; i < 3; i++) add(g, new THREE.TorusGeometry(r * .95, r * .1, 6, 18), gm, 0, y0, z0 - L * (.3 + i * .12));
  // poignée et pontet
  if (kind !== 'tube' && kind !== 'orb') { add(g, new THREE.BoxGeometry(r * .55, r * 2, r * .9), m.grip, 0, y0 - r * 1.35, kind === 'pistol' ? .045 : .06, -.25); add(g, new THREE.TorusGeometry(r * .45, .003, 4, 12, Math.PI), m.dark, 0, y0 - r * .85, kind === 'pistol' ? .0 : .015, 0, H, Math.PI); }
  else { add(g, new THREE.BoxGeometry(r * .5, r * 1.6, r * .8), m.grip, 0, y0 - r * 1.4, .06, -.2); add(g, new THREE.BoxGeometry(r * .45, r * 1.3, r * .7), m.grip, 0, y0 - r * 1.3, -.12, .15); }
  // crosse pour les armes d'épaule
  if (!['pistol', 'smg', 'orb', 'tube'].includes(kind)) add(g, new THREE.BoxGeometry(r * .6, r * 1.3, .1), m.dark, 0, y0 - r * .2, z0 + .03);
  g.traverse(o => { if (o.isMesh) o.renderOrder = 1; }); c.grp.add(g); c.plasma = g; c.glow = col;
}
