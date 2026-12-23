// Multijoueur par simple lien, hors de Claude (version GitHub Pages).
// Même interface que le salon des artefacts : presence(patch) et onPeers(cb, onLost).
// Les navigateurs se parlent en direct (WebRTC, via PeerJS) ; le premier joueur arrivé tient le « hall »
// (un identifiant connu de tous), reçoit les présences de chacun et les redistribue. S'il part, un autre le remplace.
const CDN = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
const loadPeer = () => window.Peer ? Promise.resolve(window.Peer) : new Promise((ok, ko) => { const s = document.createElement('script'); s.src = CDN; s.onload = () => ok(window.Peer); s.onerror = ko; document.head.append(s); });

export async function linkRoom(game) {
  const Peer = await loadPeer(), LOBBY = `dead-air-${game}-hall-v1`, pres = new Map(), subs = [], lost = [];
  let me = null, myId = null, mine = {}, hub = false, link = null, conns = new Map(), alive = true;
  const snap = () => [...pres.entries()].map(([peer, presence]) => ({ peer, isMe: peer === myId, sameTab: peer === myId, presence }));
  const fire = () => { const peers = snap(); subs.forEach(f => f({ peers, joined: [], left: [], updated: [] })); };
  const toAll = (msg, except) => { for (const [id, c] of conns) if (id !== except && c.open) try { c.send(msg); } catch (e) { } };
  const set = (id, p) => { if (p) pres.set(id, p); else pres.delete(id); fire(); };

  function asHub(peer) { // je tiens le hall
    hub = true; me = peer; myId = peer.id; set(myId, mine);
    peer.on('connection', c => { c.on('open', () => { conns.set(c.peer, c); c.send({ t: 'all', all: [...pres.entries()] }); });
      c.on('data', d => { if (d?.t === 'p') { set(c.peer, d.p); toAll({ t: 'p', id: c.peer, p: d.p }, c.peer); } });
      const bye = () => { conns.delete(c.peer); set(c.peer, null); toAll({ t: 'x', id: c.peer }); }; c.on('close', bye); c.on('error', bye); });
  }
  function asGuest() { // je rejoins le hall
    hub = false; me = new Peer(); me.on('open', id => { myId = id; set(myId, mine); dial(); }); me.on('error', e => { if (e.type === 'peer-unavailable') setTimeout(claim, 400 + Math.random() * 1200); });
  }
  function dial() {
    link = me.connect(LOBBY, { reliable: true }); link.on('open', () => link.send({ t: 'p', p: mine }));
    link.on('data', d => { if (d?.t === 'all') { for (const [k] of pres) if (k !== myId) pres.delete(k); for (const [k, v] of d.all) if (k !== myId) pres.set(k, v); fire(); } else if (d?.t === 'p') set(d.id, d.p); else if (d?.t === 'x') set(d.id, null); });
    link.on('close', () => { if (!alive) return; for (const k of [...pres.keys()]) if (k !== myId) pres.delete(k); fire(); setTimeout(claim, 300 + Math.random() * 1500); });
  }
  function claim() { // devenir le hall, sinon le rejoindre
    if (!alive) return; try { me?.destroy(); } catch (e) { } pres.clear();
    const p = new Peer(LOBBY); let done = false;
    p.on('open', () => { done = true; asHub(p); fire(); });
    p.on('error', e => { if (done) return; done = true; try { p.destroy(); } catch (x) { } if (e.type === 'unavailable-id') asGuest(); else { lost.forEach(f => f(e)); setTimeout(claim, 4000); } });
  }
  claim();
  addEventListener('pagehide', () => { alive = false; try { me?.destroy(); } catch (e) { } });
  return {
    presence: async patch => { mine = Object.assign({}, mine, patch); for (const k of Object.keys(mine)) if (mine[k] === null) delete mine[k]; if (myId) pres.set(myId, mine);
      if (hub) toAll({ t: 'p', id: myId, p: mine }); else if (link?.open) try { link.send({ t: 'p', p: mine }); } catch (e) { } fire(); },
    onPeers: (f, onLost) => { subs.push(f); if (onLost) lost.push(onLost); setTimeout(fire, 0); },
  };
}
