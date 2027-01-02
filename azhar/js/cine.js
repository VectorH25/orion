// AZHAR : rendu cinéma (F8) et direction artistique « TORDAM » adaptée aux chapitres.
// Tout est visuel : lumière rasante et brume par chapitre, patine des surfaces, relief des matières, micro-vie au sol,
// décor de façade du kit, post-traitement (bloom à seuil élevé, netteté, grain, vignettage). Aucune boîte, aucun tirage des niveaux.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { creerSol } from './sol.js';
import { KTD, lueursKit } from './kitaz.js';

// réglages par chapitre : soleil (hauteur, couleur, force), rebond du ciel, brume, exposition, ciel (horizon, zénith)
const CL = {
  medina: { y: .25, sc: 0xffc98e, si: 4.5, hi: 1.5, hg: 0x9a7658, fc: 0xe8c9a2, fd: .0072, ex: 1, hor: [1, .8, .6] },
  falaises: { y: .28, sc: 0xffcf98, si: 4.4, hi: 1.5, hg: 0xa07a58, fc: 0xe6cdb0, fd: .0066, ex: 1, hor: [.98, .82, .64] },
  palais: { y: .5, sc: 0xa8c0ff, si: 1.75, hi: 1.15, hc: 0x8aa4d8, hg: 0x3c3a36, fc: 0x2a3a58, fd: .0105, ex: 1.42 },   // nuit : lune et brume bleutée douce
  sanctuaire: { sc: 0xffd0a0, si: .6, hi: 1.05, fc: 0x2c1c12, fd: .019, ex: 1.52 },
};
const GRADE = { uniforms: { tDiffuse: { value: null }, vig: { value: .16 }, sat: { value: 1.0 }, con: { value: 1.05 }, tint: { value: new THREE.Vector3(1.015, 1, .975) }, tm: { value: 0 }, px: { value: new THREE.Vector2(1 / 1280, 1 / 720) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, sat, con, tm; uniform vec2 px; uniform vec3 tint; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 x = c.rgb;
      vec3 bl = (texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb) * .25;
      x = max(x + (x - bl) * .28, 0.);   // netteté légère
      float l = dot(x, vec3(.2126, .7152, .0722)); x = mix(vec3(l), x, sat); x = (x - .5) * con + .5; x *= tint;
      vec3 y = clamp(x, 0., 1.); x = mix(x, y * y * (3. - 2. * y), .14);   // courbe en S douce
      x *= 1. - vig * smoothstep(.38, .9, distance(vUv, vec2(.5)));   // vignettage léger
      float gn = fract(sin(dot(floor(vUv / px) + tm * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - .5; x += gn * .016 * (1. - .6 * dot(y, vec3(.333)));   // grain fin
      gl_FragColor = vec4(clamp(x, 0., 1.), c.a); }` };

export function creeCine({ ren, scene, cam, sun, hemi, dome, pmrem, MAT, store }) {
  let on = true; try { const q = new URLSearchParams(location.search).get('cine'); on = q != null ? q !== '0' : store.get('cine', '1') !== '0'; } catch (e) { }
  const SOL = creerSol(scene), TD = KTD; let comp = null, compT = '', Zc = null;
  const C = { get on() { return on; }, sol: SOL };

  // patine : désaturation légère vers des tons sourds (moins sur le sable), salissure au pied des murs et sous les corniches
  const patine = (m, k) => { if (!m || m.userData.td) return; m.userData.td = 1; const ob = m.onBeforeCompile, ok = m.customProgramCacheKey?.bind(m), sable = /sable|pave/.test(k) ? 1 : 0;
    m.customProgramCacheKey = () => 'aztd' + sable + (ok ? ok() : ''); m.onBeforeCompile = (sh, r) => { ob?.call(m, sh, r); sh.uniforms.uTd = TD;
      sh.vertexShader = 'attribute float aTop; varying float vTop; varying vec3 vTdW; varying vec3 vTdN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTop = aTop; { vec4 tw = vec4(transformed, 1.); vTdW = (modelMatrix * tw).xyz; vTdN = normalize(mat3(modelMatrix) * objectNormal); }');
      sh.fragmentShader = 'uniform float uTd; uniform float uBase; varying float vTop; varying vec3 vTdW; varying vec3 vTdN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (uTd > 0.) { float vt = smoothstep(.5, .85, 1. - abs(vTdN.y)), lm = dot(diffuseColor.rgb, vec3(.3, .59, .11));
        diffuseColor.rgb = mix(diffuseColor.rgb, lm * vec3(1.05, 1., .9), ${sable ? '.08' : '.17'} * uTd);
        float pied = 1. - smoothstep(0., 1.9, vTdW.y - ${'uBase'}), sous = vTop > 1. ? 1. - smoothstep(0., 1.1, vTop - 1000. - vTdW.y) : 0.;
        diffuseColor.rgb *= 1. - uTd * vt * (pied * .26 + sous * .3); }`); sh.uniforms.uBase = BASE; }; m.needsUpdate = true; };
  const BASE = { value: 0 };
  // relief : normales plus marquées, rugosité plus contrastée (pierre, pisé, grès gravé, pavés)
  const relief = (m, k) => { const u = m.userData, v = on ? 1 : 0; if (u.cv === v) return; u.cv = v; if (m.normalMap) { u.ns0 ||= m.normalScale.clone(); m.normalScale.copy(u.ns0).multiplyScalar(on ? 1.65 : 1); } if (u.r0 == null) u.r0 = m.roughness; m.roughness = on ? (/pave|pierre|frise/.test(k) ? u.r0 - .16 : u.r0 + .03) : u.r0; };
  const MATS = ['adobe', 'pierre', 'frise', 'roche', 'sable', 'pave', 'bois', 'deco', 'uni', 'bronze'];

  // éclats lumineux : seules les flammes et les lanternes passent le seuil du bloom (jamais le sable ni le pisé)
  const lueurs = Z => { Z.B.g.traverse(o => { if (o.isSprite && o.material.blending === THREE.AdditiveBlending) { o.material.userData.c0 ??= o.material.color.getHex(); o.material.color.setScalar(on ? 5.5 : 1); } }); lueursKit(on ? 7 : 1); };

  C.lumiere = (Z, base) => { Zc = Z; const c = on && CL[Z.id], U = dome.material.uniforms;
    U.sun.value.set(...Z.sun).normalize(); if (c?.y != null) { const v = U.sun.value, h = Math.hypot(v.x, v.z) || 1; v.set(v.x / h * Math.sqrt(1 - c.y * c.y), c.y, v.z / h * Math.sqrt(1 - c.y * c.y)); }
    U.hor.value.set(...(c?.hor || Z.ciel.hor)); U.fg.value.set(c ? c.fc : Z.ciel.fog);
    scene.fog.color.set(c ? c.fc : Z.ciel.fog); scene.fog.density = c ? c.fd : Z.ciel.d;
    hemi.color.set(c?.hc ?? Z.hemi[0]); hemi.groundColor.set(c?.hg ?? Z.hemi[1]); hemi.intensity = c ? c.hi : Z.hemi[2];
    sun.intensity = c ? c.si : Z.soleil; sun.color.set(c ? c.sc : (Z.soleilC || 0xffe0b0)); ren.toneMappingExposure = c ? c.ex : base;
    { const s = new THREE.Scene(), m = dome.clone(); s.add(m); const e = pmrem.fromScene(s, .02, .1, 600); scene.environment?.dispose?.(); scene.environment = e.texture; }
    TD.value = on ? 1 : 0; BASE.value = Z.C.base != null && Z.C.base > -50 ? Z.C.base : -1e4;
    for (const k of MATS) if (MAT[k]) { patine(MAT[k], k); relief(MAT[k], k); }
    Z.B.g.traverse(o => { if (o.userData.cine) o.visible = on; });
    lueurs(Z); try { SOL.charge(Z, on); } catch (e) { console.error('sol', e); }
  };
  C.set = (v, Z, base) => { on = !!v; store.set('cine', on ? '1' : '0'); comp = null; if (Z) C.lumiere(Z, base); toast(); };
  // post-traitement : actif seulement avec le rendu cinéma (qualité normale ou haute)
  C.rendu = (pr, Q) => { if (!on || Q < 1) return false; const t = innerWidth + 'x' + innerHeight + 'x' + pr;
    if (!comp) { const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: window.__AZMSAA ?? 4 }); comp = new EffectComposer(ren, rt); comp.addPass(new RenderPass(scene, cam));
      comp.addPass(comp.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .22, .4, 5)); comp.addPass(new OutputPass()); comp.addPass(comp.grade = new ShaderPass(GRADE)); compT = ''; }
    if (t !== compT) { compT = t; comp.setPixelRatio(pr); comp.setSize(innerWidth, innerHeight); comp.bloom.resolution.set(innerWidth * pr / 2, innerHeight * pr / 2); comp.grade.uniforms.px.value.set(1 / (innerWidth * pr), 1 / (innerHeight * pr)); }
    comp.grade.uniforms.tm.value = performance.now() / 1000 % 100; comp.render(); return true; };
  // message en bas de l'écran, sous les sous-titres (jamais sur l'objectif ni les compteurs)
  let el = null, tt = 0; const toast = () => { if (!el) { el = document.createElement('div'); Object.assign(el.style, { position: 'fixed', left: '50%', bottom: '18px', transform: 'translateX(-50%)', padding: '6px 14px', background: 'rgba(16,10,6,.7)', color: '#efe3cc', font: '600 14px system-ui,sans-serif', borderRadius: '5px', pointerEvents: 'none', zIndex: 40, transition: 'opacity .35s' }); document.body.appendChild(el); } el.textContent = 'Rendu cinéma ' + (on ? 'activé' : 'coupé') + ' (F8)'; el.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => el.style.opacity = 0, 1700); };
  return C;
}
