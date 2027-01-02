// AZHAR : kit modulaire Blender (blender/az_kit.py) posé en instances sur les emprises relevées par le Builder.
// Les niveaux marquent les éléments dont le visuel est remplacé (option k) : leurs boîtes de collision restent
// exactement les mêmes, seul le dessin change. Aucun tirage des générateurs des niveaux n'est ajouté ni retiré :
// les variations du kit (teinte des portes, chéneaux) viennent d'un générateur à part, purgé de ses premiers tirages.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MAT } from './world.js';

let kit = null, parts = null;
export function chargeKit() {
  return kit ||= import('./d_b_az.js').then(mod => new Promise((ok, ko) => {
    const t = atob(mod.default), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i);
    new GLTFLoader().parse(a.buffer, '', gl => {
      const sc = gl.scene; sc.updateMatrixWorld(true); const out = {};
      for (const root of sc.children) { const grp = {}; root.traverse(o => { if (!o.isMesh) return; const n = (o.material.name || 'az_pise').replace(/\.\d+$/, ''); let g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(o.matrixWorld)); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (g.index) g = g.toNonIndexed(); (grp[n] ||= []).push(g); });
        out[root.name] = Object.fromEntries(Object.entries(grp).map(([k, L]) => [k, mergeGeometries(L)])); }
      parts = out; ok(out);
    }, ko);
  }));
}

// ---------- matières : textures du jeu projetées en coordonnées monde (pas d'UV à gérer sur les pièces mises à l'échelle)
export const KSOL = { value: -1e4 };
export const KTD = { value: 0 }; // direction artistique (rendu cinéma) : tons sourds, coulures sous les ouvertures
export function lueursKit(f) { if (MK) MK.az_lueur.color.setScalar(f); } // hauteur du sol, pour la salissure au pied
function tri(m, taille, pied = .3) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uKS = { value: 1 / taille }; sh.uniforms.uKSol = KSOL; sh.uniforms.uKTd = KTD;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW; varying vec3 vKN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 kw = vec4(transformed, 1.); vec3 kn = objectNormal;
      #ifdef USE_INSTANCING
        kw = instanceMatrix * kw; kn = mat3(instanceMatrix) * kn;
      #endif
        vKW = (modelMatrix * kw).xyz; vKN = normalize(mat3(modelMatrix) * kn); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vKW; varying vec3 vKN; uniform float uKS; uniform float uKSol; uniform float uKTd;').replace('#include <map_fragment>', `
      #ifdef USE_MAP
      { vec3 bw = pow(abs(normalize(vKN)), vec3(4.)); bw /= bw.x + bw.y + bw.z + 1e-5; vec3 q = vKW * uKS;
        vec4 tx = texture2D(map, q.zy) * bw.x + texture2D(map, q.xz + .37) * bw.y + texture2D(map, q.xy + .71) * bw.z; diffuseColor *= tx; }
      #endif
      { float n = sin(vKW.x * .37 + vKW.z * .23) * sin(vKW.y * .41 - vKW.x * .19 + vKW.z * .31); diffuseColor.rgb *= .95 + .07 * n;
        diffuseColor.rgb *= 1. - ${pied.toFixed(2)} * (1. + .6 * uKTd) * (1. - smoothstep(0., 1.5, vKW.y - uKSol));
        { float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(1.05, 1., .9), .16 * uKTd); } }`);
  };
  m.customProgramCacheKey = () => 'aztri' + taille + pied; return m;
}
function canvas(n, f, mip = true) { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (!mip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; } // treillis : sans mipmaps, sinon l'alpha s'efface au loin
const zelTex = () => canvas(256, (g, n) => { // carreaux de zellige sourds : étoiles à huit branches, joints gris
  g.fillStyle = '#5b544a'; g.fillRect(0, 0, n, n); const C = ['#c9bda5', '#4f7a78', '#a8643f', '#d8ceb8', '#3f5d6e'];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 64 + 32, y = j * 64 + 32; g.fillStyle = C[(i + j * 3) % 5]; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? 17 : 29; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); g.fillStyle = C[(i + j + 2) % 5]; g.fillRect(x - 32 + 2, y - 32 + 2, 10, 10); }
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .07})`; g.fillRect(Math.random() * n, Math.random() * n, 2, 2); } });
const peiTex = () => canvas(256, (g, n) => { // planches peintes, usées : la teinte vient de l'instance
  g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, n, n); for (let i = 0; i < 8; i++) { g.fillStyle = `rgba(0,0,0,${.1 + Math.random() * .08})`; g.fillRect(i * 32, 0, 2, n); g.fillStyle = `rgba(255,255,255,${Math.random() * .08})`; g.fillRect(i * 32 + 4, 0, 24, n); }
  for (let i = 0; i < 900; i++) { const x = Math.random() * n, y = Math.random() * n; g.fillStyle = Math.random() < .5 ? `rgba(120,90,60,${Math.random() * .35})` : `rgba(0,0,0,${Math.random() * .12})`; g.fillRect(x, y, 1 + Math.random() * 3, 4 + Math.random() * 18); } });
const toiTex = () => canvas(256, (g, n) => { // toile rayée, fanée (la teinte vient de l'instance)
  g.fillStyle = '#e8e0d0'; g.fillRect(0, 0, n, n); for (let i = 0; i < 8; i++) if (i % 2) { g.fillStyle = 'rgba(90,70,50,.55)'; g.fillRect(i * 32, 0, 32, n); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,250,240' : '60,40,20'},${Math.random() * .12})`; g.fillRect(Math.random() * n, Math.random() * n, 1 + Math.random() * 2, 3 + Math.random() * 9); } });
const treTex = () => canvas(128, (g, n) => { // treillis de moucharabieh : fuseaux tournés et vides (alpha)
  g.clearRect(0, 0, n, n); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16 + 5, 0, 6, n); g.fillRect(0, i * 16 + 5, n, 6); } for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(i * 16 + 8, j * 16 + 8, 4.6, 0, 6.3); g.fill(); g.beginPath(); g.arc(i * 16, j * 16, 3, 0, 6.3); g.fill(); } }, false);
let MK = null;
function mats() {
  if (MK) return MK; const S = (o) => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, envMapIntensity: .55, ...o });
  MK = {
    az_pise: tri(S({ map: MAT.adobe.map, roughness: .93 }), 4.5),
    az_pierre: tri(S({ map: MAT.pierre.map, roughness: .86 }), 4),
    az_bois: tri(S({ map: MAT.bois.map, roughness: .8, color: new THREE.Color(1.5, 1.5, 1.5) }), 2.2, .15),
    az_zellige: tri(S({ map: zelTex(), roughness: .42, envMapIntensity: .8 }), .9, .1),
    az_peint: tri(S({ map: peiTex(), roughness: .78 }), 1.1, .12),
    az_fer: S({ color: 0x2c2824, metalness: .75, roughness: .5, envMapIntensity: .6 }),
    az_laiton: S({ color: 0xa08458, metalness: .85, roughness: .42, envMapIntensity: .8 }),
    az_vitre: S({ color: 0x2a3840, metalness: .3, roughness: .1, envMapIntensity: 1.5 }),
    az_ombre: S({ color: 0x140e0a, roughness: 1, envMapIntensity: .2 }),
    az_cuivre: tri(S({ map: MAT.pierre.map, color: 0x6f9a92, metalness: .3, roughness: .62, envMapIntensity: .7 }), 3, 0),
    az_terre: tri(S({ map: MAT.adobe.map, color: 0xc47a52, roughness: .85 }), 1.6, .1),
    az_treillis: tri(S({ map: treTex(), color: 0x9a7252, alphaTest: .45, side: THREE.DoubleSide, roughness: .85 }), .6, 0),
    az_lueur: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    az_toile: tri(S({ map: toiTex(), side: THREE.DoubleSide, roughness: .95, envMapIntensity: .35 }), 1.4, 0),
    az_corde: S({ color: 0x5a4632, roughness: 1 }),
  }; for (const [k, m] of Object.entries(MK)) m.name = k; return MK;
}
// pièces du décor de façade (rendu cinéma) : fanion, corde, auvent, potence, tenture
function decorParts() {
  const P = {}, nx = g => g.toNonIndexed(), M = (L) => mergeGeometries(L.map(g => { g = nx(g); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g; }));
  const tri3 = new THREE.BufferGeometry(); tri3.setAttribute('position', new THREE.Float32BufferAttribute([-.14, 0, 0, .14, 0, 0, 0, -.32, 0], 3)); tri3.computeVertexNormals(); P.fanion = { az_toile: tri3 };
  P.corde = { az_corde: new THREE.BoxGeometry(1, .018, .018).translate(.5, 0, 0).toNonIndexed() };
  { const t = new THREE.PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5).rotateX(.42), v = new THREE.PlaneGeometry(1, .18).translate(0, -.09, 0).translate(0, -Math.sin(.42), Math.cos(.42));
    P.auvent = { az_toile: M([t, v]), az_fer: M([-.48, .48].map(x => new THREE.BoxGeometry(.018, .018, 1).translate(x, -Math.sin(.42) / 2, Math.cos(.42) / 2).rotateX(0)), ) }; }
  P.potence = { az_fer: M([new THREE.BoxGeometry(.06, .3, .02).translate(0, -.05, .01), new THREE.BoxGeometry(.025, .025, .5).translate(0, .08, .25), new THREE.BoxGeometry(.018, .22, .018).rotateX(-.75).translate(0, -.02, .12)]) };
  P.drap = { az_toile: new THREE.PlaneGeometry(1, 1, 1, 3).translate(0, -.5, .03).toNonIndexed(), az_bois: new THREE.CylinderGeometry(.025, .025, 1.1, 6).rotateZ(Math.PI / 2).translate(0, 0, .05).toNonIndexed() };
  for (const p of Object.values(P)) for (const k of Object.keys(p)) { const g = p[k]; for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); }
  return P;
}
// ombres portées réservées aux volumes principaux
const OMBRE = new Set(['angle', 'coiffe', 'prise', 'caisse', 'coupole_v', 'coupole_b', 'colonne_b', 'colonne_f', 'colonne_c', 'moucha', 'portail', 'tourbois', 'planche', 'longeron', 'corniche']);

// générateur isolé (ne touche à aucune suite des niveaux), premiers tirages jetés
function rngKit(s) { let a = s >>> 0; const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; for (let i = 0; i < 8; i++) f(); return f; }

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), SC = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
const PORTES = [0x3f7f80, 0x3a6690, 0x2f6f74, 0x8a4a3a, 0x9a7a52, 0x4f7a5a]; // portes peintes, tons sourds
const VOLETS = [0x4f9490, 0x5a86a8, 0x6f9a70, 0x4a8a8c];

export function poseKit(Z) {
  const B = Z.B, L = B.kit; if (!parts || !L || !L.length) return 0;
  const MK = mats(), R = rngKit(0xA2A7 + Z.id.length * 977 + (Z.id.charCodeAt(0) << 4)), G = new Map();
  KSOL.value = Z.C.base != null && Z.C.base > -50 ? Z.C.base : -1e4;
  // pose : pièce, position, lacet, échelle, teintes par matière, matières remplacées
  let GG = G; const G2 = new Map(); parts.fanion ||= 0; if (!parts.fanion) Object.assign(parts, decorParts());
  const poseM = (nom, mat, tint = {}, remap = null) => { const p = parts[nom]; if (!p) return; for (const m of Object.keys(p)) { const mm = remap?.[m] || m, key = nom + '|' + m + '|' + mm; let e = GG.get(key); if (!e) GG.set(key, e = { nom, m, mm, l: [], c: [], deco: GG === G2 }); e.l.push(mat.clone()); e.c.push(tint[mm] ?? tint['*'] ?? 0xffffff); } };
  const pose = (nom, x, y, z, yaw, sx, sy, sz, tint = {}, remap = null, eul = null) => {
    if (!parts[nom]) return; if (eul) Q.setFromEuler(E.set(eul[0] || 0, (eul[1] || 0) + yaw, eul[2] || 0)); else Q.setFromAxisAngle(Y, yaw);
    M4.compose(P.set(x, y, z), Q, SC.set(sx, sy, sz)); poseM(nom, M4, tint, remap);
  };
  const MAIS = [], PORT = [];
  const pierre = r => (r.m === 'pierre' || r.m === 'frise' || r.m === 'roche') ? { az_pise: 'az_pierre' } : null;
  const face = r => { const nx = r.nx || 0, nz = r.nz || 0, off = r.off ?? 0; return { nx, nz, yaw: Math.atan2(nx, nz), wx: r.x - nx * off, wz: r.z - nz * off }; };
  const larg = r => r.i !== undefined ? r.w : (r.nx ? r.d : r.w); // largeur en façade : image plaquée (w) ou boîte mince (w ou d selon la face)
  const long = r => r.w >= r.d ? [r.w, r.d, 0] : [r.d, r.w, Math.PI / 2];
  for (const r of L) {
    switch (r.k) {
      case 'coiffe': { const [a, b, yaw] = long(r); pose('coiffe', r.x, r.y, r.z, yaw, a, r.h, b, { '*': r.c ?? 0xffffff }, pierre(r)); break; }
      case 'bandeau': case 'socle': { const f = face(r), Lg = r.nx ? r.d : r.w; pose(r.k, f.wx, r.y, f.wz, f.yaw, Lg, r.k === 'socle' ? r.h / .5 : 1, 1, { '*': r.c ?? 0xffffff }); break; }
      case 'prise': { const f = face(r), Lg = r.nx ? r.d : r.w; pose('prise', f.wx, r.y + r.h, f.wz, f.yaw, Lg, 1, 1, { '*': r.c ?? 0xfff0c8 }); break; }
      case 'porte': { const f = face(r), W = larg(r); PORT.push({ x: f.wx, y: r.y, z: f.wz, nx: f.nx, nz: f.nz, yaw: f.yaw, W, h: r.h }); pose('porte', f.wx, r.y, f.wz, f.yaw, W / 1.72, r.h / 2.58, 1, { az_pierre: r.c ?? 0xf0dcc0, az_peint: PORTES[R() * PORTES.length | 0] }, { az_bois: 'az_peint' }); break; }
      case 'fenetre': case 'fenetre_h': case 'fenetre_m': { const f = face(r), n = { fenetre: [1.5, 1.5], fenetre_h: [1.1, 1.6], fenetre_m: [1.8, 2.4] }[r.k]; pose(r.k, f.wx, r.y, f.wz, f.yaw, larg(r) / n[0], r.h / n[1], 1, { az_pise: r.mur ?? 0xf6e2cc, az_pierre: r.c ?? 0xf0dcc0, az_peint: VOLETS[R() * VOLETS.length | 0] }, { az_bois: 'az_peint' }); break; }
      case 'moucha': pose('moucha', r.x, r.y, r.z, Math.atan2(r.nx, r.nz), 1, 1, 1, { az_bois: 0x9a6a44, az_treillis: 0xffffff }); break;
      case 'poutre': { const [a, , yaw] = long(r), dx = Math.cos(yaw), dz = -Math.sin(yaw), e = a / 2 - .35; for (const s of [-1, 1]) pose('poutre', r.x + s * dx * e, r.y + r.h / 2, r.z + s * dz * e, Math.atan2(s * dx, s * dz), 1, 1, 1, { az_bois: r.c ?? 0x9a7650 }); break; }
      case 'angle': pose('angle', r.x, r.y0, r.z, 0, 1, r.y1 - r.y0, 1, { '*': r.c ?? 0xffffff }, r.pierre ? { az_pise: 'az_pierre' } : null); pose('angle_t', r.x, r.y1, r.z, 0, 1, 1, 1, { '*': r.c ?? 0xffffff }, r.pierre ? { az_pise: 'az_pierre' } : null); break;
      case 'maison': { MAIS.push(r); // chéneaux : un ou deux par maison, sur des faces tirées par le générateur du kit
        const n = 1 + (R() < .45 ? 1 : 0); for (let i = 0; i < n; i++) { const f = R() * 4 | 0, [nx, nz] = [[0, 1], [0, -1], [1, 0], [-1, 0]][f], Lg = nx ? r.d : r.w, u = (R() - .5) * (Lg - 2.4); pose('cheneau', r.x + nx * r.w / 2 + (nz ? u : 0), r.h + .12, r.z + nz * r.d / 2 + (nx ? u : 0), Math.atan2(nx, nz), 1, 1, 1, { az_bois: 0x8a6a4a }); } break; }
      case 'caisse': pose('caisse', r.x, r.y, r.z, 0, r.w, r.h, r.d, { az_bois: r.c ?? 0xd8a870 }, null, [r.rx, r.ry, r.rz]); break;
      case 'jarre': pose('jarre', r.x, r.y, r.z, R() * 6.28, r.r2 / .32, (r.hh ?? .75) / .76, r.r2 / .32, { az_terre: r.c ?? 0xa85a34 }); break;
      case 'passerelle': { const [a, b, yaw] = long(r), dx = Math.cos(yaw), dz = -Math.sin(yaw), n = Math.max(2, Math.floor(a / .3)); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; pose('planche', r.x + dx * t * a, r.y + r.h - .07, r.z + dz * t * a, yaw + (R() - .5) * .04, 1, 1, b * .98, { az_bois: r.c ?? 0xc89a68 }); } for (const s of [-1, 1]) pose('longeron', r.x - dz * s * b * .36, r.y, r.z + dx * s * b * .36, yaw, a, r.h - .06, .1, { az_bois: 0x8a6a48 }); break; }
      case 'colonne': { const y0 = r.y, y1 = r.y + r.h, rb = r.r1, rc = r.r2 * 1.02; pose('colonne_b', r.x, y0, r.z, 0, rb, 1, rb, { '*': r.c ?? 0xffffff }); pose('colonne_f', r.x, y0 + .3, r.z, 0, rb * .92, Math.max(.1, y1 - y0 - .3 - .56), rb * .92, { '*': r.c ?? 0xffffff }); pose('colonne_c', r.x, y1 - .56, r.z, 0, rc, 1, rc, { '*': r.c ?? 0xffffff }); break; }
      case 'coupole': { const v = col.set(r.c ?? 0xffffff), vert = v.g > v.r * 1.15; pose(vert ? 'coupole_v' : 'coupole_b', r.x, r.y, r.z, 0, r.r, r.r, r.r, { az_pise: vert ? 0xf0e0c8 : (r.c ?? 0xfff0dc), az_cuivre: 0xffffff, az_zellige: 0xffffff, az_laiton: 0xffffff }); break; }
      case 'lanterne': pose('lanterne', r.x, r.y, r.z, R() * 6.28, 1, 1, 1, { az_lueur: r.c ?? 0xffb050, az_laiton: 0xffffff }); break;
      case 'brasero': pose('brasero', r.x, r.y, r.z, R() * 6.28, r.s ?? 1, r.s ?? 1, r.s ?? 1, { az_laiton: 0xd8a060 }); break;
      case 'portail': case 'tourbois': { const [a, b, yaw] = long(r); pose(r.k, r.x, r.y, r.z, yaw, a, r.h, b, { az_bois: r.c ?? 0xb08050 }); break; }
      case 'corniche': { const f = face(r); pose('corniche', f.wx, r.y, f.wz, f.yaw, r.L, r.s ?? 1, r.s ?? 1, { '*': r.c ?? 0xffffff }); break; }
    }
  }
  // ---------- décor de façade (rendu cinéma, sans collision) ----------
  GG = G2; const RD = rngKit(0x5EED + Z.id.length * 131), TOILES = [0xb86a4a, 0x4f8a8c, 0xc8a050, 0x8a4a52, 0xd8ccb0, 0x5a6e98, 0x9aa070];
  const ligne = (a, b, creux, drap = 1) => { const n = Math.max(4, Math.round(a.distanceTo(b) / .5)), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, p = a.clone().lerp(b, t); p.y -= creux * 4 * t * (1 - t); pts.push(p); }
    for (let i = 0; i < n; i++) { const d = pts[i + 1].clone().sub(pts[i]), L = d.length(); M4.makeBasis(d.clone().normalize(), V3.set(0, 1, 0).sub(d.clone().normalize().multiplyScalar(d.y / L)).normalize(), V4.crossVectors(d.clone().normalize(), V3).normalize()); M4.scale(SC.set(L, 1, 1)); M4.setPosition(pts[i]); poseM('corde', M4, {}); }
    if (drap) for (let i = 1; i < n; i++) { const d = pts[i + 1].clone().sub(pts[i - 1]); pose('fanion', pts[i].x, pts[i].y, pts[i].z, Math.atan2(-d.z, d.x), 1, 1 + RD() * .2, 1, { az_toile: TOILES[RD() * TOILES.length | 0] }); } };
  const V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), W3 = (x, y, z) => new THREE.Vector3(x, y, z);
  // fanions entre maisons voisines, au-dessus des rues
  for (const a of MAIS) for (const b of MAIS) { if (b === a) continue; const dx = b.x - a.x, dz = b.z - a.z; if (!(dx > 9 && dx < 16 && Math.abs(dz) < 1.5) && !(dz > 9 && dz < 16 && Math.abs(dx) < 1.5)) continue; if (RD() > .55) continue;
    const h = Math.min(a.h, b.h) + .35, u = (RD() < .5 ? -1 : 1) * (.5 + RD() * 1.6); if (dx > 9) ligne(W3(a.x + a.w / 2, h, a.z + u), W3(b.x - b.w / 2, h + (RD() - .5) * .4, b.z + u), .35 + RD() * .3); else ligne(W3(a.x + u, h, a.z + a.d / 2), W3(b.x + u, h + (RD() - .5) * .4, b.z - b.d / 2), .35 + RD() * .3); }
  // auvents de toile et lanternes sur potence au-dessus des portes
  for (const d of PORT) { const q = RD(), tx = Math.cos(d.yaw), tz = -Math.sin(d.yaw);
    if (q < .38) pose('auvent', d.x + d.nx * .16, d.y + d.h + .22, d.z + d.nz * .16, d.yaw, d.W + .5, 1, .95, { az_toile: TOILES[RD() * TOILES.length | 0], az_fer: 0xffffff });
    else if (q < .7) { const s = RD() < .5 ? -1 : 1, x = d.x + tx * s * (d.W / 2 + .35), z = d.z + tz * s * (d.W / 2 + .35), y = d.y + d.h + .1; pose('potence', x, y, z, d.yaw, 1, 1, 1, { az_fer: 0xffffff }); pose('lanterne', x + d.nx * .47, y - .05, z + d.nz * .47, RD() * 6.28, 1, 1, 1, { az_lueur: [0xffb050, 0xffc070, 0xff9a40][RD() * 3 | 0], az_laiton: 0xffffff }); } }
  // tentures pendues aux acrotères, jarres et caisses groupées contre les murs sans porte
  for (const m of MAIS) { const F = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    if (RD() < .28) { const [nx, nz] = F[RD() * 4 | 0], Lg = nx ? m.d : m.w, u = (RD() - .5) * (Lg - 2.6); pose('drap', m.x + nx * (m.w / 2) + (nz ? u : 0), m.h + .42, m.z + nz * (m.d / 2) + (nx ? u : 0), Math.atan2(nx, nz), .9 + RD() * .4, 1.4 + RD() * .9, 1, { az_toile: TOILES[RD() * TOILES.length | 0], az_bois: 0x8a6a48 }); }
    if (RD() < .42) { const [nx, nz] = F[RD() * 4 | 0], Lg = nx ? m.d : m.w; for (let t = 0; t < 4; t++) { const u = (RD() - .5) * (Lg - 2.2), x = m.x + nx * (m.w / 2 + .36) + (nz ? u : 0), z = m.z + nz * (m.d / 2 + .36) + (nx ? u : 0); if (PORT.some(p => Math.hypot(p.x - x, p.z - z) < 1.9)) continue;
      const k = 2 + (RD() * 3 | 0), tx = nz, tz = nx; for (let i = 0; i < k; i++) { const o = (i - (k - 1) / 2) * .62; if (i === k - 1 && RD() < .35) pose('caisse', x + tx * o, 0, z + tz * o, RD() * .4, .62, .58, .62, { az_bois: 0xc89a68 }); else pose('jarre', x + tx * o + (RD() - .5) * .08, 0, z + tz * o, RD() * 6.28, .8 + RD() * .35, .8 + RD() * .35, .8 + RD() * .35, { az_terre: [0xa85a34, 0xb8744a, 0x9a6a4a][RD() * 3 | 0] }); } break; } } }
  if (Z.id === 'falaises') { ligne(W3(60.1, 9.7, -5), W3(71.9, 9.7, 5.2), .9); ligne(W3(60.1, 9.7, -2.2), W3(68.1, 9.7, 8), .7); }
  if (Z.id === 'palais') for (const [x, c] of [[-21, 0x7e2b3a], [-13, 0x2f5a6a], [-4.6, 0x7e2b3a], [4.6, 0x7e2b3a], [13, 0x2f5a6a], [21, 0x7e2b3a]]) pose('drap', x, 6.9, -16.93, 0, 1.1, 2.6, 1, { az_toile: c, az_bois: 0x6a4a30 });
  let n = 0; const lots = [];
  for (const e of [...G.values(), ...G2.values()]) { // découpage spatial (carreaux de 80 m) pour les grands lots seulement : le reste tient en un appel
    if (e.l.length <= 60) { lots.push(e); continue; } const C = new Map(); e.l.forEach((q, i) => { const k = Math.floor(q.elements[12] / 80) + ',' + Math.floor(q.elements[14] / 80); let c = C.get(k); if (!c) C.set(k, c = { ...e, l: [], c: [] }); c.l.push(q); c.c.push(e.c[i]); }); lots.push(...C.values());
  }
  for (const e of lots) {
    const m = new THREE.InstancedMesh(parts[e.nom][e.m], MK[e.mm], e.l.length); e.l.forEach((q, i) => { m.setMatrixAt(i, q); m.setColorAt(i, col.set(e.c[i])); });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); m.castShadow = OMBRE.has(e.nom); m.receiveShadow = e.mm !== 'az_lueur'; m.name = 'kit:' + e.nom; if (e.deco) { m.userData.cine = 1; m.visible = !!window.__AZCINE; } B.g.add(m); n++;
  }
  B.kit = []; return n;
}
