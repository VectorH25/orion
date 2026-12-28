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

// ---------- maillage détaillé (généré par IA depuis la planche) : os recalés sur la planche, peau par proximité ----------
export async function chargeMaillage(n) {
  await chargeMPFB(); try { const b = await bin(`./d_m_${n}.js`), L = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L)).trim()); let o = 4 + L;
    const P = new Float32Array(b.slice(o, o + h.nv * 12)); o += h.nv * 12; const N = new Int8Array(b.slice(o, o + h.nv * 3)); o += h.nv * 3; o += (4 - (h.nv * 3) % 4) % 4; let UV = null, tex = null; if (h.uv) { UV = new Float32Array(b.slice(o, o + h.nv * 8)); o += h.nv * 8; tex = await new THREE.TextureLoader().loadAsync(`img/m_${n}.jpg`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; } const I = h.i32 ? new Uint32Array(b.slice(o, o + h.ni * 4)) : new Uint16Array(b.slice(o, o + h.ni * 2)); return { P, N, I, UV, tex, nv: h.nv, arms: h.arms, legs: h.legs }; } catch (e) { return null; }
}
export function osRecales(T, h, X, helm) {
  const K = X.Head.y + (helm === 1 ? .235 : helm || .2), A = {}; for (const q of h.os) A[q.n] = V(...q.x);
  const zRef = (X.Hips.z + X.Spine1.z) / 2, legAt = (v, L) => { let best = T.legs[0]; for (const r of T.legs) if (Math.abs(r[0] - v) < Math.abs(best[0] - v)) best = r; return L ? best[1] : best[3]; };
  const set = {};
  for (const sd of ['Left', 'Right']) { const L = sd === 'Left';
    for (const j of ['UpLeg', 'Leg', 'Foot']) { const p = A[sd + j].clone(); p.x = legAt(Math.min(p.y / K, .5), L) * K; if (j !== 'UpLeg') p.z = zRef + (j === 'Foot' ? -.02 : .01); set[sd + j] = p; }
    const Ar = T.arms[sd[0]]; if (Ar && Ar.length > 5) { const pts = Ar.map(([v, x]) => [x, v]), mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length; let sxx = 0, sxy = 0, syy = 0; for (const [x, y] of pts) { sxx += (x - mx) ** 2; sxy += (x - mx) * (y - my); syy += (y - my) ** 2; }
      const ang = .5 * Math.atan2(2 * sxy, sxx - syy); let ax = Math.cos(ang), ay = Math.sin(ang); if (ay > 0) { ax = -ax; ay = -ay; }
      const S0 = A[sd + 'Arm'], vS = S0.y / K, tS = (vS - my) / ay, S = V((mx + ax * tS) * K, S0.y, zRef), e = Ar[Ar.length - 1], tE = ((e[1] - mx) * ax + (e[0] - my) * ay) - tS, E = S.clone().add(V(ax * tE * K, ay * tE * K, 0));
      set[sd + 'Arm'] = S; set[sd + 'ForeArm'] = S.clone().lerp(E, .44); set[sd + 'Hand'] = S.clone().lerp(E, .8); } }
  const D = {}, os = h.os.map(q => { const d = set[q.n] ? set[q.n].clone().sub(A[q.n]) : (q.p >= 0 ? D[h.os[q.p].n] : V()); D[q.n] = d; return { ...q, x: A[q.n].clone().add(d).toArray() }; });
  const h2 = { ...h, os }, X2 = Object.fromEntries(os.map(q => [q.n, V(...q.x)])); return { h: h2, X: X2 };
}
// ---------- peau MPFB : le corps MakeHuman (poids Mixamo peints) est recalé sur le squelette du personnage, puis ses poids sont reportés sur le maillage ----------
let MPF = null; export async function chargeMPFB() { if (MPF) return MPF; try { const D = (await import('./d_mpfb.js')).default, b = Uint8Array.from(atob(D.d), c => c.charCodeAt(0)).buffer, n = D.nv; MPF = { ...D, P: new Float32Array(b, 0, n * 3), I: new Uint8Array(b, n * 12, n * 4), W: new Uint8Array(b, n * 16, n * 4) }; } catch (e) { MPF = false; } return MPF; }
function peauMPFB(pos, I, h, X, n) {
  const M = MPF; if (!M || self.SANS_MPFB || !X.Hips || !X.Neck) return null; const nb = M.os.length, idx = Object.fromEntries(h.os.map((q, i) => [q.n, i])), Q = [], H = [], U = [], PH = [], SA = [], byN = {};
  M.os.forEach((b, i) => byN[b.n] = i); const mh = k => V(...M.os[byN[k]].h), g = X.Hips.distanceTo(X.Neck) / mh('Hips').distanceTo(mh('Neck'));
  M.os.forEach((b, i) => { const u = V(...b.u); let q = new THREE.Quaternion(), sa = g; if (b.c && X[b.c] && X[b.n]) { const d = X[b.c].clone().sub(X[b.n]); q.setFromUnitVectors(u, d.clone().normalize()); sa = d.length() / b.L; } else if (b.p) q = Q[byN[b.p]].clone();
    Q[i] = q; H[i] = V(...b.h); U[i] = u; SA[i] = sa; PH[i] = X[b.n] ? X[b.n].clone() : (b.p ? PH[byN[b.p]].clone().add(H[i].clone().sub(H[byN[b.p]]).multiplyScalar(g).applyQuaternion(Q[byN[b.p]])) : V()); });
  // os du personnage pour chaque os MPFB (on remonte au parent s'il manque)
  const map = M.os.map(b => { let k = b; while (k && idx[k.n] === undefined) k = k.p ? M.os[byN[k.p]] : null; return k ? idx[k.n] : idx.Hips; });
  const m = M.nv, Y = new Float32Array(m * 3), r = V(), al = V(), t = V(), acc = V();
  for (let i = 0; i < m; i++) { acc.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = M.W[i * 4 + k] / 255; if (!w) continue; const j = M.I[i * 4 + k]; r.set(M.P[i * 3], M.P[i * 3 + 1], M.P[i * 3 + 2]).sub(H[j]); al.copy(U[j]).multiplyScalar(r.dot(U[j])); t.copy(r).sub(al).multiplyScalar(g).addScaledVector(al, SA[j]).applyQuaternion(Q[j]).add(PH[j]); acc.addScaledVector(t, w); } Y[i * 3] = acc.x; Y[i * 3 + 1] = acc.y; Y[i * 3 + 2] = acc.z; }
  // grille de recherche des voisins
  const C = .05, key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512), grid = new Map();
  for (let i = 0; i < m; i++) { const k = key(Math.floor(Y[i * 3] / C), Math.floor(Y[i * 3 + 1] / C), Math.floor(Y[i * 3 + 2] / C)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(i); }
  const nbo = h.os.length, SW = new Float32Array(n * nbo), D0 = new Float32Array(n), best = [], K = 6;
  for (let v = 0; v < n; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2], cx = Math.floor(x / C), cy = Math.floor(y / C), cz = Math.floor(z / C); best.length = 0;
    for (let R = 1; R <= 8 && best.length < K; R++) { best.length = 0; for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (let c = -R; c <= R; c++) { const L = grid.get(key(cx + a, cy + b, cz + c)); if (L) for (const i of L) best.push([(Y[i * 3] - x) ** 2 + (Y[i * 3 + 1] - y) ** 2 + (Y[i * 3 + 2] - z) ** 2, i]); } }
    best.sort((p, q) => p[0] - q[0]); D0[v] = Math.sqrt(best[0]?.[0] ?? 1); let tot = 0;
    for (let s = 0; s < Math.min(K, best.length); s++) { const [d2, i] = best[s], w = 1 / (Math.sqrt(d2) + .004) ** 2; tot += w; for (let k = 0; k < 4; k++) { const ww = M.W[i * 4 + k]; if (ww) SW[v * nbo + map[M.I[i * 4 + k]]] += w * ww / 255; } }
    if (tot) for (let j = 0; j < nbo; j++) SW[v * nbo + j] /= tot; }
  // vêtements amples sous la taille : une part des cuisses passe au bassin
  const hip = X.Hips.y, pied = X.LeftFoot ? X.LeftFoot.y : .08;
  for (let v = 0; v < n; v++) { const y = pos[v * 3 + 1]; if (y > hip + .05 || y < pied + .08) continue; const f = Math.min(1, Math.max(0, (D0[v] - .02) / .08)) * .85; if (!f) continue;
    for (const s of ['Left', 'Right']) for (const [bn, k] of [['UpLeg', 1], ['Leg', .5]]) { const j = idx[s + bn]; if (j === undefined) continue; const mv = SW[v * nbo + j] * f * k; SW[v * nbo + j] -= mv; SW[v * nbo + idx.Hips] += mv; } }
  // lissage sur le maillage (2 passes)
  for (let p = 0; p < 2; p++) { const S2 = new Float32Array(SW.length), cnt = new Float32Array(n); for (let f = 0; f < I.length; f += 3) for (let e = 0; e < 3; e++) { const a = I[f + e], b = I[f + (e + 1) % 3]; for (let j = 0; j < nbo; j++) { S2[a * nbo + j] += SW[b * nbo + j]; S2[b * nbo + j] += SW[a * nbo + j]; } cnt[a]++; cnt[b]++; }
    for (let v = 0; v < n; v++) if (cnt[v]) for (let j = 0; j < nbo; j++) SW[v * nbo + j] = .5 * SW[v * nbo + j] + .5 * S2[v * nbo + j] / cnt[v]; }
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let v = 0; v < n; v++) { const top = []; for (let j = 0; j < nbo; j++) { const w = SW[v * nbo + j]; if (w > 1e-4) top.push([w, j]); } top.sort((a, b) => b[0] - a[0]); const tp = top.slice(0, 4), tot = tp.reduce((s, x) => s + x[0], 0) || 1; if (!tp.length) tp.push([1, idx.Hips]); tp.forEach(([w, j], k) => { si[v * 4 + k] = j; sw[v * 4 + k] = w / tot; }); }
  return { si, sw };
}
export function corpsMaillage(M, h, X, helm) {
  const K = X.Head.y + (helm === 1 ? .235 : helm || .2), zRef = (X.Hips.z + X.Spine1.z) / 2, idx = Object.fromEntries(h.os.map((q, i) => [q.n, i])), n = M.nv;
  const pos = new Float32Array(n * 3), rest = new Float32Array(M.P), nrm = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = M.P[i * 3] * K; pos[i * 3 + 1] = M.P[i * 3 + 1] * K; pos[i * 3 + 2] = M.P[i * 3 + 2] * K + zRef; for (let k = 0; k < 3; k++) nrm[i * 3 + k] = M.N[i * 3 + k] / 127; }
  const top = X.Head.clone().add(V(0, .2, 0)), sg = (a, b, bone = a, g) => [X[a], b.isVector3 ? b : X[b], idx[bone], g];
  const S = []; S.push(sg('Hips', 'Spine', 'Hips', 'T'), sg('Spine', 'Spine1', 'Spine', 'T'), sg('Spine1', 'Spine2', 'Spine1', 'T'), sg('Spine2', 'Neck', 'Spine2', 'T'), sg('Neck', 'Head', 'Neck', 'T'), sg('Head', top, 'Head', 'T'));
  for (const sd of ['Left', 'Right']) { const tipA = X[sd + 'Hand'].clone().add(X[sd + 'Hand'].clone().sub(X[sd + 'ForeArm']).normalize().multiplyScalar(.17)), tipT = X[sd + 'ToeBase'].clone().add(V(0, -.02, .09));
    S.push(sg(sd + 'Shoulder', sd + 'Arm', sd + 'Shoulder', sd + 'A'), sg(sd + 'Arm', sd + 'ForeArm', sd + 'Arm', sd + 'A'), sg(sd + 'ForeArm', sd + 'Hand', sd + 'ForeArm', sd + 'A'), sg(sd + 'Hand', tipA, sd + 'Hand', sd + 'A'));
    S.push(sg(sd + 'UpLeg', sd + 'Leg', sd + 'UpLeg', sd + 'L'), sg(sd + 'Leg', sd + 'Foot', sd + 'Leg', sd + 'L'), sg(sd + 'Foot', sd + 'ToeBase', sd + 'Foot', sd + 'L'), sg(sd + 'ToeBase', tipT, sd + 'ToeBase', sd + 'L')); }
  const allow = { T: ['T'], LeftA: ['LeftA', 'T'], RightA: ['RightA', 'T'], LeftL: ['LeftL', 'T'], RightL: ['RightL', 'T'] };
  const PM = peauMPFB(pos, M.I, h, X, n), si = PM ? PM.si : new Uint16Array(n * 4), sw = PM ? PM.sw : new Float32Array(n * 4), v = V(), c = V(), d = V(), dist = s => { d.copy(s[1]).sub(s[0]); const t = Math.max(0, Math.min(1, c.copy(v).sub(s[0]).dot(d) / d.lengthSq())); return c.copy(s[0]).addScaledVector(d, t).distanceTo(v); };
  for (let i = 0; i < n; i++) { if (PM) { if (M.P[i * 3 + 1] < .5 && M.P[i * 3 + 1] > .08 && M.P[i * 3 + 2] < -.1) { si.fill(0, i * 4, i * 4 + 4); sw.fill(0, i * 4, i * 4 + 4); si[i * 4] = idx.Hips; sw[i * 4] = 1; } continue; } v.fromArray(pos, i * 3); let best = S[0], bd = 1e9; for (const s of S) { let q = dist(s); if (s[3] !== 'T') q *= .92; if (q < bd) { bd = q; best = s; } }
    const ok = allow[best[3]], acc = new Map(); for (const s of S) { if (!ok.includes(s[3])) continue; if (s[3] === 'T' && best[3] !== 'T' && !/Spine|Hips/.test(h.os[s[2]].n)) continue; const q = dist(s); acc.set(s[2], (acc.get(s[2]) || 0) + 1 / (q + .015) ** 6); }
    const tp = [...acc].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = tp.reduce((s, x) => s + x[1], 0); tp.forEach(([k, w], j) => { si[i * 4 + j] = k; sw[i * 4 + j] = w / tot; });
    if (M.P[i * 3 + 1] < .5 && M.P[i * 3 + 1] > .08 && M.P[i * 3 + 2] < -.1) { si.fill(0, i * 4, i * 4 + 4); sw.fill(0, i * 4, i * 4 + 4); si[i * 4] = idx.Hips; sw[i * 4] = 1; } } // queue : suit le bassin
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('aRest', new THREE.BufferAttribute(rest, 3)); g.setAttribute('aRN', new THREE.BufferAttribute(nrm.slice(), 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); if (M.UV) g.setAttribute('uv', new THREE.BufferAttribute(M.UV, 2)); g.setIndex(new THREE.BufferAttribute(M.I, 1)); g.addGroup(0, M.I.length, 0); g.boundingSphere = new THREE.Sphere(V(0, 1, 0), 2.4); return g;
}
