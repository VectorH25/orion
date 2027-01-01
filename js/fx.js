// Fumée, feu, étincelles, balles traçantes et impacts. Tout est dans la scène, donc visible dans l'eau.
import * as THREE from 'three';
const TRA = new THREE.Color(2, 5, 8), TRF = new THREE.Color(7, 1.4, 6); // rayons de l'escouade (cyan) et des Khar (magenta)
import { FOG, P } from './world.js';
import { Sprites } from './plus.js';
const R = Math.random, rr = (a, b) => a + R() * (b - a);

function puffTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = Math.pow(R(), .7) * 66, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = rr(16, 48), v = 150 + R() * 105 | 0; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${v},${v},${v},.17)`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  return new THREE.CanvasTexture(c);
}
function flameTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  for (let i = 0; i < 46; i++) { const y = 26 + R() * 82, w = (y - 10) / 118, x = 64 + (R() - .5) * 60 * w, r = rr(8, 26) * (.4 + w * .7); const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }
  return new THREE.CanvasTexture(c);
}
class Cloud {
  constructor(scene, cap, tex, add) {
    this.cap = cap; this.list = []; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new Float32Array(cap * 4); this.b = new Float32Array(cap * 4); this.r = new Float32Array(cap * 2);
    for (const [n, arr, s] of [['iA', this.a, 4], ['iB', this.b, 4], ['iR', this.r, 2]]) { const t = new THREE.InstancedBufferAttribute(arr, s); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); }
    this.g = g; const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: tex }, fog: { value: FOG } },
      vertexShader: `attribute vec4 iA,iB;attribute vec2 iR;varying vec2 u,sc;varying vec4 c;varying float fd;void main(){u=uv;c=iB;float s=sin(iR.x),k=cos(iR.x);vec2 p=mat2(k,s,-s,k)*(position.xy*vec2(1.,iR.y));sc=p;vec4 mv=viewMatrix*vec4(iA.xyz,1.);mv.xy+=p*iA.w;fd=-mv.z;c.a*=smoothstep(.3,2.2,fd);gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform sampler2D t;uniform vec3 fog;varying vec2 u,sc;varying vec4 c;varying float fd;void main(){vec4 x=texture2D(t,u);float f=1.-exp(-fd*fd*.00012);${add ? 'gl_FragColor=vec4(c.rgb*x.a*c.a*(1.-f*.7),x.a*c.a);' : 'float l=.75+.6*(sc.y+sc.x*.5);vec3 k=c.rgb*(x.rgb*1.25)*l;gl_FragColor=vec4(mix(k,fog,f*.75),x.a*c.a);if(gl_FragColor.a<.004)discard;'}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = add ? 6 : 5; scene.add(this.mesh);
  }
  add(o) { if (this.list.length < this.cap) { o.t = 0; this.list.push(o); } }
  update(dt, cam) {
    const L = this.list; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.life) { L[i] = L[L.length - 1]; L.pop(); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g) p.vy -= p.g * dt; if (p.y < .03 && p.g) { p.y = .03; p.vy *= -.3; } if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; if (!p.g) p.vy *= k; } p.rot += (p.vr || 0) * dt; }
    for (const p of L) p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; L.sort((a, b) => b.d - a.d);
    L.forEach((p, i) => { const k = p.t / p.life, al = p.a * Math.min(1, k / (p.fi || .15)) * Math.min(1, (1 - k) / (p.fo || .5)); this.a.set([p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * Math.pow(k, .7)], i * 4); const f = p.fire ? 1 - k * .8 : 1; this.b.set([p.r * (p.fire ? 1 : 1), p.gn * f, p.b * f * f, al], i * 4); this.r[i * 2] = p.rot; this.r[i * 2 + 1] = p.asp || 1; });
    this.g.instanceCount = L.length; for (const n of ['iA', 'iB', 'iR']) this.g.attributes[n].needsUpdate = true;
  }
}
export class FX {
  constructor(scene) {
    this.scene = scene; this.smoke = new Cloud(scene, 560, puffTex(), false); this.glow = new Cloud(scene, 640, flameTex(), true); this.acc = {}; this.q = 1; this.spr = new Sprites(scene);
    this.fireLight = new THREE.PointLight(0xff7a2a, 160, 30, 1.6); this.fireLight.position.set(P.car[0], 2, P.car[1]); scene.add(this.fireLight);
    this.flash = new THREE.PointLight(0x7fd8ff, 0, 16, 1.7); scene.add(this.flash); this.ft = 0;
    this.tr = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.5, 1, 4, 10).rotateX(Math.PI / 2).scale(1, 1, .5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), 40); this.tr.frustumCulled = false; this.tr.setColorAt(0, new THREE.Color());  scene.add(this.tr); this.tl = [];
    const dc = document.createElement('canvas'); dc.width = dc.height = 64; const g = dc.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 30); q.addColorStop(0, 'rgba(4,3,3,.95)'); q.addColorStop(.28, 'rgba(14,12,10,.8)'); q.addColorStop(.55, 'rgba(34,30,26,.28)'); q.addColorStop(1, 'rgba(34,30,26,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); /* petit impact sombre, sans anneau clair */
    const dct = new THREE.CanvasTexture(dc); dct.colorSpace = THREE.SRGBColorSpace; this.dec = new THREE.InstancedMesh(new THREE.PlaneGeometry(.055, .055), new THREE.MeshBasicMaterial({ map: dct, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 90); this.dec.count = 0; this.dec.frustumCulled = false; scene.add(this.dec); this.dn = 0; this.m = new THREE.Matrix4(); this.o = new THREE.Object3D();
    this.waves = []; this.embers = []; this.rings = Array.from({ length: 4 }, () => { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float d=length(u);float a=smoothstep(.72,.95,d)*(1.-smoothstep(.95,1.,d))*(1.-k)*(1.-k);gl_FragColor=vec4(vec3(1.,.72,.42)*a*.9,a);}' })); m.visible = false; scene.add(m); return m; });
this.sources = [];
  }
  setMap(m) { this.sources = m.sources.map(q => ({ ...q })); P.car = m.car; this.fireLight.position.set(m.car[0], 2, m.car[1]); this.smoke.list.length = this.glow.list.length = 0; this.spr.list = []; this.tl = []; this.waves = []; this.embers = []; this.dn = this.dec.count = 0; }
  puff(x, z, n = 9) { for (let i = 0; i < n; i++) this.smoke.add({ x: x + rr(-1.4, 1.4), y: rr(.5, 1.9), z: z + rr(-1.4, 1.4), vx: rr(-.3, .5), vy: rr(.1, .4), vz: rr(-.3, .3), s0: 1.8, s1: rr(3.6, 5), a: .75, r: .16, gn: .15, b: .14, life: rr(3, 5), rot: R() * 6, vr: rr(-.3, .3), fi: .06, fo: .6 }); }
  spawn(s, dt, cam) {
    const d = Math.hypot(s.x - cam.x, s.z - cam.z); if (!s.far && d > 85) return;
    s.a = (s.a || 0) + dt * s.rate * this.q;
    while (s.a > 1) {
      s.a--;
      if (s.fire) this.smoke.add({ x: s.x + rr(-.7, .5), y: rr(1.5, 2.2), z: s.z + rr(-.5, .5), vx: rr(.35, .85), vy: rr(1.7, 2.5), vz: rr(-.25, .15), s0: rr(1.2, 1.9), s1: rr(6, 9), a: .82, r: .026, gn: .023, b: .022, life: rr(7, 10), rot: R() * 6, vr: rr(-.25, .25), fi: .05, fo: .55 });
      else if (s.far) this.smoke.add({ x: s.x + rr(-2, 2), y: 6, z: s.z, vx: 1.2, vy: 3, vz: 0, s0: 8, s1: 30, a: .6, r: .05, gn: .048, b: .046, life: 17, rot: R() * 6, vr: .05, fi: .1, fo: .6 });
      else { const v = s.dark ? .06 : .17; this.smoke.add({ x: s.x + rr(-5, 5), y: rr(.7, 1.6), z: s.z + rr(-1.8, 1.8), vx: rr(-.1, .4), vy: rr(.05, .28), vz: rr(-.12, .12), s0: rr(2, 3), s1: rr(4.4, 6), a: .5, r: v, gn: v * .94, b: v * .88, life: rr(7, 11), rot: R() * 6, vr: rr(-.12, .12), fi: .22, fo: .5 }); }
    }
  }
  impact(x, y, z, nx, ny, nz, blood) {
    if (blood) { for (let i = 0; i < 5; i++) this.smoke.add({ x, y, z, vx: rr(-.8, .8) + nx, vy: rr(-.2, .9), vz: rr(-.8, .8) + nz, s0: .1, s1: .5, a: .7, r: .13, gn: .012, b: .01, life: .4, rot: R() * 6, fo: .6, drag: 3 }); return; }
    for (let i = 0; i < 6; i++) this.glow.add({ x, y, z, vx: nx * 3 + rr(-2, 2), vy: ny * 3 + rr(-.5, 3), vz: nz * 3 + rr(-2, 2), g: 9, s0: .07, s1: .03, a: 1, r: 6, gn: 3, b: 1, life: rr(.15, .45), rot: 0 });
    for (let i = 0; i < 3; i++) this.smoke.add({ x: x + nx * .1, y: y + ny * .1, z: z + nz * .1, vx: nx * 1.3 + rr(-.4, .4), vy: ny + rr(.1, .7), vz: nz * 1.3 + rr(-.4, .4), s0: .12, s1: .9, a: .5, r: .3, gn: .28, b: .25, life: .8, rot: R() * 6, drag: 2.5, fo: .8 });
    if (R() < .5) this.spr.add('etincelles', x + nx * .08, y + ny * .08, z + nz * .08, .2, .9, .14, { k: .9, f: .1 }); if (ny > .5 && y < .02) return; const o = this.o; o.position.set(x + nx * .012, y + ny * .012, z + nz * .012); o.lookAt(x + nx, y + ny, z + nz); o.updateMatrix(); this.dec.setMatrixAt(this.dn % 90, o.matrix); this.dn++; this.dec.count = Math.min(90, this.dn); this.dec.instanceMatrix.needsUpdate = true;
  }
  boom(x, y, z, s = 1, kind = 'feu') { this.spr.add(kind, x, y + .9 * s, z, 2.2 * s, 6.4 * s, .5 + .16 * s, { k: 1.5, f: 1.2, vr: rr(-.3, .3) }); this.spr.add('etincelles', x, y + .7 * s, z, 1.5 * s, 9 * s, .45, { k: 1.3, f: .8 }); // s = 1 grenade, 2.4 roquette
    const n = Math.sqrt(s), G = (k, f) => { for (let i = 0; i < k; i++) f(R() * 6.283, R()); };
    G(30 * n | 0, (a, q) => this.glow.add({ x: x + rr(-.4, .4) * s, y: y + rr(0, .6) * s, z: z + rr(-.4, .4) * s, vx: Math.cos(a) * 5 * s * q, vy: rr(.5, 5.5) * n, vz: Math.sin(a) * 5 * s * q, s0: 1.1 * s, s1: rr(2.2, 3.8) * s, a: 1, r: 7, gn: 2.5, b: .5, fire: 1, life: rr(.35, .9) * n, rot: R() * 6, vr: rr(-1, 1), drag: 3.2, fi: .04, fo: .75 }));
    this.glow.add({ x, y: y + .5, z, vx: 0, vy: 0, vz: 0, s0: 5 * s, s1: 9 * s, a: 1, r: 9, gn: 6, b: 3, life: .13, rot: 0, fi: .01, fo: .9 });
    G(44 * n | 0, a => { const v = rr(4, 13) * n; this.glow.add({ x, y: y + .2, z, vx: Math.cos(a) * v, vy: rr(2, 11) * n, vz: Math.sin(a) * v, g: 11, s0: .13 * n, s1: .04, a: 1, r: 8, gn: 3.6, b: 1, life: rr(.6, 1.9), rot: 0 }); });
    G(16 * n | 0, (a, q) => this.smoke.add({ x: x + Math.cos(a) * q * s, y: y + rr(.3, 1.6) * s, z: z + Math.sin(a) * q * s, vx: Math.cos(a) * 1.6 * s + .4, vy: rr(1, 3.2) * n, vz: Math.sin(a) * 1.6 * s, s0: 1.4 * s, s1: rr(3.6, 5.6) * s, a: .85, r: .05, gn: .045, b: .04, life: rr(2.4, 5) * n, rot: R() * 6, vr: rr(-.4, .4), drag: 1, fi: .07, fo: .7 }));
    G(18 * n | 0, a => { const v = rr(7, 10) * s; this.smoke.add({ x, y: .4, z, vx: Math.cos(a) * v, vy: rr(.1, .7), vz: Math.sin(a) * v, s0: .7 * n, s1: rr(2.4, 3.6) * n, a: .5, r: .27, gn: .25, b: .22, life: rr(1, 2), rot: R() * 6, drag: 3.2, fi: .05, fo: .8 }); });
    this.waves.push({ x, y: Math.max(.12, Math.min(y, 1)), z, t: 0, s }); this.embers.push({ x, y, z, s, t: 0 });
    const o = this.o; if (y < 1.6) { o.position.set(x, .035, z); o.rotation.set(-Math.PI / 2, 0, R() * 6); o.scale.setScalar(17 * s); o.updateMatrix(); this.dec.setMatrixAt(this.dn++ % 90, o.matrix); this.dec.count = Math.min(90, this.dn); this.dec.instanceMatrix.needsUpdate = true; o.scale.setScalar(1); o.rotation.set(0, 0, 0); }
    this.muzzle(x, y + 1.2, z, 700 * s, .4 * n, 18 + 14 * s);
  }
  muzzle(x, y, z, pow = 45, t = .06, reach = 16) { if (this.ft > .09 && pow < this.flash.intensity) return; this.flash.distance = reach; this.flash.position.set(x, y, z); this.flash.intensity = this.fp = pow; this.ft = this.f0 = t; }
  flame(o, d) { // jet de flammes
    for (let i = 0; i < 4; i++) { const v = rr(11, 15), sx = rr(-.12, .12), sy = rr(-.08, .12); this.glow.add({ x: o.x, y: o.y, z: o.z, vx: (d.x + sx) * v, vy: (d.y + sy) * v + .6, vz: (d.z + sx * d.x) * v, s0: rr(.12, .25), s1: rr(1.3, 2.1), a: .95, r: 6, gn: 2.4, b: .6, fire: 1, life: rr(.45, .7), rot: R() * 6, vr: rr(-2, 2), drag: 1.6, fi: .04, fo: .65 }); }
    if (R() < .4) this.smoke.add({ x: o.x + d.x * 6, y: o.y + 1, z: o.z + d.z * 6, vx: d.x * 2, vy: 1.4, vz: d.z * 2, s0: .8, s1: 3.4, a: .5, r: .06, gn: .055, b: .05, life: 2.2, rot: R() * 6, vr: .2, fi: .1, fo: .6 });
  }
  burn(x, y, z) { this.glow.add({ x: x + rr(-.25, .25), y: y + rr(.2, 1.4), z: z + rr(-.25, .25), vx: 0, vy: rr(1, 2), vz: 0, s0: rr(.4, .7), s1: .2, a: .9, r: 5.5, gn: 1.9, b: .35, fire: 1, life: rr(.3, .6), rot: 0, asp: 1.5, fo: .7 }); }
  trail(x, y, z, big) { this.smoke.add({ x, y, z, vx: rr(-.3, .3), vy: rr(0, .4), vz: rr(-.3, .3), s0: big ? .3 : .12, s1: big ? 1.7 : .6, a: big ? .7 : .4, r: .5, gn: .47, b: .43, life: big ? 1.7 : .7, rot: R() * 6, fi: .04, fo: .8 }); if (big) this.glow.add({ x, y, z, vx: 0, vy: 0, vz: 0, s0: .8, s1: .3, a: 1, r: 8, gn: 3.4, b: .9, life: .09, rot: R() * 6, fi: .01 }); }
  mflash(x, y, z, foe) { this.spr.add(foe ? 'khar' : 'eclair', x, y, z, .5, 1, .07, { f: .1 }); this.glow.add({ x, y, z, vx: 0, vy: 0, vz: 0, s0: .5, s1: .8, a: 1, r: 7, gn: 4, b: 1.6, life: .06, rot: R() * 6, fi: .01 }); }
  tracer(a, b, foe) { if (this.tl.length < 40) { const L = a.distanceTo(b); this.tl.push({ a: a.clone(), d: b.clone().sub(a).normalize(), L, t: 0, c: foe ? TRF : TRA }); } }
  update(dt, cam, time) {
    for (const s of this.sources) this.spawn(s, dt, cam);
    this.acc.f = (this.acc.f || 0) + dt * 58 * this.q; const [cx, cz] = P.car;
    while (this.acc.f > 1) { this.acc.f--; const big = R() < .7, u = rr(-1.5, 1.4); this.glow.add({ x: cx + u, y: big ? rr(1, 1.75) : rr(.2, .6), z: cz - u * .36 + rr(-.6, .6), vx: rr(0, .4), vy: rr(1.8, 3.8), vz: rr(-.15, .15), s0: rr(1.2, 2.1), s1: rr(.4, .8), a: 1, r: 5.5, gn: 1.75, b: .28, fire: 1, life: rr(.5, 1.05), rot: rr(-.25, .25), asp: 1.6, fi: .12, fo: .7 }); if (R() < .13) this.glow.add({ x: cx + u, y: 1.4, z: cz, vx: rr(.2, 1.4), vy: rr(2, 4), vz: rr(-.6, .6), s0: .07, s1: .03, a: 1, r: 6, gn: 2.4, b: .6, life: rr(1, 2.4), rot: 0 }); }
    this.fireLight.intensity = 150 + 60 * Math.sin(time * 13) * Math.sin(time * 7.3) + 25 * R();
    if (this.ft > 0) { this.ft -= dt; this.flash.intensity = this.ft > 0 ? this.fp * this.ft / this.f0 : 0; }
    this.waves = this.waves.filter(w => (w.t += dt / (.38 * Math.sqrt(w.s))) < 1); this.rings.forEach((m, i) => { const w = this.waves[i]; m.visible = !!w; if (w) { m.position.set(w.x, w.y, w.z); m.scale.setScalar(.5 + 7.5 * w.s * (1 - (1 - w.t) ** 2)); m.material.uniforms.k.value = w.t; } });
    this.embers = this.embers.filter(e => { e.t += dt; if (R() < dt * 16 * e.s) this.glow.add({ x: e.x + rr(-1, 1) * e.s, y: .25, z: e.z + rr(-1, 1) * e.s, vx: .2, vy: rr(.8, 1.7), vz: 0, s0: rr(.5, .9), s1: .2, a: .8, r: 5, gn: 1.7, b: .3, fire: 1, life: rr(.4, .8), rot: 0, asp: 1.5, fo: .7 }); return e.t < 2.2 * e.s; });
    this.smoke.update(dt, cam); this.glow.update(dt, cam); this.spr.update(dt);
    const o = this.o; let n = 0; this.tl = this.tl.filter(t => { t.t += dt * 110; if (t.t > t.L) return false; const l = Math.min(1.5, t.L - t.t); o.position.copy(t.a).addScaledVector(t.d, t.t + l / 2); o.lookAt(o.position.x + t.d.x, o.position.y + t.d.y, o.position.z + t.d.z); o.scale.set(.11, .11, l); o.updateMatrix(); this.tr.setColorAt(n, t.c); this.tr.setMatrixAt(n++, o.matrix); o.scale.set(1, 1, 1); return true; }); this.tr.count = n; this.tr.instanceMatrix.needsUpdate = true; if (this.tr.instanceColor) this.tr.instanceColor.needsUpdate = true;
  }
}
