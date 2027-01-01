// Véhicules à conduire (blindé à tourelle, tout-terrain) et blindé ennemi. Modèles inventés.
import * as THREE from 'three';
import { rbox, merge, M4, pushOut, boxes } from './world.js';
import { VEH3, pret3d } from './vehicule3d.js';
export const vehPrets = pret3d({ foe: 'marcheur', quad: 'quad' });
import { buildShip, shipTurret, SHIP_H, HOVER_Y, TUR_POS } from './ships.js';
const H = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const HOVER = new Set(['jeep', 'sedan', 'moto', 'quad', 'pick', 'van']);
export const TYPES = {
  vbl: { n: 'Blindé Titan', hp: 900, vmax: 17, acc: 6.5, turn: .8, L: 4.9, W: 2.35, turret: 1, armor: .35, cam: 8 },
  jeep: { n: 'Glisseur Mako', hp: 420, vmax: 25, acc: 10, turn: 1.05, L: 4.2, W: 2.05, turret: 0, armor: .6, cam: 7 },
  foe: { n: 'Marcheur khar', hp: 1500, vmax: 6, acc: 3, turn: .55, L: 5.4, W: 2.6, turret: 1, armor: .22, cam: 8 },
  pick: { n: 'Glisseur armé', hp: 520, vmax: 22, acc: 8.5, turn: .95, L: 5.1, W: 2.05, turret: 1, armor: .55, cam: 7.5, h: 2.2, wr: .43, wx: [1.6, -1.45] },
  quad: { n: 'Moto-glisseur', hp: 220, vmax: 28, acc: 13, turn: 1.45, L: 2.2, W: 1.25, turret: 0, armor: .9, cam: 5, h: 1.2, wr: .32, wx: [.72, -.68] },
  sedan: { n: 'Navette de colonie', hp: 360, vmax: 31, acc: 10, turn: 1.05, L: 4.4, W: 1.82, turret: 0, armor: .7, cam: 6.5, h: 1.5, wr: .33, wx: [1.38, -1.32] },
  moto: { n: 'Speeder', hp: 160, vmax: 36, acc: 15, turn: 1.7, L: 2.1, W: .8, turret: 0, armor: 1, cam: 4.6, h: 1.3, wr: .33, wx: [.78, -.74], wz: 0 },
  van: { n: 'Fourgon cargo', hp: 650, vmax: 21, acc: 6.5, turn: .8, L: 5.2, W: 2.0, turret: 0, armor: .5, cam: 8, h: 2.5, wr: .38, wx: [1.78, -1.62] },
  truck: { n: 'Transport Atlas', hp: 1150, vmax: 14, acc: 4.5, turn: .6, L: 7.2, W: 2.5, turret: 0, armor: .4, cam: 10.5, h: 3.3, wr: .56, wx: [2.5, -1.5, -2.75] },
};
const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .35, envMapIntensity: .8 });
const glass = new THREE.MeshStandardMaterial({ color: 0x0f1418, roughness: .08, metalness: .6, envMapIntensity: 1.4 });
const lamp = new THREE.MeshBasicMaterial({ color: 0xfff1cf }); lamp.color.multiplyScalar(2.2);
function hull(t, c) { // carrosserie, canon de tourelle à part
  const l = [], K = (g, cc, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => l.push({ g, c: cc, m: M4(x, y, z, rx, ry, rz) }), dk = 0x161717, gl = [];
  if (t === 'pick') {
    K(rbox(5, .5, 2, .12), c, 0, .85, 0); K(rbox(1.9, .75, 1.95, .16), c, .75, 1.45, 0); K(rbox(.8, .35, 1.98, .1), c, 2.05, 1.2, 0, 0, 0, -.15); gl.push([rbox(.05, .5, 1.7, .02), M4(1.68, 1.5, 0, 0, 0, -.35)]); for (const s of [-1, 1]) { gl.push([rbox(1.1, .4, .03, .015), M4(.75, 1.55, s * .985)]); K(rbox(2.2, .5, .08, .03), c, -1.4, 1.3, s * .96); }
    K(rbox(.08, .5, 1.9, .03), c, -2.48, 1.3, 0); K(rbox(2.2, .06, 1.85, .02), 0x2b2c27, -1.4, 1.1, 0); K(rbox(.14, .3, 1.9, .04), dk, 2.48, .75, 0); K(rbox(.5, .35, .4, .05), 0x3a3a30, -2, 1.32, -.55); K(rbox(.6, .3, .45, .05), 0x4a4434, -.9, 1.3, .5);
    for (const s of [-.68, .68]) l.push({ g: new THREE.CylinderGeometry(.1, .1, .06, 14).rotateZ(H), c: 0xffffff, m: M4(2.5, 1.02, s), lamp: 1 });
  } else if (t === 'sedan') {
    K(rbox(4.3, .55, 1.78, .18), c, 0, .62, 0); K(rbox(2.2, .55, 1.6, .2), c, -.25, 1.15, 0); K(rbox(1.1, .12, 1.7, .05), c, 1.45, .93, 0, 0, 0, -.06); gl.push([rbox(.05, .46, 1.5, .02), M4(.88, 1.14, 0, 0, 0, -.55)], [rbox(.05, .42, 1.48, .02), M4(-1.38, 1.13, 0, 0, 0, .5)]); for (const sd of [-1, 1]) gl.push([rbox(1.9, .38, .03, .015), M4(-.25, 1.18, sd * .805)]);
    K(rbox(.12, .2, 1.7, .04), dk, 2.17, .55, 0); K(rbox(.12, .2, 1.7, .04), dk, -2.17, .55, 0); for (const sd of [-.62, .62]) { l.push({ g: rbox(.06, .12, .32, .02), c: 0xffffff, m: M4(2.16, .78, sd), lamp: 1 }); K(rbox(.05, .1, .3, .02), 0xa0140c, -2.16, .8, sd); }
  } else if (t === 'moto') {
    K(rbox(.9, .32, .3, .1), c, .15, .78, 0); K(rbox(.55, .1, .26, .05), 0x141414, -.3, .96, 0); K(rbox(.5, .25, .14, .05), dk, .05, .5, 0); K(new THREE.CylinderGeometry(.025, .025, .7, 8), dk, .68, 1.0, 0, H); K(new THREE.CylinderGeometry(.03, .03, .7, 8), dk, .62, .7, 0, 0, 0, .35); K(new THREE.CylinderGeometry(.035, .04, .6, 8), 0x8a8a8a, -.35, .45, .16, 0, 0, H);
    l.push({ g: new THREE.CylinderGeometry(.07, .07, .05, 12).rotateZ(H), c: 0xffffff, m: M4(.82, .95, 0), lamp: 1 });
  } else if (t === 'van') {
    K(rbox(5.1, 1.75, 1.98, .16), c, -.15, 1.35, 0); K(rbox(.9, .9, 1.96, .2), c, 2.3, .95, 0); gl.push([rbox(.05, .7, 1.8, .02), M4(2.05, 1.85, 0, 0, 0, -.4)]); for (const sd of [-1, 1]) gl.push([rbox(.7, .5, .03, .015), M4(1.6, 1.8, sd * .995)]); K(rbox(3.2, .03, .02, .01), 0xd8d0c0, -.8, 1.5, 1.0); K(rbox(.14, .25, 1.9, .04), dk, 2.75, .6, 0);
    for (const sd of [-.75, .75]) l.push({ g: rbox(.06, .14, .34, .02), c: 0xffffff, m: M4(2.76, .95, sd), lamp: 1 });
  } else if (t === 'quad') {
    K(rbox(1.9, .35, 1.0, .1), c, 0, .62, 0); K(rbox(.7, .25, .55, .08), 0x1a1a1a, -.3, .9, 0); K(rbox(.55, .3, 1.15, .1), c, .7, .78, 0, 0, 0, -.2); K(rbox(.5, .22, 1.15, .08), c, -.75, .78, 0); K(new THREE.CylinderGeometry(.03, .03, .6, 8), dk, .45, 1.1, 0, H); K(new THREE.CylinderGeometry(.03, .03, .4, 8), dk, .52, .95, 0, 0, 0, .4);
    for (const s of [-.25, .25]) l.push({ g: new THREE.CylinderGeometry(.07, .07, .05, 12).rotateZ(H), c: 0xffffff, m: M4(1, .82, s), lamp: 1 });
  } else if (t === 'truck') {
    K(rbox(7.1, .45, 2.3, .08), dk, 0, .95, 0); K(rbox(1.9, 1.5, 2.4, .14), c, 2.55, 1.95, 0); gl.push([rbox(.05, .75, 2.1, .02), M4(3.51, 2.25, 0)]); for (const s of [-1, 1]) gl.push([rbox(.9, .6, .03, .015), M4(2.6, 2.3, s * 1.21)]); K(rbox(.2, .6, 2.3, .05), dk, 3.5, 1.2, 0);
    K(rbox(4.9, 2.1, 2.5, .1), 0x5b5a44, -1.05, 2.3, 0); for (let i = 0; i < 5; i++) K(rbox(.06, .1, 2.52, .02), 0x3d3c2e, -3.3 + i * 1.1, 3.35, 0); K(rbox(.4, .5, 2.4, .05), dk, 1.4, 1.4, 0);
    for (const s of [-.95, .95]) l.push({ g: new THREE.CylinderGeometry(.13, .13, .06, 14).rotateZ(H), c: 0xffffff, m: M4(3.52, 1.3, s), lamp: 1 });
  } else if (t === 'jeep') {
    K(rbox(4.1, .55, 1.95, .12), c, 0, .82, 0); K(rbox(1.5, .42, 1.9, .14), c, 1.25, 1.2, 0, 0, 0, -.06); K(rbox(.9, .5, 1.9, .1), c, -1.6, 1.2, 0); for (const s of [-1, 1]) { K(rbox(1.2, .1, .5, .05), c, 1.4, 1.15, s * .78); K(rbox(1.2, .1, .5, .05), c, -1.35, 1.15, s * .78); K(rbox(2.5, .5, .08, .03), c, -.25, 1.3, s * .93); }
    for (const [x, y] of [[.3, 1.9], [-1.2, 1.9]]) for (const s of [-1, 1]) K(new THREE.CylinderGeometry(.04, .04, .95, 8), dk, x, y - .45, s * .85); K(new THREE.CylinderGeometry(.04, .04, 1.7, 8), dk, .3, 1.9, 0, H); K(new THREE.CylinderGeometry(.04, .04, 1.7, 8), dk, -1.2, 1.9, 0, H); for (const s of [-1, 1]) K(new THREE.CylinderGeometry(.04, .04, 1.5, 8), dk, -.45, 1.9, s * .85, 0, 0, H);
    K(rbox(.12, .45, 1.6, .03), dk, .52, 1.55, 0, 0, 0, -.25); gl.push([rbox(.05, .4, 1.45, .02), M4(.55, 1.58, 0, 0, 0, -.25)]); K(rbox(.1, .3, 1.7, .04), dk, 2.08, .75, 0); for (const s of [-1, 1]) K(rbox(.5, .4, .45, .08), 0x222222, -.7, 1.15, s * .45); K(rbox(.12, .5, .5, .05), dk, -2.1, 1.2, .55);
    for (const s of [-.62, .62]) l.push({ g: new THREE.CylinderGeometry(.11, .11, .06, 14).rotateZ(H), c: 0xffffff, m: M4(2.11, .98, s), lamp: 1 });
  } else {
    const W = t === 'foe' ? 2.55 : 2.3, Lh = t === 'foe' ? 5.3 : 4.8; K(rbox(Lh, .95, W, .12), c, 0, 1.05, 0); K(rbox(Lh * .62, .72, W - .12, .1), c, -.35, 1.85, 0); K(rbox(1.3, .5, W - .1, .08), c, Lh / 2 - .7, 1.6, 0, 0, 0, -.42); K(rbox(1, .55, W - .1, .08), c, -Lh / 2 + .4, 1.55, 0, 0, 0, .35);
    for (const s of [-1, 1]) { K(rbox(Lh - .3, .12, .3, .04), c, 0, 1.52, s * (W / 2 + .05)); for (const x of [-1.6, 1.6]) K(rbox(1.25, .3, .1, .05), c, x, 1.35, s * (W / 2 + .1), .2 * s); gl.push([rbox(.7, .36, .03, .015), M4(.5, 1.9, s * (W / 2 - .06))]); K(rbox(.6, .42, .06, .03), dk, -.8, 1.15, s * (W / 2 + .02)); }
    gl.push([rbox(.05, .4, W - .5, .02), M4(.55 + Lh * .2, 1.98, 0, 0, 0, -.6)]); K(rbox(.16, .28, W - .2, .05), dk, Lh / 2 + .02, .8, 0); for (let i = 0; i < 6; i++) K(rbox(.04, .22, .03, .01), 0x0b0b0b, Lh / 2 + .1, .82, -.7 + i * .28);
    for (const s of [-.85, .85]) l.push({ g: new THREE.CylinderGeometry(.12, .12, .06, 14).rotateZ(H), c: 0xffffff, m: M4(Lh / 2 + .1, 1.2, s), lamp: 1 }); K(rbox(.5, .4, .5, .1), dk, -1.4, 2.3, .6); K(new THREE.CylinderGeometry(.015, .02, 2.2, 6), 0x0b0b0b, -1.9, 3.2, -.8);
    if (t === 'foe') for (const s of [-1, 1]) K(rbox(Lh - .4, .16, .02, .01), 0x7d1712, 0, 1.25, s * (W / 2 + .01));
    K(new THREE.CylinderGeometry(.75, .8, .25, 20), 0x1d1e1e, -.35, 2.32, 0);
  }
  const body = new THREE.Group(), lm = l.filter(e => e.lamp), bm = l.filter(e => !e.lamp); body.add(new THREE.Mesh(merge(bm), mat)); body.add(new THREE.Mesh(merge(lm), lamp)); for (const [g, m] of gl) { g.applyMatrix4(m); body.add(new THREE.Mesh(g, glass)); }
  body.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return body;
}
function turret(t, c) {
  const g = new THREE.Group(), l = [], K = (gg, cc, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => l.push({ g: gg, c: cc, m: M4(x, y, z, rx, ry, rz) }), big = t === 'foe';
  if (t === 'pick') { K(new THREE.CylinderGeometry(.08, .1, .7, 10), 0x1b1c1c, 0, .35, 0); const gun = new THREE.Group(), gl = [{ g: rbox(.45, .16, .14, .03), c: 0x151617, m: M4(.15, 0, 0) }, { g: new THREE.CylinderGeometry(.03, .03, 1.0, 10).rotateZ(-H), c: 0x111111, m: M4(.85, 0, 0) }, { g: rbox(.04, .42, .6, .01), c: c, m: M4(.42, .05, 0) }]; gun.add(new THREE.Mesh(merge(gl), mat)); gun.position.set(0, .78, 0); g.add(new THREE.Mesh(merge(l), mat), gun); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.gun = gun; g.tip = 1.38; return g; }
  K(new THREE.CylinderGeometry(.62, .7, .38, 18), c, 0, .19, 0); K(rbox(.9, .5, 1.1, .08), c, .1, .55, 0); for (const s of [-1, 1]) K(rbox(.7, .55, .06, .02), c, .25, .6, s * .62, 0, s * .15);
  const gun = new THREE.Group(), gl = []; gl.push({ g: rbox(.5, .2, .18, .03), c: 0x151617, m: M4(.3, 0, 0) }); gl.push({ g: new THREE.CylinderGeometry(big ? .09 : .035, big ? .1 : .035, big ? 2.4 : 1.1, 12).rotateZ(-H), c: 0x111111, m: M4(big ? 1.6 : 1, 0, 0) }); gl.push({ g: new THREE.CylinderGeometry(big ? .14 : .06, big ? .14 : .06, .2, 12).rotateZ(-H), c: 0x0b0b0b, m: M4(big ? 2.8 : 1.55, 0, 0) });
  const gm = new THREE.Mesh(merge(gl), mat); gun.add(gm); gun.position.set(.2, .62, 0); g.add(new THREE.Mesh(merge(l), mat), gun); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); g.gun = gun; g.tip = big ? 2.9 : 1.65; return g;
}
// ombre de contact sous les véhicules : tache sombre et diffuse, sans brouillard
const OMBRE_G = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), OMBRE_M = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(14px)'; g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect(34, 30, 188, 68, 26); g.fill(); g.filter = 'blur(5px)'; g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(50, 40, 156, 48, 14); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ color: 0x000000, map: t, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, name: 'ombre_contact' }); })();
export class Vehicle {
  constructor(scene, type, x, z, yaw = 0, y = 0) {
    const t = this.t = TYPES[type]; this.type = type; this.scene = scene; this.hp = t.hp; this.p = { x, y, z }; this.yaw = yaw; this.sp = 0; this.st = 0; this.roll = 0; this.pitch = 0; this.wheel = 0; this.heat = 0; this.cd = 0; this.dead = 0; this.ty = yaw; this.tp = 0;
    const c = { foe: 0x3a2e30, jeep: 0xd8dadc, pick: 0xc9ccd0, quad: 0x3a4a5a, truck: 0x8a9096, sedan: [0xe8e8e4, 0x2a5a8a, 0xd9662a, 0x3a3e44][Math.random() * 4 | 0], moto: 0xd9662a, van: 0xe8e6e0, vbl: 0x6a7076 }[type] || 0x8a9096; this.o = new THREE.Group(); const sh = buildShip(type); this.ship = !!sh; this.body = sh || hull(type, c); this.o.add(this.body); if (sh) { t.h = SHIP_H[type]; this.hy = HOVER_Y[type]; this.body.position.y = this.hy; this.bob = Math.random() * 6; }
    this.wh = []; const wr = t.wr || (type === 'jeep' ? .42 : .5), wg = new THREE.CylinderGeometry(wr, wr, wr * .78, 20).rotateX(H), hub = new THREE.CylinderGeometry(.22, .22, .42, 10).rotateX(H), wm = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: .9 }), hm = new THREE.MeshStandardMaterial({ color: 0x3a3a36, roughness: .5, metalness: .5 });
    const xs = t.wx || (type === 'jeep' ? [1.35, -1.3] : [t.L / 2 - 1, -t.L / 2 + .95]), zs = t.wz ?? t.W / 2 - .12; for (const wx of xs) for (const s of [-1, 1]) { const w = new THREE.Group(), m = new THREE.Mesh(wg, wm), hb = new THREE.Mesh(hub, hm); m.castShadow = true; w.add(m, hb); w.position.set(wx, wr, s * zs); w.front = wx > 0; this.o.add(w); this.wh.push(w); }
    if (this.ship) this.wh.forEach(w => w.visible = false);
    if (t.turret && this.ship) { this.tur = shipTurret(type); this.tur.position.set(TUR_POS[type][0], TUR_POS[type][1], 0); this.o.add(this.tur); } else if (t.turret) { this.tur = turret(type, c); this.tur.position.set(type === 'pick' ? -1.5 : -.35, type === 'foe' ? 2.42 : type === 'pick' ? 1.1 : 2.2, 0); this.o.add(this.tur); }
    const M3 = VEH3[type]; if (M3) { this.body.visible = false; this.wh.forEach(w => w.visible = false); if (this.tur) this.tur.traverse(q => { if (q.isMesh) q.visible = false; }); const m3 = new THREE.Mesh(M3.g, M3.m); m3.castShadow = m3.receiveShadow = true; m3.scale.setScalar(t.L); this.o.add(m3); this.body3 = m3; }
    if (!t.boat) { const sh = new THREE.Mesh(OMBRE_G, OMBRE_M); sh.scale.set(t.L * 1.35, 1, t.W * 1.5); sh.position.y = .03; sh.renderOrder = 1; this.o.add(sh); } /* ombre de contact douce, transparente : ignorée par les tirs */ this.box = { x0: 0, x1: 0, y0: 0, y1: 0, z0: 0, z1: 0, obj: this.o }; boxes.push(this.box); this.sync(); this.pose(); scene.add(this.o);
  }
  get fwd() { return V(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); }
  sync() { const a = Math.abs(Math.cos(this.yaw)), b = Math.abs(Math.sin(this.yaw)), hx = (this.t.L * a + this.t.W * b) / 2 * .92, hz = (this.t.L * b + this.t.W * a) / 2 * .92; Object.assign(this.box, { x0: this.p.x - hx, x1: this.p.x + hx, z0: this.p.z - hz, z1: this.p.z + hz, y0: this.p.y + .25, y1: this.p.y + (this.t.h || (this.t.turret ? 2.5 : 1.9)) }); if (this.dead) this.box.y1 = this.p.y + 1.6; }
  drive(dt, th, st, brake) { // physique arcade
    const t = this.t, k = q => 1 - Math.exp(-dt * q); if (this.dead) { th = 0; st = 0; brake = 1; }
    if (brake) this.sp *= Math.exp(-dt * 3.5); else if (th > 0) this.sp = this.sp < -.3 ? this.sp + t.acc * 2.4 * dt : Math.min(t.vmax, this.sp + t.acc * dt * (1 - this.sp / t.vmax * .55)); else if (th < 0) this.sp = this.sp > .3 ? this.sp - t.acc * 2.4 * dt : Math.max(-t.vmax * .35, this.sp - t.acc * .6 * dt); else this.sp *= Math.exp(-dt * .7);
    this.st += (st - this.st) * k(5); const turn = this.st * t.turn * Math.max(-1, Math.min(1, this.sp / 4)) * (1 - Math.min(.5, Math.abs(this.sp) / t.vmax * .5)); this.yaw -= turn * dt;
    const f = this.fwd; this.p.x += f.x * this.sp * dt; this.p.z += f.z * this.sp * dt;
    const keep = this.box.y0; this.box.y0 = 1e5; let dx = 0, dz = 0, fl = 0; const r = t.W * .5 + .1, off = t.L / 2 - r;
    for (const s of [1, 0, -1]) { const q = { x: this.p.x + f.x * off * s, y: this.p.y, z: this.p.z + f.z * off * s }; fl = Math.max(fl, pushOut(q, r, 1.8)); dx += q.x - (this.p.x + f.x * off * s); dz += q.z - (this.p.z + f.z * off * s); }
    this.box.y0 = keep; const hit = Math.hypot(dx, dz); this.p.x += dx / 2; this.p.z += dz / 2; this.bump = 0; if (hit > .02) { const v = Math.abs(this.sp); if (v > 4) this.bump = v; this.sp *= Math.exp(-dt * 10) * .9; }
    this.p.y += (fl - this.p.y) * k(10); this.roll += (-turn * Math.abs(this.sp) * .012 - this.roll) * k(4); this.pitch += ((th > 0 ? -.012 : th < 0 && this.sp > .3 ? .02 : 0) * Math.min(1, Math.abs(this.sp) / 4) - this.pitch) * k(3); this.wheel += this.sp * dt / .5; this.sync(); this.pose();
  }
  pose() { this.o.position.set(this.p.x, this.p.y, this.p.z); this.o.rotation.set(this.roll, this.yaw, this.pitch, 'YXZ'); for (const w of this.wh) { w.rotation.set(0, w.front ? this.st * .45 : 0, -this.wheel, 'YXZ'); } if (this.tur) { this.tur.rotation.y = this.ty - this.yaw; this.tur.gun.rotation.z = this.tp; } if (this.ship && !this.dead) { const tt = performance.now() / 1000 + this.bob; if (this.hy) this.body.position.y = this.hy + Math.sin(tt * 1.7) * .06; if (this.body.legs) for (const l of this.body.legs) { const a = this.wheel * .9 + l.ph; l.rotation.set(Math.sin(a) * .35 * (l.position.z > 0 ? 1 : -1), 0, Math.cos(a) * .3); } } }
  aim(yaw, pitch, dt) { const d = Math.atan2(Math.sin(yaw - this.ty), Math.cos(yaw - this.ty)); this.ty += Math.sign(d) * Math.min(Math.abs(d), dt * (this.type === 'foe' ? 1.1 : 6)); this.tp += (Math.max(-.2, Math.min(.5, pitch)) - this.tp) * Math.min(1, dt * 6); }
  muzzle(o) { this.o.updateMatrixWorld(true); return o.set(this.tur.tip, 0, 0).applyMatrix4(this.tur.gun.matrixWorld); }
  wreck() { this.dead = 1; this.sp = 0; if (this.body3) { this.body3.material = this.body3.material.clone(); this.body3.material.onBeforeCompile = VEH3[this.type].m.onBeforeCompile; this.body3.material.color.setScalar(.15); } this.body.traverse(m => { if (m.isMesh && m.material !== glass) { m.material = m.material.clone(); m.material.color?.setScalar(.12); if (m.material.vertexColors) m.material.color.setScalar(.12); } }); if (this.tur) { this.tur.rotation.z = .4; this.tur.position.y += .2; } this.sync(); }
  hide() { this.box.y0 = this.box.y1 = -1e5; }
  remove() { this.scene.remove(this.o); const i = boxes.indexOf(this.box); if (i >= 0) boxes.splice(i, 1); }
}
