// ORION : Ligne de Front. Les quatre zones de la campagne : la colonie de Nouvelle-Kepler,
// le désert de cristaux, le temple khar et la station orbitale Égide. Unités en mètres.
import * as THREE from 'three';
import { buildShip, SHIP_H } from './ships.js';
import { boxes, rbox, M4, rnd, canvasTex } from './world.js';
import { surf } from './plus.js';
const H = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

export function buildZone(scene, K, zone) {
  const g = new THREE.Group(); scene.add(g); const { B, put, cyl, beam, col, hut, uvBox } = K; boxes.length = 0; const pts = {}; const SF = []; /* structures et props redessinés par le kit Blender (kitsf.js) ; collisions inchangées */ const muet = f => { K.mute = 1; try { f(); } finally { K.mute = 0; } }; const crate = (x, z, s, y = 0, r = 0) => { muet(() => K.crate(x, z, s, y, r)); SF.push({ k: 'caisse', x, z, s, y, r }); };
  const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, envMapIntensity: .8, ...o });
  // --- matières
  K.addMat('panel', std({ ...surf('t_coque', .8), metalness: .35, roughness: .5 }));
  K.addMat('hab', std({ ...surf('t_coque', .9), metalness: .12, roughness: .55 }));
  K.addMat('rock', std({ ...surf('t_roche', 1.3), roughness: .95 }));
  K.addMat('alien', std({ ...surf('t_khar', 1.1), metalness: .45, roughness: .5 }));
  const TL = new THREE.TextureLoader(), img = (u, r = 1) => { const t = TL.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(r, r); return t; };
  if (zone === 'temple' || zone === 'colonie') K.addMat('stone', std({ map: img('img/pierre.jpg'), roughness: .9, metalness: 0 }));
  if (zone === 'station' || zone === 'ocean' || zone === 'epave') K.addMat('deck', std({ ...surf('t_pont', 1.1), roughness: .5, metalness: .55 }));
  if (zone === 'desert' || zone === 'colonie' || zone === 'temple' || zone === 'jungle') K.addMat('ruche', std({ map: img('img/sol_chitine.jpg', 2), roughness: .8, metalness: .1 }));
  const glowM = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, name: 'glow' }); K.addMat('glow', glowM);
  { const GU = (window.__GLOWU ||= { value: 0 }); glowM.onBeforeCompile = sh => { sh.uniforms.uGd = GU; sh.fragmentShader = 'uniform float uGd;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 g = diffuseColor.rgb; float l = dot(g, vec3(.3, .59, .11)); diffuseColor.rgb = mix(g, mix(vec3(l) * vec3(1.02, 1., .96), g, .16) * .58, uGd); }'); }; glowM.customProgramCacheKey = () => 'glowcine'; } /* néons désaturés et atténués en rendu cinéma : plus rien ne brûle l'écran */
  K.addMat('crys', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .1, transparent: true, opacity: .86, emissive: 0x0a3a3a, envMapIntensity: 1.6 }));
  const holoM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); K.addMat('holo', holoM);
  const text = (t, w, h, col, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, map: canvasTex(512, Math.round(512 * h / w), (c, W, HH) => { c.strokeStyle = col; c.lineWidth = 6; c.strokeRect(6, 6, W - 12, HH - 12); c.fillStyle = col; c.font = `700 ${HH * .42 | 0}px "Barlow Condensed",Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, HH / 2); c.globalAlpha = .18; for (let yy = 0; yy < HH; yy += 6) c.fillRect(0, yy, W, 2); }) })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); };

  // --- éléments communs
  const ACC = [0xd9662a, 0x2a8fd9, 0xd9b22a, 0x3fae6a];
  function hab(x0, x1, z0, z1, h, o = {}) { // module d'habitation : coque composite, bandeau de couleur, hublots lumineux
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, a = o.acc ?? ACC[rnd(4) | 0];
    K.mute = 1; put('hab', rbox(w, h, d, .6), M4(cx, h / 2, cz), o.c ?? 0xf0efe9); col(cx, h / 2, cz, w, h, d);
    put('panel', rbox(w + .08, .55, d + .08, .1), M4(cx, h * .62, cz), a); put('panel', rbox(w + .1, .3, d + .1, .08), M4(cx, .15, cz), 0x3a3d40);
    const win = (fx, fz, L, along, n) => { for (let i = 0; i < n; i++) { const u = -L / 2 + L * (i + .5) / n; for (let k = 0; k < Math.floor(h / 3.2); k++) { const y = 1.6 + k * 3.2; if (along) put('glow', new THREE.BoxGeometry(1.4, .8, .05), M4(fx + u, y, fz), rnd() < .6 ? 0x9fd8ff : 0xffc27a); else put('glow', new THREE.BoxGeometry(.05, .8, 1.4), M4(fx, y, fz + u), rnd() < .6 ? 0x9fd8ff : 0xffc27a); } } };
    win(cx, z1 + .02, w - 1.4, true, Math.max(1, Math.round(w / 3.2))); win(cx, z0 - .02, w - 1.4, true, Math.max(1, Math.round(w / 3.2))); win(x1 + .02, cz, d - 1.4, false, Math.max(1, Math.round(d / 3.2))); win(x0 - .02, cz, d - 1.4, false, Math.max(1, Math.round(d / 3.2)));
    K.mute = 0; SF.push({ k: 'vol', x0, x1, z0, z1, h, main: o.sf === 'n' ? 'n' : 's', win: .55, tint: o.c ? new THREE.Color(o.c).multiplyScalar(.8).getHex() : 0xb4b6b0, acc: a }); put('panel', rbox(2.2, .9, 1.4, .1), M4(cx + rnd(-w / 4, w / 4), h + .45, cz + rnd(-d / 4, d / 4)), 0x9aa0a4); if (rnd() < .6) { beam('panel', V(cx + w * .3, h, cz), V(cx + w * .3, h + 3.5, cz), .08, 0x555a5e); put('glow', new THREE.SphereGeometry(.12, 8, 6), M4(cx + w * .3, h + 3.6, cz), 0xff3020); }
    if (o.sign) text(o.sign, Math.min(w - 1, 6), 1.1, o.sc || '#7fe3ff', cx, h * .62, (o.sf === 'n' ? z0 - .4 : z1 + .4), o.sf === 'n' ? Math.PI : 0);
  }
  function dome(x, z, r, c = 0xeeeeea) { put('hab', new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, H), M4(x, 0, z), c); put('panel', new THREE.CylinderGeometry(r + .15, r + .25, .5, 28), M4(x, .25, z), 0x4a4e52); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put('glow', new THREE.BoxGeometry(1.1, .5, .1), M4(x + Math.sin(a) * r * .96, r * .32, z + Math.cos(a) * r * .96, 0, a), 0x9fd8ff); } const s = r * 1.42; col(x, r * .4, z, s, r * .8, s); col(x, r * .85, z, r * .9, r * .3, r * .9); }
  function crystal(x, z, s = 1, c = 0x4fe0d0) { for (let i = 0; i < 3; i++) { const gq = new THREE.OctahedronGeometry(1, 0); gq.scale(.35 * s, (1.4 + rnd()) * s, .35 * s); put('crys', gq, M4(x + rnd(-.6, .6) * s, s * 1.1, z + rnd(-.6, .6) * s, rnd(-.35, .35), rnd(3), rnd(-.35, .35)), c); } col(x, s, z, s * 1.4, s * 2, s * 1.4); }
  function container(x, z, ry = 0, c = 0x8a4a2a, y = 0) { SF.push({ k: 'fret', x, z, ry, c, y }); K.mute = 1; const a = Math.abs(Math.cos(ry)) > .5; B('panel', 6, 2.6, 2.4, x, y, z, { c, hit: 1, ry }); for (let i = 0; i < 7; i++) put('panel', new THREE.BoxGeometry(.08, 2.5, 2.46), M4(x + (a ? -2.8 + i * .93 : 0), y + 1.3, z + (a ? 0 : -2.8 + i * .93), 0, ry), 0x2c2e30); K.mute = 0; }
  function barrier(x, z, ry = 0) { SF.push({ k: 'barriere', x, z, ry }); muet(() => { B('panel', 2.6, 1.1, .7, x, 0, z, { c: 0x5c6166, hit: 1, ry }); put('glow', new THREE.BoxGeometry(2.4, .06, .72), M4(x, .9, z, 0, ry), 0x3fd2ff); }); }
  function post(x, z, c = 0x9fd8ff) { SF.push({ k: 'borne', x, z }); muet(() => { cyl('panel', .09, .12, 5.6, x, 0, z, 0x3a3e42, 8); put('glow', new THREE.BoxGeometry(.18, 1.6, .18), M4(x, 4.6, z), c); }); col(x, 2.5, z, .4, 5, .4); }
  function rock(x, z, s, c = 0x6e5a52, tall = 1) { const gq = new THREE.DodecahedronGeometry(s, 1); gq.scale(1, tall, 1); const p = gq.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + Math.sin(p.getX(i) * 2.1 + p.getZ(i)) * .08)); gq.computeVertexNormals(); put('rock', gq, M4(x, s * tall * .55, z, 0, rnd(3), 0), new THREE.Color(c).multiplyScalar(rnd(.85, 1.1))); col(x, s * tall * .5, z, s * 1.5, s * tall * 1.1, s * 1.5); }
  function lz(x, z, r) { put('panel', new THREE.CylinderGeometry(r, r + .4, .25, 32), M4(x, 0, z), 0x3d4247); put('glow', new THREE.RingGeometry(r * .78, r * .82, 48).rotateX(-H), M4(x, .27, z), 0xffb02a); put('glow', new THREE.RingGeometry(r * .4, r * .43, 48).rotateX(-H), M4(x, .27, z), 0xffb02a); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; put('glow', new THREE.SphereGeometry(.14, 8, 6), M4(x + Math.sin(a) * r * .95, .35, z + Math.cos(a) * r * .95), 0x3fd2ff); } }
  function dropship(x, z, ry, y = 0) { const m = (gq, c, px, py, pz, rx = 0, rz = 0) => put('panel', gq, M4(x + Math.cos(ry) * px + Math.sin(ry) * pz, y + py, z - Math.sin(ry) * px + Math.cos(ry) * pz, rx, ry, rz), c); m(rbox(9, 2.4, 3.4, .6), 0xc8ccd0, 0, 2.6, 0); m(rbox(3, 1.6, 2.6, .5), 0xb0b6bb, 5.4, 2.6, 0, 0, -.15); m(rbox(4, .3, 9, .1), 0x9aa0a6, -1, 3.2, 0); for (const s of [-1, 1]) { m(new THREE.CylinderGeometry(.7, .8, 2.4, 14).rotateZ(H), 0x5a5f64, -1.5, 3.1, s * 4.2); put('glow', new THREE.CircleGeometry(.6, 16).rotateY(-H), M4(x - Math.cos(ry) * 2.75 + Math.sin(ry) * s * 4.2, y + 3.1, z + Math.sin(ry) * 2.75 + Math.cos(ry) * s * 4.2, 0, ry), 0x5fd0ff); } m(rbox(1.2, .8, 2.2, .2), 0x1d2a33, 6.4, 3, 0); for (const [px, pz] of [[-3, -1.2], [-3, 1.2], [3, -1.2], [3, 1.2]]) m(new THREE.CylinderGeometry(.12, .12, 1.4), 0x333333, px, .7, pz); col(x, y + 2.6, z, Math.abs(Math.cos(ry)) * 11 + Math.abs(Math.sin(ry)) * 4, 3, Math.abs(Math.sin(ry)) * 11 + Math.abs(Math.cos(ry)) * 4); }

  // --- avant-poste militaire (d'après le concept « colonie frontière »)
  // module praticable : vraies ouvertures, planchers, escalier droit d'étage en étage ; o.jail = porte scellée, colons dedans
  function cellmod(x0, x1, z0, z1, main, fl = 1, o = {}) {
    const G = 3.6, F = 3, T = .3, h = G + fl * F, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0, tint = o.c ?? 0x8a8f92;
    const seg = (side, u0, u1, y0, y1) => { if (u1 - u0 < .05 || y1 - y0 < .05) return; const m = (u0 + u1) / 2, l = u1 - u0; if (side === 's' || side === 'n') B('panel', l, y1 - y0, T, cx + m, y0, side === 's' ? z1 - T / 2 : z0 + T / 2, { c: tint, hit: 1 }); else B('panel', T, y1 - y0, l, side === 'e' ? x1 - T / 2 : x0 + T / 2, y0, cz + m, { c: tint, hit: 1 }); };
    for (const side of ['n', 's', 'e', 'w']) { const L = side === 'n' || side === 's' ? W : D, n = Math.max(1, Math.round(L / 2.7)), w = L / n, wins = Array.from({ length: n }, (_, i) => -L / 2 + w * (i + .5));
      if (side === main) { seg(side, -L / 2, -.8, 0, G); seg(side, .8, L / 2, 0, G); seg(side, -.8, .8, 2.6, G); } else seg(side, -L / 2, L / 2, 0, G);
      for (let k = 0; k < fl; k++) { const b = G + k * F; seg(side, -L / 2, L / 2, b, b + .8); seg(side, -L / 2, L / 2, b + 2.3, b + F); let a = -L / 2; for (const u of wins) { seg(side, a, u - .55, b + .8, b + 2.3); a = u + .55; } seg(side, a, L / 2, b + .8, b + 2.3); } }
    put('panel', rbox(W + .6, .5, D + .6, .1), M4(cx, h + .1, cz), 0x5a5e62); B('panel', W - 2 * T, .04, D - 2 * T, cx, 0, cz, { c: 0x3a3e42 });
    for (let k = 0; k <= fl; k++) put('glow', new THREE.BoxGeometry(W - .8, .05, .12), M4(cx, (k ? G + (k - 1) * F : 0) + 2.9, cz), 0xffcf8a);
    const fw = main === 'w', lx0 = fw ? x1 - T - 2.4 : x0 + T, zs = z0 + T + .4, lane = j => ((j % 2 === 1) !== fw) ? [lx0 + 1.2, lx0 + 2.4] : [lx0, lx0 + 1.2], fz = j => j === 0 ? [zs, zs + 4.16] : [zs + .96, zs + 4.16];
    for (let j = 0; j < fl; j++) { const [la, lb] = lane(j), [za, zb] = fz(j), N = j === 0 ? 12 : 10, base = j === 0 ? 0 : G + (j - 1) * F, top = G + j * F, rise = (top - base) / N, run = (zb - za) / N, up = j % 2 === 0;
      for (let i = 0; i < N; i++) { const zc = up ? za + run * (i + .5) : zb - run * (i + .5), yt = base + rise * (i + 1); B('panel', lb - la, Math.min(yt, rise * 2.2), run + .02, (la + lb) / 2, yt - Math.min(yt, rise * 2.2), zc, { c: 0x4a5056, hit: 1 }); }
      const yy = top - .2, X0 = x0 + T, X1 = x1 - T, Z0 = z0 + T, Z1 = z1 - T, sl = (a, b2, c, d) => { if (b2 - a > .05 && d - c > .05) B('panel', b2 - a, .2, d - c, (a + b2) / 2, yy, (c + d) / 2, { c: 0x50565c, hit: 1 }); };
      sl(X0, X1, Z0, za); sl(X0, X1, zb, Z1); sl(lb, X1, za, zb); sl(X0, la, za, zb);
      B('panel', 1.6, .9, .8, fw ? x0 + T + 1.6 : x1 - T - 1.6, top, cz, { c: 0x3a3e42, hit: 1 }); }
    if (o.sign) text(o.sign, 3.6, .55, '#ffcf7a', main === 'e' ? x1 + .05 : main === 'w' ? x0 - .05 : cx, 3, main === 's' ? z1 + .05 : main === 'n' ? z0 - .05 : cz, { s: 0, n: Math.PI, e: H, w: -H }[main]);
    if (o.jail) { const d = { s: [cx, z1 - .15, 'x'], n: [cx, z0 + .15, 'x'], e: [x1 - .15, cz, 'z'], w: [x0 + .15, cz, 'z'] }[main]; pts.jail = { door: d, inside: [[cx - 2, cz + 3], [cx, cz + 4], [cx - 1.5, cz + 5.5], [cx + .5, cz + 6]] }; }
  }
  function bunker(x0, x1, z0, z1, h, o = {}) { // module préfabriqué : base béton, toit voûté, petites fenêtres ambrées
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, along = w >= d, L = along ? w : d, S = along ? d : w, c = o.c ?? [0x8a8f92, 0x9a9688, 0x7f8478][rnd(3) | 0], wh = Math.max(2.6, h - S / 2);
    K.mute = 1; put('panel', rbox(w + .6, .7, d + .6, .1), M4(cx, .35, cz), 0x6e6a62); put('panel', rbox(w, wh, d, .15), M4(cx, wh / 2, cz), c); K.mute = 0;
    SF.push({ k: 'vol', x0, x1, z0, z1, h: wh, main: along ? 's' : 'e', door: along ? cx + w * .25 : cz + d * .25, win: .65, tint: c, cap: 0 });
    const roof = new THREE.CylinderGeometry(S / 2, S / 2, L, 18, 1, false, 0, Math.PI); roof.rotateZ(H); if (!along) roof.rotateY(H); put('panel', roof, M4(cx, wh, cz, 0, along ? -H : 0, 0), new THREE.Color(c).multiplyScalar(.85));
    for (let i = 0; i <= Math.floor(L / 2.2); i++) { const u = -L / 2 + i * L / Math.floor(L / 2.2); const rib = new THREE.TorusGeometry(S / 2 + .05, .07, 4, 18, Math.PI); put('panel', rib, M4(cx + (along ? u : 0), wh, cz + (along ? 0 : u), 0, along ? H : 0, 0), 0x4a4d50); }
    col(cx, (wh + S / 2) / 2, cz, w, wh + S / 2, d);
    const win = (fx, fz, Ln, al) => { const n = Math.max(1, Math.round(Ln / 4)); for (let i = 0; i < n; i++) { const u = -Ln / 2 + Ln * (i + .5) / n; if (!K.mute) K.mute = 2; put('glow', al ? new THREE.BoxGeometry(.9, .45, .05) : new THREE.BoxGeometry(.05, .45, .9), M4(fx + (al ? u : 0), wh * .62, fz + (al ? 0 : u)), rnd() < .7 ? 0xffb35a : 0x8fd0ff); if (K.mute === 2) K.mute = 0; } }; /* hublots remplacés par les baies du kit */
    win(cx, z1 + .03, w - 2, true); win(cx, z0 - .03, w - 2, true); win(x1 + .03, cz, d - 2, false); win(x0 - .03, cz, d - 2, false);
    muet(() => put('panel', rbox(1.6, 2.3, .25, .05), M4(along ? cx + w * .25 : x1 + .1, 1.15, along ? z1 + .1 : cz + d * .25, 0, along ? 0 : H, 0), 0x3a3c3e)); /* porte : sas du kit */
    put('panel', rbox(1.6, .8, 1.2, .1), M4(cx - w * .2, wh + S / 2 - .05, cz), 0x5a5e60); if (rnd() < .5) { beam('panel', V(cx + w * .3, wh + S * .4, cz), V(cx + w * .3, wh + S * .4 + 4, cz), .07, 0x555a5e); put('glow', new THREE.SphereGeometry(.12, 8, 6), M4(cx + w * .3, wh + S * .4 + 4.1, cz), 0xff3020); }
    if (o.sign) text(o.sign, Math.min(L - 1, 5), .9, '#ffb35a', along ? cx : (o.sf === 'w' ? x0 - .3 : x1 + .3), wh * .85, along ? (o.sf === 'n' ? z0 - .3 : z1 + .3) : cz, along ? (o.sf === 'n' ? Math.PI : 0) : (o.sf === 'w' ? -H : H));
  }
  function sandbags(x, z, len, ry = 0, rows = 3) { const ca = Math.cos(ry), sa = Math.sin(ry), n = Math.round(len / .62); for (let r = 0; r < rows; r++) for (let i = 0; i < n - (r % 2); i++) { const u = -len / 2 + (i + .5 + (r % 2) * .5) * len / n; put('rock', rbox(.66, .3, .44, .13), M4(x + ca * u, .15 + r * .28, z - sa * u, 0, ry + rnd(-.08, .08), 0), new THREE.Color(0x9c8a68).multiplyScalar(rnd(.85, 1.08))); } const a = Math.abs(ca) > .5; col(x, rows * .14, z, a ? len : .5, rows * .28, a ? .5 : len); }
  function tower(x, z, h = 7) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam('panel', V(x + a * 1.4, 0, z + b * 1.4), V(x + a * 1.1, h, z + b * 1.1), .12, 0x4a4e50); for (const y of [h * .35, h * .7]) { beam('panel', V(x - 1.3, y, z - 1.3), V(x + 1.3, y, z + 1.3), .06, 0x4a4e50); beam('panel', V(x + 1.3, y, z - 1.3), V(x - 1.3, y, z + 1.3), .06, 0x4a4e50); }
    put('panel', rbox(3.2, .25, 3.2, .05), M4(x, h, z), 0x6a6e70); for (const [a, b, w2, d2] of [[0, -1.5, 3.2, .1], [0, 1.5, 3.2, .1], [-1.5, 0, .1, 3.2], [1.5, 0, .1, 3.2]]) put('panel', new THREE.BoxGeometry(w2, 1.1, d2), M4(x + a, h + .65, z + b), 0x7a7e78); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) beam('panel', V(x + a, h, z + b), V(x + a, h + 2.4, z + b), .06, 0x4a4e50);
    put('panel', rbox(3.8, .2, 3.8, .05), M4(x, h + 2.5, z), 0x5a5e5a); put('glow', new THREE.BoxGeometry(.5, .3, .3), M4(x + 1.6, h + 2.2, z + 1.6, 0, .8, 0), 0xfff0c0); col(x, h / 2, z, 3, h, 3); }
  function radar(x, z, r = 2.4, ry = .5) { cyl('panel', .3, .45, 3.2, x, 0, z, 0x5a5e60, 10); put('panel', rbox(1.6, 1.0, 1.6, .1), M4(x, 3.4, z), 0x6a6e70); const d = new THREE.SphereGeometry(r, 20, 8, 0, Math.PI * 2, 0, .75); d.rotateX(-1.0); put('panel', d, M4(x, 4.6, z, 0, ry, 0), 0xd0d2d0); beam('panel', V(x, 4.4, z), V(x + Math.sin(ry) * 1.4, 5.6, z + Math.cos(ry) * 1.4), .05, 0x333333); col(x, 2.5, z, 2.4, 5, 2.4); }
  function portal(x, z, ry = 0) { // anneau de pierre gravé sur une estrade
    B('stone', 16, 1.2, 10, x, 0, z, { c: 0xcbb898, s: 4 }); if (0) put('rock', rbox(16, 1.2, 10, .2), M4(x, .6, z), 0x8a7a64); col(x, .6, z, 16, 1.2, 10); for (let i = 0; i < 3; i++) { put('rock', rbox(6, .4, 1, .05), M4(x, .2 + i * .4 - .4, z - 5.4 - i * -.0 - (2 - i) * .9 + 1.8), 0x7e705c); }
    const R = 6.2, seg = 36; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, a2 = a + Math.PI / seg; put('stone', rbox(1.25, 1.35, 1.1, .08), M4(x + Math.sin(a2) * R * Math.cos(ry), 1.2 + R + Math.cos(a2) * R, z - Math.sin(a2) * R * Math.sin(ry), 0, ry, -a2), new THREE.Color(0x9a8a72).multiplyScalar(i % 4 ? 1 : .8)); if (i % 4 === 0) put('glow', new THREE.BoxGeometry(.5, .35, 1.2), M4(x + Math.sin(a2) * (R + .62) * Math.cos(ry), 1.2 + R + Math.cos(a2) * (R + .62), z - Math.sin(a2) * (R + .62) * Math.sin(ry), 0, ry, -a2), 0xff8a3a); }
    put('rock', rbox(2.4, 1.2, 1.4, .1), M4(x - 6.4, 1.8, z), 0x7e705c); put('rock', rbox(2.4, 1.2, 1.4, .1), M4(x + 6.4, 1.8, z), 0x7e705c); col(x - 6, 6, z, 2, 12, 1.4); col(x + 6, 6, z, 2, 12, 1.4); col(x, 13, z, 12, 2, 1.4);
    const ev = new THREE.Mesh(new THREE.CircleGeometry(R - .5, 40), new THREE.MeshBasicMaterial({ color: 0x5fb8ff, transparent: true, opacity: .35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); ev.position.set(x, 1.2 + R, z); ev.rotation.y = ry; g.add(ev);
  }
  function parked(type, x, z, ry = 0, sc = 1, y = 0) { const o = buildShip(type); o.scale.setScalar(sc); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); const L = { truck: 7.2, jeep: 4.2, pick: 5, van: 5.2 }[type] * sc, W = { truck: 5.6, jeep: 4.2, pick: 4.6, van: 2.2 }[type] * sc, a = Math.abs(Math.cos(ry)), b = Math.abs(Math.sin(ry)); col(x, y + SHIP_H[type] * sc / 2, z, L * a + W * b, SHIP_H[type] * sc, L * b + W * a); }
  function wreck(x, z, ry = .4) { put('panel', rbox(4.2, 1.2, 2, .3), M4(x, .7, z, .15, ry, .25), 0x1c1a18); put('panel', rbox(1.8, .8, 1.7, .3), M4(x + .6, 1.5, z, .2, ry, .2), 0x141210); for (let i = 0; i < 6; i++) put('panel', new THREE.BoxGeometry(rnd(.3, .9), .08, rnd(.3, .9)), M4(x + rnd(-3, 3), .05, z + rnd(-3, 3), 0, rnd(3), 0), 0x222222); col(x, .8, z, 4, 1.6, 4); }
  const ANIM = [], W2 = { glace, ocean, orbitale, jungle, epave, volcan };
  if (zone === 'colonie') colonie(); else if (zone === 'desert') desert(); else if (zone === 'temple') temple(); else if (W2[zone]) { W2[zone](); details(zone); } else station();
  K.flush(g);
  return { group: g, boxes: boxes.slice(), clock: null, pts, sf: SF, anim: ANIM.length ? (dt, cp, t) => { for (const f of ANIM) f(dt, cp, t); } : null };

  // ================= Nouvelle-Kepler : la colonie sous son bouclier =================
  function colonie() {
    // avant-poste frontière : modules militaires le long de la piste principale
    const S = ['INFIRMERIE', 'HYDROPONIE', 'CASERNEMENT', 'ATELIER', 'MESS', 'TRANSMISSIONS', 'LABO', 'ÉNERGIE'];
    [[112, 128], [96, 108], [80, 92], [62, 76], [44, 58], [26, 40], [8, 22]].forEach(([a, b], i) => { bunker(-22, -8, a, b, i % 2 ? 6.5 : 8, { sign: S[i], sf: 's' }); if (a !== 62) bunker(8, 22, a, b, i % 3 ? 8 : 6, { sign: S[(i + 3) % 8] }); });
    [[110, 126], [88, 104], [62, 80], [36, 54], [8, 28]].forEach(([a, b], i) => { if (i === 2) cellmod(-50, -36, a, b, 'e', 1, { jail: 1, c: 0x7f8478, sign: 'CELLULES' }); else if (i === 4) cellmod(-50, -36, a, b, 'e', 2, { sign: 'VIGIE' }); else bunker(-50, -36, a, b, 6 + (i % 2) * 2); if (i === 1) cellmod(36, 50, a, b, 'w', 2, { sign: 'POSTE DE GUET' }); else bunker(36, 50, a, b, 6 + ((i + 1) % 2) * 2); });
    portal(0, 147); text('PORTAIL — SECTEUR 7', 6, 1, '#ffb35a', 0, 2.4, 141.7, Math.PI);
    for (const [x, z] of [[-52, 146], [52, 146], [-52, -58], [52, -58], [-30, 2]]) tower(x, z);
    radar(-30, -14, 3); radar(32, -18, 2.4, -.8); radar(-44, 140, 2, 1.2);
    for (const [x, z, l, r] of [[-4.5, 120, 5, H], [4.5, 106, 5, H], [-5, 86, 6, H], [5, 64, 6, H], [-4.5, 46, 5, H], [4.5, 30, 5, H], [-12, -8, 7, 0], [12, -10, 7, 0], [0, -4, 6, 0], [-28, 98, 5, 0], [28, 74, 5, 0], [-30, 46, 5, 0], [10, 136, 6, 0], [-10, 136, 6, 0]]) sandbags(x, z, l, r);
    wreck(-2, 24); lz(0, -38, 12); parked('truck', -27, -44, .4, 1.4); text('ZONE D’ATTERRISSAGE 2', 7, 1.2, '#ffcf7a', 0, 1.4, -24.5, 0);
    pts.huts = [hut(15, 69, 10, 9, { door: 'w', c: 0xd8d8d0 }), hut(-29, 8, 9, 8, { door: 'e', c: 0xd0d4d8 })];
    // cristaux qui percent le sol, conteneurs, barrières
    [[-44, 2, 1.6], [44, 128, 1.4]].forEach(([x, z, s]) => crystal(x, z, s, 0x7fd8e0));
    container(-28, 118, H, 0x8a4a2a); container(28, 116, H, 0x2a5a8a); container(-30, 56, 0, 0x5a6a3a); container(30, 20, H, 0x8a7a2a); container(-30, -4, 0, 0x6a3a5a); container(4, 4, 0, 0x8a4a2a); container(4, 4, 0, 0x2a5a8a, 2.6);
    for (const z of [124, 100, 76, 52, 28]) { post(-6.5, z, 0xffd090); post(6.5, z + 12, 0xffd090); } for (const [x, z] of [[-29, 100], [29, 76], [-29, 44], [29, 120]]) post(x, z, 0xffcf7a);
    crate(-6, 92, 1.1); crate(6.2, 70, 1.1); crate(6.2, 71.4, .9); crate(-30, 86, 1.1); crate(30, 58, 1.1); crate(-10, -28, 1.1);
    // le dôme de bouclier, fissuré, au-dessus de la colonie
    { const m = new THREE.Mesh(new THREE.SphereGeometry(170, 48, 20, 0, Math.PI * 2, 0, H * .95), new THREE.MeshBasicMaterial({ color: 0x3fb6ff, transparent: true, opacity: .035, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: false })); m.position.set(0, -20, 40); g.add(m); const w = new THREE.Mesh(new THREE.SphereGeometry(169, 36, 14, 0, Math.PI * 2, 0, H * .95), new THREE.MeshBasicMaterial({ color: 0x6fd0ff, wireframe: true, transparent: true, opacity: .05, depthWrite: false })); w.position.copy(m.position); g.add(w); }
    col(0, 5, -62, 120, 10, 2); col(-55, 5, 40, 2, 10, 210); col(55, 5, 40, 2, 10, 210); col(0, 5, 150, 120, 10, 2);
    for (const [x, z] of [[6, 128], [6, 46], [8, -28]]) crate(x, z, 1.1);
    pts.key = [0, 20]; pts.jailName = 'Module des cellules'; pts.jailSay = 'On a le badge. Les cellules, côté ouest de la piste.';
    Object.assign(pts, { boss: [[0, 120], [0, 80], [0, 40], [0, 0], [0, 40], [0, 80]], rush: [[0, 134, 'le portail'], [0, 40, 'la place'], [0, -36, 'l’aire d’atterrissage']], crates: [[6, 128], [6, 46], [8, -28]], intel: [[-6.5, 100], [6.5, 84], [-30, 58], [30, 34]], nodes: [[-30, 94], [30, 70], [-30, 30]], hostages: [[13, 72], [17, 66.5], [-31, 9], [-27.5, 6.5]], evac: [0, -38], hold: [0, -36], ride: [[4, 132, 0, 'sedan'], [-4, 130, 0, 'moto'], [-30, 128, 0, 'jeep'], [30, 100, 0, 'pick']], med: [[16, 71], [-30, 8], [-5, 110], [5, 56], [-30, 60], [30, 30], [8, -30]] });
  }
  // ================= Le désert de cristaux : grande étendue, foreuses khar =================
  function desert() {
    for (let i = 0; i < 70; i++) { const x = rnd(-112, 112), z = rnd(-140, 140); if (Math.abs(x) < 14 && z > 60) continue; if (Math.hypot(x, z + 100) < 22 || Math.hypot(x - 40, z + 112) < 14 || Math.hypot(x + 40, z + 110) < 14) continue; rnd() < .55 ? rock(x, z, rnd(2, 6), 0x8a5a44, rnd(.6, 1.6)) : crystal(x, z, rnd(1, 2.6), [0x4fe0d0, 0x9a6bff, 0x4fa0ff][rnd(3) | 0]); }
    for (const [x, z, s] of [[-90, 40, 14], [80, -20, 16], [-70, -60, 12], [95, 90, 13], [-100, 120, 15], [60, 60, 10]]) rock(x, z, s, 0x7a4a36, 2.2); // mesas
    // l'avant-poste relais, au nord
    hab(-10, 10, -98, -84, 6, { sign: 'RELAIS K-7', sf: 's', acc: 0x2a8fd9 }); dome(-20, -108, 6); dome(18, -104, 5); lz(0, -70, 9); for (const [x, z] of [[-16, -80], [16, -80], [-16, -64], [16, -64]]) post(x, z, 0xffcf7a);
    beam('panel', V(0, 6, -91), V(0, 18, -91), .3, 0x777c80); put('glow', new THREE.SphereGeometry(.4, 10, 8), M4(0, 18.4, -91), 0xff3020);
    // départ : un campement au sud, avec des véhicules
    wreck(-6, 80, 1.2); lz(0, 132, 8); container(-10, 136, H, 0x8a4a2a); container(10, 138, H, 0x2a5a8a); for (const [x, z] of [[-6, 124], [6, 124]]) post(x, z);
    [[-4, 110, 0], [5, 96, H], [-8, 40, .3], [10, 0, -.2], [-6, -40, .5]].forEach(a => barrier(...a));
    // ruches : monticules percés de terriers
    const hive = (x, z, r) => { for (let i = 0; i < 6; i++) { const a = rnd(7), d = rnd(0, r * .6), rr = r * rnd(.4, .75), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; put('ruche', new THREE.SphereGeometry(rr, 14, 9, 0, Math.PI * 2, 0, H * 1.1), M4(px, -rr * .15, pz, 0, rnd(3), 0, 1, rnd(.7, 1.1), 1), new THREE.Color(0xc89a70).multiplyScalar(rnd(.8, 1.05))); for (let k = 0; k < 3; k++) { const b = rnd(7), e = rnd(.25, .7); put('panel', new THREE.CircleGeometry(rr * .16, 10), M4(px + Math.cos(b) * rr * Math.cos(e) * .98, rr * Math.sin(e) * .85, pz + Math.sin(b) * rr * Math.cos(e) * .98, 0, Math.atan2(Math.cos(b), Math.sin(b)), 0), 0x120a06); } } col(x, r * .35, z, r * 1.5, r * .7, r * 1.5); };
    for (const [x, z, r] of [[-60, -30, 7], [64, -60, 8], [-30, 60, 6], [50, 30, 6], [-75, 90, 7], [-10, -128, 5], [70, -128, 6]]) hive(x, z, r);
    for (const [x, z, w, d] of [[-26, -99, 2, 36], [26, -99, 2, 36], [-17, -117, 16, 2], [17, -117, 16, 2]]) { muet(() => B('panel', w, 7, d, x, 0, z, { c: 0x7e7a70, hit: 1, s: 3 })); SF.push({ k: 'vol', x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: 7, win: 0, tint: 0x8a867a }); }
    for (const [x, z] of [[-26, -117], [26, -117], [-26, -81], [26, -81]]) { cyl('panel', 1.3, 1.5, 10, x, 0, z, 0x6e6a62, 8); put('panel', new THREE.CylinderGeometry(1.9, 1.9, 1.4, 8), M4(x, 10.5, z), 0x5a5650); put('glow', new THREE.BoxGeometry(.6, .3, .3), M4(x, 11.4, z + 1.4), 0xfff0c0); col(x, 5.5, z, 3.5, 11, 3.5); }
    // les deux foreuses khar
    for (const [x, z] of [[-40, -110], [40, -115]]) { cyl('alien', 5, 6.5, 2, x, 0, z, 0x4a3a40, 8); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; beam('alien', V(x + Math.sin(a) * 5, 0, z + Math.cos(a) * 5), V(x, 22, z), .7, 0x3a2a32); } cyl('alien', 1.2, 1.6, 16, x, 2, z, 0x5a4048, 10); put('glow', new THREE.CylinderGeometry(.5, .5, 14, 10), M4(x, 9, z), 0xff3fd0); put('glow', new THREE.TorusGeometry(2.2, .14, 8, 24).rotateX(H), M4(x, 12, z), 0xff3fd0); col(x, 2, z, 9, 4, 9); }
    col(0, 5, -145, 260, 10, 2); col(-118, 5, 0, 2, 10, 300); col(118, 5, 0, 2, 10, 300); col(0, 5, 148, 260, 10, 2);
    Object.assign(pts, { intel: [[-60, -10], [50, 18], [-30, 82], [70, -82]], hostages: [[-52, -36], [-58, -21], [57, -49], [67, -47]], reach: [0, -76, 16], relays: [[-40, -110], [40, -115]], boss: [[0, -100], [-30, -95], [0, -125], [30, -95]], ride: [[4, 128, 0, 'jeep'], [-4, 126, 0, 'pick'], [10, 120, 0, 'quad'], [-12, 122, 0, 'vbl'], [14, 128, 0, 'moto']], med: [[0, 120], [-18, -88], [18, -86], [-30, 20], [30, -30], [0, -60]] });
  }
  // ================= Le temple khar : ruines violettes et cœur d'énergie =================
  function temple() {
    const A = 0xd8c6a6, A2 = 0xb8a282, MG = 0xffa040;
    const column = (x, z, h = 12) => { cyl('stone', 1, 1.25, h, x, 0, z, A, 10); for (const y of [.3, h - .3]) put('stone', new THREE.CylinderGeometry(1.45, 1.45, .6, 10), M4(x, y, z), A2); put('stone', new THREE.BoxGeometry(2.8, .8, 2.8), M4(x, h + .4, z), A2); put('glow', new THREE.BoxGeometry(.12, h * .7, .12), M4(x + 1.05, h * .45, z), MG); col(x, h / 2, z, 2.4, h, 2.4); };
    const block = (x0, x1, z0, z1, h, f) => { B('stone', x1 - x0, h, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, { c: A, hit: 1, s: 2.5 }); B('stone', x1 - x0 + .6, 1, z1 - z0 + .6, (x0 + x1) / 2, h, (z0 + z1) / 2, { c: A2 }); const L = f === 'e' || f === 'w' ? z1 - z0 : x1 - x0, n = Math.round(L / 6); for (let i = 0; i < n; i++) { const u = (i + .5) / n; if (f === 'e' || f === 'w') put('glow', new THREE.BoxGeometry(.1, h * .6, .3), M4(f === 'e' ? x1 + .05 : x0 - .05, h * .45, z0 + (z1 - z0) * u), MG); else put('glow', new THREE.BoxGeometry(.3, h * .6, .1), M4(x0 + (x1 - x0) * u, h * .45, f === 's' ? z1 + .05 : z0 - .05), MG); } };
    // l'avenue des colonnes, depuis l'entrée sud
    for (let z = 110; z > 20; z -= 12) { column(-9, z); column(9, z); }
    block(-48, -18, 70, 118, 10, 'e'); block(18, 48, 70, 118, 10, 'w'); block(-48, -22, 20, 58, 13, 'e'); block(22, 48, 18, 60, 11, 'w');
    // statues gardiennes et monolithes
    for (const [x, z, ry] of [[-14, 14, .3], [14, 14, -.3]]) { B('stone', 3, 2, 3, x, 0, z, { c: A2, hit: 1 }); put('stone', rbox(1.6, 6, 1.2, .5), M4(x, 5, z, 0, ry), A); put('stone', new THREE.SphereGeometry(.9, 12, 8), M4(x, 8.6, z), A); put('glow', new THREE.SphereGeometry(.18, 8, 6), M4(x, 8.7, z + .8), MG); }
    for (const [x, z] of [[-30, 64], [30, 66], [-32, 10], [32, 8], [-20, -8], [20, -10]]) { B('stone', 2, 7, 1.2, x, 0, z, { c: A2, hit: 1, ry: rnd(-.3, .3) }); put('glow', new THREE.BoxGeometry(.1, 5, .1), M4(x, 3.5, z + .65), MG); }
    // le sanctuaire : une grande salle ouverte, trois cristaux d'énergie
    const Z0 = -70, Z1 = -14, X = 30; B('stone', 2, 16, Z1 - Z0, -X, 0, (Z0 + Z1) / 2, { c: A, hit: 1, s: 2.5 }); B('stone', 2, 16, Z1 - Z0, X, 0, (Z0 + Z1) / 2, { c: A, hit: 1, s: 2.5 }); B('stone', 2 * X + 2, 16, 2, 0, 0, Z0, { c: A, hit: 1, s: 2.5 });
    B('stone', X - 4, 16, 2, -X / 2 - 2, 0, Z1, { c: A, hit: 1, s: 2.5 }); B('stone', X - 4, 16, 2, X / 2 + 2, 0, Z1, { c: A, hit: 1, s: 2.5 }); B('stone', 8, 6, 2, 0, 10, Z1, { c: A2 });
    for (let z = Z0 + 8; z < Z1; z += 10) { column(-18, z, 14); column(18, z, 14); }
    for (let x = -X; x <= X; x += 6) beam('stone', V(x, 16, Z0), V(x, 16, Z1), .6, A2);
    B('stone', 14, 1, 10, 0, 0, -58, { c: A2 }); put('glow', new THREE.CylinderGeometry(2.2, 2.6, .3, 24), M4(0, 1.05, -58), MG);
    // ruines éboulées, braseros d'énergie
    for (let i = 0; i < 22; i++) { const x = rnd(-44, 44), z = rnd(-6, 116); if (Math.abs(x) < 12) continue; B('stone', rnd(1, 3), rnd(.6, 2), rnd(1, 3), x, 0, z, { c: A2, hit: 1, ry: rnd(3) }); }
    for (const [x, z] of [[-6, 4], [6, 4], [-6, 60], [6, 60], [-14, -30], [14, -30]]) { cyl('stone', .6, .8, 1.4, x, 0, z, A2, 8); put('glow', new THREE.OctahedronGeometry(.45), M4(x, 1.9, z), MG); col(x, .7, z, 1.4, 1.4, 1.4); }
    [[-4, 100], [4, 84], [-4, 40], [4, 26]].forEach(([x, z]) => barrier(x, z, rnd(-.3, .3)));
    for (const [x, z] of [[-12, 118], [12, 118]]) { B('stone', 2.2, 1, 2.2, x, 0, z, { c: A2, hit: 1 }); const ob = new THREE.CylinderGeometry(.5, 1, 14, 4); put('stone', ob, M4(x, 8, z, 0, Math.PI / 4, 0), A); put('glow', new THREE.OctahedronGeometry(.5), M4(x, 15.4, z), MG); col(x, 7, z, 1.8, 14, 1.8); }
    wreck(6, 50, -.6); pts.huts = [hut(-34, 40, 9, 8, { door: 'e', c: 0x7a6a60 }), hut(35, 92, 9, 8, { door: 'w', c: 0x6e5e56 })];
    col(0, 5, -74, 120, 10, 2); col(-50, 5, 30, 2, 10, 220); col(50, 5, 30, 2, 10, 220); col(0, 5, 122, 120, 10, 2);
    Object.assign(pts, { hold: [0, -40], reach: [0, -20, 9], nodes: [[-14, -52], [14, -52], [0, -64]], ride: [[4, 114, 0, 'quad'], [-4, 114, 0, 'moto']], med: [[-34, 41], [35, 93], [0, 70], [-12, 0], [12, -40], [-22, -60]] });
  }
  // ================= La station orbitale Égide : le hangar et le pont de commandement =================
  function station() {
    const D = 0x3a3f44, L = 0x8a9096;
    // sol du hangar et murs
    B('deck', 90, .1, 170, 0, -.09, 10, { c: 0x9a9ea2, s: 5 });
    for (const [x, z, w, d, f] of [[-44, 10, 2, 170, 'e'], [44, 10, 2, 170, 'w'], [0, -74, 90, 2, 's'], [0, 94, 90, 2, 'n']]) { muet(() => B('deck', w, 16, d, x, 0, z, { c: 0x6a6e72, hit: 1, s: 4 })); SF.push({ k: 'vol', x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h: 16, sides: [f], win: 0, tint: 0x70757a, nocap: 1 }); }
    // grande baie vitrée sur la géante gazeuse (côté est, au-dessus du pont)
    for (let z = -70; z <= 90; z += 10) for (const sx of [-1, 1]) { beam('panel', V(sx * 43, 0, z), V(sx * 38, 16, z), .9, 0x2a2d30); beam('panel', V(sx * 43, 0, z), V(sx * 39, 3, z), 1.3, 0x222528); put('glow', new THREE.BoxGeometry(.6, .25, .6), M4(sx * 38.6, 14.4, z), 0xffa040); if ((z / 10 | 0) % 2) put('glow', new THREE.SphereGeometry(.22, 8, 6), M4(sx * 42.8, 6, z + 5), 0xff2a1a); }
    for (let z = -60; z < 90; z += 20) for (const x of [-18, 0, 18]) put('glow', new THREE.BoxGeometry(3.2, .2, .6), M4(x, 15.2, z), 0xffb060);
    // charpente du toit et champ de force
    for (let z = -70; z <= 90; z += 10) beam('panel', V(-44, 16, z), V(44, 16, z), .7, L); B('deck', 88, .5, 170, 0, 16.3, 10, { c: 0x34373a, s: 6 }); wreck(-14, 34, 1.4);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(88, 168), new THREE.MeshBasicMaterial({ color: 0x3fb6ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -H; m.position.set(0, 16.2, 10); g.add(m); }
    // le hangar : vaisseaux, passerelles, caisses
    parked('truck', -20, 60, H, 1.5); parked('truck', 21, 30, H + .2, 1.5); parked('jeep', -22, 8, -H * .9, 1.4); parked('jeep', 24, 64, H, 1.4); parked('pick', 22, 6, H * .9, 1.3);
    for (const z of [70, 40, 10]) { beam('panel', V(-36, 6, z - 8), V(-36, 6, z + 8), .5, L); for (const zz of [z - 8, z + 8]) beam('panel', V(-36, 0, zz), V(-36, 6, zz), .3, L); muet(() => B('panel', 3, .2, 18, -36, 6, z, { c: D })); for (let i = 0; i < 6; i++) SF.push({ k: 'grille', x: -36, y: 6, z: z - 7.5 + i * 3 }); }
    for (const [x, z, s] of [[8, 74, 1.2], [9.3, 74, 1], [8.6, 75.3, .9], [-8, 50, 1.2], [-6.7, 50, 1], [10, 0, 1.2], [-10, -6, 1.2], [30, 70, 1.1], [32, 50, 1.2], [-30, 30, 1.2], [6, 30, 1.1], [-6, 20, 1.1]]) crate(x, z, s);
    container(30, 84, 0, 0x6a6e72); container(-30, 84, 0, 0x7a5a3a); container(34, -2, H, 0x3a5a7a);
    [[-3, 64, 0], [3, 44, 0], [-4, 24, 0], [4, -4, 0], [-12, -20, H], [12, -20, H]].forEach(a => barrier(...a));
    for (let z = 80; z > -60; z -= 14) { post(-12, z, 0xff4030); post(12, z - 7, 0xffa040); } for (let z = 86; z > -30; z -= 4) for (const x of [-7, 7]) put('glow', new THREE.BoxGeometry(1.4, .02, .25), M4(x, .02, z), 0xffc020);
    text('HANGAR B · ÉGIDE', 10, 1.4, '#ffb060', 0, 12, 93, Math.PI); text('PONT DE COMMANDEMENT', 9, 1.2, '#ffcf7a', 0, 8, -32.9, 0);
    // séparation vers le pont de commandement : une cloison avec trois passages
    for (const [x, w] of [[-34, 20], [0, 32], [34, 20]]) { muet(() => B('deck', w, 16, 2, x, 0, -34, { c: 0x6a6e72, hit: 1, s: 4 })); SF.push({ k: 'vol', x0: x - w / 2, x1: x + w / 2, z0: -35, z1: -33, h: 16, sides: ['n', 's'], win: 0, tint: 0x70757a, nocap: 1 }); } for (const x of [-20, 20]) { put('glow', new THREE.BoxGeometry(6, .2, 2.1), M4(x, 4.4, -34), 0x3fd2ff); }
    // pont de commandement : consoles, deux cœurs de balise, l'estrade du Prélat
    for (const [x, z] of [[-26, -48], [26, -48], [-26, -62], [26, -62], [-10, -44], [10, -44]]) { muet(() => { B('panel', 4, 1.1, 1.6, x, 0, z, { c: D, hit: 1 }); put('glow', new THREE.BoxGeometry(3.6, .9, .05), M4(x, 1.6, z + .5, -.5, 0), 0x4fd0ff); }); SF.push({ k: 'terminal', x, z, ry: 0 }); }
    B('panel', 16, .6, 10, 0, 0, -64, { c: 0x2e3236 }); put('glow', new THREE.BoxGeometry(16.2, .08, 10.2), M4(0, .62, -64), 0xff3fd0);
    pts.huts = [hut(-30, 50, 9, 8, { door: 'e', c: 0x9aa0a6 })];
    Object.assign(pts, { hostages: [[-31, 47], [-28, 52], [8, -46.5], [-8, -46.5]], intel: [[-33, 62], [33, 20], [-8, -14]], reach: [0, -30, 8], relays: [[-16, -58], [16, -58]], varga: [0, -62], ride: [[4, 84, 0, 'quad'], [-6, 84, 0, 'moto']], med: [[-30, 51], [0, 60], [-20, 20], [20, -10], [-30, -54], [30, -54]] });
  }
  // ================= Les six mondes du second acte =================
  function water(x0, x1, z0, z1, c = 0x1d6a78, wall = 1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-H), new THREE.MeshStandardMaterial({ color: c, roughness: .08, metalness: .3, transparent: true, opacity: .9, envMapIntensity: 1.4 })); m.position.set((x0 + x1) / 2, .03, (z0 + z1) / 2); g.add(m); if (wall) col((x0 + x1) / 2, 1, (z0 + z1) / 2, x1 - x0, 2, z1 - z0); }
  function lava(x0, x1, z0, z1) { put('glow', new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-H), M4((x0 + x1) / 2, .05, (z0 + z1) / 2), 0xff5a12); for (let i = 0; i < (x1 - x0) * (z1 - z0) / 40; i++) put('glow', new THREE.CircleGeometry(rnd(.3, 1.2), 8).rotateX(-H), M4(rnd(x0, x1), .07, rnd(z0, z1)), 0xffc040); col((x0 + x1) / 2, 1, (z0 + z1) / 2, x1 - x0, 2, z1 - z0); }
  function rail(x0, x1, z0, z1) { const w = x1 - x0, d = z1 - z0; for (const [cx, cz, ww, dd] of [[(x0 + x1) / 2, z0, w, .08], [(x0 + x1) / 2, z1, w, .08], [x0, (z0 + z1) / 2, .08, d], [x1, (z0 + z1) / 2, .08, d]]) { B('panel', ww, .06, dd, cx, 1.05, cz, { c: 0xd9b22a }); } }
  function tree(x, z, h = 26, r = 1.4) { cyl('rock', r * .55, r, h, x, 0, z, 0x4a3828, 9); for (let i = 0; i < 5; i++) { const a = rnd(7); beam('rock', V(x, rnd(1, 2), z), V(x + Math.cos(a) * r * 2.4, 0, z + Math.sin(a) * r * 2.4), r * .28, 0x3e2e22); } for (let i = 0; i < 4; i++) { const s = rnd(5, 9); put('hab', new THREE.SphereGeometry(s, 12, 8), M4(x + rnd(-4, 4), h + rnd(-2, 4), z + rnd(-4, 4), 0, 0, 0, 1, .45, 1), new THREE.Color(0x1f4a26).multiplyScalar(rnd(.7, 1.2))); } col(x, h / 2, z, r * 2, h, r * 2); }
  function shroom(x, z, c = 0x3fffd0) { const h = rnd(.8, 2.2); cyl('hab', .08, .12, h, x, 0, z, 0x3a5a4a, 6); put('glow', new THREE.SphereGeometry(rnd(.3, .6), 10, 6, 0, Math.PI * 2, 0, H), M4(x, h, z), c); }
  function tour(x, z, w, d, h, c = 0x3a4048, glow = 0x7fd8ff) { B('panel', w, h, d, x, 0, z, { c, hit: 1, s: 4 }); for (let y = 4; y < h - 2; y += 3.4) for (const [px, pz, rw, rd] of [[x, z + d / 2 + .02, w * .86, .05], [x, z - d / 2 - .02, w * .86, .05], [x + w / 2 + .02, z, .05, d * .86], [x - w / 2 - .02, z, .05, d * .86]]) if (rnd() < .8) put('glow', new THREE.BoxGeometry(rw, .5, rd), M4(px, y, pz), new THREE.Color(glow).multiplyScalar(rnd(.4, 1))); put('panel', rbox(w * .6, 2, d * .6, .2), M4(x, h + 1, z), 0x2a2e34); }

  // particules autour de la caméra : neige, lucioles, braises, étincelles, embruns
  function nuee(n, col, size, R, H0, H1, move, add = true) { const P = new Float32Array(n * 3), S = []; for (let i = 0; i < n; i++) { P[i * 3] = rnd(-R, R); P[i * 3 + 1] = rnd(H0, H1); P[i * 3 + 2] = rnd(-R, R); S.push(rnd(0, 6.3)); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); const pt = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size, transparent: true, opacity: .85, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: false })); pt.frustumCulled = false; g.add(pt);
    ANIM.push((dt, cp, t) => { pt.position.set(cp.x, 0, cp.z); for (let i = 0; i < n; i++) { const k = i * 3; move(P, k, dt, t, S[i]); for (const a of [0, 2]) { if (P[k + a] > R) P[k + a] -= 2 * R; if (P[k + a] < -R) P[k + a] += 2 * R; } if (P[k + 1] < H0) P[k + 1] = H1; if (P[k + 1] > H1) P[k + 1] = H0; } geo.attributes.position.needsUpdate = true; }); }
  function details(zone) {
    if (zone === 'glace') { nuee(900, 0xffffff, .09, 28, 0, 14, (P, k, dt, t, s) => { P[k] += (1.6 + Math.sin(t + s)) * dt; P[k + 1] -= .9 * dt; P[k + 2] += Math.cos(t * .7 + s) * .4 * dt; }, false);
      for (const [x, z, r] of [[-34, 96, 9], [30, -6, 7], [-38, -10, 6]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28).rotateX(-H), new THREE.MeshStandardMaterial({ color: 0xbfe2f0, roughness: .05, metalness: .2, envMapIntensity: 1.6 })); m.position.set(x, .02, z); g.add(m); } // lacs gelés
      for (let i = 0; i < 18; i++) { const x = rnd(-50, 50), z = rnd(-70, 130); if (Math.abs(x) < 8) continue; beam('panel', V(x, 0, z), V(x + rnd(-.3, .3), rnd(1.4, 2.4), z), .05, 0xd9662a); } // jalons
      for (let i = 0; i < 6; i++) { const x = rnd(-40, 40), z = rnd(-20, 120); if (Math.abs(x) < 10) continue; put('panel', rbox(1.2, .5, .8, .1), M4(x, .25, z, 0, rnd(3), .3), 0xd9b22a); } }
    if (zone === 'ocean') { nuee(300, 0xdff6ff, .07, 26, 0, 4, (P, k, dt, t, s) => { P[k] += 3 * dt; P[k + 1] += (Math.sin(t * 2 + s) * .6) * dt; }, false);
      for (let i = 0; i < 14; i++) { const x = rnd(-80, 80), z = rnd(-110, 190); if (Math.abs(x) < 60 && z > -80 && z < 146) continue; cyl('panel', .5, .6, 1.6, x, -.4, z, 0xd9662a, 10); put('glow', new THREE.SphereGeometry(.18, 8, 6), M4(x, 1.4, z), 0xff3020); } // bouées
      for (const z of [10, 70, 120]) beam('panel', V(-56, .8, z), V(56, .8, z), .14, 0x5a6066); // conduites
      const sw = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1).rotateX(-H), new THREE.MeshBasicMaterial({ map: canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(200,240,255,${Math.random() * .35})`; c.lineWidth = 1 + Math.random() * 2; c.beginPath(); const x = Math.random() * w, y = Math.random() * h; c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 4, x + 24, y); c.stroke(); } }, true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })); sw.material.map.wrapS = sw.material.map.wrapT = THREE.RepeatWrapping; sw.material.map.repeat.set(90, 90); sw.position.set(0, -.35, 40); g.add(sw); ANIM.push((dt) => { sw.material.map.offset.x += dt * .02; sw.material.map.offset.y += dt * .008; }); } // houle
    if (zone === 'orbitale') { nuee(120, 0x9fe8ff, .12, 30, 6, 30, (P, k, dt, t, s) => { P[k + 2] -= 6 * dt; });
      for (let z = -50; z < 140; z += 24) for (const x of [-15.5, 15.5]) { B('panel', 1.6, .9, 1.6, x, 0, z, { c: 0x3a3e44, hit: 1 }); put('hab', new THREE.SphereGeometry(1.1, 10, 8), M4(x, 1.9, z), 0x2f6a3a); } // jardinières
      for (let i = 0; i < 6; i++) { const z = -40 + i * 32, x = i % 2 ? 14 : -14; const m = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), new THREE.MeshBasicMaterial({ color: [0x3fd8ff, 0xff5ad8, 0xffb35a][i % 3], transparent: true, opacity: .35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.position.set(x, 9, z); m.rotation.y = x > 0 ? -H : H; g.add(m); ANIM.push((dt, cp, t) => { m.material.opacity = .25 + .15 * Math.sin(t * 2 + i); }); } // hologrammes
      for (let z = -60; z < 140; z += 8) put('glow', new THREE.BoxGeometry(.2, .03, 3), M4(0, .04, z), 0x3fd8ff); } // marquage de l'avenue
    if (zone === 'jungle') { nuee(260, 0xb8ff6a, .14, 30, .4, 6, (P, k, dt, t, s) => { P[k] += Math.sin(t * .8 + s) * .5 * dt; P[k + 1] += Math.cos(t * 1.3 + s) * .3 * dt; P[k + 2] += Math.cos(t * .6 + s * 2) * .5 * dt; });
      for (let i = 0; i < 60; i++) { const x = rnd(-56, 56), z = rnd(-70, 140); if (Math.abs(x) < 5) continue; beam('hab', V(x, rnd(14, 26), z), V(x + rnd(-.5, .5), rnd(2, 7), z + rnd(-.5, .5)), .05, 0x2a4a22); } // lianes
      for (let i = 0; i < 90; i++) { const x = rnd(-58, 58), z = rnd(-76, 142); if (Math.abs(x) < 4) continue; for (let k = 0; k < 3; k++) put('hab', new THREE.PlaneGeometry(1.6, .9).rotateX(-.9), M4(x, .4, z, 0, k * 2.1 + rnd(), 0), new THREE.Color(0x2e6a2a).multiplyScalar(rnd(.6, 1.3))); } } // fougères
    if (zone === 'epave') { nuee(160, 0xffb050, .06, 22, .2, 10, (P, k, dt, t, s) => { P[k + 1] -= 4 * dt; P[k] += Math.sin(s) * dt; });
      for (let i = 0; i < 40; i++) { const x = rnd(-42, 42), z = rnd(-76, 140); beam('panel', V(x, 13, z), V(x + rnd(-1, 1), rnd(4, 9), z + rnd(-1, 1)), .03, 0x1a1a1a); } // câbles
      for (let i = 0; i < 12; i++) { const z = -70 + i * 18, x = i % 2 ? 43.4 : -43.4; const l = new THREE.Mesh(new THREE.BoxGeometry(.2, .4, .6), new THREE.MeshBasicMaterial({ color: 0xff2010, toneMapped: false })); l.position.set(x, 6, z); g.add(l); ANIM.push((dt, cp, t) => { l.visible = Math.sin(t * 3 + i) > 0; }); } // feux d'alerte
      for (let i = 0; i < 10; i++) { const z = rnd(-70, 140); beam('panel', V(-44, rnd(2, 10), z), V(-30 + rnd(0, 8), 0, z + rnd(-4, 4)), .25, 0x3a3e44); } } // tuyaux arrachés
    if (zone === 'volcan') { nuee(500, 0xff7a2a, .1, 30, 0, 18, (P, k, dt, t, s) => { P[k + 1] += (1.2 + Math.sin(s) * .5) * dt; P[k] += Math.sin(t + s) * .6 * dt; });
      for (let i = 0; i < 40; i++) { const x = rnd(-56, 56), z = rnd(-76, 140); if (Math.abs(x) < 10 || Math.abs(z - 59) < 8 || Math.abs(z - 109) < 8) continue; put('rock', new THREE.ConeGeometry(rnd(.3, .9), rnd(1.5, 4), 5), M4(x, 1, z, rnd(-.2, .2), rnd(3), rnd(-.2, .2)), 0x141214); } // aiguilles d'obsidienne
      for (const [x, z] of [[-30, 40], [30, 20], [-20, 80], [40, 90]]) { put('glow', new THREE.CircleGeometry(1.4, 10).rotateX(-H), M4(x, .06, z), 0xff6a1a); col(x, .5, z, 2.6, 1, 2.6); } } // fumerolles
  }
  function glace() { // lune glacée Tessaly : plaine gelée, falaises, base de recherche ensevelie
    for (let i = 0; i < 46; i++) { const x = rnd(-58, 58), z = rnd(-78, 140); if (Math.abs(x) < 12 || (z < -20 && Math.abs(x) < 34)) continue; rnd() < .6 ? rock(x, z, rnd(2, 5), 0xcfe2ec, rnd(.6, 1.5)) : crystal(x, z, rnd(1, 2.2), 0xa8e8ff); }
    for (const [x, z, s] of [[-70, 20, 16], [72, 60, 18], [-74, 110, 15], [70, -40, 16], [-72, -60, 14]]) rock(x, z, s, 0xb8d0dc, 2.4);
    for (let i = 0; i < 26; i++) put('hab', new THREE.SphereGeometry(rnd(2, 5), 12, 6, 0, Math.PI * 2, 0, H), M4(rnd(-55, 55), -.4, rnd(-70, 140), 0, rnd(3), 0, 1, .25, 1), 0xf2f6f8);
    hab(-14, 14, -66, -48, 7, { sign: 'BASE TESSALY', sf: 's', acc: 0xd9662a }); hab(-32, -18, -58, -40, 5, { acc: 0x2a8fd9 }); hab(18, 32, -60, -42, 5, { acc: 0xd9b22a }); dome(-24, -72, 6, 0xf4f6f8); dome(24, -74, 5);
    radar(-36, -30, 2.6); radar(36, -28, 2); tower(-40, -64); tower(40, -64); lz(0, -30, 7); wreck(8, 30, .8); wreck(-14, 74, -.4);
    for (const [x, z] of [[-6, -20], [6, -16], [-8, 20], [9, 50], [-6, 90]]) post(x, z, 0xbfe8ff); [[-4, 60, 0], [6, 40, H], [-8, 4, .3], [10, -6, -.2]].forEach(a => barrier(...a));
    for (const [x, z, r] of [[-20, 10, 0], [22, 24, H], [-24, 64, 0], [20, 94, H], [-4, 110, .3]]) container(x, z, r, [0xd9662a, 0x2a5a8a, 0xe8e8e4][rnd(3) | 0]); crate(-6, 120, 1.1); crate(6, 30, 1.1); crate(-10, -24, 1.1);
    for (let i = 0; i < 4; i++) { cyl('panel', .8, .8, 2.6, -30 + i * 4, 0, 40, 0x9aa4aa, 14); put('glow', new THREE.BoxGeometry(.6, 1.6, .05), M4(-30 + i * 4, 1.3, 40.82), 0x7fe0ff); col(-30 + i * 4, 1.3, 40, 1.6, 2.6, 1.6); } // capsules cryogéniques
    lz(0, 128, 8); dropship(-14, 128, .3); pts.huts = [hut(30, 60, 9, 8, { door: 'w', c: 0xe0e6ea })];
    col(0, 5, -82, 130, 10, 2); col(-62, 5, 30, 2, 10, 230); col(62, 5, 30, 2, 10, 230); col(0, 5, 144, 130, 10, 2);
    Object.assign(pts, { reach: [0, -40, 9], hostages: [[-38, -48], [38, -50], [-8, -75], [10, -76]], intel: [[-30, 40], [20, 94], [-36, -30], [36, -28]], ride: [[6, 124, 0, 'quad'], [-4, 120, 0, 'jeep']], med: [[30, 61], [0, 60], [-20, 10], [10, -20], [-30, -40]] });
  }
  function ocean() { // planète océan Thalassa : plateformes sur pilotis au-dessus de la houle
    const decks = [[-8, 8, -70, 142], [-56, 56, 78, 100], [-56, 56, 18, 40], [-56, 56, -60, -26], [-56, -36, -26, 78], [36, 56, -26, 78]];
    for (const [x0, x1, z0, z1] of decks) { B('deck', x1 - x0, .06, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, { c: 0x8a9096, s: 3 }); for (let x = x0 + 2; x < x1; x += 10) for (let z = z0 + 2; z < z1; z += 10) cyl('panel', .5, .6, 10, x, -10, z, 0x3a4248, 8); }
    for (const [x0, x1, z0, z1] of [[-60, -8, 100, 146], [8, 60, 100, 146], [-36, -8, 40, 78], [8, 36, 40, 78], [-36, -8, -26, 18], [8, 36, -26, 18], [-60, -8, -80, -60], [8, 60, -80, -60]]) { water(x0, x1, z0, z1); rail(x0, x1, z0, z1); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-H), new THREE.MeshStandardMaterial({ color: 0x1a5866, roughness: .1, metalness: .3, envMapIntensity: 1.4 })); m.position.set(0, -.4, 40); g.add(m); }
    hab(-50, -38, 80, 98, 6, { sign: 'POMPAGE', acc: 0x2a8fd9 }); hab(38, 50, 82, 98, 7, { acc: 0xd9662a }); hab(-50, -36, 20, 38, 8, { sign: 'LABO MARIN', acc: 0x3fae6a }); hab(36, 52, 22, 38, 6, { acc: 0xd9b22a });
    lz(0, -44, 11); text('PLATEFORME D’APPONTAGE', 7, 1.2, '#ffcf7a', 0, 1.4, -31, 0); radar(-48, -50, 3); radar(48, -52, 2.4); tower(-50, -30, 9); tower(50, -30, 9);
    for (let i = 0; i < 2; i++) { const x = i ? 44 : -44; beam('panel', V(x, 0, 60), V(x, 22, 60), .5, 0xd9b22a); beam('panel', V(x, 22, 60), V(x + (i ? -14 : 14), 24, 60), .4, 0xd9b22a); } // grues
    for (const [x, z, r] of [[-20, 90, 0], [22, 86, H], [-22, 28, H], [20, 30, 0], [-30, -40, 0], [30, -46, H]]) container(x, z, r, [0x8a4a2a, 0x2a5a8a, 0x5a6a3a][rnd(3) | 0]); for (const [x, z] of [[-4, 120], [5, 60], [-5, 0], [4, -14]]) barrier(x, z, rnd() < .5 ? 0 : H);
    crate(-6, 132, 1.1); crate(6, 60, 1.1); crate(-6, -20, 1.1); pts.huts = [hut(46, 0, 9, 8, { door: 'w', c: 0xc8ccd0 })];
    col(0, 5, -72, 130, 10, 2); col(-58, 5, 40, 2, 10, 230); col(58, 5, 40, 2, 10, 230); col(0, 5, 146, 130, 10, 2);
    Object.assign(pts, { intel: [[-44, 72], [46, 12], [-46, -10], [46, 60]], hold: [0, -44], ride: [[4, 136, 0, 'quad']], med: [[46, 1], [0, 90], [-30, 30], [30, -40]] });
  }
  function orbitale() { // cité orbitale Hélios : avenues sous la verrière, tours éclairées
    const T = [[-34, -20], [20, 34]]; for (const [x0, x1] of T) for (let z = -60; z < 140; z += 22) { const h = rnd(16, 46); tour((x0 + x1) / 2, z + 8, x1 - x0, 15, h, [0x3a4048, 0x46505a, 0x2e3440][rnd(3) | 0], [0x7fd8ff, 0xffb35a, 0xff6ad5][rnd(3) | 0]); }
    for (const z of [-30, 30, 90]) for (const x of [-48, 48]) tour(x, z, 12, 20, rnd(10, 24), 0x40464e, 0x9fe8ff);
    const S = ['HÉLIOS', 'TRANSIT', 'MARCHÉ', 'HOSPICE', 'ARCHIVES', 'DOCKS']; S.forEach((t, i) => text(t, 5, 1, ['#7fd8ff', '#ffb35a', '#ff6ad5'][i % 3], i % 2 ? 19.8 : -19.8, 5, -50 + i * 33, i % 2 ? -H : H));
    for (let z = -60; z < 140; z += 16) { post(-12, z, 0x9fd8ff); post(12, z + 8, 0xffd090); } for (const [x, z] of [[-6, 100], [6, 70], [-6, 40], [6, 10], [-6, -20]]) barrier(x, z, H);
    { const m = new THREE.Mesh(new THREE.SphereGeometry(190, 40, 16, 0, Math.PI * 2, 0, H * .9), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: .05, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: true })); m.position.set(0, -30, 40); g.add(m); }
    cellmod(36, 50, 104, 122, 'w', 1, { jail: 1, c: 0x6a7078, sign: 'DÉTENTION' }); pts.key = [0, 60]; pts.jailName = 'Bloc de détention'; pts.jailSay = 'On a le badge. Le bloc de détention, côté est.';
    parked('van', -8, 128, 0); parked('jeep', 8, -40, H); wreck(-2, 50, .2); lz(0, 132, 7); crate(-6, 120, 1.1); crate(6, 20, 1.1); crate(-6, -40, 1.1); pts.huts = [hut(-44, 60, 9, 8, { door: 'e', c: 0x9aa0a6 })];
    col(0, 5, -72, 120, 10, 2); col(-56, 5, 40, 2, 10, 230); col(56, 5, 40, 2, 10, 230); col(0, 5, 146, 120, 10, 2);
    Object.assign(pts, { boss: [[0, -50], [0, 30], [0, 110], [0, 30]], ride: [[4, 136, 0, 'jeep'], [-5, 136, 0, 'moto']], med: [[-44, 61], [0, 90], [0, 10], [-10, -50]] });
  }
  function jungle() { // jungle de Verdance : arbres géants, plantes lumineuses, ruines khar
    for (let i = 0; i < 34; i++) { const x = rnd(-56, 56), z = rnd(-70, 140); if (Math.abs(x) < 10 || Math.hypot(x, z + 46) < 20) continue; tree(x, z, rnd(20, 34), rnd(1.1, 2)); }
    for (let i = 0; i < 140; i++) { const x = rnd(-58, 58), z = rnd(-76, 142); if (Math.abs(x) < 4) continue; shroom(x, z, rnd() < .6 ? 0x3fffd0 : 0xff5ad8); }
    for (let i = 0; i < 30; i++) put('hab', new THREE.SphereGeometry(rnd(1, 2.4), 10, 6), M4(rnd(-56, 56), .2, rnd(-70, 140), 0, 0, 0, 1, .5, 1), new THREE.Color(0x2a5a2a).multiplyScalar(rnd(.6, 1.2)));
    for (const [x, z, w, d, h] of [[-26, 20, 10, 3, 4], [24, 60, 3, 12, 5], [-30, 96, 12, 3, 3.5], [26, -10, 8, 3, 4.5], [-20, -30, 3, 10, 5]]) { B('alien', w, h, d, x, 0, z, { c: 0x6a5a52, hit: 1, s: 3 }); put('glow', new THREE.BoxGeometry(w * .8, .12, d + .02), M4(x, h * .7, z), 0xff5ad8); }
    const x = 0, z = -46; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) beam('alien', V(x + a * 3, 0, z + b * 3), V(x, 26, z), .4, 0x4a3a40); put('glow', new THREE.SphereGeometry(.8, 12, 8), M4(x, 26.5, z), 0xff3020); cyl('alien', 3.6, 4.2, 1.4, x, 0, z, 0x3a2a32, 8); col(x, 6, z, 7, 12, 7); // relais khar
    for (const [rx, rz] of [[-32, -56], [32, -60]]) { put('ruche', new THREE.SphereGeometry(5, 16, 10, 0, Math.PI * 2, 0, H * 1.1), M4(rx, -.6, rz), 0x6a4a3a); put('glow', new THREE.SphereGeometry(1.3, 12, 8), M4(rx, 4.2, rz), 0xff6a2a); col(rx, 2.5, rz, 8, 5, 8); }
    lz(0, 128, 8); wreck(-6, 100, 1.1); for (const [xx, zz, r] of [[-10, 116, H], [12, 70, 0], [-12, 30, 0]]) container(xx, zz, r, 0x5a6a3a); crate(-6, 124, 1.1); crate(6, 20, 1.1); crate(-6, -26, 1.1); pts.huts = [hut(30, 110, 9, 8, { door: 'w', c: 0x6a7a5a })];
    col(0, 5, -80, 130, 10, 2); col(-60, 5, 30, 2, 10, 230); col(60, 5, 30, 2, 10, 230); col(0, 5, 144, 130, 10, 2);
    Object.assign(pts, { reach: [0, -40, 12], relays: [[-32, -56], [32, -60]], boss: [[0, -30], [-30, -40], [0, -64], [30, -40]], ride: [[4, 132, 0, 'quad'], [-4, 130, 0, 'moto']], med: [[30, 111], [0, 80], [-20, 40], [20, 0], [-10, -20]] });
  }
  function epave() { // épave du croiseur Atlas : coursives, hangar éventré, réacteurs
    B('deck', 90, .06, 230, 0, 0, 30, { c: 0x6a7076, s: 3 });
    for (const [x0, x1, z0, z1] of [[-46, -44, -80, 140], [44, 46, -80, 140]]) B('panel', x1 - x0, 14, z1 - z0, (x0 + x1) / 2, 0, (z0 + z1) / 2, { c: 0x4a5058, hit: 1, s: 3 });
    for (const z of [100, 50, 0, -40]) { B('panel', 30, 9, 1.2, -29, 0, z, { c: 0x50565e, hit: 1, s: 3 }); B('panel', 30, 9, 1.2, 29, 0, z, { c: 0x50565e, hit: 1, s: 3 }); B('panel', 28, 2, 1.2, 0, 7, z, { c: 0x50565e }); put('glow', new THREE.BoxGeometry(12, .2, .3), M4(0, 6.8, z + .7), 0xff8a3a); }
    for (let z = -70; z < 140; z += 8) { beam('panel', V(-44, 13, z), V(44, 13, z), .25, 0x3a3e44); if (rnd() < .5) put('glow', new THREE.BoxGeometry(3, .15, .5), M4(rnd(-30, 30), 12.6, z), 0xfff0d0); }
    for (let i = 0; i < 26; i++) put('panel', new THREE.BoxGeometry(rnd(1, 4), rnd(.1, 1.4), rnd(1, 4)), M4(rnd(-40, 40), .1, rnd(-70, 140), rnd(-.4, .4), rnd(3), rnd(-.4, .4)), 0x2a2c30);
    for (const [x, z] of [[-30, -20], [30, -24], [0, -56]]) { cyl('panel', 3, 3.4, 9, x, 0, z, 0x3a4048, 16); for (let k = 0; k < 4; k++) put('glow', new THREE.TorusGeometry(3.45, .12, 6, 28).rotateX(H), M4(x, 1.5 + k * 2, z), 0x5fd0ff); col(x, 4.5, z, 7, 9, 7); }
    put('glow', new THREE.BoxGeometry(18, 3, .3), M4(0, 9, -76), 0x9fd8ff); text('PASSERELLE', 6, 1, '#9fd8ff', 0, 11.2, -75.6, 0); B('panel', 20, 1.4, 6, 0, 0, -70, { c: 0x4a5058, hit: 1 });
    for (const [x, z, r] of [[-20, 120, 0], [22, 110, H], [-24, 70, H], [24, 30, 0], [-26, -6, 0]]) container(x, z, r, [0x8a4a2a, 0x2a5a8a][rnd(2) | 0]); for (const [x, z] of [[-5, 80], [6, 26], [-6, -10]]) barrier(x, z, 0); wreck(10, 80, .3); dropship(-24, 130, .4);
    crate(-6, 124, 1.1); crate(6, 40, 1.1); crate(-6, -30, 1.1); pts.huts = [hut(-34, 26, 9, 8, { door: 'e', c: 0x8a9096 })];
    col(0, 5, -80, 100, 10, 2); col(0, 5, 144, 100, 10, 2);
    Object.assign(pts, { nodes: [[-30, -14], [30, -18], [0, -50]], reach: [0, -66, 7], ride: [[6, 132, 0, 'quad']], med: [[-34, 27], [0, 100], [20, 60], [-20, 10], [0, -40]] });
  }
  function volcan() { // monde volcanique Ignis : coulées de lave, basalte, forteresse khar
    lava(-60, -14, 54, 64); lava(14, 60, 54, 64); lava(-60, -24, -8, 0); lava(24, 60, -8, 0); lava(-60, -7, 104, 114); lava(7, 60, 104, 114); B('panel', 14, .25, 12, 0, 0, 109, { c: 0x3a3634 }); for (const x of [-7, 7]) B('panel', .1, .08, 12, x, 1.05, 109, { c: 0xd9b22a });
    for (let i = 0; i < 50; i++) { const x = rnd(-58, 58), z = rnd(-78, 140); if (Math.abs(x) < 12 || Math.abs(z - 59) < 9 || Math.abs(z + 4) < 8) continue; rock(x, z, rnd(1.5, 4.5), 0x2a2624, rnd(.8, 2.2)); }
    for (const [x, z, s] of [[-74, 30, 18], [74, 70, 20], [-72, 120, 16], [74, -40, 18]]) { rock(x, z, s, 0x1e1a18, 2.6); put('glow', new THREE.ConeGeometry(s * .25, s * .4, 8), M4(x, s * 2.4, z), 0xff4a10); }
    for (const [x0, x1] of [[-40, -10], [10, 40]]) { B('alien', x1 - x0, 12, 3, (x0 + x1) / 2, 0, -60, { c: 0x3a2a30, hit: 1, s: 3 }); } for (const x of [-40, -10, 10, 40]) { cyl('alien', 2.2, 2.8, 18, x, 0, -60, 0x3a2a32, 8); put('glow', new THREE.ConeGeometry(1.4, 4, 8), M4(x, 20, -60), 0xff3a8a); col(x, 9, -60, 5, 18, 5); }
    portal(0, -66); for (const [x, z] of [[-16, -40], [16, -40]]) { cyl('alien', 1, 1.2, 3, x, 0, z, 0x4a3a40, 8); put('glow', new THREE.SphereGeometry(.9, 12, 8), M4(x, 3.6, z), 0xff3a8a); col(x, 1.5, z, 2.4, 3, 2.4); }
    for (const [x, z, l, r] of [[-6, 80, 6, H], [6, 40, 6, H], [-8, 20, 6, 0], [8, -20, 6, 0]]) sandbags(x, z, l, r); wreck(-8, 130, .6); lz(0, 132, 8); crate(-6, 124, 1.1); crate(6, 30, 1.1); crate(-6, -28, 1.1); crate(10, -50, 1.1);
    pts.huts = [hut(30, 100, 9, 8, { door: 'w', c: 0x4a4440 })];
    col(0, 5, -82, 130, 10, 2); col(-62, 5, 30, 2, 10, 230); col(62, 5, 30, 2, 10, 230); col(0, 5, 144, 130, 10, 2);
    Object.assign(pts, { boss: [[0, 90], [0, 40], [0, -20], [0, 40]], relays: [[-16, -40], [16, -40]], varga: [0, -52], rush: [[0, 108, 'le pont de basalte'], [0, 30, 'le camp'], [0, -36, 'la forteresse']], crates: [[-6, 124], [6, 30], [-6, -28], [10, -50]], ride: [[4, 136, 0, 'quad']], med: [[30, 101], [0, 80], [-20, 30], [20, -20], [0, -30]] });
  }

}
