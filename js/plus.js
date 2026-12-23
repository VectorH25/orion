// Ressources de la banque d'images : matières, effets animés, classes khar et cinématiques.
import * as THREE from 'three';
let low = false; try { low = localStorage.getItem('orion-q') === '0'; } catch (e) { }
const TL = new THREE.TextureLoader(), cache = {};
export function tex(n, color = true) { const k = n + color; if (cache[k]) return cache[k]; const t = cache[k] = TL.load(`img/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
// couleur + relief ; en qualité basse, la couleur seule
export const surf = (n, k = 1) => low ? { map: tex(n) } : { map: tex(n), normalMap: tex(n + '_n', false), normalScale: new THREE.Vector2(k, -k) };

// ---------- effets : un atlas de 4 × 2 images, dessiné en une seule passe ----------
export const CELL = { feu: 0, plasma: 1, khar: 2, eclair: 3, etincelles: 4, bouclier: 5, portail: 6 };
export class Sprites {
  constructor(scene, cap = 36) {
    this.cap = cap; this.list = []; const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new Float32Array(cap * 4); this.b = new Float32Array(cap * 4); for (const [n, arr] of [['iA', this.a], ['iB', this.b]]) { const t = new THREE.InstancedBufferAttribute(arr, 4); t.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, t); } g.instanceCount = 0;
    const at = TL.load('img/effets.webp'); at.colorSpace = THREE.SRGBColorSpace; at.generateMipmaps = false; at.minFilter = THREE.LinearFilter;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: at } },
      vertexShader: 'attribute vec4 iA,iB;varying vec2 u;varying float k;void main(){float c=iB.y;u=(uv+vec2(mod(c,4.),1.-floor(c/4.)))*vec2(.25,.5);k=iB.x;float s=sin(iB.z),o=cos(iB.z);vec4 mv=viewMatrix*vec4(iA.xyz,1.);mv.xy+=mat2(o,s,-s,o)*position.xy*iA.w;mv.z+=iB.w;gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform sampler2D t;varying vec2 u;varying float k;void main(){vec3 c=texture2D(t,u).rgb;gl_FragColor=vec4(c*c*(1.+c)*k*1.7,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; scene.add(this.mesh);
  }
  add(cell, x, y, z, s0, s1, life, o = {}) { if (this.list.length >= this.cap) this.list.shift(); this.list.push({ c: CELL[cell], x, y, z, s0, s1, life, t: 0, r: o.r ?? Math.random() * 6.28, vr: o.vr || 0, k: o.k || 1, f: o.f ?? .3 }); }
  update(dt) {
    this.list = this.list.filter(p => (p.t += dt) < p.life); this.list.forEach((p, i) => { const k = p.t / p.life, e = 1 - (1 - k) ** 3; this.a.set([p.x, p.y, p.z, p.s0 + (p.s1 - p.s0) * e], i * 4); this.b.set([p.k * Math.min(1, (1 - k) / .7), p.c, p.r + p.vr * p.t, p.f], i * 4); });
    this.g.instanceCount = this.list.length; this.mesh.visible = !!this.list.length; if (this.list.length) this.g.attributes.iA.needsUpdate = this.g.attributes.iB.needsUpdate = true;
  }
}

// ---------- classes khar ----------
// hp santé, sc taille, sp vitesse, dm dégâts, ac précision, cd pause entre rafales, b balles par rafale, rg portée
export const KINDS = [null,
  { id: 'ecl', n: 'Éclaireur', hp: 65, sc: .93, sp: 1.45, dm: .75, ac: .95, cd: .7, b: 3, rg: 55 },
  { id: 'brute', n: 'Brute', hp: 330, sc: 1.24, sp: .74, dm: 1.25, ac: .8, cd: .85, b: 7, rg: 45 },
  { id: 'snip', n: 'Tireur d’élite', hp: 75, sc: 1.02, sp: .9, dm: 4.2, ac: 1.5, cd: 2.3, b: 1, rg: 95 },
  { id: 'boucl', n: 'Porte-bouclier', hp: 150, sc: 1.06, sp: .85, dm: .9, ac: .85, cd: 1, b: 3, rg: 50, shield: 1 },
  { id: 'pretre', n: 'Prêtre', hp: 120, sc: 1.08, sp: .95, dm: .7, ac: .8, cd: 1.4, b: 2, rg: 50, heal: 1 }];
const mats = {};
export function setKind(s, i, stats = true) {
  const K = KINDS[i]; if (!K || s.ki === i) return s; s.ki = i; s.K = K; s.sc = K.sc; s.o.scale.setScalar(K.sc); s.name = K.n;
  if (!mats[i]) { const t = TL.load(`img/khar_${K.id}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mats[i] = new THREE.MeshStandardMaterial({ map: t, roughness: .8, metalness: .05, envMapIntensity: .65 }); }
  s.r.traverse(n => { if (n.isMesh && n.name === 'body_foe') n.material = mats[i]; }); if (stats) s.hp = s.max = K.hp; return s;
}
// tirage : les classes arrivent peu à peu, avec un plafond de chacune en même temps
export function pickKind(level, foes) {
  const n = i => foes.filter(f => !f.dead && f.ki === i).length, r = Math.random(); const pool = [];
  if (level >= 1 && n(1) < 3) pool.push([1, .17]); if (level >= 2 && n(4) < 2) pool.push([4, .11]); if (level >= 3 && n(2) < 1 + (level > 8)) pool.push([2, .09]); if (level >= 3 && n(3) < 1 + (level > 10)) pool.push([3, .09]); if (level >= 4 && n(5) < 1) pool.push([5, .08]);
  let a = 0; for (const [i, p] of pool) if (r < (a += p)) return i; return 0;
}

// ---------- cinématique plein écran, que l'on peut passer ----------
export function cinema(src, done, muted) {
  const d = document.createElement('div'); d.id = 'cine'; d.innerHTML = `<video src="img/${src}.mp4" playsinline></video><button type="button">Passer</button>`; const v = d.firstChild; let end = 0; v.muted = !!muted; v.volume = .7;
  const fin = () => { if (end) return; end = 1; removeEventListener('keydown', key, true); clearInterval(pd); v.pause(); v.removeAttribute('src'); d.remove(); done(); };
  const key = e => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); fin(); } }; const t0 = performance.now(), pd = setInterval(() => { const g = [...(navigator.getGamepads?.() || [])].find(g => g); if (g && performance.now() - t0 > 600 && g.buttons.some((b, i) => i < 10 && b.pressed)) fin(); else if (performance.now() - t0 > 12000 || (v.readyState < 2 && performance.now() - t0 > 5000)) fin(); }, 80);
  v.onended = v.onerror = fin; d.lastChild.onclick = fin; addEventListener('keydown', key, true); document.body.append(d); v.play().catch(() => { v.muted = true; v.play().catch(fin); });
}
