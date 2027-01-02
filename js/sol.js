// Micro-vie au sol (100 % décoratif, sans collision) : décalques (taches, fissures, feuilles, plaques d'égout, grilles, mousse, papiers, sable)
// et touffes d'herbe entre les pavés et au pied des murs. Tout vient d'une seule texture dessinée ici ; une instance pour les décalques, une pour l'herbe.
// Placement par un générateur isolé (graine = carte), seulement sur le sol libre : aucune boîte ajoutée, aucun tirage aléatoire de la ville consommé.
import * as THREE from 'three';

const CEL = 4, TX = 1024, PAS = TX / CEL;
// familles de cartes : poids des décalques (index de case) et densité d'herbe
const FAM = {
  alp: { w: { 0: 2, 1: 3, 2: 2, 3: 1, 4: 2, 5: 1.2, 6: 1, 7: .5, 12: 1 }, herbe: 1, teinteH: 0x6e8a3c },
  urb: { w: { 0: 2, 1: 3, 2: 2, 4: 1.5, 5: 1.2, 6: 1, 7: 1, 12: 1 }, herbe: .4, teinteH: 0x6a8440 },
  med: { w: { 0: 2, 1: 2, 2: 2, 3: 2, 5: 1, 6: 1.2, 9: 3, 12: 1.5 }, herbe: .25, teinteH: 0xa39a58 },
  nyc: { w: { 0: 3, 1: 3, 2: 2, 3: 1.5, 5: 1.5, 6: 1, 8: 2.5, 10: 1.5 }, herbe: 0, teinteH: 0x6e8a3c },
  kyo: { w: { 1: 1.5, 2: 1, 4: 3, 5: .6, 6: 2, 7: 1, 12: 2 }, herbe: .9, teinteH: 0x5e7e3a },
  // ORION : usure, taches d'huile, plaques boulonnées, grilles, marquages techniques, gravillons et débris légers
  col: { w: { 0: 2.5, 1: 3, 2: 1.5, 6: 1.2, 12: 1.5, 14: 1.2, 15: 1.4, 9: 1 }, herbe: .15, teinteH: 0x8a8458 },
  des: { w: { 0: 1.5, 1: 2, 2: 1.5, 9: 3.5, 12: 2.5, 14: .8, 15: .8 }, herbe: .05, teinteH: 0x9a8a5a },
  tem: { w: { 1: 2.5, 2: 2.5, 9: 3, 12: 3, 0: .6 }, herbe: .2, teinteH: 0x8a8050 },
  sta: { w: { 0: 3, 1: 2.5, 2: .8, 6: 1.5, 14: 2, 15: 2.2, 12: .6 }, herbe: 0, teinteH: 0x6e8a3c },
  gla: { w: { 1: 1.5, 2: 2.5, 3: 1.5, 12: 2, 15: 1, 14: .8, 0: 1 }, herbe: 0, teinteH: 0x6e8a3c },
  oce: { w: { 0: 3, 1: 2, 3: 2, 6: 1.6, 14: 1.6, 15: 2, 12: .8 }, herbe: 0, teinteH: 0x6e8a3c },
  jun: { w: { 1: 2, 2: 1, 4: 3, 7: 3, 12: 1.5, 0: .8, 15: .6 }, herbe: 1.2, teinteH: 0x4e6e34 },
  epa: { w: { 0: 3, 1: 2.5, 2: 2, 12: 3, 15: 1.5, 14: .8, 6: 1 }, herbe: .05, teinteH: 0x7a7a50 },
  vol: { w: { 0: 1.5, 1: 3, 2: 3, 12: 3.5, 15: .8, 14: .6 }, herbe: 0, teinteH: 0x6e8a3c },
};
const FAM_DE = { colonie: 'col', desert: 'des', temple: 'tem', station: 'sta', glace: 'gla', ocean: 'oce', orbitale: 'sta', jungle: 'jun', epave: 'epa', volcan: 'vol', town: 'alp', besac: 'alp', belf: 'alp', mont: 'alp', orn: 'alp', mort: 'alp', mout: 'alp', vau: 'alp', kra: 'urb', ita: 'med', alg: 'med', tun: 'med', val: 'med', adria: 'med', nyc: 'nyc', kyo: 'kyo' };

function atlas() {
  const c = document.createElement('canvas'); c.width = c.height = TX; const g = c.getContext('2d');
  let sd = 97; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const cell = (i, f) => { g.save(); g.translate((i % CEL) * PAS, Math.floor(i / CEL) * PAS); g.beginPath(); g.rect(0, 0, PAS, PAS); g.clip(); f(); g.restore(); };
  const tache = (col, n, rmax, a) => { for (let k = 0; k < n; k++) { const x = PAS / 2 + (r() - .5) * PAS * .5, y = PAS / 2 + (r() - .5) * PAS * .5, rr = rmax * (.3 + r() * .7), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(0, 0, PAS, PAS); } };
  cell(0, () => tache('22,20,18', 9, 70, .7));                                            // tache d'huile
  cell(1, () => tache('60,50,38', 14, 80, .5));                                           // salissure
  cell(2, () => { g.strokeStyle = 'rgba(25,22,20,.8)'; g.lineWidth = 2.2; for (let k = 0; k < 3; k++) { g.beginPath(); let x = 20 + r() * 40, y = 30 + r() * 200; g.moveTo(x, y); for (let s = 0; s < 9; s++) { x += 18 + r() * 14; y += (r() - .5) * 40; g.lineTo(x, y); } g.stroke(); g.lineWidth = 1.2; } });   // fissures
  cell(3, () => { tache('190,184,170', 6, 90, .35); tache('90,84,76', 3, 40, .25); });     // flaque sèche (auréole claire)
  cell(4, () => { for (let k = 0; k < 26; k++) { const x = 30 + r() * 196, y = 30 + r() * 196, a = r() * 6.28; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = ['#7a5e44', '#8c7252', '#65503c', '#857a5a'][k % 4] /* feuilles mortes sourdes */; g.beginPath(); g.ellipse(0, 0, 14, 7, 0, 0, 6.28); g.fill(); g.restore(); } });   // feuilles mortes
  cell(5, () => { g.fillStyle = '#2e2c2a'; g.beginPath(); g.arc(128, 128, 96, 0, 6.28); g.fill(); g.strokeStyle = '#1a1918'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#4a4744'; g.lineWidth = 5; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(60, 128 + k * 14); g.lineTo(196, 128 + k * 14); g.stroke(); } });   // plaque d'égout en fonte
  cell(6, () => { g.fillStyle = '#34322f'; g.fillRect(48, 88, 160, 80); g.fillStyle = '#0c0b0a'; for (let k = 0; k < 8; k++) g.fillRect(58 + k * 19, 96, 9, 64); });   // grille de caniveau
  cell(7, () => tache('54,70,38', 16, 55, .5));   // mousse (sourde)                                            // mousse
  cell(8, () => { for (let k = 0; k < 6; k++) { g.save(); g.translate(50 + r() * 156, 50 + r() * 156); g.rotate(r() * 6.28); g.fillStyle = ['#e8e4da', '#d8cfa8', '#c8d0d8'][k % 3]; g.fillRect(-18, -12, 36, 24); g.restore(); } });   // papiers
  cell(9, () => tache('200,180,140', 12, 90, .4));                                         // sable
  cell(10, () => { g.fillStyle = '#3a3836'; g.beginPath(); g.arc(128, 128, 90, 0, 6.28); g.fill(); g.fillStyle = '#121110'; for (let a = 0; a < 6.28; a += .52) for (let rr = 24; rr < 84; rr += 18) { g.beginPath(); g.arc(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr, 5, 0, 6.28); g.fill(); } });   // bouche à grille ronde (New York)
  cell(11, () => { const gr = g.createLinearGradient(0, 0, 0, PAS); gr.addColorStop(0, 'rgba(40,34,28,.6)'); gr.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = gr; g.fillRect(0, 0, PAS, PAS); });   // pied de mur
  cell(12, () => { for (let k = 0; k < 220; k++) { const v = 90 + r() * 90 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},.9)`; g.beginPath(); g.arc(20 + r() * 216, 20 + r() * 216, 2 + r() * 4, 0, 6.28); g.fill(); } });   // gravillons
  cell(13, () => { for (let k = 0; k < 34; k++) { const x = 20 + r() * 216; g.strokeStyle = `rgba(${200 + r() * 55 | 0},${220 + r() * 35 | 0},${150 + r() * 60 | 0},1)`; g.lineWidth = 3 + r() * 3; g.beginPath(); g.moveTo(x, PAS); g.quadraticCurveTo(x + (r() - .5) * 30, PAS * .5, x + (r() - .5) * 60, PAS * (.1 + r() * .35)); g.stroke(); } });   // brins d'herbe (vue de côté, teintés par instance)
  cell(14, () => { g.save(); g.translate(128, 128); g.rotate(.0); for (let k = -6; k < 6; k++) { g.fillStyle = k % 2 ? 'rgba(190,150,60,.75)' : 'rgba(30,28,26,.75)'; g.beginPath(); g.moveTo(k * 22 - 20, -30); g.lineTo(k * 22 + 2, -30); g.lineTo(k * 22 + 22, 30); g.lineTo(k * 22, 30); g.fill(); } g.restore(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, PAS, 98); g.fillRect(0, 158, PAS, 98); g.clearRect(0, 0, PAS, 96); g.clearRect(0, 160, PAS, 96); });   // marquage technique (bande ambre/noir usée)
  cell(15, () => { g.fillStyle = '#45484b'; g.fillRect(40, 40, 176, 176); g.strokeStyle = '#2a2c2e'; g.lineWidth = 6; g.strokeRect(40, 40, 176, 176); g.fillStyle = '#6a6e72'; for (const [x, y] of [[56, 56], [200, 56], [56, 200], [200, 200], [128, 56], [128, 200]]) { g.beginPath(); g.arc(x, y, 6, 0, 6.28); g.fill(); } g.strokeStyle = 'rgba(20,20,20,.5)'; g.lineWidth = 2; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(60 + r() * 130, 70 + r() * 110); g.lineTo(70 + r() * 130, 70 + r() * 110); g.stroke(); } });   // plaque boulonnée
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function creerSol(scene) {
  const S = { carte: null, meshes: [] }; let TEX = null;
  const matDe = (alpha) => { const m = new THREE.MeshStandardMaterial({ map: TEX, transparent: !alpha, alphaTest: alpha ? .45 : 0, depthWrite: !!alpha, roughness: .95, metalness: 0, side: alpha ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: !alpha, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: .2, name: alpha ? 'sol_herbe' : 'sol_decal' });
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 cel;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = (uv + cel) / ' + CEL + '.0;\n#endif'); };
    m.customProgramCacheKey = () => 'sol' + (alpha ? 1 : 0); return m; };

  S.charge = (map, id, free, ray) => {
    if (S.carte === map) return; S.carte = map;
    for (const m of S.meshes) m.parent?.remove(m); S.meshes = [];
    const fam = FAM[FAM_DE[id]]; if (!fam || !map?.lim) return; if (!TEX) TEX = atlas();
    let sd = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483646 + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; r(); r();
    const [X0, X1, Z0, Z1] = map.lim, lvl = (x, z) => { try { if (ray) { const h = ray(x, 2.5, z, 0, -1, 0, 3); if (h.t > .3) return 2.5 - h.t; } return map.lvl?.(x, z) ?? 0; } catch (e) { return 0; } };   /* hauteur du sol réel (trottoirs, quais) */
    const poids = Object.entries(fam.w), tot = poids.reduce((a, [, v]) => a + v, 0), pioche = () => { let u = r() * tot; for (const [k, v] of poids) if ((u -= v) <= 0) return +k; return +poids[0][0]; };
    const D = [], H = [];   // décalques : [x, y, z, rot, échelle x, échelle z, case] ; herbe : [x, y, z, rot, échelle]
    const aire = (X1 - X0) * (Z1 - Z0), nD = Math.min(12000, aire / 25 | 0);
    const murs = (map.boxes || []).filter(b => !b.obj && b.y0 < .3 && b.y1 - b.y0 > 2.2 && (b.x1 - b.x0) * (b.z1 - b.z0) > 12);
    const pres = () => { const b = murs[r() * murs.length | 0], f = r() * 4 | 0, u = r(), o = .5 + r() * 6.5;   /* dans les rues : près d'une façade */
      return f < 2 ? [b.x0 + u * (b.x1 - b.x0), f === 0 ? b.z0 - o : b.z1 + o] : [f === 2 ? b.x0 - o : b.x1 + o, b.z0 + u * (b.z1 - b.z0)]; };
    for (let k = 0, n = 0; k < nD * 4 && n < nD; k++) { const [x, z] = murs.length && r() < .75 ? pres() : [X0 + r() * (X1 - X0), Z0 + r() * (Z1 - Z0)]; if (!free(x, z)) continue; n++;
      const c = pioche(), s = c === 5 || c === 10 ? .9 : c === 6 ? 1.1 : c === 15 ? 1.2 + r() * .6 : c === 14 ? 1.6 + r() * 1.2 : c === 7 ? .6 + r() * .8 : 1 + r() * 2; D.push([x, lvl(x, z) + .025, z, r() * 6.28, s, s, c]); }
    // pied des murs : bande sombre (ou mousse) contre les façades, et herbe dans l'angle mur-sol
    for (let k = 0, n = 0; k < 8000 && n < 2200 && murs.length; k++) { const b = murs[r() * murs.length | 0], f = r() * 4 | 0, u = r();
      const x = f < 2 ? b.x0 + u * (b.x1 - b.x0) : f === 2 ? b.x0 - .28 : b.x1 + .28, z = f >= 2 ? b.z0 + u * (b.z1 - b.z0) : f === 0 ? b.z0 - .28 : b.z1 + .28; if (!free(x, z)) continue; n++;
      const rot = f < 2 ? (f === 0 ? Math.PI : 0) : (f === 2 ? -Math.PI / 2 : Math.PI / 2), y = lvl(x, z);
      D.push([x, y + .026, z, rot, 1.6 + r() * 1.6, .55, r() < .25 && fam.w[7] ? 7 : 11]);
      if (r() < fam.herbe) for (let j = 0; j < 2; j++) H.push([x + (r() - .5) * 1.2, y, z + (r() - .5) * 1.2, r() * 6.28, .18 + r() * .16]); }
    for (let k = 0, n = 0; k < 9000 && n < 1800 * fam.herbe; k++) { const x = X0 + r() * (X1 - X0), z = Z0 + r() * (Z1 - Z0); if (!free(x, z)) continue; n++; H.push([x, lvl(x, z), z, r() * 6.28, .12 + r() * .14]); }
    // instances par quartiers de 180 m
    const paquets = (L) => [L];   /* une seule instance par type : ~12 000 triangles en tout, moins coûteux qu'un découpage en quartiers (2 appels de dessin) */
    const gD = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mD = matDe(false), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    for (const P of paquets(D)) { const g = gD.clone(), cel = new Float32Array(P.length * 2); P.forEach((e, i) => { cel[i * 2] = e[6] % CEL; cel[i * 2 + 1] = CEL - 1 - Math.floor(e[6] / CEL); });
      g.setAttribute('cel', new THREE.InstancedBufferAttribute(cel, 2)); const im = new THREE.InstancedMesh(g, mD, P.length);
      P.forEach((e, i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(e[0], e[1], e[2]), q.setFromAxisAngle(Y, e[3]), new THREE.Vector3(e[4], 1, e[5]))));
      im.receiveShadow = true; im.castShadow = false; im.renderOrder = 1; im.computeBoundingSphere(); (map.group || scene).add(im); S.meshes.push(im); }
    if (H.length) { const gH0 = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), g2 = gH0.clone().rotateY(Math.PI / 2);   // touffe : deux plans croisés
      const merged = new THREE.BufferGeometry(); const pos = [...gH0.attributes.position.array, ...g2.attributes.position.array], uv = [...gH0.attributes.uv.array, ...g2.attributes.uv.array], nor = [...gH0.attributes.normal.array, ...g2.attributes.normal.array], idx = [...gH0.index.array, ...[...g2.index.array].map(v => v + 4)];
      merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); merged.setIndex(idx);
      const mH = matDe(true), col = new THREE.Color(fam.teinteH);
      for (const P of paquets(H)) { const g = merged.clone(), cel = new Float32Array(P.length * 2).map((v, i) => i % 2 ? CEL - 1 - 3 : 1); g.setAttribute('cel', new THREE.InstancedBufferAttribute(cel, 2)); const im = new THREE.InstancedMesh(g, mH, P.length);
        P.forEach((e, i) => { im.setMatrixAt(i, m4.compose(new THREE.Vector3(e[0], e[1], e[2]), q.setFromAxisAngle(Y, e[3]), new THREE.Vector3(e[4] * 1.4, e[4], e[4] * 1.4))); im.setColorAt(i, col.clone().multiplyScalar(.8 + ((i * 7919) % 100) / 250)); });
        im.receiveShadow = true; im.castShadow = false; im.computeBoundingSphere(); (map.group || scene).add(im); S.meshes.push(im); } }
    S.n = { decalques: D.length, herbe: H.length, paquets: S.meshes.length };
  };
  return S;
}
