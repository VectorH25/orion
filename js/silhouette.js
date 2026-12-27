// Corps construits d'après une planche de face, de profil et de dos : volume mesuré sur les trois vues,
// texture projetée depuis la vue qui regarde chaque face, posé sur le squelette des troupes.
import * as THREE from 'three';
const bin = async u => { const t = atob((await import(u)).default), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export async function chargeSilhouette(n) {
  try {
    const r = await fetch(`img/t_${n}.json`); if (!r.ok) return null; const T = await r.json();
    const tx = await new THREE.TextureLoader().loadAsync(`img/t_${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; T.tex = tx; return T;
  } catch (e) { return null; }
}

// ---------- géométrie ----------
export function corpsSilhouette(T, h, X, helm) {
  const idx = Object.fromEntries(h.os.map((q, i) => [q.n, i])), Htop = X.Head.y + (helm === 1 ? .235 : helm || .2), K = Htop; // mètres par unité de hauteur d'image
  const P = [], R = [], I = [], S = [];  // positions, positions d'image, indices, poids
  const N = 18, sup = (a, e) => [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / e), Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / e)];
  const zRef = (X.Hips.z + X.Spine1.z) / 2;
  // une suite d'anneaux : chaque anneau = centre réel, base réelle (u, w), centre d'image, base d'image, demi-axes réels et d'image
  function tube(rings, chain, capB, capT, e = 2.2) {
    const b0 = P.length / 3;
    for (const g of rings) for (let i = 0; i < N; i++) { const [c, s] = sup(i / N * Math.PI * 2, e);
      P.push(g.c.x + g.u.x * c * g.a + g.w.x * s * g.b, g.c.y + g.u.y * c * g.a + g.w.y * s * g.b, g.c.z + g.u.z * c * g.a + g.w.z * s * g.b);
      R.push(g.ic.x + g.iu.x * c * g.ia + g.iw.x * s * g.ib, g.ic.y + g.iu.y * c * g.ia + g.iw.y * s * g.ib, g.ic.z + g.iu.z * c * g.ia + g.iw.z * s * g.ib); }
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) { const a = b0 + r * N + i, b = b0 + r * N + (i + 1) % N; I.push(a, a + N, b, b, a + N, b + N); }
    const cap = (r, up) => { const g = rings[r], k = P.length / 3; P.push(g.c.x, g.c.y, g.c.z); R.push(g.ic.x, g.ic.y, g.ic.z); for (let i = 0; i < N; i++) { const a = b0 + r * N + i, b = b0 + r * N + (i + 1) % N; up ? I.push(a, b, k) : I.push(b, a, k); } };
    if (capB) cap(0, false); if (capT) cap(rings.length - 1, true);
    const n1 = P.length / 3; for (let v = b0; v < n1; v++) S.push(chain);
  }
  const seg = (a, b, bone = a) => [X[a], X[b], idx[bone]];
  const top = X.Head.clone().add(V(0, .2, 0)), tip = s => X[s + 'ToeBase'].clone().add(V(0, -.02, .09));
  const ex = V(1, 0, 0), ez = V(0, 0, 1);
  // tronc et tête
  { const rows = T.torso.concat(T.head), yLeg = X.LeftUpLeg.y - .1, hw0 = T.torso.find(r => r[0] >= T.va - .01)?.[2] || .1, rings = [];
    for (const [v, x, hw, z, hd] of rows) { const y = v * K; if (y < yLeg) continue; let a = hw; if (v > T.va && v < T.vn) a = Math.min(hw, hw0 * 1.28); if (v >= T.vn - .01 && v < T.vn + .06) a = Math.min(a, hd * 1.15);
      rings.push({ c: V(x * K, y, z * K + zRef), u: ex, w: ez, a: a * K, b: hd * K, ic: V(x, v, z), iu: ex, iw: ez, ia: a, ib: hd }); }
    const last = rings[rings.length - 1]; rings.push({ ...last, c: last.c.clone().add(V(0, .012, 0)), ic: last.ic.clone().add(V(0, .012 / K, 0)), a: last.a * .4, b: last.b * .4, ia: last.ia * .4, ib: last.ib * .4 });
    const yN = T.vn * K, ch = [seg('Hips', 'Spine'), seg('Spine', 'Spine1'), seg('Spine1', 'Spine2'), seg('Spine2', 'Neck'), [X.Neck, X.Head, idx.Neck], [X.Head, top, idx.Head], seg('LeftShoulder', 'LeftArm'), seg('RightShoulder', 'RightArm'), seg('LeftUpLeg', 'LeftLeg'), seg('RightUpLeg', 'RightLeg')];
    tube(rings, ch, true, true); }
  // jambes
  for (const sd of ['Left', 'Right']) { const L = sd === 'Left', rings = [], yTop = X[sd + 'UpLeg'].y - .02, U = X[sd + 'UpLeg'], Kn = X[sd + 'Leg'], F = X[sd + 'Foot'];
    const xAt = y => y > Kn.y ? Kn.x + (U.x - Kn.x) * (y - Kn.y) / (U.y - Kn.y) : y > F.y ? F.x + (Kn.x - F.x) * (y - F.y) / (Kn.y - F.y) : F.x;
    const zAt = y => y > Kn.y ? Kn.z + (U.z - Kn.z) * (y - Kn.y) / (U.y - Kn.y) : y > F.y ? F.z + (Kn.z - F.z) * (y - F.y) / (Kn.y - F.y) : F.z;
    for (const [v, xl, hl, xr, hr, z, hd] of T.legs) { const y = v * K; if (y > yTop) break; const x = L ? xl : xr, hw = L ? hl : hr; const zz = y < .2 ? z * K + zRef : zAt(y) + (z * K + zRef - zAt(y)) * .5;
      rings.push({ c: V(xAt(y), Math.max(y, .004), zz), u: ex, w: ez, a: hw * K, b: hd * K, ic: V(x, v, z), iu: ex, iw: ez, ia: hw, ib: hd }); }
    tube(rings, [seg('Hips', 'Spine'), seg(sd + 'UpLeg', sd + 'Leg'), seg(sd + 'Leg', sd + 'Foot'), seg(sd + 'Foot', sd + 'ToeBase'), [X[sd + 'ToeBase'], tip(sd), idx[sd + 'ToeBase']]], true, false, 2.4); }
  // bras : on suit l'axe du bras sur l'image et la chaîne épaule-coude-poignet du squelette
  for (const sd of ['Left', 'Right']) { const A = T.arms[sd[0]]; if (A.length < 6) continue;
    const pts = A.map(([v, x]) => [x, v]), mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length; let sxx = 0, sxy = 0, syy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; }
    const ang = .5 * Math.atan2(2 * sxy, sxx - syy); let ax = Math.cos(ang), ay = Math.sin(ang); if (ay > 0) { ax = -ax; ay = -ay; } // vers le bas
    const sinA = Math.abs(ay), vS = X[sd + 'Arm'].y / K, tS = (vS - my) / ay, Sx = mx + ax * tS, Sy = vS; // épaule sur l'axe
    const proj = (x, y) => (x - Sx) * ax + (y - Sy) * ay, tEnd = proj(A[A.length - 1][1], A[A.length - 1][0]);
    const Hd = X[sd + 'Hand'], Fo = X[sd + 'ForeArm'], Ar = X[sd + 'Arm'], dH = Hd.clone().sub(Fo).normalize(), poly = [Ar, Fo, Hd, Hd.clone().addScaledVector(dH, .18)], lens = [0]; for (let i = 1; i < poly.length; i++) lens.push(lens[i - 1] + poly[i].distanceTo(poly[i - 1])); const Lm = lens[lens.length - 1];
    const at = s => { s = Math.max(0, Math.min(Lm, s)); let i = 1; while (i < poly.length - 1 && lens[i] < s) i++; const k = (s - lens[i - 1]) / (lens[i] - lens[i - 1]); return [poly[i - 1].clone().lerp(poly[i], k), poly[i].clone().sub(poly[i - 1]).normalize()]; };
    const rings = [], iax = V(ax, ay, 0), iw0 = V(-ay, ax, 0); let tg = null;
    for (const [v, x, w] of A) { const t = proj(x, v); if (t < 0) continue; const k = t / tEnd, [c, d] = at(k * Lm); tg = tg ? tg.lerp(d, .35).normalize() : d.clone(); const f = ez.clone().addScaledVector(tg, -ez.dot(tg)).normalize(), u = tg.clone().cross(f).normalize();
      let r = w * sinA / 2; if (k > .97) r *= .7; const hand = k > .83, b = hand ? .5 : .92;
      rings.push({ c, u, w: f, a: r * K, b: r * K * b, ic: V(x, v, 0), iu: iw0, iw: ez, ia: r, ib: r * b }); }
    if (rings.length > 4) tube(rings, [seg('Spine2', 'Neck'), seg(sd + 'Shoulder', sd + 'Arm'), seg(sd + 'Arm', sd + 'ForeArm'), seg(sd + 'ForeArm', sd + 'Hand'), [Hd, poly[3], idx[sd + 'Hand']]], true, true); }
  // géométrie, normales réelles et normales d'image, poids par distance à la chaîne d'os
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const gi = new THREE.BufferGeometry(); gi.setAttribute('position', new THREE.Float32BufferAttribute(R, 3)); gi.setIndex(I); gi.computeVertexNormals();
  g.setAttribute('aRest', gi.attributes.position); g.setAttribute('aRN', gi.attributes.normal);
  const n = P.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = V(), c = V(), d = V();
  for (let i = 0; i < n; i++) { v.fromArray(P, i * 3); const acc = new Map(); for (const [a, b, k] of S[i]) { d.copy(b).sub(a); const t = Math.max(0, Math.min(1, c.copy(v).sub(a).dot(d) / d.lengthSq())), dist = c.copy(a).addScaledVector(d, t).distanceTo(v); acc.set(k, (acc.get(k) || 0) + 1 / (dist + .012) ** 5); }
    const tp = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = tp.reduce((s, x) => s + x[1], 0); tp.forEach(([k, w], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = w / tot; }); }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.addGroup(0, I.length, 0); g.boundingSphere = new THREE.Sphere(V(0, 1, 0), 2.4); return g;
}

// ---------- matière : trois projections mêlées selon l'orientation de chaque face ----------
export function matiereSilhouette(T) {
  const vw = k => { const q = T.views[k]; return new THREE.Vector4(q.c / T.W, 1 - q.bot / T.H, q.H / T.W, q.H / T.H); };
  const m = new THREE.MeshStandardMaterial({ map: T.tex, roughness: .86, metalness: 0, envMapIntensity: .6 });
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { vF: { value: vw('F') }, vS: { value: vw('S') }, vB: { value: vw('B') } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest; attribute vec3 aRN; varying vec3 vRest; varying vec3 vRN;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvRest = aRest; vRN = aRN;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 vF, vS, vB; varying vec3 vRest; varying vec3 vRN;').replace('#include <map_fragment>', `
      vec3 nn = normalize(vRN); vec3 wt = pow(vec3(max(nn.z, 0.), max(-nn.z, 0.), abs(nn.x)), vec3(3.)) + vec3(step(0., nn.z), step(nn.z, 0.), 0.) * .02; wt /= (wt.x + wt.y + wt.z);
      vec4 cF = texture2D(map, vec2(vF.x + vRest.x * vF.z, vF.y + vRest.y * vF.w));
      vec4 cB = texture2D(map, vec2(vB.x - vRest.x * vB.z, vB.y + vRest.y * vB.w));
      vec4 cS = texture2D(map, vec2(vS.x - vRest.z * vS.z, vS.y + vRest.y * vS.w));
      diffuseColor *= cF * wt.x + cB * wt.y + cS * wt.z;`);
  };
  return m;
}
