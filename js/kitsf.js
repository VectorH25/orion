// ORION : kit modulaire Blender « FPS sci-fi » (blender/sf_kit.py) posé en instances sur les emprises existantes.
// Murs : modules de 3 × 3,2 m (panneau blindé, baie profonde, sas) mis à l'échelle de chaque façade, piliers d'angle chanfreinés,
// corniche et socle. Props : caisse de fret, caisse, barrière, borne-balise, terminal, caillebotis.
// Rien ne touche aux collisions : les boîtes du plan restent telles quelles, seul le visuel change.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ray } from './world.js';

let kit = null;
const BAL = { sf_metal: new THREE.BoxGeometry(.22, .14, .22).translate(0, .07, 0).toNonIndexed(), sf_balise: new THREE.BoxGeometry(.12, .16, .12).translate(0, .22, 0).toNonIndexed() };
const AUV = { sf_metal: mergeGeometries([new THREE.BoxGeometry(2.4, .12, 1.1).translate(0, 0, .5).toNonIndexed(), ...[-1.05, 1.05].map(x => new THREE.BoxGeometry(.08, .5, .08).rotateX(.7).translate(x, -.2, .3).toNonIndexed())]) };
function charge() {
  return kit ||= import('./d_b_sf.js').then(mod => new Promise((ok, ko) => {
    const t = atob(mod.default), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i);
    new GLTFLoader().parse(a.buffer, '', gl => {
      const sc = gl.scene; sc.updateMatrixWorld(true); const out = {};
      for (const root of sc.children) { const grp = {}; root.traverse(o => { if (!o.isMesh) return; const n = (o.material.name || 'sf_peint').replace(/\.\d+$/, ''); let g = o.geometry.clone(); g.applyMatrix4(new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(o.matrixWorld)); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (g.index) g = g.toNonIndexed(); (grp[n] ||= []).push(g); });
        out[root.name] = Object.fromEntries(Object.entries(grp).map(([k, L]) => [k, mergeGeometries(L)])); }
      ok(out);
    }, ko);
  }));
}

// usure : teinte qui varie par plaque, salissure vers le pied, griffures fines ; en coordonnées monde (pas d'UV à gérer)
function use(m, k = 1, ouv = 0) { m.onBeforeCompile = sh => { sh.uniforms.uTd = TD; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSfW; varying vec3 vSfL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSfL = position; { vec4 w4 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w4 = instanceMatrix * w4;\n#endif\n vSfW = (modelMatrix * w4).xyz; }');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTd; varying vec3 vSfW; varying vec3 vSfL; float sfh(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }').replace('#include <color_fragment>', `#include <color_fragment>
    { float pl = sfh(vSfW * vec3(.33, .31, .33)), gr = sfh(vSfW * vec3(9., 60., 9.)), pied = 1. - smoothstep(0., 1.6, vSfW.y);
      diffuseColor.rgb *= (.9 + .2 * pl) * (1. - ${(.32 * k).toFixed(2)} * pied * (1. + .5 * uTd)) * (1. - ${(.06 * k).toFixed(2)} * step(.93, gr));
      ${ouv ? 'float ox = abs(vSfL.x); float cou = (1. - smoothstep(.0, .9, ox - .85)) * smoothstep(1.02, .2, vSfL.y) * (.5 + .5 * sfh(vec3(vSfL.x * 9., 0., 0.))); diffuseColor.rgb *= 1. - .35 * uTd * cou * step(vSfL.y, 1.02) * step(ox, 1.2);' : ''}
      { float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, l * vec3(1.03, 1., .94), .22 * uTd); } }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (sfh(vSfW * vec3(4., 18., 4.)) - .5) * .18, .05, 1.);'); };
  m.customProgramCacheKey = () => 'sfuse' + k + ouv; return m; }
const TD = (window.__TDU ||= { value: 0 }); // direction artistique (rendu cinéma) : coulures sous les baies, désaturation légère
const grilleTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 4, 128); g.fillRect(0, i * 16 + 6, 128, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); return t; })();
const MATS = {
  sf_peint: () => use(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, metalness: .4, envMapIntensity: .6, name: 'sf_peint' })),
  sf_metal: () => use(new THREE.MeshStandardMaterial({ color: 0x545a60, roughness: .5, metalness: .7, envMapIntensity: .7, name: 'sf_metal' }), .6), // joints et nervures gris-ardoise (plus de « grille noire »)
  sf_vitre: () => new THREE.MeshStandardMaterial({ color: 0x2e4a64, roughness: .08, metalness: .2, envMapIntensity: 2.4, emissive: 0x0c1824, name: 'sf_vitre' }), // verre bleu-acier qui reflète le ciel
  sf_noir: () => new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: .75, metalness: .2, name: 'sf_noir' }),
  sf_balise: () => new THREE.MeshStandardMaterial({ color: 0x2a1a0c, emissive: 0xff9a3a, emissiveIntensity: 1.3, roughness: .4, name: 'sf_balise' }), // ambre sobre, pas de néon qui brûle
  sf_ecran: () => new THREE.MeshStandardMaterial({ color: 0x06141a, emissive: 0x3aaec4, emissiveIntensity: .9, roughness: .25, name: 'sf_ecran' }),
  sf_grille: () => new THREE.MeshStandardMaterial({ color: 0x3a3e42, roughness: .5, metalness: .75, alphaMap: grilleTex, alphaTest: .5, side: THREE.DoubleSide, name: 'sf_grille' }),
};
const ORI = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
// décor « TORDAM » sci-fi, 100 % décoratif (sans collision), visible avec le rendu cinéma : tirage isolé propre à la liste
function decor(liste, add, mt) {
  let sd = 424242 + liste.length * 7; const hr = () => (sd = (sd * 16807) % 2147483647) / 2147483647; hr(); hr();
  const vols = liste.filter(e => e.k === 'vol' && !e.nocap && e.h > 2), parts = new Set(['caisse_d', 'fret_d', 'balise', 'auvent', 'gaine']), tubes = [];
  for (const e of vols) {
    const cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2;
    // balise sobre sur un angle du toit
    if (hr() < .7) { const c = [[e.x0 + .4, e.z0 + .4], [e.x1 - .4, e.z0 + .4], [e.x0 + .4, e.z1 - .4], [e.x1 - .4, e.z1 - .4]][hr() * 4 | 0]; add('balise', mt(c[0], e.h + .02, c[1], 0), 0xffffff); }
    // auvent technique au-dessus du sas
    if (e.main) { const f = e.main, du = e.door ?? ((f === 'n' || f === 's') ? cx : cz), x = f === 'e' ? e.x1 : f === 'w' ? e.x0 : du, z = f === 's' ? e.z1 : f === 'n' ? e.z0 : du; add('auvent', mt(x, 2.78, z, ORI[f]), 0xffffff); }
    // caisses groupées contre un mur sans sas
    if (hr() < .6) { const f = ['n', 's', 'e', 'w'].filter(q => q !== e.main)[hr() * 3 | 0], ax = f === 'n' || f === 's', a0 = ax ? e.x0 : e.z0, a1 = ax ? e.x1 : e.z1, u = a0 + 1.2 + hr() * Math.max(.1, a1 - a0 - 2.4), n = f === 's' || f === 'e' ? 1 : -1;
      for (let i = 0; i < 2 + (hr() * 3 | 0); i++) { const s = .7 + hr() * .35, du = (hr() - .5) * 2.4, off = s / 2 + .12, x = ax ? u + du : (f === 'e' ? e.x1 + off : e.x0 - off), z = ax ? (f === 's' ? e.z1 + off : e.z0 - off) : u + du; add('caisse_d', mt(x, 0, z, hr() * .6, s, s, s), 0x5d5e48); if (hr() < .3) add('caisse_d', mt(x, s, z, hr(), s * .7, s * .7, s * .7), 0x6a5a3e); } }
    // gaines aériennes vers la structure voisine la plus proche (le long d'un rayon libre)
    let best = null, bd = 1e9; for (const o of vols) { if (o === e) continue; const d = Math.hypot((o.x0 + o.x1) / 2 - cx, (o.z0 + o.z1) / 2 - cz); if (d > 6 && d < 32 && d < bd) { bd = d; best = o; } }
    if (best && hr() < .75) { const bx = (best.x0 + best.x1) / 2, bz = (best.z0 + best.z1) / 2, y0 = Math.min(e.h, best.h) - .4, A = new THREE.Vector3(Math.max(e.x0, Math.min(e.x1, bx)), y0, Math.max(e.z0, Math.min(e.z1, bz))), Bv = new THREE.Vector3(Math.max(best.x0, Math.min(best.x1, cx)), y0 + (hr() - .5) * .6, Math.max(best.z0, Math.min(best.z1, cz)));
      const d = Bv.clone().sub(A), L = d.length(); let h = null; try { h = ray(A.x + d.x / L * .3, A.y, A.z + d.z / L * .3, d.x / L, d.y / L, d.z / L, L); } catch (er) {}
      if (!h?.hit || h.t > L - 1.2) for (let j = 0; j < (hr() < .4 ? 2 : 1); j++) { const P = [], sag = .4 + hr() * .5, oy = j * .35; for (let i = 0; i <= 12; i++) { const t = i / 12; P.push(new THREE.Vector3().lerpVectors(A, Bv, t).add(new THREE.Vector3(0, oy - sag * 4 * t * (1 - t), 0))); } tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, j ? .03 : .045, 4, false).toNonIndexed()); } }
  }
  if (tubes.length) add('gaine', mergeGeometries(tubes), 0xffffff);
  return parts;
}
const hash = (a, b, c) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };

export async function poseSF(group, liste) {
  let K; try { K = await charge(); } catch (e) { console.error('[kitsf]', e); return; }
  const P = {}, add = (part, m, c) => (P[part] ||= []).push({ m, c }), mt = (x, y, z, ry, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
  for (const e of liste) {
    if (e.k === 'vol') {
      const sides = e.sides || ['n', 's', 'e', 'w'], H = e.h, MW = e.nocap ? 6 : 3, rows = Math.max(1, Math.round(H / (e.nocap ? 4 : 3.2))), hm = H / rows; /* grands murs du hangar : panneaux à l'échelle du lieu (6 × 4 m) */
      for (const f of sides) {
        const alongX = f === 'n' || f === 's', a0 = alongX ? e.x0 : e.z0, a1 = alongX ? e.x1 : e.z1, L = a1 - a0, n = Math.max(1, Math.round(L / MW)), wm = L / n, ry = ORI[f];
        let porte = -1; if (e.main === f) { const du = (e.door ?? (a0 + a1) / 2); porte = Math.max(0, Math.min(n - 1, Math.floor((du - a0) / wm))); }
        for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
          const u = alongX ? (f === 's' ? a0 + wm * (i + .5) : a1 - wm * (i + .5)) : (f === 'e' ? a1 - wm * (i + .5) : a0 + wm * (i + .5)), ii = alongX ? (f === 's' ? i : n - 1 - i) : (f === 'e' ? n - 1 - i : i);
          const x = alongX ? u : (f === 'e' ? e.x1 : e.x0), z = alongX ? (f === 's' ? e.z1 : e.z0) : u;
          const part = r === 0 && ii === porte ? 'sas' : hash(x, r, z) < (r === 0 ? e.win * .6 : e.win) ? 'baie' : 'mur';
          add(e.nocap ? part + '_g' : part, mt(x, r * hm, z, ry, wm / 3, hm / 3.2, 1), e.tint); /* grands murs intérieurs : sans ombre portée */
        }
        if (!e.nocap) add('corniche', mt(alongX ? (a0 + a1) / 2 : (f === 'e' ? e.x1 : e.x0), H - .3, alongX ? (f === 's' ? e.z1 : e.z0) : (a0 + a1) / 2, ry, L / 3, 1, 1), e.tint);
        add(e.nocap ? 'socle_g' : 'socle', mt(alongX ? (a0 + a1) / 2 : (f === 'e' ? e.x1 : e.x0), 0, alongX ? (f === 's' ? e.z1 : e.z0) : (a0 + a1) / 2, ry, L / 3, 1, 1), e.tint);
      }
      if (!e.sides) for (const [cx, cz] of [[e.x0 + .12, e.z0 + .12], [e.x1 - .12, e.z0 + .12], [e.x0 + .12, e.z1 - .12], [e.x1 - .12, e.z1 - .12]]) add('angle', mt(cx, 0, cz, 0, 1, H / 3.2, 1), e.tint);
    }
    else if (e.k === 'fret') add('fret', mt(e.x, e.y || 0, e.z, e.ry || 0), e.c);
    else if (e.k === 'caisse') add('caisse', mt(e.x, e.y || 0, e.z, e.r || 0, e.s, e.s, e.s), 0x6b6a4e);
    else if (e.k === 'barriere') add('barriere', mt(e.x, 0, e.z, e.ry || 0), 0x6a6e70);
    else if (e.k === 'borne') add('borne', mt(e.x, 0, e.z, 0), 0x5a5e60);
    else if (e.k === 'terminal') add('terminal', mt(e.x, 0, e.z, e.ry || 0), 0x4a4f54);
    else if (e.k === 'grille') add('grille', mt(e.x, e.y || 0, e.z, 0), 0xffffff);
  }
  const dec = decor(liste, add, mt);
  const col = new THREE.Color(), gros = { mur: 1, baie: 1, sas: 1, angle: 1, fret: 1, corniche: 1 };
  for (const [part, L] of Object.entries(P)) {
    const base = part.replace(/_g$|_d$/, ''), geos = part === 'gaine' ? { sf_metal: L[0].m } : part === 'balise' ? BAL : part === 'auvent' ? AUV : K[base]; if (!geos) continue; if (part === 'gaine') L.splice(1); if (part === 'gaine') L[0] = { m: new THREE.Matrix4(), c: 0xffffff };
    for (const [mn, g] of Object.entries(geos)) {
      if (base === 'grille' && mn === 'sf_grille' && !g.attributes.uv) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 3 + .5; uv[i * 2 + 1] = p.getZ(i) / 3 + .5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      const mat = (base === 'baie' || base === 'sas') && mn === 'sf_peint' ? use(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, metalness: .4, envMapIntensity: .6, name: 'sf_peint' }), 1, 1) : (MATS[mn] || MATS.sf_peint)();
      const im = new THREE.InstancedMesh(g, mat, L.length);
      L.forEach((e, i) => { im.setMatrixAt(i, e.m); im.setColorAt(i, mn === 'sf_peint' ? col.set(e.c ?? 0xffffff) : col.setRGB(1, 1, 1)); });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = !!gros[part] && mn === 'sf_peint'; /* ombres : les plaques peintes suffisent (moins de triangles) */ if (dec.has(part)) { im.visible = !!window.__CINE; (window.__cineHooks ||= []).push(on => { im.visible = on; }); } im.receiveShadow = true; im.computeBoundingSphere(); im.userData.glb = 'sf_' + part; group.add(im);
    }
  }
  window.__sf = Object.fromEntries(Object.entries(P).map(([k, L]) => [k, L.length]));
}
