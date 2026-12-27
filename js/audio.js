// Tous les sons sont synthétisés : aucun fichier audio.
let A, out, noise, rev, stat, statG; const S = { mute: false, voice: true };
export const audio = S;
export function initAudio() {
  if (A) { A.resume(); return; }
  try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  out = A.createGain(); const cp = A.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 5; out.connect(cp); cp.connect(A.destination); out.gain.value = S.mute ? 0 : .75;
  noise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = A.createBuffer(2, A.sampleRate * 1.6, A.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
  const cv = A.createConvolver(); cv.buffer = ir; rev = A.createGain(); rev.gain.value = .3; rev.connect(cv); cv.connect(out);
  const loop = (type, f, q, g) => { const s = A.createBufferSource(); s.buffer = noise; s.loop = true; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const v = A.createGain(); v.gain.value = g; s.connect(b); b.connect(v); v.connect(out); s.start(0, Math.random()); return v; };
  loop('lowpass', 260, .5, .10); S.fire = loop('bandpass', 700, .4, 0); statG = loop('bandpass', 2600, 1.4, 0);
  { const o = A.createOscillator(), o2 = A.createOscillator(), f = A.createBiquadFilter(), g = A.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 40; o2.frequency.value = 20; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start(); S.eng = { o, o2, f, g }; }
  stat = A.createOscillator(); stat.type = 'sawtooth'; stat.frequency.value = 62; const sg = A.createGain(); sg.gain.value = .0; stat.connect(sg); sg.connect(out); stat.start(); S.hum = sg;
}
export const setMute = m => { S.mute = m; if (out) out.gain.value = m ? 0 : .75; if (m) try { speechSynthesis.cancel(); } catch (e) { } };
export const pauseAudio = p => { if (A) p ? A.suspend() : A.resume(); try { p ? speechSynthesis.pause() : speechSynthesis.resume(); } catch (e) { } };
export function engine(on, v) { if (!A || !S.eng) return; const t = A.currentTime, e = S.eng, f = 32 + Math.abs(v) * 3.4; e.o.frequency.setTargetAtTime(f, t, .08); e.o2.frequency.setTargetAtTime(f / 2, t, .08); e.f.frequency.setTargetAtTime(260 + Math.abs(v) * 40, t, .1); e.g.gain.setTargetAtTime(on ? .09 + Math.min(.08, Math.abs(v) * .006) : 0, t, .12); }
export function ambience(fire, jam) { if (!A) return; const t = A.currentTime; S.fire.gain.setTargetAtTime(fire * (.12 + Math.random() * .1), t, .05); statG.gain.setTargetAtTime(jam * .11, t, .1); S.hum.gain.setTargetAtTime(jam * .05, t, .1); }
function burst(type, f0, f1, len, g, pan = 0, wet = .3, at = 0) {
  if (!A) return; const t = A.currentTime + at, s = A.createBufferSource(); s.buffer = noise; const b = A.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); const v = A.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + len); const p = A.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(b); b.connect(v); v.connect(p); p.connect(out); if (wet) { const w = A.createGain(); w.gain.value = wet; p.connect(w); w.connect(rev); } s.start(t, Math.random()); s.stop(t + len + .02);
}
function tone(type, f0, f1, len, g, at = 0) { if (!A) return; const t = A.currentTime + at, o = A.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + len); const v = A.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len + .02); }
export const sfx = {
  shot([f, len, lo, g, hp]) { // tir à énergie : sifflement descendant, souffle court et grave
    burst('bandpass', f * .5, Math.min(900, f * .2), len * .7, .45, 0, .6); tone('sawtooth', 1400 + f * .12, 160 + lo, len * .75, g * .32); tone('square', 900 + f * .08, 90, len * .5, g * .12); tone('sine', lo * 1.4, 40, len * .9, g * .9); if (hp) burst('highpass', 3200, 6000, .03, hp * .6, 0, 0); }, whoosh() { burst('bandpass', 700, 2200, .9, .7, 0, .5); }, rack() { burst('bandpass', 1500, 1000, .06, .45, .15, .1, .26); burst('bandpass', 2200, 1500, .06, .5, .15, .1, .46); }, swap() { burst('bandpass', 1300, 900, .06, .3, .1, .05); burst('bandpass', 2400, 1800, .04, .3, .1, .05, .16); },
  far(d, pan, ally) { const g = Math.min(.6, 5 / (d + 6)); burst('lowpass', Math.max(700, 5200 - d * 90), 260, .2, g, pan, 1.2); tone('sine', ally ? 140 : 110, 45, .1, g * .6); },
  whiz(pan) { burst('bandpass', 3800, 1100, .13, .3, pan, .1); }, hit() { burst('highpass', 3500, 5000, .035, .4, 0, 0); tone('square', 1500, 1100, .04, .06); }, kill() { tone('triangle', 900, 1250, .09, .22); tone('triangle', 1350, 1700, .1, .16, .06); },
  hurt() { burst('lowpass', 500, 120, .2, .7, 0, .1); tone('sine', 120, 60, .16, .4); }, dry() { burst('bandpass', 2600, 2200, .03, .3, 0, 0); },
  reload(L = 2.05) { for (const [a, b, l, g, t] of [[1800, 1200, .05, .4, .08], [900, 700, .08, .5, .41], [2600, 1700, .05, .5, .71], [2000, 2600, .04, .45, .79]]) burst('bandpass', a, b, l, g, .2, .1, t * L); },
  step(run) { burst('lowpass', run ? 900 : 650, 180, .09, run ? .2 : .11, Math.random() * .3 - .15, .05); if (Math.random() < .5) burst('highpass', 2600, 1800, .05, .035, 0, 0); },
  radio(on) { burst('bandpass', on ? 2200 : 1700, on ? 1800 : 2400, .09, .2, 0, 0); tone('square', on ? 1180 : 820, on ? 1180 : 820, .05, .04, .03); },
  boom(s = 1, d = 0) { const v = 14 / (14 + d), n = Math.sqrt(s); burst('lowpass', 2600, 45, 1.3 * n, 1.2 * v * n, 0, 1.5); burst('lowpass', 300, 30, 2 * n, 1.2 * v * n, 0, .8, .05); tone('sine', 95, 20, 1 * n, 1.1 * v * n); for (let i = 0; i < 6; i++) burst('highpass', 4000, 6000, .05, .3, Math.random() - .5, .2, .1 + Math.random() * .7); }, zap() { burst('bandpass', 5200, 2400, .08, .5, 0, .3); tone('sawtooth', 240, 60, .09, .16); },
  flame() { burst('bandpass', 500, 260, .14, .35, 0, .2); burst('lowpass', 1400, 400, .08, .2, 0, 0); }, throw() { burst('bandpass', 900, 500, .12, .3, 0, 0); }, beep() { tone('square', 1800, 1800, .05, .05); }, crash(v) { burst('lowpass', 1800, 120, .35, Math.min(1, v * .07), 0, .4); tone('sine', 80, 30, .3, Math.min(.8, v * .05)); },
  pick() { tone('triangle', 520, 780, .1, .22); tone('triangle', 780, 1170, .14, .2, .1); }, win() { [392, 494, 587, 784].forEach((f, i) => tone('triangle', f, f, .6, .14, i * .16)); }, shutter() { for (let i = 0; i < 22; i++) burst('bandpass', 700 + Math.random() * 500, 400, .07, .28, -.2, .4, i * .09); }
};
const PITCH = { Rook: [.72, 1.12], Nix: [1.25, 1.18], Vega: [1.0, 1.08] };
const WHO = []; export const VOIX = {}; let vcur = null;
fetch('voix/voix.json').then(r => r.ok ? r.json() : {}).then(m => { for (const [k, v] of Object.entries(m)) { VOIX[k] = v; const t = '*|' + k.split('|').slice(1).join('|'); if (!VOIX[t]) VOIX[t] = v; } }).catch(() => { });
export function speak(who, text) {
  if (S.mute || !S.voice) return; if (!WHO.includes(who)) WHO.push(who); const k = WHO.indexOf(who), clip = VOIX[who + '|' + text] || VOIX['*|' + text];
  if (clip) { try { vcur?.pause(); const a = new Audio(clip); a.volume = .95; vcur = a; if (A && !S.mute) { try { const src = A.createMediaElementSource(a), hp = A.createBiquadFilter(), lp = A.createBiquadFilter(), g = A.createGain(); hp.type = 'highpass'; hp.frequency.value = 320; lp.type = 'lowpass'; lp.frequency.value = 3400; g.gain.value = 1.15; src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); } catch (e) { } } radio(0); a.onended = () => radio(1); a.play().catch(() => { }); return; } catch (e) { } }
  try { const sy = window.speechSynthesis; if (!sy) return; const vs = sy.getVoices().filter(v => v.lang.startsWith('fr')); if (!vs.length) return; const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.voice = vs[k % vs.length]; [u.pitch, u.rate] = PITCH[who] || [[.72, 1.12], [1.25, 1.18], [1.0, 1.08]][k % 3]; u.volume = .85; u.onstart = () => radio(0); u.onend = () => radio(1); sy.speak(u); } catch (e) { }
}

// ===== musique générée en direct : une couleur par lieu, plus dense au combat =====
const STY = { // racine (Hz), gamme (demi-tons), tempo, timbre du nappage, couleur des percussions
  jura: [73.4, [0, 2, 3, 5, 7, 8, 10], 84, 'sawtooth', .7], ville: [82.4, [0, 2, 3, 5, 7, 8, 11], 92, 'sawtooth', .8], nuit: [69.3, [0, 1, 3, 5, 7, 8, 10], 76, 'triangle', .6],
  sud: [77.8, [0, 1, 4, 5, 7, 8, 10], 96, 'sawtooth', .9], port: [87.3, [0, 2, 3, 5, 7, 9, 10], 100, 'square', .8], metro: [65.4, [0, 2, 3, 5, 7, 8, 10], 112, 'square', 1], est: [73.4, [0, 2, 3, 6, 7, 8, 11], 80, 'sawtooth', .7], kyo: [92.5, [0, 2, 3, 7, 8], 88, 'triangle', .6],
  froid: [61.7, [0, 2, 3, 5, 7, 8, 10], 70, 'sine', .4], ocean: [69.3, [0, 2, 4, 7, 9], 86, 'triangle', .6], cite: [65.4, [0, 3, 5, 7, 10], 118, 'square', 1], jungle: [77.8, [0, 2, 3, 7, 9], 98, 'triangle', .9], epave: [55, [0, 1, 3, 6, 7, 8], 74, 'sawtooth', .5], forge: [58.3, [0, 1, 3, 5, 6, 8, 10], 104, 'sawtooth', 1.1] };
let M = null;
export function musique(style) { if (!A) return; const st = STY[style] || STY.ville; if (M && M.style === style) return; if (M) { const m0 = M; m0.bus.gain.setTargetAtTime(0, A.currentTime, .8); setTimeout(() => { clearInterval(m0.iv); m0.bus.disconnect(); }, 4000); }
  const bus = A.createGain(); bus.gain.value = 0; bus.gain.setTargetAtTime(.5, A.currentTime + .2, 1.5); bus.connect(out); const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(bus); const send = A.createGain(); send.gain.value = .35; lp.connect(send); send.connect(rev);
  const m = M = { style, bus, lp, it: .2, itT: .2, step: 0, next: A.currentTime + .1, bar: 0, chord: 0 }; const [root, sc, bpm, wav, perc] = st, sp = 60 / bpm / 4, f = d => root * Math.pow(2, (sc[((d % sc.length) + sc.length) % sc.length] + 12 * Math.floor(d / sc.length)) / 12);
  const note = (type, fr, t, len, g, dest = lp, det = 0) => { const o = A.createOscillator(), v = A.createGain(); o.type = type; o.frequency.value = fr; o.detune.value = det; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + Math.min(.08, len * .3)); v.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(v); v.connect(dest); o.start(t); o.stop(t + len + .05); };
  const hit = (fq, q, t, len, g, type = 'bandpass') => { const s = A.createBufferSource(); s.buffer = noise; const b = A.createBiquadFilter(); b.type = type; b.frequency.value = fq; b.Q.value = q; const v = A.createGain(); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(b); b.connect(v); v.connect(bus); s.start(t, Math.random()); s.stop(t + len + .02); };
  const kick = (t, g) => { const o = A.createOscillator(), v = A.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .18); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0005, t + .3); o.connect(v); v.connect(bus); o.start(t); o.stop(t + .32); };
  const PROG = [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]];
  m.iv = setInterval(() => { if (!A || A.state !== 'running') return; m.it += (m.itT - m.it) * .04; const I = m.it; m.lp.frequency.setTargetAtTime(500 + I * 2600, A.currentTime, .4);
    while (m.next < A.currentTime + .25) { const t = m.next, s = m.step % 16; if (s === 0) { m.chord = PROG[m.bar % 4]; m.bar++; for (const d of m.chord) { note(wav, f(d + 7), t, sp * 16 * 1.05, .05, lp, -7); note(wav, f(d + 7), t, sp * 16 * 1.05, .05, lp, 7); } note('sine', f(m.chord[0]) / 2, t, sp * 16, .18); }
      if (I > .35 && s % 4 === 0) note('triangle', f(m.chord[0]), t, sp * 3, .12 * I);
      if (I > .5 && s % 2 === 1) note(wav === 'sine' ? 'triangle' : 'square', f(m.chord[(s >> 1) % 3] + 14), t, sp * 1.6, .03 + .04 * (I - .5));
      if (I > .45) { if (s === 0 || s === 8 || (I > .8 && s === 11)) kick(t, .55 * perc * I); if (s === 4 || s === 12) hit(1800, .7, t, .18, .3 * perc * I); if (I > .65) hit(7000, 1, t, .05, .06 * perc * (s % 2 ? .5 : 1), 'highpass'); }
      else if (s === 0 && m.bar % 2 === 0) hit(140, 3, t, 1.2, .25 * perc);
      m.step++; m.next += sp; } }, 90);
}
export function intensite(v) { if (M) M.itT = Math.max(0, Math.min(1, v)); }
export function silenceMusique() { if (M) { const m0 = M; M = null; m0.bus.gain.setTargetAtTime(0, A.currentTime, .6); setTimeout(() => { clearInterval(m0.iv); m0.bus.disconnect(); }, 3000); } }

// ===== ambiances par lieu : vent, foule, houle, insectes, grondement, ventilation =====
let AMB = [];
export function decor(kind) { if (!A) return; for (const g of AMB) { g.gain.setTargetAtTime(0, A.currentTime, .5); setTimeout(() => g.disconnect(), 3000); } AMB = [];
  const bed = (type, fq, q, g, lfo = 0, lr = .1) => { const v = (() => { const sN = A.createBufferSource(); sN.buffer = noise; sN.loop = true; const bq = A.createBiquadFilter(); bq.type = type; bq.frequency.value = fq; bq.Q.value = q; const vg = A.createGain(); vg.gain.value = 0; sN.connect(bq); bq.connect(vg); vg.connect(out); sN.start(0, Math.random()); return vg; })(); v.gain.setTargetAtTime(g, A.currentTime + .1, 1); if (lfo) { const o = A.createOscillator(), og = A.createGain(); o.frequency.value = lr; og.gain.value = g * lfo; o.connect(og); og.connect(v.gain); o.start(); } AMB.push(v); return v; };
  const K = { ville: [['bandpass', 420, .6, .05, .3, .07], ['lowpass', 120, .7, .05]], foule: [['bandpass', 650, .9, .06, .4, .13], ['bandpass', 1600, 1.5, .02, .6, .3], ['lowpass', 110, .7, .05]], vent: [['bandpass', 500, .5, .07, .7, .09], ['highpass', 3000, .3, .015, .8, .05]], houle: [['lowpass', 380, .6, .12, .8, .12], ['highpass', 2500, .4, .02, .9, .12]], insectes: [['bandpass', 4200, 9, .025, .8, 3.1], ['bandpass', 5600, 12, .015, .9, 4.7], ['lowpass', 300, .5, .04, .3, .05]], forge: [['lowpass', 70, .8, .16, .4, .08], ['bandpass', 900, .5, .03, .6, .2]], ventil: [['lowpass', 160, 2, .08, .2, .3], ['bandpass', 2200, 6, .01, .5, .5]], neige: [['bandpass', 800, .4, .05, .7, .06], ['highpass', 5000, .3, .02, .6, .04]] }[kind] || [];
  for (const a of K) bed(...a); }

// ===== effet radio autour des voix : déclic, souffle, fin de transmission =====
const radio = (end) => { if (!A || S.mute) return; const t = A.currentTime, s = A.createBufferSource(); s.buffer = noise; const b = A.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = end ? 1800 : 2600; b.Q.value = 1.2; const v = A.createGain(); v.gain.setValueAtTime(.09, t); v.gain.exponentialRampToValueAtTime(.001, t + (end ? .22 : .12)); s.connect(b); b.connect(v); v.connect(out); s.start(t, Math.random()); s.stop(t + .3); const o = A.createOscillator(), g = A.createGain(); o.type = 'square'; o.frequency.value = end ? 1400 : 2200; g.gain.setValueAtTime(.025, t); g.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(g); g.connect(out); o.start(t); o.stop(t + .06); };
