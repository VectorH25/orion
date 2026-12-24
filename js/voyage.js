// Cinématique du voyage : vol animé sur la carte du monde, puis la ville d'arrivée avec le briefing radio.
import { LAND } from './land.js';
const RINGS = LAND.split('|').map(r => r.split(' ').map(p => p.split(',').map(Number)));
const vec = ([la, lo]) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)]; };
function route(A, B, n = 80) { // grand cercle, longitudes déroulées
  const a = vec(A), b = vec(B), d = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), out = []; let prev = null;
  for (let i = 0; i <= n; i++) { const t = i / n, s1 = Math.sin((1 - t) * d) / Math.sin(d), s2 = Math.sin(t * d) / Math.sin(d), v = [0, 1, 2].map(k => a[k] * s1 + b[k] * s2); let lo = Math.atan2(v[1], v[0]) * 180 / Math.PI; const la = Math.asin(v[2]) * 180 / Math.PI; if (prev !== null) while (lo - prev > 180) lo -= 360; if (prev !== null) while (lo - prev < -180) lo += 360; prev = lo; out.push([la, lo]); }
  return out;
}
export function voyage(o, done) {
  const d = document.createElement('div'); d.id = 'voy'; d.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0b1118;color:#f3ece1;font-family:Barlow,Arial,sans-serif;overflow:hidden';
  d.innerHTML = '<canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas><div class="vt" style="position:absolute;left:5%;right:5%;bottom:7%;max-width:900px"></div><button type="button" style="position:absolute;right:20px;top:16px;padding:8px 16px;background:#0008;color:#fff;border:1px solid #fff6;border-radius:6px;font:600 15px Barlow,Arial">Passer</button>';
  document.body.append(d); const cv = d.firstChild, c = cv.getContext('2d'), tx = d.children[1], img = new Image(); let ok = 0; img.onload = () => ok = 1; img.src = o.img;
  const R = o.space ? Array.from({ length: 81 }, (_, i) => { const t = i / 80, b = Math.sin(t * Math.PI) * 8; return [o.from[0] + (o.to[0] - o.from[0]) * t + b, o.from[1] + (o.to[1] - o.from[1]) * t]; }) : route(o.from, o.to), F = 6200, t0 = performance.now(); let end = 0, raf = 0, phase = 0, li = -1, nextAt = 0;
  const lons = R.map(p => p[1]), lats = R.map(p => p[0]), cLo = (Math.min(...lons) + Math.max(...lons)) / 2, cLa = (Math.min(...lats) + Math.max(...lats)) / 2, span = Math.max(40, (Math.max(...lons) - Math.min(...lons)) * 1.35, (Math.max(...lats) - Math.min(...lats)) * 2.4) * (o.space ? 1.9 : 1);
  const fin = () => { if (end) return; end = 1; cancelAnimationFrame(raf); clearInterval(pd); removeEventListener('keydown', key, true); try { speechSynthesis.cancel(); } catch (e) { } d.remove(); done(); };
  const key = e => { if (['Space', 'Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); fin(); } };
  const pd = setInterval(() => { const g = [...(navigator.getGamepads?.() || [])].find(g => g); if (g && performance.now() - t0 > 800 && (g.buttons[0]?.pressed || g.buttons[9]?.pressed)) fin(); }, 120);
  addEventListener('keydown', key, true); d.lastChild.onclick = fin;
  const say = (who, line) => { tx.innerHTML = `<div style="font:600 13px Barlow,Arial;letter-spacing:.14em;text-transform:uppercase;color:#9fd18b">Radio · ${who}</div><div style="font:500 clamp(18px,2.4vw,26px)/1.35 Barlow,Arial;text-shadow:0 2px 8px #000">${line}</div>`; try { o.speak?.(who, line); } catch (e) { } };
  const frame = now => {
    const W = cv.width = innerWidth * Math.min(2, devicePixelRatio || 1), H = cv.height = innerHeight * Math.min(2, devicePixelRatio || 1), t = now - t0, k = Math.min(1, t / F), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    if (t < F + 600) { // la carte
      const sc = W / span, P = (la, lo) => [W / 2 + (lo - cLo) * sc, H / 2 - (la - cLa) * sc];
      c.fillStyle = '#0d1b26'; c.fillRect(0, 0, W, H); c.strokeStyle = '#ffffff10'; c.lineWidth = 1; if (!o.space) for (let g = -180; g <= 540; g += 15) { const [x] = P(0, g - 180); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } if (!o.space) for (let g = -90; g <= 90; g += 15) { const [, y] = P(g, 0); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      if (o.space) { c.fillStyle = '#05060c'; c.fillRect(0, 0, W, H); for (const [cx, cy, rr, col] of [[.3, .4, .5, '60,40,120'], [.75, .65, .45, '20,90,120'], [.55, .2, .3, '120,50,60']]) { const gr = c.createRadialGradient(cx * W, cy * H, 0, cx * W, cy * H, rr * W); gr.addColorStop(0, `rgba(${col},.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); } let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(255,255,255,${.2 + rn() * .7})`; const r = rn() * 1.6 + .3; c.fillRect(rn() * W, rn() * H, r, r); } for (const q of (o.sys || []).filter(q => q[2] !== o.from[2] && q[2] !== o.to[2])) { const [X, Y] = P(q[0], q[1]); c.fillStyle = '#9fd8ff55'; c.beginPath(); c.arc(X, Y, 5, 0, 7); c.fill(); c.fillStyle = '#c8d8e8aa'; c.font = `500 ${Math.round(W / 80)}px Barlow,Arial`; c.fillText(q[2], X + 9, Y + 16); } }
      c.fillStyle = '#3a4a3c'; c.strokeStyle = '#6c7f6a'; c.lineWidth = 1.2;
      if (!o.space) for (const off of [-360, 0, 360]) for (const r of RINGS) { c.beginPath(); r.forEach(([x, y], i) => { const [X, Y] = P(90 - y / 4, x / 4 - 180 + off); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); c.fill(); c.stroke(); }
      c.setLineDash([10, 8]); c.strokeStyle = '#ffffff55'; c.lineWidth = 2.5; c.beginPath(); R.forEach(([la, lo], i) => { const [X, Y] = P(la, lo); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); c.setLineDash([]);
      const m = Math.max(1, Math.round(e * (R.length - 1))); c.strokeStyle = '#ffb347'; c.lineWidth = 3.5; c.beginPath(); R.slice(0, m + 1).forEach(([la, lo], i) => { const [X, Y] = P(la, lo); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
      for (const [q, nm] of [[R[0], o.from[2]], [R[R.length - 1], o.to[2]]]) { const [X, Y] = P(q[0], q[1]); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(X, Y, 7, 0, 7); c.fill(); c.fillStyle = '#f3ece1'; c.font = `600 ${Math.round(W / 60)}px Barlow,Arial`; c.fillText(nm, X + 12, Y - 10); }
      const i0 = Math.min(R.length - 2, Math.floor(e * (R.length - 1))), [x0, y0] = P(...R[i0]), [x1, y1] = P(...R[i0 + 1]), fr = e * (R.length - 1) - i0, px = x0 + (x1 - x0) * fr, py = y0 + (y1 - y0) * fr, an = Math.atan2(y1 - y0, x1 - x0);
      c.save(); c.translate(px, py); c.rotate(an); c.fillStyle = '#ffffff'; const s = W / 90; c.beginPath(); c.moveTo(s, 0); c.lineTo(-s * .6, -s * .14); c.lineTo(-s * .2, -s * .9); c.lineTo(-s * .45, -s * .9); c.lineTo(-s * .9, -s * .1); c.lineTo(-s, -s * .45); c.lineTo(-s * 1.1, -s * .45); c.lineTo(-s, 0); c.lineTo(-s * 1.1, s * .45); c.lineTo(-s, s * .45); c.lineTo(-s * .9, s * .1); c.lineTo(-s * .45, s * .9); c.lineTo(-s * .2, s * .9); c.lineTo(-s * .6, s * .14); c.closePath(); c.fill(); c.restore();
      if (!phase) { phase = 1; tx.innerHTML = `<div style="font:700 clamp(28px,4.4vw,54px) Barlow,Arial;letter-spacing:.04em">${o.from[2]} → ${o.title}</div><div style="font:500 clamp(16px,2vw,22px)/1.4 Barlow,Arial;max-width:760px;margin-top:8px;text-shadow:0 2px 8px #000">${o.text}</div>`; }
      if (t > F) c.fillStyle = `rgba(0,0,0,${(t - F) / 600})`, c.fillRect(0, 0, W, H);
    } else { // la ville d'arrivée
      const u = (t - F - 600) / 1000; c.fillStyle = '#111'; c.fillRect(0, 0, W, H);
      if (ok) { const z = 1.06 + u * .012, iw = img.width, ih = img.height, s2 = Math.max(W / iw, H / ih) * z; c.drawImage(img, (W - iw * s2) / 2 - u * 6, (H - ih * s2) / 2, iw * s2, ih * s2); }
      const gr = c.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#000d'); c.fillStyle = gr; c.fillRect(0, 0, W, H); if (u < .6) { c.fillStyle = `rgba(0,0,0,${1 - u / .6})`; c.fillRect(0, 0, W, H); }
      if (phase === 1) { phase = 2; nextAt = t + 200; tx.innerHTML = `<div style="font:600 14px Barlow,Arial;letter-spacing:.16em;text-transform:uppercase;color:#ffb347">${o.mis?.[0] || o.title}</div><div style="font:700 clamp(26px,4vw,48px) Barlow,Arial">${o.mis?.[1] || ''}</div><div style="font:500 clamp(15px,1.8vw,20px)/1.4 Barlow,Arial;max-width:760px;text-shadow:0 2px 8px #000">${o.mis?.[2] || ''}</div>`; nextAt = t + 3600; }
      if (t > nextAt) { li++; if (li >= o.lines.length) { if (li > o.lines.length) return fin(); nextAt = t + 1500; } else { say(...o.lines[li]); nextAt = t + Math.max(2800, o.lines[li][1].length * 62); } }
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
