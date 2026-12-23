// Coopération en ligne par la capacité « room » : un hôte fait tourner la partie (ennemis, missions),
// les invités voient les mêmes ennemis, tirent dessus, libèrent et désamorcent ; l'hôte arbitre.
// Tout passe par la présence (pas de messages), envoyée une dizaine de fois par seconde.
const r1 = v => Math.round(v * 10) / 10;
export function createNet(ctx) {
  const N = { room: null, role: null, host: null, peers: [], hosts: [], remotes: new Map(), last: {}, sendT: 0, useSeq: 0, hitTot: {}, relayTot: {}, bossTot: 0, seenUse: {}, fireT: {}, ready: false, endSeen: 0 };
  N.guest = false;
  const peerName = p => String(p.presence?.name || 'Joueur').slice(0, 24);
  // ---------- connexion ----------
  N.init = async (onList) => {
    const room = await (window.claude?.use?.('room') ?? (window.LINKROOM ? window.LINKROOM(ctx.game).catch(() => null) : null)); if (!room) { onList?.(null); return; }
    N.room = room; N.ready = true;
    room.onPeers(ch => { N.peers = ch.peers; N.hosts = ch.peers.filter(p => !p.isMe && p.presence?.role === 'host' && p.presence?.game === ctx.game); onList?.(N.hosts); }, () => { N.ready = false; onList?.(null); });
    room.presence({ role: 'idle', game: ctx.game, name: ctx.name() });
  };
  N.count = h => N.peers.filter(p => p.presence?.role === 'guest' && p.presence?.host === h).length + 1;
  N.hostGame = () => { N.role = 'host'; N.guest = false; };
  N.joinGame = (peer) => { N.role = 'guest'; N.guest = true; N.host = peer; N.last = {}; N.hitTot = {}; N.relayTot = {}; N.bossTot = 0; N.endSeen = 0; };
  N.leave = () => { N.role = null; N.guest = false; N.host = null; for (const r of N.remotes.values()) r.s.remove(); N.remotes.clear(); N.room?.presence({ role: 'idle', fo: null, me: null, al: null, ob: null, vs: null, bx: null, host: null, st: null, end: null }); };
  const hostPeer = () => N.peers.find(p => p.peer === N.host && p.presence?.role === 'host');
  // ---------- avatars des autres joueurs ----------
  function avatars(dt, list) {
    const keep = new Set();
    for (const p of list) { const m = p.presence?.me; if (!Array.isArray(m) || m.length < 6) continue; keep.add(p.peer); let r = N.remotes.get(p.peer);
      if (!r) { r = { s: new ctx.Soldier(ctx.scene, 'ally', m[0], m[2], peerName(p)), name: peerName(p) }; r.s.puppet = 1; N.remotes.set(p.peer, r); r.bx = p.presence?.bx?.[0] || 0; }
      const bx = p.presence?.bx; if (Array.isArray(bx) && bx[0] > r.bx) { r.bx = bx[0]; if (bx.every(Number.isFinite)) ctx.boomFx?.(bx[1], bx[2], bx[3], Math.min(3, bx[4])); }
      const s = r.s, ox = s.p.x, oz = s.p.z, k = 1 - Math.exp(-dt * 12); s.p.x += (m[0] - s.p.x) * k; s.p.y += (m[1] - s.p.y) * k; s.p.z += (m[2] - s.p.z) * k; s.face = m[3] + Math.PI; s.pitch = m[4]; s.v = Math.hypot(s.p.x - ox, s.p.z - oz) / Math.max(dt, 1e-3); s.wantC = m[5] ? 1 : 0; s.see = m[6] ? 1 : 0; s.down = !!m[7]; s.far = 0; s.pose(dt);
      if (m[6] && (N.fireT[p.peer] = (N.fireT[p.peer] || 0) - dt) <= 0) { N.fireT[p.peer] = .12; ctx.shotFx(s, m); } }
    for (const [k, r] of N.remotes) if (!keep.has(k)) { r.s.remove(); N.remotes.delete(k); }
  }
  N.others = () => [...N.remotes.values()].map(r => r.s);
  // ---------- hôte ----------
  let nid = 0;
  N.hostTick = (dt) => {
    if (N.role !== 'host' || !N.room) return; const G = ctx.G();
    const guests = N.peers.filter(p => !p.isMe && p.presence?.role === 'guest' && p.presence?.host === N.myPeer());
    avatars(dt, guests);
    for (const p of guests) { const pr = p.presence, L = N.last[p.peer] ||= { hit: {}, rel: {}, boss: 0, use: 0 };
      if (pr.hit && typeof pr.hit === 'object') for (const [id, tot] of Object.entries(pr.hit)) { const d = (+tot || 0) - (L.hit[id] || 0); if (d > 0 && d < 5000) { const f = ctx.foes().find(f => f.nid === +id); if (f && !f.dead) ctx.hurtFoe(f, d); } L.hit[id] = +tot || 0; }
      if (pr.rel && typeof pr.rel === 'object') for (const [i, tot] of Object.entries(pr.rel)) { const d = (+tot || 0) - (L.rel[i] || 0); if (d > 0 && d < 5000) { const r = ctx.relays()[+i]; if (r && !r.done) ctx.hitRelay(r, d); } L.rel[i] = +tot || 0; }
      if (+pr.boss > L.boss) { const b = ctx.boss(); if (b && !b.dead) ctx.hurtCar(b, Math.min(5000, +pr.boss - L.boss)); L.boss = +pr.boss; }
      if (Array.isArray(pr.use) && pr.use[0] > L.use) { L.use = pr.use[0]; const [, kind, idx] = pr.use; if (kind === 'h') { const h = ctx.hostages()[idx]; if (h && !h.free && !h.dead) ctx.freeH(h); } if (kind === 'c') { const c = ctx.charges()[idx]; if (c && !c.done) ctx.defuse(c); } if (kind === 'i') { const q = ctx.intel()[idx]; if (q && !q.done) ctx.takeIntel(q); } } }
    if ((N.sendT -= dt) > 0) return; N.sendT = .1;
    const fo = []; for (const f of ctx.foes()) { if (!f.nid) f.nid = ++nid; if (f.dead > 3) continue; if (fo.length >= 26) break; fo.push([f.nid, r1(f.p.x), r1(f.p.z), r1(f.face || f.yaw), (f.dead ? 1 : 0) | (f.see > .2 ? 2 : 0) | (f.wantC ? 8 : 0) | (f.boss ? 16 : 0) | (f.ki || 0) << 5, r1(f.pitch || 0)]); }
    const al = ctx.allies().map(a => [r1(a.p.x), r1(a.p.z), r1(a.face || a.yaw), a.down ? 1 : 0, a.see > .2 ? 1 : 0, a.name]);
    const b = ctx.boss(); const bo = b && !b.dead ? [r1(b.p.x), r1(b.p.z), r1(b.yaw), Math.round(b.hp), r1(b.ty || 0)] : b ? [r1(b.p.x), r1(b.p.z), r1(b.yaw), 0, 0] : null;
    const ob = { ch: ctx.charges().reduce((m, c, i) => m | (c.done ? 1 << i : 0), 0), hs: ctx.hostages().reduce((m, h, i) => m | (h.free ? 1 << i : 0), 0), ic: ctx.intel().reduce((m, q, i) => m | (q.done ? 1 << i : 0), 0), rl: ctx.relays().reduce((m, q, i) => m | (q.done ? 1 << i : 0), 0), t: Math.round(G.timer || 0), h2: Math.round(G.hold2 || 0), rc: G.rc ? G.rc.map(v => Math.round(v * 100)) : null, rt: Math.round(G.rt || 0), wv: G.wv || 0 };
    N.room.presence({ role: 'host', game: ctx.game, name: ctx.name(), st: G.stage, sm: ctx.survMap?.() || null, sc: G.score, end: ctx.mode() === 'end' ? (ctx.won() ? 2 : 1) : 0, me: ctx.me(), fo, al, bo, ob, bx: N.bx, ...ctx.extra?.() }).catch(() => { });
  };
  // ---------- invité ----------
  let fixT = 0, regenT = 0;
  N.guestTick = (dt) => {
    if (N.role !== 'guest') return; const hp = hostPeer(), G = ctx.G(); if (!hp) { if ((fixT += dt) > 6) { fixT = 0; ctx.say('Rook', 'L’hôte de la partie ne répond plus.'); } return; } fixT = 0; const H = hp.presence;
    if (H.st !== G.stage) { ctx.follow(H.st, H.sm); return; }
    if (H.end && !N.endSeen) { N.endSeen = 1; ctx.finish(H.end === 2); return; }
    // les autres joueurs (l'hôte et les autres invités de la même partie)
    avatars(dt, N.peers.filter(p => !p.isMe && (p.peer === N.host || (p.presence?.role === 'guest' && p.presence?.host === N.host))));
    // ennemis de l'hôte : créés, déplacés, abattus
    const seen = new Set(), foes = ctx.foes();
    for (const e of Array.isArray(H.fo) ? H.fo : []) { const [id, x, z, face, fl, pit] = e; seen.add(id); let f = foes.find(q => q.nid === id);
      if (!f) { if (fl & 1) continue; f = new ctx.Soldier(ctx.scene, 'foe', x, z, fl & 16 ? 'Lieutenant' : undefined); f.nid = id; f.puppet = 1; if (fl >> 5) ctx.setKind?.(f, fl >> 5); foes.push(f); }
      const ox = f.p.x, oz = f.p.z, k = 1 - Math.exp(-dt * 10); f.p.x += (x - f.p.x) * k; f.p.z += (z - f.p.z) * k; f.face = face; f.pitch = pit; f.v = Math.hypot(f.p.x - ox, f.p.z - oz) / Math.max(dt, 1e-3); f.see = fl & 2 ? 1 : 0; f.wantC = fl & 8 ? 1 : 0; if (fl & 1 && !f.dead) { f.dead = .001; f.fs = 1; f.hp = 0; }
      // un ennemi qui vise tire sur le joueur le plus proche : si c'est moi, je calcule les dégâts ici
      if (!f.dead && f.see && ((f.gt = (f.gt ?? Math.random() * 1.2) - dt) <= 0)) { f.gt = .7 + Math.random() * .9; const me = G.p, dm = Math.hypot(f.p.x - me.x, f.p.z - me.z); let mine = dm < 48; for (const o of N.others()) if (Math.hypot(f.p.x - o.p.x, f.p.z - o.p.z) < dm - 1) mine = false; for (const a of ctx.allies()) if (Math.hypot(f.p.x - a.p.x, f.p.z - a.p.z) < dm - 1) mine = false;
        if (mine && ctx.clear(f.p.x, 1.5, f.p.z, me.x, me.y + 1.4, me.z)) { ctx.foeShot(f, me); if (Math.random() < Math.max(.12, .55 - dm / 90)) ctx.hurtMe(5 + Math.random() * 7, f); } } }
    for (const f of foes) if (f.puppet && !seen.has(f.nid) && !f.dead) { f.dead = .001; f.fs = 1; }
    // coéquipiers de l'hôte
    const al = Array.isArray(H.al) ? H.al : [], A = ctx.allies();
    al.forEach((a, i) => { let s = A[i]; if (!s) return; s.puppet = 1; const ox = s.p.x, oz = s.p.z, k = 1 - Math.exp(-dt * 10); s.p.x += (a[0] - s.p.x) * k; s.p.z += (a[1] - s.p.z) * k; s.face = a[2]; s.down = !!a[3]; s.see = a[4] ? 1 : 0; s.v = Math.hypot(s.p.x - ox, s.p.z - oz) / Math.max(dt, 1e-3); });
    // blindé ou marcheur de l'hôte
    const b = ctx.boss(); if (b && Array.isArray(H.bo)) { const [x, z, y, hpv, ty] = H.bo; const k = 1 - Math.exp(-dt * 8); b.p.x += (x - b.p.x) * k; b.p.z += (z - b.p.z) * k; b.yaw = y; b.ty = ty; if (hpv <= 0 && !b.dead) { b.hp = 0; ctx.carDie(b); } b.sync(); b.pose(); }
    // objectifs
    const ob = H.ob || {}; ctx.charges().forEach((c, i) => { if ((ob.ch >> i) & 1 && !c.done) ctx.markCharge(c); }); ctx.hostages().forEach((h, i) => { if ((ob.hs >> i) & 1 && !h.free) { h.free = 1; h.wantC = 0; } }); ctx.intel().forEach((q, i) => { if ((ob.ic >> i) & 1 && !q.done) ctx.markIntel(q); }); ctx.relays().forEach((r, i) => { if ((ob.rl >> i) & 1 && !r.done) ctx.markRelay(r); });
    G.timer = ob.t ?? G.timer; G.hold2 = ob.h2 ?? G.hold2; if (ob.rc) G.rc = ob.rc.map(v => v / 100); G.rt = ob.rt ?? G.rt; G.wv = ob.wv ?? G.wv; G.score = H.sc ?? G.score;
    // action E de l'invité : demandée à l'hôte
    ctx.guestUse(dt, (kind, idx) => { N.useSeq++; N.send({ use: [N.useSeq, kind, idx] }); });
    if ((regenT += dt) > 1) { regenT = 0; if (G.hp < 100 && ctx.sinceHit() > 5) G.hp = Math.min(100, G.hp + 6); ctx.autoAmmo(); }
    if ((N.sendT -= dt) > 0) return; N.sendT = .1; N.send({});
  };
  let bn = 0; N.bx = null; N.boom = (p, s) => { N.bx = [++bn, r1(p.x), r1(p.y), r1(p.z), r1(s)]; };
  N.send = (extra) => { if (!N.room) return; N.room.presence(Object.assign({ role: 'guest', game: ctx.game, host: N.host, name: ctx.name(), me: ctx.me(), hit: N.hitTot, rel: N.relayTot, boss: N.bossTot, bx: N.bx, ...ctx.extra?.() }, extra)).catch(() => { }); };
  N.hit = (f, dm) => { N.hitTot[f.nid] = Math.round((N.hitTot[f.nid] || 0) + dm); const alive = new Set(ctx.foes().filter(q => !q.dead).map(q => q.nid)); for (const k of Object.keys(N.hitTot)) if (!alive.has(+k)) delete N.hitTot[k]; };
  N.hitRelay = (i, dm) => { N.relayTot[i] = Math.round((N.relayTot[i] || 0) + dm); };
  N.hitBoss = (dm) => { N.bossTot = Math.round(N.bossTot + dm); };
  N.myPeer = () => N.peers.find(p => p.isMe && p.sameTab)?.peer;
  return N;
}
