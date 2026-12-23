// Arène en ligne : chacun pour soi ou deux équipes, par la même présence partagée que la coopération.
// Chaque joueur annonce les dégâts qu'il inflige à chacun (cumulés) ; la cible les retire de sa propre santé
// et annonce par qui elle a été éliminée. Les points d'un joueur sont la somme de ces annonces.
import * as THREE from 'three';
export const STAGE = 98, R_MAX = 58, GOAL = 15, TIME = 480;
const CENTER = { colonie: [0, 40], desert: [0, -60], temple: [0, -10], station: [0, 40] }, num = v => Number.isFinite(+v) ? +v : 0;
export function createPvp(ctx) {
  const N = ctx.net, P = { on: false, mode: 'dm', map: 'colonie', mid: 0, t: TIME, h: {}, by: {}, seen: {}, pts: {}, feed: [], out: 0, killer: '', rows: [], safe: 0, over: false };
  const name = p => String(p?.presence?.name || 'Joueur').slice(0, 24), me = () => N.myPeer() || 'moi';
  const mates = () => N.peers.filter(p => !p.isMe && (N.guest ? p.peer === N.host || (p.presence?.role === 'guest' && p.presence?.host === N.host) : p.presence?.role === 'guest' && p.presence?.host === me()));
  const vsOf = p => { const v = p.presence?.vs; return v && typeof v === 'object' && v.id === P.mid ? v : null; };
  P.center = () => CENTER[P.map] || [0, 0];
  // équipe : tirée de l'ordre des identifiants, donc la même pour tout le monde
  P.team = id => P.mode !== 'tdm' ? null : [me(), ...mates().map(p => p.peer)].sort().indexOf(id) % 2;
  P.isFoe = id => P.mode !== 'tdm' || P.team(id) !== P.team(me());
  P.begin = () => { P.on = true; P.over = false; P.out = 0; P.h = {}; P.by = {}; P.seen = {}; P.pts = {}; P.feed = []; P.safe = 2.5; if (!N.guest) { P.mid = 1 + (Date.now() % 1e8); P.t = TIME; } P.spawn(); ctx.box().hidden = false; };
  P.stop = () => { P.on = false; ctx.box().hidden = true; $out.hidden = true; for (const r of N.remotes.values()) tint(r.s, null); };
  P.spot = (away = 24) => { const [cx, cz] = P.center(), O = N.others(); let best = [cx, cz], bd = -1; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (R_MAX - 8), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, L = ctx.lim(); if (x < L[0] + 2 || x > L[1] - 2 || z < L[2] + 2 || z > L[3] - 2 || !ctx.free(x, z) || ctx.indoor(x, z)) continue; let d = 60; for (const s of O) d = Math.min(d, Math.hypot(s.p.x - x, s.p.z - z)); for (const f of ctx.foes()) if (!f.dead) d = Math.min(d, Math.hypot(f.p.x - x, f.p.z - z) * 1.3); if (d > bd) { bd = d; best = [x, z]; } if (d > away + 14) break; } return best; };
  P.spawn = () => { const G = ctx.G(), [x, z] = P.spot(), [cx, cz] = P.center(); G.p.x = x; G.p.z = z; G.p.y = 0; G.vx = G.vy = G.vz = 0; G.yaw = Math.atan2(-(cx - x), -(cz - z)); G.pit = 0; G.hp = 100; G.down = false; P.out = 0; P.safe = 2; ctx.refill(); };
  // ---------- ce que les autres reçoivent ----------
  P.extra = () => { if (!P.on) return { vs: null }; const v = { id: P.mid, h: P.h, by: P.by }; if (!N.guest) { v.m = P.mode; v.l = Math.max(0, Math.round(P.t)); } return { vs: v }; };
  P.hit = (s, dm) => { const id = s.peer; if (!id || !P.isFoe(id) || s.down || dm <= 0) return false; P.h[id] = Math.round(((P.h[id] || 0) + dm * .62) * 10) / 10; s.flinch = 1; return true; };
  P.targets = () => { if (!P.on) return []; const l = []; for (const [id, r] of N.remotes) { r.s.peer = id; if (!r.s.down && P.isFoe(id)) l.push(r.s); } return l; };
  P.die = (from) => { const G = ctx.G(); if (P.out > 0 || P.over) return; const k = from || 'x'; P.by[k] = (P.by[k] || 0) + 1; P.out = 3.5; G.hp = 0; G.down = true; P.killer = from ? name(N.peers.find(p => p.peer === from)) : ''; P.say(P.killer || 'Khar', 'vous'); ctx.inp().fire = false; };
  P.say = (a, b) => { P.feed.push([a, b, 5]); if (P.feed.length > 4) P.feed.shift(); };
  const kills = id => { let n = 0; if (id !== me()) n += num(P.by[id]); for (const p of mates()) if (p.peer !== id) n += num(vsOf(p)?.by?.[id]); return P.pts[id] = Math.max(P.pts[id] || 0, n); };
  const deaths = id => { const b = id === me() ? P.by : vsOf(mates().find(p => p.peer === id) || {})?.by; return b ? Object.values(b).reduce((a, v) => a + num(v), 0) : 0; };
  P.score = () => { P.rows = [{ id: me(), n: ctx.name() + ' (vous)', me: 1 }, ...mates().map(p => ({ id: p.peer, n: name(p) }))].map(r => ({ ...r, k: kills(r.id), d: deaths(r.id), t: P.team(r.id) })).sort((a, b) => b.k - a.k || a.d - b.d); return P.rows; };
  const total = t => P.rows.filter(r => r.t === t).reduce((a, r) => a + r.k, 0);
  P.result = () => { const r = P.score(); if (P.mode === 'tdm') { const a = total(P.team(me())), b = total(1 - P.team(me())); return { win: a > b, t: a === b ? 'Égalité' : a > b ? 'Votre équipe gagne' : 'L’équipe adverse gagne', p: `${a} à ${b}`, r }; } const tie = r[1] && r[1].k === r[0].k && r[1].d === r[0].d; return { win: !!r[0].me && !tie, t: tie ? 'Égalité' : r[0].me ? 'Victoire' : `${r[0].n} gagne`, p: `Premier à ${GOAL} éliminations, ou le meilleur après huit minutes.`, r }; };
  // teinte des adversaires et des équipiers, pour les distinguer au premier regard
  const tints = {}; function tint(s, k) { if (s.tk === k) return; s.tk = k; s.r.traverse(n => { if (!n.isMesh || !n.visible) return; n.m0 ||= n.material; const ar = Array.isArray(n.m0), kk = k + (ar ? s.troupe : ''); if (!k) { n.material = n.m0; return; } if (!tints[kk]) { const f = m => { m = m.clone(); m.color.set(k === 'foe' ? 0xff9a80 : 0x9fe4ff); m.emissive.set(k === 'foe' ? 0x3a0a04 : 0x04222e); return m; }; tints[kk] = ar ? n.m0.map(f) : f(n.m0); } n.material = tints[kk]; }); }
  const $out = document.createElement('div'); $out.id = 'vsout'; $out.hidden = true; $out.innerHTML = '<b></b><span></span>'; document.body.append($out);
  let uiT = 0; const last = {};
  P.tick = (dt) => {
    if (!P.on) return; const G = ctx.G(), id = me();
    if (N.guest) { const H = N.peers.find(p => p.peer === N.host)?.presence?.vs; if (H && typeof H === 'object' && H.id) { if (H.id !== P.mid) { P.mid = H.id; P.mode = H.m === 'tdm' ? 'tdm' : 'dm'; P.begin(); } P.t = num(H.l); P.lost = 0; } else if ((P.lost = (P.lost || 0) + dt) > 8 && !P.over) { P.over = true; ctx.finish(false); return; } } else P.t -= dt;
    P.safe = Math.max(0, P.safe - dt);
    for (const p of mates()) { const v = vsOf(p); if (!v) continue; const L = P.seen[p.peer] ||= { h: num(v.h?.[id]), by: { ...(v.by || {}) } }; const tot = num(v.h?.[id]), dm = Math.min(150, tot - L.h); L.h = tot;
      if (dm > 0 && !P.out && !P.safe && P.isFoe(p.peer)) { const s = N.remotes.get(p.peer)?.s; ctx.hurt(dm, s || { p: G.p }, p.peer); }
      for (const [k, n] of Object.entries(v.by || {})) { const c = num(n) - num(L.by[k]); if (c > 0) { L.by[k] = num(n); const s = N.remotes.get(p.peer)?.s; if (s) ctx.boomFx(s.p.x, s.p.y + 1, s.p.z); if (k === id) { ctx.killed(name(p)); P.say('Vous', name(p)); } else if (k !== p.peer) P.say(k === 'x' ? 'Khar' : name(N.peers.find(q => q.peer === k)), name(p)); } } }
    for (const [k, r] of N.remotes) { r.s.peer = k; tint(r.s, P.isFoe(k) ? 'foe' : 'ami'); }
    // limite de l'arène
    const [cx, cz] = P.center(), dx = G.p.x - cx, dz = G.p.z - cz, D = Math.hypot(dx, dz); if (D > R_MAX) { G.p.x = cx + dx / D * R_MAX; G.p.z = cz + dz / D * R_MAX; }
    if (P.out > 0) { P.out -= dt; if (P.out <= 0) P.spawn(); }
    if (!N.guest && !P.over) { // l'hôte peuple l'arène de quelques Khar tant qu'il y a moins de trois joueurs, et siffle la fin
      const n = 1 + mates().length, alive = ctx.foes().filter(f => !f.dead).length; if (n < 3 && alive < (n === 1 ? 5 : 3) && (P.kt = (P.kt || 3) - dt) <= 0) { P.kt = 5; ctx.khar(...P.spot(20)); }
      P.score(); const top = P.mode === 'tdm' ? Math.max(total(0), total(1)) : P.rows[0].k; if (P.t <= 0 || top >= GOAL * (P.mode === 'tdm' ? 1.6 : 1)) { P.over = true; ctx.finish(P.result().win); return; } }
    P.feed = P.feed.filter(f => (f[2] -= dt) > 0); if ((uiT -= dt) > 0) return; uiT = .2; ui();
  };
  function ui() {
    const b = ctx.box(), rows = P.score(), s = Math.max(0, Math.ceil(P.t)); b.textContent = ''; const line = (a, c, k) => { const e = document.createElement('div'); e.className = k || ''; const x = document.createElement('span'), y = document.createElement('b'); x.textContent = a; y.textContent = c; e.append(x, y); b.append(e); };
    line(P.mode === 'tdm' ? 'Équipes' : 'Chacun pour soi', `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, 'h'); if (P.mode === 'tdm') { const t = P.team(me()); line('Votre équipe', total(t), 'ami'); line('Adversaires', total(1 - t), 'foe'); }
    for (const r of rows.slice(0, 6)) line(r.n, `${r.k} / ${r.d}`, r.me ? 'me' : P.isFoe(r.id) ? 'foe' : 'ami'); if (rows.length < 2) line('En attente d’adversaires…', '', 'w'); for (const [x, y] of P.feed) line(`${x} › ${y}`, '', 'f');
    $out.hidden = !(P.out > 0); if (P.out > 0) { $out.children[0].textContent = P.killer ? `Éliminé par ${P.killer}` : 'Éliminé'; $out.children[1].textContent = `Retour dans ${Math.ceil(P.out)} s`; }
  }
  // l'invité resté sur l'écran de fin rejoint la revanche dès que l'hôte relance
  setInterval(() => { if (!N.guest || !ctx.ended()) return; const H = N.peers.find(p => p.peer === N.host)?.presence; if (H && H.st === STAGE && !H.end && H.vs?.id && H.vs.id !== P.mid) ctx.rejoin(H); }, 500);
  return P;
}
