// Véhicules modélisés d'après une planche de face, de profil, de dos et de dessus :
// volume taillé dans les quatre silhouettes, texture projetée depuis la vue qui regarde chaque face.
import * as THREE from 'three';
const bin = async u => { const t = atob((await import(u)).default), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
export const VEH3 = {};
async function charge(type, n) {
  try {
    const rj = await fetch(`img/v_${n}.json`); if (!rj.ok) return; const S = await rj.json(), b = await bin(`./d_v_${n}.js`);
    const L = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L)).trim()); let o = 4 + L;
    const P = new Float32Array(b.slice(o, o + h.nv * 12)); o += h.nv * 12; const N = new Int8Array(b.slice(o, o + h.nv * 3)); o += h.nv * 3; o += (4 - (h.nv * 3) % 4) % 4; const I = new Uint16Array(b.slice(o, o + h.ni * 2));
    const n3 = h.nv, pos = new Float32Array(n3 * 3), nr = new Float32Array(n3 * 3);
    for (let i = 0; i < n3; i++) { pos[i * 3] = .5 - P[i * 3]; pos[i * 3 + 1] = P[i * 3 + 1]; pos[i * 3 + 2] = -P[i * 3 + 2]; nr[i * 3] = -N[i * 3] / 127; nr[i * 3 + 1] = N[i * 3 + 1] / 127; nr[i * 3 + 2] = -N[i * 3 + 2] / 127; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('aRest', new THREE.BufferAttribute(P, 3)); g.setAttribute('aRN', new THREE.BufferAttribute(new Float32Array(N).map(v => v / 127), 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere();
    const tx = await new THREE.TextureLoader().loadAsync(`img/v_${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.MeshStandardMaterial({ map: tx, roughness: .6, metalness: .25, envMapIntensity: .8 });
    m.onBeforeCompile = sh => {
      const W = S.W, H = S.H, Lp = S.L;
      Object.assign(sh.uniforms, { vSd: { value: new THREE.Vector4(S.S[0] / W, 1 - S.S[1] / H, Lp / W, Lp / H) }, vFr: { value: new THREE.Vector4(S.F[0] / W, 1 - S.F[1] / H, Lp / S.F[2] / W, Lp / S.F[2] / H) }, vBk: { value: new THREE.Vector4(S.B[0] / W, 1 - S.B[1] / H, Lp / S.B[2] / W, Lp / S.B[2] / H) }, vTp: { value: new THREE.Vector4(S.T[0] / W, 1 - S.T[1] / H, Lp / S.T[2] / W, Lp / S.T[2] / H) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest; attribute vec3 aRN; varying vec3 vRest; varying vec3 vRN;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvRest = aRest; vRN = aRN;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 vSd, vFr, vBk, vTp; varying vec3 vRest; varying vec3 vRN;').replace('#include <map_fragment>', `
        vec3 nn = normalize(vRN); vec4 w = pow(vec4(max(-nn.x, 0.), max(nn.x, 0.), abs(nn.z), max(nn.y, 0.)), vec4(3.)) + vec4(0., 0., .03, 0.); w /= (w.x + w.y + w.z + w.w);
        vec4 cF = texture2D(map, vec2(vFr.x + vRest.z * vFr.z, vFr.y + vRest.y * vFr.w));
        vec4 cB = texture2D(map, vec2(vBk.x - vRest.z * vBk.z, vBk.y + vRest.y * vBk.w));
        vec4 cS = texture2D(map, vec2(vSd.x + vRest.x * vSd.z, vSd.y + vRest.y * vSd.w));
        vec4 cT = texture2D(map, vec2(vTp.x + vRest.x * vTp.z, vTp.y - vRest.z * vTp.w));
        diffuseColor *= cF * w.x + cB * w.y + cS * w.z + cT * w.w; diffuseColor.rgb *= mix(1., .05, smoothstep(.1, .55, -nn.y)); /* dessous de caisse sombre */`);
    };
    VEH3[type] = { g, m };
  } catch (e) { console.warn('véhicule', n, e); }
}
export const pret3d = (liste) => Promise.all(Object.entries(liste).map(([t, n]) => charge(t, n)));
