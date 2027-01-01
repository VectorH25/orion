// ORION : kit modulaire Blender « FPS sci-fi » (blender/sf_kit.py) posé en instances sur les emprises existantes.
// Murs : modules de 3 × 3,2 m (panneau blindé, baie profonde, sas) mis à l'échelle de chaque façade, piliers d'angle chanfreinés,
// corniche et socle. Props : caisse de fret, caisse, barrière, borne-balise, terminal, caillebotis.
// Rien ne touche aux collisions : les boîtes du plan restent telles quelles, seul le visuel change.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let kit = null;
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
function use(m, k = 1) { m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSfW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec4 w4 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n w4 = instanceMatrix * w4;\n#endif\n vSfW = (modelMatrix * w4).xyz; }');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSfW; float sfh(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }').replace('#include <color_fragment>', `#include <color_fragment>
    { float pl = sfh(vSfW * vec3(.33, .31, .33)), gr = sfh(vSfW * vec3(9., 60., 9.)), pied = 1. - smoothstep(0., 1.6, vSfW.y);
      diffuseColor.rgb *= (.9 + .2 * pl) * (1. - ${(.32 * k).toFixed(2)} * pied) * (1. - ${(.06 * k).toFixed(2)} * step(.93, gr)); }`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (sfh(vSfW * vec3(4., 18., 4.)) - .5) * .18, .05, 1.);'); };
  m.customProgramCacheKey = () => 'sfuse' + k; return m; }
const grilleTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { g.fillRect(i * 16, 0, 4, 128); g.fillRect(0, i * 16 + 6, 128, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 12); return t; })();
const MATS = {
  sf_peint: () => use(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .55, metalness: .4, envMapIntensity: .6, name: 'sf_peint' })),
  sf_metal: () => use(new THREE.MeshStandardMaterial({ color: 0x2c3034, roughness: .42, metalness: .8, envMapIntensity: .7, name: 'sf_metal' }), .6),
  sf_vitre: () => new THREE.MeshStandardMaterial({ color: 0x2e4a64, roughness: .08, metalness: .2, envMapIntensity: 2.4, emissive: 0x0c1824, name: 'sf_vitre' }), // verre bleu-acier qui reflète le ciel
  sf_noir: () => new THREE.MeshStandardMaterial({ color: 0x0c0d0e, roughness: .75, metalness: .2, name: 'sf_noir' }),
  sf_balise: () => new THREE.MeshStandardMaterial({ color: 0x2a1a0c, emissive: 0xff9a3a, emissiveIntensity: 1.3, roughness: .4, name: 'sf_balise' }), // ambre sobre, pas de néon qui brûle
  sf_ecran: () => new THREE.MeshStandardMaterial({ color: 0x06141a, emissive: 0x3aaec4, emissiveIntensity: .9, roughness: .25, name: 'sf_ecran' }),
  sf_grille: () => new THREE.MeshStandardMaterial({ color: 0x3a3e42, roughness: .5, metalness: .75, alphaMap: grilleTex, alphaTest: .5, side: THREE.DoubleSide, name: 'sf_grille' }),
};
const ORI = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 };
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
  const col = new THREE.Color(), gros = { mur: 1, baie: 1, sas: 1, angle: 1, fret: 1, corniche: 1 };
  for (const [part, L] of Object.entries(P)) {
    const base = part.replace(/_g$/, ''), geos = K[base]; if (!geos) continue;
    for (const [mn, g] of Object.entries(geos)) {
      if (base === 'grille' && mn === 'sf_grille' && !g.attributes.uv) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 3 + .5; uv[i * 2 + 1] = p.getZ(i) / 3 + .5; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
      const im = new THREE.InstancedMesh(g, (MATS[mn] || MATS.sf_peint)(), L.length);
      L.forEach((e, i) => { im.setMatrixAt(i, e.m); im.setColorAt(i, mn === 'sf_peint' ? col.set(e.c ?? 0xffffff) : col.setRGB(1, 1, 1)); });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.castShadow = !!gros[part] && (mn === 'sf_peint' || mn === 'sf_metal'); im.receiveShadow = true; im.computeBoundingSphere(); im.userData.glb = 'sf_' + part; group.add(im);
    }
  }
  window.__sf = Object.fromEntries(Object.entries(P).map(([k, L]) => [k, L.length]));
}
