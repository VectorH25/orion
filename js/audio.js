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
export function speak(who, text) {
  if (S.mute || !S.voice) return; try { const s = window.speechSynthesis; if (!s) return; const v = s.getVoices().filter(v => v.lang.startsWith('fr')); if (!v.length) return; const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.voice = v[{ Rook: 0, Nix: 1, Vega: 2 }[who] % v.length]; [u.pitch, u.rate] = PITCH[who]; u.volume = .85; s.speak(u); } catch (e) { }
}
