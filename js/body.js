// Soldats d'aujourd'hui et civils : un maillage skinné construit sur le squelette Mixamo,
// avec treillis camouflé, gilet porte-plaques, casque à rails, gants et rangers.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { rbox, canvasTex } from './world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SLOTS = ['top', 'pants', 'gear', 'dark', 'face', 'glass', 'accent', 'helmet', 'skin', 'hair'];
const SI = Object.fromEntries(SLOTS.map((s, i) => [s, i]));

// ---------- textures peintes : camouflages, tissus, normales de trame ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function blob(c, x, y, r, w) { const n = 9 + (rnd() * 6 | 0); c.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = r * (.55 + rnd() * .6); const px = x + Math.cos(a) * k * (1.3 + w), py = y + Math.sin(a) * k * .8; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); c.fill(); }
export function camo(base, layers, S = 512) {
  seed = layers.length * 131 + base.length * 7 + 11;
  return canvasTex(S, S, (c, w, h) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (const [col, n, r] of layers) { c.fillStyle = col; for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, rr = r * (.5 + rnd()), sk = rnd() * .8; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) blob(c, x + ox, y + oy, rr, sk); } }
    const d = c.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const k = 1 + (rnd() - .5) * .16 + (((i >> 2) % w) % 3 === 0 ? -.04 : 0); p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; } c.putImageData(d, 0, 0);
  }, true);
}
function plain(col, grain = .12, S = 256) { seed = col.length * 31 + 5; return canvasTex(S, S, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); const d = c.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const x = (i >> 2) % w, y = (i >> 2) / w | 0, k = 1 + (rnd() - .5) * grain + ((x + y) % 4 < 2 ? .025 : -.025); p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; } c.putImageData(d, 0, 0); }, true); }
function weave(S = 256) { // carte de normales : trame serrée du tissu
  const t = canvasTex(S, S, (c, w, h) => { const d = c.createImageData(w, h), p = d.data, H = (x, y) => Math.sin(x * 1.6) * .5 + Math.sin(y * 1.6) * .5 * ((((x >> 2) + (y >> 2)) & 1) ? 1 : -1); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1), i = (y * w + x) * 4; p[i] = 128 - dx * 40; p[i + 1] = 128 - dy * 40; p[i + 2] = 255; p[i + 3] = 255; } c.putImageData(d, 0, 0); }, true);
  t.colorSpace = THREE.NoColorSpace; return t;
}
const STD = (o) => new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, envMapIntensity: .7, ...o });

// ---------- tenues ----------
export function outfits() {
  const nrm = weave(), n = (s = .7) => ({ normalMap: nrm, normalScale: new THREE.Vector2(s, s) });
  const multicam = camo('#9c8b67', [['#6f6a46', 26, 34], ['#7d5f40', 20, 26], ['#c2b28a', 18, 22], ['#3f3b2b', 22, 9], ['#57603f', 14, 20]]);
  const urban = camo('#5e605b', [['#3d3f3b', 26, 30], ['#7f817a', 18, 24], ['#262725', 24, 10]]);
  const wood = camo('#4f5139', [['#33352a', 24, 30], ['#6b6146', 18, 22], ['#1f211b', 22, 10]]);
  const denim = plain('#3d4c68', .22), cord = plain('#ffffff', .1);
  const glass = STD({ color: 0x0c0d0e, roughness: .08, metalness: .6, envMapIntensity: 1.6 });
  const mk = (top, gear, helmet, face, accent, ex = {}) => SLOTS.map(s => ({
    top: STD({ map: top, ...n() }), pants: STD({ map: ex.pants || top, ...n() }), gear: STD({ map: cord, color: gear, roughness: .82, ...n(.9) }), dark: STD({ color: ex.dark || 0x1c1d1c, roughness: .62 }),
    face: STD({ color: face, roughness: face === 0x161616 ? .9 : .62, ...(face === 0x161616 ? n(.8) : {}) }), glass, accent: STD({ color: accent, roughness: .6, emissive: accent, emissiveIntensity: .12, side: THREE.DoubleSide }),
    helmet: STD({ map: helmet === 'top' ? top : cord, color: helmet === 'top' ? 0xffffff : helmet, roughness: .78, ...n(.6) }), skin: STD({ color: ex.skin || 0xb98468, roughness: .6 }), hair: STD({ color: 0x2a1d14, roughness: .85 })
  })[s]);
  const civ = (j, p, skin, shoes) => mk(plain(j, .14), 0x555555, 0x555555, skin, 0x333333, { pants: p, skin, dark: shoes });
  return {
    ally: mk(multicam, 0x7d6c50, 'top', 0xb98468, 0x2fa3b0),
    foe: mk(urban, 0x232425, 0x242526, 0x161616, 0xc0201a),
    foe2: mk(wood, 0x2e3127, 0x2c2f26, 0x161616, 0xb4231a),
    civ: [civ('#7b2f2a', denim, 0xc99a7c, 0xd8d4cc), civ('#2f4f6b', plain('#3a3530', .14), 0x8d5a3e, 0x2a2a2a), civ('#c7b07a', denim, 0xe0b496, 0x6b4b33), civ('#4a5a3a', plain('#25272a', .12), 0xa87358, 0xe8e6e0)]
  };
}

// ---------- géométrie dans le repère du personnage : x à sa gauche, y vers le haut, z devant, en mètres ----------
function tube(a, b, r1, r2, seg = 11) { const v = b.clone().sub(a), L = v.length(), g = new THREE.CapsuleGeometry(1, 1, 3, seg), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, Math.min(1, y + .5)), r = r1 + (r2 - r1) * t, cap = y > .5 ? y - .5 : y < -.5 ? y + .5 : 0; p.setXYZ(i, p.getX(i) * r, (t - .5) * L + cap * r, p.getZ(i) * r); } g.computeVertexNormals(); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().addScaledVector(v, .5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), v.normalize()), V(1, 1, 1))); return g; }
function loft(rings, n = 22, e = 2.5, caps = [true, true]) { // anneaux [y, demi-largeur, demi-profondeur, décalage z]
  const pos = [], idx = [], ring = ([y, hw, hd, zo = 0]) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(hw * Math.sign(c) * Math.abs(c) ** (2 / e), y, zo + hd * Math.sign(s) * Math.abs(s) ** (2 / e)); } };
  rings.forEach(ring); for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const cap = (r, up) => { const [y, , , zo = 0] = rings[r], k = pos.length / 3; pos.push(0, y, zo); for (let i = 0; i < n; i++) up ? idx.push(r * n + i, k, r * n + (i + 1) % n) : idx.push(r * n + (i + 1) % n, k, r * n + i); };
  if (caps[0]) cap(0, false); if (caps[1]) cap(rings.length - 1, true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(1, 1, 1)));
const ell = (rx, ry, rz, ws = 16, hs = 10, t0 = 0, tl = Math.PI) => { const g = new THREE.SphereGeometry(1, ws, hs, 0, Math.PI * 2, t0, tl); g.scale(rx, ry, rz); return g; };

export function buildBodies(root, PROF) {
  const van = root.getObjectByName('vanguard_Mesh'), sk = van.skeleton, bp = {};
  sk.bones.forEach((b, i) => bp[b.name.replace(/^mixamorig:?/, '')] = V().setFromMatrixPosition(sk.boneInverses[i].clone().invert()));
  const up = bp.Head.clone().sub(bp.Hips), u = up.length() / .51; up.normalize(); const L = bp.LeftArm.clone().sub(bp.RightArm); L.addScaledVector(up, -L.dot(up)).normalize(); const F = V().crossVectors(L, up);
  const M = new THREE.Matrix4().makeBasis(L.clone().multiplyScalar(u), up.clone().multiplyScalar(u), F.clone().multiplyScalar(u)).setPosition(bp.Hips.clone().addScaledVector(up, -1.06 * u)), Mi = M.clone().invert();
  const J = {}; for (const k in bp) J[k] = bp[k].clone().applyMatrix4(Mi);
  const bi = n => sk.bones.findIndex(b => b.name.replace(/^mixamorig:?/, '') === n);
  J.HeadTop = J.Head.clone().add(V(0, .2, 0)); J.LeftToeTip = J.LeftToeBase.clone().add(V(0, 0, .08)); J.RightToeTip = J.RightToeBase.clone().add(V(0, 0, .08));
  const seg = (a, b, bone = a) => [J[a], J[b], bi(bone)];
  const side = s => s ? 'Left' : 'Right';
  const CH = {
    torso: [seg('Hips', 'Spine'), seg('Spine', 'Spine1'), seg('Spine1', 'Spine2'), seg('Spine2', 'Neck'), seg('Neck', 'Head'), seg('LeftShoulder', 'LeftArm'), seg('RightShoulder', 'RightArm'), seg('LeftUpLeg', 'LeftLeg'), seg('RightUpLeg', 'RightLeg')],
    neck: [seg('Spine2', 'Neck'), seg('Neck', 'Head'), seg('Head', 'HeadTop')],
    arm: s => [seg('Spine2', 'Neck'), seg(side(s) + 'Shoulder', side(s) + 'Arm'), seg(side(s) + 'Arm', side(s) + 'ForeArm'), seg(side(s) + 'ForeArm', side(s) + 'Hand'), seg(side(s) + 'Hand', side(s) + 'HandMiddle1')],
    leg: s => [seg('Hips', 'Spine'), seg(side(s) + 'UpLeg', side(s) + 'Leg'), seg(side(s) + 'Leg', side(s) + 'Foot'), seg(side(s) + 'Foot', side(s) + 'ToeBase'), seg(side(s) + 'ToeBase', side(s) + 'ToeTip')],
  };
  const _c = V(), _d = V();
  function skin(g, spec) { // poids : un os fixe, ou une chaîne d'os mélangée par distance
    const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = V();
    for (let i = 0; i < n; i++) {
      if (typeof spec === 'string') { si[i * 4] = bi(spec); sw[i * 4] = 1; continue; }
      v.fromBufferAttribute(p, i); const ws = spec.map(([a, b, k]) => { _d.copy(b).sub(a); const t = Math.max(0, Math.min(1, _c.copy(v).sub(a).dot(_d) / _d.lengthSq())); const d = _c.copy(a).addScaledVector(_d, t).distanceTo(v); return [k, 1 / (d + .012) ** 5]; });
      const acc = new Map(); for (const [k, w] of ws) acc.set(k, (acc.get(k) || 0) + w); const top = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = top.reduce((s, x) => s + x[1], 0);
      top.forEach(([k, w], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = w / tot; });
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  }
  function uvBox(g, s = 3.6) { const p = g.attributes.position, nn = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)), az = Math.abs(nn.getZ(i)); let a, b; if (ax >= ay && ax >= az) { a = z; b = y; } else if (az >= ay) { a = x; b = y; } else { a = x; b = z; } uv[i * 2] = a * s + (ax > az ? .37 : 0); uv[i * 2 + 1] = b * s; } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); }

  function body(civ) {
    const parts = [], add = (g, slot, spec) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); uvBox(g); skin(g, spec); parts.push([SI[slot], g]); };
    const hY = J.Head.y, hc = V(0, hY + .1, .018), arm = civ ? .9 : 1, bulk = civ ? .93 : 1;
    // bassin et pantalon
    add(loft([[.84, .12 * bulk, .095], [.9, .155 * bulk, .11], [.97, .168 * bulk, .115], [1.04, .165 * bulk, .112]]), 'pants', CH.torso);
    // buste
    add(loft([[1.0, .163 * bulk, .112], [1.1, .156 * bulk, .108], [1.2, .162 * bulk, .113, .004], [1.3, .18 * bulk, .118, .01], [1.4, .19 * bulk, .114, .005], [1.47, .175 * bulk, .102, -.008], [1.52, .1, .078, -.006], [1.6, .058, .058, .005]], 22, 2.5, [false, true]), 'top', CH.torso);
    for (const s of [1, 0]) {
      const S = side(s), sg = s ? 1 : -1, A = J[S + 'Arm'], E = J[S + 'ForeArm'], W = J[S + 'Hand'], dir = W.clone().sub(E).normalize();
      add(at(ell(.066 * arm, .062 * arm, .066 * arm), A.x - sg * .012, A.y - .004, A.z), 'top', CH.arm(s));
      add(tube(A, E, .057 * arm, .047 * arm), 'top', CH.arm(s));
      add(tube(E, W.clone().addScaledVector(dir, -.015), .047 * arm, .037 * arm), civ ? 'top' : 'top', CH.arm(s));
      if (!civ) add(tube(E.clone().addScaledVector(dir, .07), E.clone().addScaledVector(dir, .1), .05, .046), 'top', CH.arm(s)); // manche retroussée
      const hand = civ ? 'skin' : 'dark'; add(at(rbox(.1, .034, .082, .014), W.x + sg * .058, W.y - .004, W.z + .004), hand, S + 'Hand'); add(at(tube(V(0, 0, 0), V(sg * .045, -.01, .035), .016, .014, 8), W.x + sg * .012, W.y - .006, W.z + .035), hand, S + 'Hand');
      if (!civ) { const band = A.clone().lerp(E, .32); add(at(new THREE.CylinderGeometry(.0595, .0595, .032, 16, 1, true).rotateZ(Math.PI / 2), band.x, band.y, band.z), 'accent', CH.arm(s)); }
      // jambes
      const H = J[S + 'UpLeg'], K = J[S + 'Leg'], A2 = J[S + 'Foot'], T = J[S + 'ToeBase'];
      add(tube(H.clone().add(V(sg * .01, .04, 0)), K, .09 * bulk, .064), 'pants', CH.leg(s));
      add(tube(K, A2.clone().add(V(0, .05, 0)), .063, .05), 'pants', CH.leg(s));
      if (!civ) { add(at(rbox(.045, .15, .12, .015), H.x + sg * .105, (H.y + K.y) / 2 - .02, H.z + .005), 'pants', CH.leg(s)); add(at(rbox(.11, .12, .045, .02), K.x, K.y - .01, K.z + .06), 'dark', S + 'Leg'); }
      // chaussures
      const heel = A2.z - .07, toe = T.z + .08; add(tube(A2.clone().add(V(0, -.06, -.01)), A2.clone().add(V(0, civ ? .04 : .1, -.005)), .06, .06), 'dark', CH.leg(s));
      add(at(rbox(civ ? .1 : .108, civ ? .08 : .1, toe - heel, .035), A2.x, civ ? .04 : .05, (heel + toe) / 2), 'dark', CH.leg(s));
    }
    // tête
    add(at(ell(.083, .108, .098), hc.x, hc.y, hc.z), 'face', 'Head'); for (const sg of [1, -1]) add(at(ell(.018, .03, .014), sg * .083, hc.y + .005, hc.z - .01), 'face', 'Head');
    if (civ) { add(at(rbox(.026, .045, .03, .01), 0, hc.y - .005, hc.z + .098), 'face', 'Head'); add(at(ell(.09, .085, .104, 20, 10, 0, Math.PI * .55), hc.x, hc.y + .025, hc.z - .008), 'hair', 'Head'); add(at(rbox(.09, .03, .02, .008), 0, hc.y + .035, hc.z + .085), 'hair', 'Head'); return parts; }
    // cache-cou remonté sur le nez, lunettes balistiques
    add(loft([[hY - .02, .072, .075, .01], [hY + .03, .086, .094, .02], [hY + .075, .087, .1, .022], [hY + .095, .083, .098, .02]], 20, 2.2, [false, false]), 'helmet', CH.neck);
    add(at(rbox(.155, .036, .03, .012), 0, hc.y + .03, hc.z + .096), 'glass', 'Head'); for (const sg of [1, -1]) add(at(rbox(.008, .012, .1), sg * .084, hc.y + .03, hc.z + .04), 'dark', 'Head');
    // casque coupe haute, rails, support de jumelles, contrepoids, casque audio
    add(at(ell(.126, .114, .136, 24, 12, 0, Math.PI * .5), 0, hc.y + .03, hc.z - .006), 'helmet', 'Head');
    add(at(new THREE.CylinderGeometry(.126, .126, .02, 24, 1, true).scale(1, 1, 1.08), 0, hc.y + .025, hc.z - .006), 'helmet', 'Head');
    for (const sg of [1, -1]) { add(at(rbox(.018, .028, .14, .006), sg * .126, hc.y + .045, hc.z - .006), 'dark', 'Head'); add(at(new THREE.CylinderGeometry(.043, .043, .04, 16).rotateZ(Math.PI / 2), sg * .095, hc.y - .005, hc.z - .005), 'dark', 'Head'); }
    add(at(rbox(.05, .045, .03, .008), 0, hc.y + .075, hc.z + .135), 'dark', 'Head'); add(at(rbox(.09, .055, .035, .012), 0, hc.y + .05, hc.z - .145), 'gear', 'Head');
    // gilet porte-plaques, ceinturon, poches
    const fz = .132, bz = -.112; add(at(rbox(.3, .32, .05, .02), 0, 1.29, fz + .02), 'gear', 'Spine2'); add(at(rbox(.3, .32, .05, .02), 0, 1.29, bz - .02), 'gear', 'Spine2');
    add(loft([[1.11, .178, .128], [1.2, .184, .132, .004]], 22, 2.4, [false, false]), 'gear', CH.torso);
    for (const sg of [1, -1]) add(at(rbox(.065, .026, .27, .01), sg * .105, 1.488, .01), 'gear', 'Spine2');
    for (const x of [-.085, 0, .085]) { add(at(rbox(.072, .115, .05, .012), x, 1.185, fz + .07), 'gear', 'Spine1'); add(at(rbox(.074, .018, .052, .006), x, 1.245, fz + .07), 'gear', 'Spine1'); }
    add(at(rbox(.17, .075, .03, .01), 0, 1.39, fz + .055), 'gear', 'Spine2'); add(at(rbox(.06, .13, .055, .012), .205, 1.22, -.005), 'gear', 'Spine1');
    add(at(new THREE.CylinderGeometry(.005, .007, .36, 6), .12, 1.62, -.17), 'dark', 'Spine2');
    add(at(rbox(.24, .28, .085, .03), 0, 1.3, bz - .085), 'gear', 'Spine2'); add(at(rbox(.2, .1, .03, .012), 0, 1.24, bz - .14), 'gear', 'Spine2');
    add(loft([[.975, .176, .123], [1.03, .174, .121]], 22, 2.4, [false, false]), 'dark', CH.torso);
    add(at(rbox(.05, .17, .095, .015), -.2, .82, .015), 'dark', 'RightUpLeg'); add(at(rbox(.09, .1, .07, .02), .17, .95, -.07), 'gear', 'Hips');
    return parts;
  }
  const make = (civ, name) => {
    const parts = body(civ); parts.sort((a, b) => a[0] - b[0]); const groups = [], geos = [];
    let start = 0; for (const s of [...new Set(parts.map(p => p[0]))]) { const gs = parts.filter(p => p[0] === s).map(p => p[1]), m = mergeVertices(mergeGeometries(gs), 1e-4); geos.push(m); groups.push([start, m.attributes.position.count, s]); start += m.attributes.position.count; }
    const g = mergeGeometries(geos); g.clearGroups(); for (const [a, c, s] of groups) g.addGroup(a, c, s);
    g.applyMatrix4(M); g.applyMatrix4(van.bindMatrixInverse); g.computeBoundingSphere();
    const mesh = new THREE.SkinnedMesh(g, SLOTS.map(() => new THREE.MeshBasicMaterial())); mesh.name = name; van.parent.add(mesh); mesh.bind(sk, van.bindMatrix); return mesh;
  };
  make(true, 'body_civ');
  if (PROF) for (const team of Object.keys(PROF)) photo(team);

  // ---------- soldats d'après les images de référence : silhouette mesurée, image projetée de face ----------
  function photo(team) {
    const P = PROF[team], W = P.W, Hh = P.H, s = P.s, pr = P.prof;
    const yc = J.LeftUpLeg.y - .07, K = [[0, 0], [.5, J.LeftLeg.y], [.78, yc], [1.46, J.LeftArm.y], [1.8, J.Head.y + .23]];
    const lin = (k, x, a, b) => { for (let i = 0; i < k.length - 1; i++) { const p = k[i], q = k[i + 1]; if (x <= q[a] || i === k.length - 2) return p[b] + (q[b] - p[b]) * (x - p[a]) / (q[a] - p[a]); } };
    const inv = y => lin(K, y, 1, 0), smp = (arr, h) => { if (!arr.length) return [-.1, .1]; if (h <= arr[0][0]) return [arr[0][1], arr[0][2]]; for (let i = 0; i < arr.length - 1; i++) if (h <= arr[i + 1][0]) { const t = (h - arr[i][0]) / (arr[i + 1][0] - arr[i][0]); return [arr[i][1] + (arr[i + 1][1] - arr[i][1]) * t, arr[i][2] + (arr[i + 1][2] - arr[i][2]) * t]; } const l = arr[arr.length - 1]; return [l[1], l[2]]; };
    const front = (x, h) => [P.cx + x / (s * W), 1 - (P.sole - h / (s * Hh))];
    const parts = [], N = 20;
    const ring = (pos, c, hw, hd, n = N, e = 2.3) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, co = Math.cos(a), si = Math.sin(a); pos.push(c[0] + hw * Math.sign(co) * Math.abs(co) ** (2 / e), c[1], c[2] + hd * Math.sign(si) * Math.abs(si) ** (2 / e)); } };
    const mesh = (pos, nr, capB, capT, n = N) => { const idx = []; for (let r = 0; r < nr - 1; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); } const cap = (r, up) => { let cx = 0, cy = 0, cz = 0; for (let i = 0; i < n; i++) { cx += pos[(r * n + i) * 3]; cy += pos[(r * n + i) * 3 + 1]; cz += pos[(r * n + i) * 3 + 2]; } const k = pos.length / 3; pos.push(cx / n, cy / n, cz / n); for (let i = 0; i < n; i++) up ? idx.push(r * n + i, k, r * n + (i + 1) % n) : idx.push(r * n + (i + 1) % n, k, r * n + i); }; if (capB) cap(0, false); if (capT) cap(nr - 1, true); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    const fin = (g, spec, uvf) => { const p = g.attributes.position, nn = g.attributes.normal, uv = new Float32Array(p.count * 2), v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [a, b] = uvf(v, nn.getZ(i)); uv[i * 2] = a; uv[i * 2 + 1] = b; } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g = g.toNonIndexed(); skin(g, spec); parts.push(g); };
    // tronc : du bassin au cou
    { const pos = [], n0 = 26, y0 = yc - .02, y1 = J.Neck.y + .03; for (let r = 0; r < n0; r++) { const y = y0 + (y1 - y0) * r / (n0 - 1), h = inv(y); let [l, rr] = smp(pr.torso, h), hw = (rr - l) / 2, xo = (l + rr) / 2; const cap = h > 1.48 ? .17 : h > 1.42 ? .21 : .236; if (hw > cap) { hw = cap; xo = 0; } const vest = h > .98 && h < 1.44; const hd = vest ? Math.max(.145, hw * .64) : h > 1.44 ? Math.max(.07, hw * .72) : hw * .62; ring(pos, [xo, y, vest ? .016 : 0], hw, hd); } fin(mesh(pos, n0, true, true), CH.torso, (v) => front(v.x, inv(v.y))); }
    // jambes
    for (const sd of [1, 0]) { const arr = sd ? pr.legL : pr.legR, pos = [], n0 = 30, y1 = yc + .06; let last = null; for (let r = 0; r < n0; r++) { const y = .004 + (y1 - .004) * (r / (n0 - 1)) ** 1.55, h = inv(y); let [l, rr] = smp(arr, Math.min(Math.max(h, .17), .72)); let hw = Math.min(.11, (rr - l) / 2), xo = (l + rr) / 2; if (Math.abs(xo) < .04) xo = (sd ? 1 : -1) * .1;
      // pied : talon arrondi, cou-de-pied en pente, orteils effilés vers l'avant
      const t = Math.max(0, Math.min(1, (.18 - y) / .17)), s3 = t * t * (3 - 2 * t), fr = hw * .95 + (.165 - hw * .95) * t ** .55, bk = hw * .95 + (.062 - hw * .95) * s3, w = hw + (Math.min(hw * .9, .052) - hw) * s3; ring(pos, [xo, y, (fr - bk) / 2], w, (fr + bk) / 2, N, 2.2 + .4 * s3); } fin(mesh(pos, n0, true, false), CH.leg(sd), (v) => front(v.x, inv(v.y))); }
    // bras : le long de l'axe de repos, texture prise le long du bras incliné de l'image
    for (const sd of [1, 0]) {
      const S = sd ? 'Left' : 'Right', A = J[S + 'Arm'], Hn = J[S + 'Hand'], dir = Hn.clone().sub(A).normalize(), E = Hn.clone().addScaledVector(dir, .065), Lb = E.distanceTo(A), ar = P.arms[sd ? 'L' : 'R'];
      const shp = [ar.sh[0] * W, ar.sh[1] * Hh], hp = [ar.hand[0] * W, ar.hand[1] * Hh], dv = [hp[0] - shp[0], hp[1] - shp[1]], dl = Math.hypot(...dv), dn = [dv[0] / dl, dv[1] / dl], up = sd ? [dn[1], -dn[0]] : [-dn[1], dn[0]];
      const pos = [], n0 = 22, t0 = -.02, t1 = 1.12; for (let r = 0; r < n0; r++) { const t = t0 + (t1 - t0) * r / (n0 - 1), c = A.clone().addScaledVector(dir, t * Lb); const q = ar.prof, k = Math.max(0, Math.min(q.length - 1, Math.round((t - .08) / .04))); let rad = (q[k][1] + q[k][2]) / 2; rad = Math.min(rad, .072 - .028 * Math.min(1, t)); if (t > .93) rad = Math.min(rad, .05) * (t > 1.06 ? .7 : 1); const hand = t > .9; const p0 = pos.length; ring(pos, [0, 0, 0], hand ? rad * .55 : rad, hand ? rad * 1.05 : rad * .95, N, 2.2); for (let i = p0; i < pos.length; i += 3) { const yy = pos[i], zz = pos[i + 2]; pos[i] = c.x; pos[i + 1] = c.y + zz * 0 + pos[i] * 0 + yy; pos[i + 2] = c.z + zz; } for (let i = p0; i < pos.length; i += 3) { /* anneau dans le plan y-z */ } }
      // les anneaux ont été posés dans le plan x-z : on les fait tourner dans le plan y-z autour de l'axe du bras
      for (let r = 0; r < n0; r++) { const t = t0 + (t1 - t0) * r / (n0 - 1), c = A.clone().addScaledVector(dir, t * Lb); for (let i = 0; i < N; i++) { const o = (r * N + i) * 3, a = i / N * Math.PI * 2, co = Math.cos(a), si = Math.sin(a); const k = Math.max(0, Math.min(ar.prof.length - 1, Math.round((t - .08) / .04))); let rad = (ar.prof[k][1] + ar.prof[k][2]) / 2; rad = Math.min(rad, .072 - .028 * Math.min(1, t)); if (t > .93) rad = Math.min(rad, .05) * (t > 1.06 ? .7 : 1); const hand = t > .9; pos[o] = c.x; pos[o + 1] = c.y + co * (hand ? rad * .55 : rad); pos[o + 2] = c.z + si * (hand ? rad * 1.05 : rad * .95); } }
      fin(mesh(pos, n0, true, true), CH.arm(sd), (v) => { const t = (v.x - A.x) / (E.x - A.x), off = (v.y - (A.y + (E.y - A.y) * t)) / s; const px = shp[0] + dv[0] * t + up[0] * off, py = shp[1] + dv[1] * t + up[1] * off; return [px / W, 1 - py / Hh]; });
    }
    // tête et casque
    { const pos = [], n0 = 16, y0 = J.Neck.y + .01, y1 = J.Head.y + .235; for (let r = 0; r < n0; r++) { const y = y0 + (y1 - y0) * r / (n0 - 1), h = inv(y), [l, rr] = smp(pr.head, h); let hw = Math.min(.13, Math.max(.05, (rr - l) / 2)); if (r === n0 - 1) hw *= .45; ring(pos, [0, y, .015], hw, hw * 1.12); } const hz = .015; fin(mesh(pos, n0, false, true), CH.neck, (v, nz) => { const h = inv(v.y); if (v.z < hz - .035) return front(Math.sign(v.x || 1) * .06 + v.x * .2, Math.min(1.75, Math.max(h, 1.64))); return front(v.x, Math.min(h, 1.77)); }); } const g = mergeVertices(mergeGeometries(parts), 1e-4); g.applyMatrix4(M); g.applyMatrix4(van.bindMatrixInverse); g.computeBoundingSphere();
    const m = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()); m.name = 'body_' + team; van.parent.add(m); m.bind(sk, van.bindMatrix);
  }
}
