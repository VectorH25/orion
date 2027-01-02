// AZHAR : micro-vie au sol (100 % décoratif, sans collision, rendu cinéma) : décalques d'usure, sable accumulé au pied des murs,
// dalles fissurées, tapis usés, gravillons et débris légers, touffes sèches. Une texture dessinée ici, deux instances en tout.
// Placement par un générateur isolé (graine = chapitre), seulement sur le sol libre : aucune boîte ajoutée, aucun tirage des niveaux consommé.
import * as THREE from 'three';

const CEL = 4, TX = 1024, PAS = TX / CEL;
// familles de cartes : poids des décalques (index de case) et densité d'herbe
const FAM = {
  azm: { w: { 1: 1.2, 2: 2, 3: 1, 9: 3.5, 12: 2.5, 14: 1.1, 15: 2.2 }, herbe: 0, teinteH: 0xa89a62, sable: 1 },   // médina : sable, dalles fissurées, tapis usés
  azp: { w: { 1: 1.5, 2: 1.5, 3: 1.2, 9: 1.2, 12: 1.5, 15: 2.5, 14: .5 }, herbe: 0, teinteH: 0x6e8448, sable: .4 },   // palais : dalles, jardins
  azs: { w: { 1: 2.5, 2: 3, 9: 3, 12: 3, 15: 2 }, herbe: 0, teinteH: 0x8a8050, sable: 1 },   // sanctuaire : sable entré, fissures, éclats de grès
  azf: { w: { 1: 2, 2: 2.5, 9: 3, 12: 3.5, 0: .6 }, herbe: 0, teinteH: 0x9a8a5a, sable: 1 },   // falaises : gravillons, sable
};
const FAM_DE = { medina: 'azm', palais: 'azp', sanctuaire: 'azs', falaises: 'azf' };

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
  cell(14, () => { const C = ['150,60,44', '46,88,98', '172,122,50', '96,40,48'], k = r() * 4 | 0; g.fillStyle = `rgba(${C[k]},.82)`; g.fillRect(34, 60, 188, 136); g.strokeStyle = `rgba(${C[(k + 2) % 4]},.8)`; g.lineWidth = 9; g.strokeRect(48, 74, 160, 108); g.fillStyle = `rgba(${C[(k + 1) % 4]},.75)`; for (let q = 0; q < 3; q++) { g.beginPath(); g.moveTo(128, 92 + q * 24); g.lineTo(150, 104 + q * 24); g.lineTo(128, 116 + q * 24); g.lineTo(106, 104 + q * 24); g.fill(); }
    for (let q = 0; q < 14; q++) { g.fillStyle = 'rgba(230,214,180,.9)'; g.fillRect(36 + q * 13.4, 48, 3, 14); g.fillRect(36 + q * 13.4, 194, 3, 14); } for (let q = 0; q < 1400; q++) { g.fillStyle = `rgba(220,200,160,${r() * .35})`; g.fillRect(34 + r() * 188, 60 + r() * 136, 2, 2); } g.globalCompositeOperation = 'destination-out'; for (let q = 0; q < 9; q++) { g.beginPath(); g.arc(34 + r() * 188, 60 + r() * 136, 6 + r() * 16, 0, 6.3); g.fillStyle = `rgba(0,0,0,${.3 + r() * .5})`; g.fill(); } g.globalCompositeOperation = 'source-over'; });   // tapis usé, troué, délavé
  cell(15, () => { g.fillStyle = 'rgba(70,58,46,.0)'; g.strokeStyle = 'rgba(40,32,26,.7)'; g.lineWidth = 5; g.strokeRect(20, 20, 216, 216); g.lineWidth = 2.5; let x = 60 + r() * 40, y = 20; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 9; q++) { x += (r() - .35) * 34; y += 24; g.lineTo(x, y); } g.stroke(); g.beginPath(); g.moveTo(236, 90 + r() * 40); for (let q = 0, a = 236, b = 110; q < 6; q++) { a -= 24; b += (r() - .5) * 30; g.lineTo(a, b); } g.stroke(); g.fillStyle = 'rgba(30,24,20,.45)'; g.beginPath(); g.moveTo(236, 236); g.lineTo(196, 236); g.lineTo(236, 190); g.fill(); tache('80,66,52', 5, 60, .25); });   // dalle fissurée, angle éclaté
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function creerSol(scene) {
  const S = { carte: null, meshes: [] }; let TEX = null;
  const matDe = (alpha) => { const m = new THREE.MeshStandardMaterial({ map: TEX, color: alpha ? 0xffffff : 0xf2dcc0, transparent: !alpha, alphaTest: alpha ? .45 : 0, depthWrite: !!alpha, roughness: .95, metalness: 0, side: alpha ? THREE.DoubleSide : THREE.FrontSide, polygonOffset: !alpha, polygonOffsetFactor: -2, polygonOffsetUnits: -2, envMapIntensity: .2, name: alpha ? 'sol_herbe' : 'sol_decal' });
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 cel;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n vMapUv = (uv + cel) / ' + CEL + '.0;\n#endif'); };
    m.customProgramCacheKey = () => 'sol' + (alpha ? 1 : 0); return m; };

  S.charge = (Z, on) => {
    const map = on ? Z : null; if (S.carte === map) return; S.carte = map;
    for (const m of S.meshes) m.parent?.remove(m); S.meshes = [];
    const id = Z?.id, fam = FAM[FAM_DE[id]]; if (!map || !fam) return; if (!TEX) TEX = atlas();
    let sd = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 2147483646 + 1; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 6; i++) r();
    const C = Z.C, base = C.base ?? 0, L = C.l.filter(b => !b.dyn && !b.soft && b.x1 - b.x0 < 150 && b.z1 - b.z0 < 150);
    let X0 = 1e9, X1 = -1e9, Z0 = 1e9, Z1 = -1e9; for (const b of L) { X0 = Math.min(X0, b.x0); X1 = Math.max(X1, b.x1); Z0 = Math.min(Z0, b.z0); Z1 = Math.max(Z1, b.z1); }
    const haut = (x, z) => C.floor(x, z, 60, .05, 0)[0];   // dessus le plus haut sous le point (rue, terrasse ou dalle)
    const lvl = (x, z) => haut(x, z), free = (x, z) => { const f = haut(x, z); if (base > -50 && f > base + 1.2) return false; /* pas sur les terrasses : la vie au sol reste dans les rues et les cours */ if (f < -50) return false; return !C.blocked(x, z, f + .05, f + 1.4, .22); };
    map.boxes = L.map(b => ({ x0: b.x0, x1: b.x1, y0: b.y0 - (base > -50 ? base : 0), y1: b.y1, z0: b.z0, z1: b.z1, pied: b.y0 }));
    map.group = Z.B.g;
    const poids = Object.entries(fam.w), tot = poids.reduce((a, [, v]) => a + v, 0), pioche = () => { let u = r() * tot; for (const [k, v] of poids) if ((u -= v) <= 0) return +k; return +poids[0][0]; };
    const D = [], H = [];   // décalques : [x, y, z, rot, échelle x, échelle z, case] ; herbe : [x, y, z, rot, échelle]
    const aire = (X1 - X0) * (Z1 - Z0), nD = Math.min(6500, aire / 9 | 0);
    const murs = (map.boxes || []).filter(b => !b.obj && b.y0 < .3 && b.y1 - b.y0 > 2.2 && (b.x1 - b.x0) * (b.z1 - b.z0) > 12);
    const pres = () => { const b = murs[r() * murs.length | 0], f = r() * 4 | 0, u = r(), o = .5 + r() * 6.5;   /* dans les rues : près d'une façade */
      return f < 2 ? [b.x0 + u * (b.x1 - b.x0), f === 0 ? b.z0 - o : b.z1 + o] : [f === 2 ? b.x0 - o : b.x1 + o, b.z0 + u * (b.z1 - b.z0)]; };
    for (let k = 0, n = 0; k < nD * 4 && n < nD; k++) { const [x, z] = murs.length && r() < .75 ? pres() : [X0 + r() * (X1 - X0), Z0 + r() * (Z1 - Z0)]; if (!free(x, z)) continue; n++;
      let c = pioche(); if (id === 'medina' && z > 52 && ![9, 12].includes(c)) c = r() < .6 ? 9 : 12;   /* place de sable au sud : ni fissures ni dalles */
      const s = c === 5 || c === 10 ? .9 : c === 6 ? 1.1 : c === 15 ? 1.2 + r() * .6 : c === 14 ? 1.6 + r() * 1.2 : c === 7 ? .6 + r() * .8 : 1 + r() * 2; D.push([x, lvl(x, z) + .025, z, r() * 6.28, s, s, c]); }
    // pied des murs : bande sombre (ou mousse) contre les façades, et herbe dans l'angle mur-sol
    for (let k = 0, n = 0; k < 8000 && n < 2200 && murs.length; k++) { const b = murs[r() * murs.length | 0], f = r() * 4 | 0, u = r();
      const x = f < 2 ? b.x0 + u * (b.x1 - b.x0) : f === 2 ? b.x0 - .28 : b.x1 + .28, z = f >= 2 ? b.z0 + u * (b.z1 - b.z0) : f === 0 ? b.z0 - .28 : b.z1 + .28; if (!free(x, z)) continue; n++;
      const rot = f < 2 ? (f === 0 ? Math.PI : 0) : (f === 2 ? -Math.PI / 2 : Math.PI / 2), y = lvl(x, z);
      D.push([x, y + .026, z, rot, 1.6 + r() * 1.6, .55, r() < .25 && fam.w[7] ? 7 : 11]);
      if (r() < fam.sable * .55) D.push([x, y + .028, z, rot + (r() - .5) * .2, 1.1 + r() * 1.6, .5 + r() * .35, 9]);   /* sable poussé contre le mur */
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
