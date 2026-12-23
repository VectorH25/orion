// Opérations : missions courtes à médailles, crédits, améliorations permanentes et gadgets.
// Même module pour ORION et FRACTURE ; les textes et les cartes viennent de ops_data.js.
import * as THREE from 'three';
export const STAGE = 97;
const MED = ['', 'Bronze', 'Argent', 'Or'], PAY = [0, 150, 250, 400], CLR = ['#f3ece1', '#d08a52', '#c9d0d6', '#ffcf4a'];
const clock = t => { t = Math.max(0, Math.ceil(t)); return `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; };
const seeded = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9 | 0; const t = Math.imul(h ^ h >>> 13, 3266489909); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; };

export function createOps(x, D) {
  const KEY = x.game + '-ops', $ = x.$, G = () => x.G(), rr = (a, b) => a + Math.random() * (b - a);
  let sv = { cr: 0, up: {}, med: {}, day: '' }; try { sv = { ...sv, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { } };
  const lv = k => x.PVP()?.on ? 0 : sv.up[k] || 0;
  const O = { on: false, op: null, S: null };

  // ---------- opération du jour : tirée de la date, la même pour tout le monde ----------
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const MODS = [{ n: 'ennemis renforcés', hp: 1.45 }, { n: 'sans escouade', solo: 1 }, { n: 'une seule grenade', gren: 1 }, { n: 'chargeurs rares', dry: 1 }];
  function daily(day = today()) { const r = seeded(day + x.game), b = D.ops[r() * D.ops.length | 0], m = MODS[r() * MODS.length | 0]; return { ...b, id: 'jour:' + day, base: b.id, n: b.n, mod: m, map: b.map }; }
  const find = id => String(id).startsWith('jour:') ? daily(String(id).slice(5)) : D.ops.find(o => o.id === id) || D.ops[0];

  O.select = id => { O.op = find(id); x.prepare(O.op.map, [D.label || 'Opération', O.op.n, O.op.d]); };
  O.code = () => O.op?.id || null; O.map = () => O.op?.map;

  // ---------- points atteignables à pied, les mêmes pour tous les joueurs d'une partie ----------
  function points(n, dmin, dmax, from, apart = 22, rnd) {
    const [x0, x1, z0, z1] = x.MP().lim, out = []; let a = from;
    for (let k = 0; k < 900 && out.length < n; k++) { const soft = k > 500 ? .55 : 1, px = x0 + 4 + rnd() * (x1 - x0 - 8), pz = z0 + 4 + rnd() * (z1 - z0 - 8), d = Math.hypot(px - a[0], pz - a[1]); if (d < dmin * soft || d > dmax / soft) continue; if (!x.free(px, pz) || !x.free(px + 1.4, pz) || !x.free(px - 1.4, pz) || !x.free(px, pz + 1.4) || !x.free(px, pz - 1.4)) continue; if (out.some(q => Math.hypot(q[0] - px, q[1] - pz) < apart * soft)) continue; if (!x.path(a[0], a[1], px, pz)) continue; out.push([px, pz]); if (O.op.k === 'course') a = [px, pz]; }
    return out;
  }
  const beam = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(D.color) } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c;varying vec2 u;void main(){float a=pow(1.-u.y,2.2);gl_FragColor=vec4(c*a*.75,1.);\n#include <colorspace_fragment>\n}' })), r = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), new THREE.MeshBasicMaterial({ color: D.color, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; beam.add(c, r); beam.userData = { c, r }; beam.visible = false; x.scene.add(beam); }
  function show(p, rad, h = 7) { if (!p) { beam.visible = false; return; } const y = x.lvl(p[0], p[1]); beam.visible = true; beam.position.set(p[0], y, p[1]); const { c, r } = beam.userData; c.scale.set(rad, h, rad); c.position.y = h / 2; r.scale.setScalar(rad); r.position.y = .08; }

  // ---------- déroulé ----------
  O.begin = () => {
    const g = G(), op = O.op, rnd = seeded(op.id), at = [g.p.x, g.p.z]; O.on = true; const S = O.S = { t: 0, st: 0, sp: 3, h: 0, k0: 0, end: 0, tg: null, p: [] }; g.op = 1; g.wv = 0; g.rt = 0;
    if ((op.solo || op.mod?.solo) && !x.net().guest) { x.allies().forEach(a => a.remove()); x.allies().length = 0; }
    if (op.k === 'zones') S.p = points(3, 30, 95, at, 28, rnd); if (op.k === 'chasse') S.p = points(3, 38, 130, at, 34, rnd); if (op.k === 'largage') S.p = points(4, 26, 90, at, 24, rnd); if (op.k === 'extraction') { S.p = points(1, 62, 150, at, 10, rnd); S.p.push(at); }
    if (op.k === 'course') { S.p = points(op.n2 || 9, 34, 80, at, 26, rnd); let L = 0, a = at; for (const q of S.p) { L += pathLen(a, q); a = q; } S.par = L; op.or = Math.round(L / 9.5); op.ar = Math.round(L / 7.2); op.br = Math.round(L / 5); const q = S.p[0], v = x.addVeh(op.veh || 'quad', at[0], at[1], Math.atan2(-(q[1] - at[1]), q[0] - at[0])); S.v = v; if (!x.net().guest) setTimeout(() => { if (x.G() === g && !g.car && !v.dead) x.enterCar(); }, 60); }
    if (op.k === 'blinde' && !x.net().guest) x.spawnBoss(); if (op.k === 'chasse' && !x.net().guest) target();
    if (op.k === 'course' || op.k === 'extraction') S.p.forEach((q, i) => { if (i % 2 === 0 && i > 0) for (let j = 0; j < 2; j++) g.late.push({ t: 1 + j, x: q[0] + 2 - j * 4, z: q[1] + 2, plain: true }); });
    if (op.k === 'extraction') x.spawnNear(S.p[0][0], S.p[0][1], 6, 4, 16);
  };
  O.after = () => { const g = G(); if (O.op?.mod?.gren != null) g.gren = O.op.mod.gren; if (O.op?.mod?.dry) for (const k in g.am) g.am[k].r = Math.round(g.am[k].r * .35); };
  const pathLen = (a, b) => { const p = x.path(a[0], a[1], b[0], b[1]); if (!p?.length) return Math.hypot(a[0] - b[0], a[1] - b[1]); let L = 0, q = a; for (const k of p) { const c = Array.isArray(k) ? k : [k.x, k.z]; L += Math.hypot(c[0] - q[0], c[1] - q[1]); q = c; } return L; };
  function target() { const S = O.S, q = S.p[S.st]; if (!q) return; const f = x.elite(q[0], q[1]); f.path = null; f.op = 1; S.tg = f; for (let i = 0; i < 2 + S.st; i++) G().late.push({ t: .2 + i * .3, x: q[0] + Math.cos(i * 2.1) * 3, z: q[1] + Math.sin(i * 2.1) * 3 }); }
  O.quit = () => { O.on = false; O.S = null; show(null); };
  function win(m) { const S = O.S; if (S.end) return; S.end = 1; S.m = m; x.banner(m ? `Médaille ${MED[m].toLowerCase()}` : 'Opération terminée', O.op.n); x.win(); x.finish(m > 0); }
  const grade = t => t <= O.op.or ? 3 : t <= O.op.ar ? 2 : t <= O.op.br ? 1 : 0;
  function feed(dt, p, cap, n, far = 30) { const S = O.S, al = x.foes().filter(f => !f.dead).length + G().late.length; if ((S.sp -= dt) <= 0) { S.sp = rr(4.5, 7); if (al < cap) x.spawnNear(p[0], p[1], Math.min(n, cap - al), far, far + 22); } return al; }
  O.tick = dt => { // hôte seulement
    const S = O.S, op = O.op, g = G(), p = g.p; if (!S || S.end) return; S.t += dt; g.rt = S.t; g.wv = S.st; const hp = op.mod?.hp; if (hp) for (const f of x.foes()) if (!f.opm && !f.dead) { f.opm = 1; f.hp *= hp; if (f.max) f.max *= hp; }
    const near = (q, r) => Math.hypot(q[0] - p.x, q[1] - p.z) < r;
    if (op.k === 'purge') { feed(dt, [p.x, p.z], 9 + S.t / 25, 4, 24); if (S.t >= op.t) win(g.kills >= op.or ? 3 : g.kills >= op.ar ? 2 : g.kills >= op.br ? 1 : 0); return; }
    if (op.k !== 'course' && S.t > op.br) { win(0); return; }
    if (op.k === 'zones') { const q = S.p[S.st]; if (!q) return win(grade(S.t)); feed(dt, q, 8 + S.st * 2, 3); const inn = near(q, 8), foe = x.foes().some(f => !f.dead && Math.hypot(f.p.x - q[0], f.p.z - q[1]) < 8); S.q = foe && inn ? 2 : inn ? 1 : 0; if (inn && !foe) S.h += dt; if (S.h >= 20) { S.h = 0; S.st++; x.score(800, 'position prise'); x.pick(); refill(); if (S.p[S.st]) x.say(D.who[0], D.say.zone); } }
    if (op.k === 'chasse') { if (S.tg?.dead) { S.st++; x.score(1000, 'cible éliminée'); S.tg = null; if (S.st >= S.p.length) return win(grade(S.t)); refill(); target(); x.say(D.who[1], D.say.cible); } else if (S.tg && !S.seen?.[S.st] && Math.hypot(S.tg.p.x - p.x, S.tg.p.z - p.z) < 34) { (S.seen ||= {})[S.st] = 1; x.say(D.who[1], D.say.vue); } if (S.tg && !S.tg.path && Math.hypot(S.tg.p.x - S.p[S.st][0], S.tg.p.z - S.p[S.st][1]) > 24) S.tg.go(...S.p[S.st]); }
    if (op.k === 'largage') { const q = S.p[S.st]; if (!q) return win(grade(S.t)); feed(dt, q, 7 + S.st, 3); if (near(q, 3.4) && !g.car) S.h += dt; else S.h = Math.max(0, S.h - dt * .4); if (S.h >= 6) { S.h = 0; S.st++; x.score(700, 'caisse récupérée'); x.pick(); refill(); x.spawnNear(p.x, p.z, 3, 26, 44); } }
    if (op.k === 'extraction') { const q = S.p[S.st]; if (!q) return win(grade(S.t)); if (S.st) feed(dt, [p.x, p.z], 10, 4, 26); if (near(q, S.st ? 5 : 3.2)) { S.h += dt; if (S.h >= (S.st ? .6 : 3)) { S.h = 0; S.st++; if (S.st < 2) { x.score(1000, 'colis en main'); x.pick(); refill(); x.say(D.who[2], D.say.retour); x.spawnNear(p.x, p.z, 5, 26, 44); if (S.t < op.br) x.elite(...near2(q)); } } } else if (!S.st) S.h = 0; }
    if (op.k === 'course') { const q = S.p[S.st]; if (!q) return win(grade(S.t)); if (near(q, 7)) { S.st++; x.score(200, 'balise'); x.pick(); } if (S.t > op.br) return win(0); }
    if (op.k === 'blinde') { feed(dt, [p.x, p.z], 7, 3, 28); const b = x.boss(); if (b?.dead) { if (S.st + 1 >= (op.n2 || 1)) return win(grade(S.t)); if ((S.h += dt) > 5) { S.h = 0; S.st++; x.nextBoss(); refill(); x.say(D.who[0], D.say.encore); } } }
    if (op.k === 'loup') { const al = feed(dt, [p.x, p.z], S.lim ??= 6, 3, 26); if (g.kills >= op.n2) return win(grade(S.t)); if (g.kills > op.n2 / 2 && !S.el) { S.el = 1; x.elite(...near2([p.x, p.z])); x.say(D.who[2], D.say.garde); } }
  };
  const near2 = q => { const s = seeded(q[0] + G().t); for (let k = 0; k < 200; k++) { const a = s() * 6.28, r = 22 + s() * 16, X = q[0] + Math.cos(a) * r, Z = q[1] + Math.sin(a) * r, [x0, x1, z0, z1] = x.MP().lim; if (X > x0 + 2 && X < x1 - 2 && Z > z0 + 2 && Z < z1 - 2 && x.free(X, Z) && x.path(X, Z, q[0], q[1])) return [X, Z]; } return q; };
  function refill() { const g = G(), f = x.full(O.op.mod?.dry ? .3 : .8); for (const k in g.am) g.am[k].r = Math.max(g.am[k].r, f[k].r); if (O.op.mod?.gren == null) g.gren = Math.max(g.gren, 3); g.hp = Math.min(100, g.hp + 25); x.allies().forEach(a => { if (!a.down) a.hp = 100; }); }
  const cur = () => O.S?.p[G().wv | 0];
  O.goal = () => { const S = O.S, op = O.op; if (!S || S.end) return null; if (op.k === 'blinde') { const b = x.boss(); return b && !b.dead ? [b.p.x, 3.4, b.p.z, D.boss] : null; } if (op.k === 'purge' || op.k === 'loup') return null; if (op.k === 'chasse' && S.tg && !S.tg.dead && Math.hypot(S.tg.p.x - G().p.x, S.tg.p.z - G().p.z) < 34) return [S.tg.p.x, 2.5, S.tg.p.z, 'Cible']; const q = cur(); return q ? [q[0], 2, q[1], { zones: 'Position', chasse: 'Zone de recherche', largage: 'Caisse', extraction: G().wv ? 'Sortie' : 'Colis', course: `Balise ${(G().wv | 0) + 1}` }[op.k]] : null; };
  O.text = () => { const S = O.S, op = O.op, g = G(); if (!S) return ''; const t = g.rt || 0, w = g.wv | 0, n = S.p.length, next = t <= op.or ? ['or', op.or] : t <= op.ar ? ['argent', op.ar] : ['bronze', op.br], tm = ` · ${next[0]} encore ${clock(next[1] - t)}`;
    if (op.k === 'purge') return `Éliminations : ${g.kills} (bronze ${op.br}, argent ${op.ar}, or ${op.or}) · ${clock(op.t - t)}`;
    if (op.k === 'zones') return `Position ${Math.min(w + 1, n)} sur ${n} : ${Math.round(S.h / 20 * 100)} %${S.q === 2 ? ', chassez les ennemis du cercle' : ''}${tm}`;
    if (op.k === 'chasse') return `Cibles éliminées : ${w} sur ${n}${tm}`; if (op.k === 'largage') return `Caisses : ${w} sur ${n}${S.h > 0 ? `, ouverture ${Math.round(S.h / 6 * 100)} %` : ', restez dans le cercle'}${tm}`;
    if (op.k === 'extraction') return (w ? 'Rapportez le colis au point de départ' : 'Récupérez le colis') + tm; if (op.k === 'course') return `Balises : ${w} sur ${n}${tm}`;
    if (op.k === 'blinde') { const b = x.boss(); return `${D.boss} ${Math.min(w + 1, op.n2 || 1)} sur ${op.n2 || 1} : ${b && !b.dead ? Math.ceil(b.hp / b.t.hp * 100) + ' %' : 'détruit'}${tm}`; } return `Éliminations : ${g.kills} sur ${op.n2}${tm}`; };

  // ---------- fin de partie : médaille et crédits ----------
  O.result = won => {
    const g = G(); if (x.PVP()?.on) return ''; if (x.net().guest) { if (!won || g.paid) return ''; g.paid = 1; sv.cr += 150; keep(); return 'Partie gagnée à plusieurs : +150 crédits.'; } let gain = 0, txt = '';
    if (O.on) { const m = O.S?.m || 0, id = O.op.id, day = id.startsWith('jour:'), had = sv.med[day ? 'jour' : id] || 0; if (m) { if (day) { gain = sv.day === id ? Math.round(PAY[m] / 3) : PAY[m] * 2; sv.day = id; } else { gain = had >= m ? Math.round(PAY[m] / 3) : PAY[m] - (had ? Math.round(PAY[had] * .6) : 0); sv.med[id] = Math.max(had, m); } } txt = m ? `Médaille ${MED[m].toLowerCase()}. ` : `Pas de médaille cette fois : ${O.op.k === 'purge' ? `il fallait ${O.op.br} éliminations.` : g.hp > 0 ? `il fallait finir en ${clock(O.op.br)}.` : 'vous êtes tombé avant la fin.'} `; }
    else gain = Math.min(400, Math.round(g.score / 50));
    if (g.paid) return txt; g.paid = 1; sv.cr += gain; keep(); return txt + (gain ? `+${gain} crédits.` : '');
  };

  // ---------- améliorations permanentes ----------
  O.arm = () => 1 - .07 * lv('plaque'); O.reload = () => 1 + .15 * lv('mains'); O.grenades = () => lv('sac');
  // ---------- gadgets : balayage (T), soin (H), frappe (Y) ----------
  const GAD = [{ id: 'scan', k: 'KeyT', t: 'T', n: 'Balayage' }, { id: 'soin', k: 'KeyH', t: 'H', n: 'Soin' }, { id: 'frappe', k: 'KeyY', t: 'Y', n: D.strikeS }], cd = { scan: 0, soin: 0, frappe: 0 };
  const level = id => x.PVP()?.on ? 0 : id === 'scan' ? 1 + (sv.up.scan || 0) : sv.up[id] || 0;
  let scanT = 0, strikes = []; const seen = new Set();
  O.use = id => {
    const g = G(), l = level(id); if (!l || cd[id] > 0 || x.mode() !== 'play') return false;
    if (id === 'scan') { scanT = 5 + l * 2; cd.scan = 34 - l * 4; x.pick(); const n = x.foes().filter(f => !f.dead && Math.hypot(f.p.x - g.p.x, f.p.z - g.p.z) < 45 + l * 15).length; x.pop(n ? `${n} contact${n > 1 ? 's' : ''}` : 'Aucun contact'); }
    if (id === 'soin') { if (g.hp > 95 && !x.allies().some(a => a.down)) { x.pop('Déjà en pleine forme'); return false; } g.hp = Math.min(100, g.hp + 30 + l * 20); cd.soin = 50 - l * 7; x.pick(); let n = 0; for (const a of x.allies()) if (a.down && Math.hypot(a.p.x - g.p.x, a.p.z - g.p.z) < 6 + l * 6) { a.down = false; a.hp = 60; n++; } x.pop(n ? `Soin, ${n} relevé${n > 1 ? 's' : ''}` : 'Soin'); }
    if (id === 'frappe') { if (g.car) return false; const q = x.aim(120); if (!q) { x.pop('Visez un point au sol'); return false; } if (Math.hypot(q.x - g.p.x, q.z - g.p.z) < 11) { x.pop('Trop près de vous'); return false; } cd.frappe = 85 - l * 10; const n = 3 + l * 2; for (let i = 0; i < n; i++) strikes.push({ t: 1.6 + i * .3, x: q.x + (i ? rr(-5, 5) : 0), z: q.z + (i ? rr(-5, 5) : 0) }); x.say(D.who[0], D.say.frappe); x.pop('Frappe en approche'); }
    return true;
  };
  O.key = c => { const q = GAD.find(q => q.k === c); if (q) O.use(q.id); return !!q; };
  O.scan = () => scanT > 0;
  O.frame = dt => { // hôte et invités
    const g = G(); for (const k in cd) if (cd[k] > 0) cd[k] -= dt; if (scanT > 0) scanT -= dt;
    strikes = strikes.filter(s => { if ((s.t -= dt) > 0) return true; if (Math.hypot(s.x - g.p.x, s.z - g.p.z) < 170) x.blast(s.x, x.lvl(s.x, s.z) + .3, s.z); return false; });
    if (O.on && O.S && !O.S.end) { const q = ['zones', 'largage', 'extraction', 'course'].includes(O.op.k) ? cur() : null; if (q && (q !== O.S.shown || !beam.visible)) { O.S.shown = q; show(q, { zones: 8, largage: 3.4, extraction: G().wv ? 5 : 3.2, course: 7 }[O.op.k], O.op.k === 'course' ? 11 : 7); } else if (!q) show(null); }
  };
  O.reset = () => { O.quit(); scanT = 0; strikes = []; for (const k in cd) cd[k] = 0; };
  O.overlay = () => {
    const g = G(), now = new Set(); if (scanT > 0) { const l = level('scan'); x.foes().forEach((f, i) => { if (f.dead || i > 30) return; const d = Math.hypot(f.p.x - g.p.x, f.p.z - g.p.z); if (d > 45 + l * 15) return; const id = 'sc' + i; now.add(id); x.place(id, 'opsc', f.p.x, f.p.y + 1.2, f.p.z, f.boss ? '◆' : '●'); }); }
    for (const id of seen) if (!now.has(id)) x.hide(id); seen.clear(); now.forEach(i => seen.add(i));
    const pv = x.PVP()?.on; gad.hidden = pv; if (!pv) GAD.forEach((q, i) => { const b = gad.children[i], l = level(q.id); if (b.hidden !== !l) b.hidden = !l; if (!l) return; const T = cd[q.id] > 0 ? Math.ceil(cd[q.id]) + '' : ''; if (b.lastChild.textContent !== T) { b.lastChild.textContent = T; b.classList.toggle('off', !!T); } });
  };
  const css = document.createElement('style'); css.textContent = `#gad{left:50%;bottom:20px;transform:translateX(-50%);display:flex;gap:10px;pointer-events:none}#gad[hidden]{display:none}#gad button{position:relative;pointer-events:auto;background:#14110f99;color:var(--ink);box-shadow:inset 0 0 0 1px #f3ece155;border-radius:3px;white-space:nowrap;min-height:0;padding:5px 12px;font:600 17px/1.2 "Barlow Condensed",Arial}#gad button[hidden]{display:none}#gad b{color:#ffd9b0;margin-right:7px}#gad .off{opacity:.5}#gad i{font-style:normal;margin-left:7px;font-variant-numeric:tabular-nums}.tch #gad b{display:none}.tch #gad{left:12px;bottom:auto;top:50%;transform:none;flex-direction:column;gap:8px}.tch #gad button{padding:8px 10px;font-size:14px;min-width:64px}.w.opsc{color:#ff5a48;font-size:15px;text-shadow:0 0 6px #000}.tch.auto #gad,.tch.vise #gad{opacity:.35}
@media(max-height:520px){.tch #gad{top:104px}}@media(max-width:560px) and (min-height:521px){.tch #gad{top:34%}}
#ops{background:var(--coal);display:block}#ops>div{width:min(1180px,100%);margin:0 auto;padding:26px clamp(14px,3vw,36px) 40px}#ops header{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 26px;margin-bottom:20px}#ops h1{font-weight:800;font-size:clamp(40px,6vw,62px);line-height:.9;margin:0 auto 0 0}#ops h2{font:700 28px/1 "Barlow Condensed",Arial;margin:30px 0 12px}#ops .cr2{font:700 26px/1 "Barlow Condensed",Arial;color:#ffcf4a;font-variant-numeric:tabular-nums}
.oplist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(270px,100%),1fr));gap:12px}.opc{background:#2b2420 center/cover;color:var(--ink);text-align:left;padding:78px 14px 12px;display:grid;gap:3px;min-height:0;border-radius:3px;position:relative;overflow:hidden;align-content:end}.opc::before{content:"";position:absolute;inset:0;background:linear-gradient(#14110f26,#14110ff2 62%)}.opc>*{position:relative}.opc:hover{box-shadow:inset 0 0 0 2px var(--ink)}.opc b{font:700 25px/1.05 "Barlow Condensed",Arial}.opc span{font:500 15px/1.35 Barlow,Arial;color:#e6dccd}.opc em{font:600 14px/1.3 Barlow,Arial;color:var(--dim)}.opc strong{position:absolute;right:12px;top:10px;font:700 18px/1 "Barlow Condensed",Arial;text-shadow:0 1px 4px #000}.opc.jour{box-shadow:inset 0 0 0 2px #ffcf4a}
.upl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr));gap:4px 28px}.upc{display:grid;grid-template-columns:1fr auto;gap:2px 14px;align-items:center;border-top:1px solid #f3ece126;padding:12px 0}.upc b{font:700 21px/1.1 "Barlow Condensed",Arial}.upc span{grid-column:1;font-size:15px;line-height:1.35;color:var(--dim)}.upc button{grid-column:2;grid-row:1/3;font-size:17px;min-height:42px;padding:4px 14px;font-variant-numeric:tabular-nums}.upc button:disabled{opacity:.45;cursor:default}.upc i{font-style:normal;color:#ffcf4a;letter-spacing:2px;margin-left:8px;font-size:15px}`; document.head.append(css);
  const gad = document.createElement('div'); gad.id = 'gad'; GAD.forEach(q => { const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.innerHTML = `<b>${q.t}</b><span>${q.n}</span><i></i>`; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); O.use(q.id); }); gad.append(b); }); $('hud').append(gad);

  // ---------- écran des opérations ----------
  const UPS = [['plaque', 'Plaques de protection', 'Dégâts reçus réduits de 7 % par niveau.', 3], ['mains', 'Rechargement rapide', 'Rechargement 15 % plus rapide par niveau.', 3], ['sac', 'Porte-grenades', 'Une grenade de plus par niveau.', 2], ['scan', 'Balayage', `Touche T : montre les ennemis à travers les murs. Plus loin et plus longtemps à chaque niveau.`, 2], ['soin', 'Trousse de terrain', 'Touche H : rend de la santé et relève les coéquipiers proches.', 3], ['frappe', D.strike, 'Touche Y : tirs sur le point visé, à plus de 11 m de vous.', 3]], COST = [250, 500, 900];
  const scr = document.createElement('section'); scr.className = 'scr'; scr.id = 'ops'; scr.hidden = true; document.body.append(scr);
  const cost = (k, max) => { const l = sv.up[k] || 0; return l >= max ? 0 : (k === 'frappe' ? 1.4 : 1) * COST[k === 'scan' ? l + 1 : l]; };
  function paint() {
    const j = daily(), card = (o, day) => { const m = day ? (sv.day === o.id ? 'Faite' : 'Crédits doublés') : MED[sv.med[o.id] || 0]; return `<button class="opc${day ? ' jour' : ''}" data-op="${o.id}" style="background-image:url(${D.img[o.map]})"><strong style="color:${day ? '#ffcf4a' : CLR[sv.med[o.id] || 0]}">${m}</strong><b>${day ? 'Opération du jour : ' : ''}${o.n}</b><span>${o.d}</span><em>${D.maps[o.map]}${o.mod ? `, ${o.mod.n}` : ''}${o.k === 'purge' ? `, or à ${o.or} éliminations` : o.k === 'course' ? '' : `, or en ${clock(o.or)}`}</em></button>`; };
    scr.innerHTML = `<div><header><h1>Opérations</h1><span class="cr2">${sv.cr.toLocaleString('fr')} crédits</span><button class="alt" id="opx">Retour au menu</button></header><div class="oplist">${card(j, true)}${D.ops.map(o => card(o)).join('')}</div><h2>Améliorations permanentes</h2><p style="margin:0 0 10px;color:var(--dim)">Valables en campagne, en survie et en opération, jamais dans l’arène en ligne. Les missions et la survie rapportent aussi des crédits.</p><div class="upl">${UPS.map(([k, n, d, max]) => { const l = sv.up[k] || 0, c = cost(k, max); return `<div class="upc"><b>${n}<i>${'●'.repeat(l)}${'○'.repeat(max - l)}</i></b><span>${x.touch ? d.replace(/^Touche . : (.)/, (m, c) => c.toUpperCase()) : d}</span><button data-up="${k}" ${!c || c > sv.cr ? 'disabled' : ''}>${c ? c + ' crédits' : 'Au maximum'}</button></div>`; }).join('')}</div></div>`;
    scr.querySelector('#opx').onclick = () => { scr.hidden = true; $('menu').hidden = false; }; scr.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { scr.hidden = true; O.select(b.dataset.op); x.fresh(STAGE); });
    scr.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const u = UPS.find(u => u[0] === b.dataset.up), c = cost(u[0], u[3]); if (!c || c > sv.cr) return; sv.cr -= c; sv.up[u[0]] = (sv.up[u[0]] || 0) + 1; keep(); x.pick(); const top = scr.scrollTop; paint(); scr.scrollTop = top; });
  }
  O.open = () => { paint(); $('menu').hidden = true; scr.hidden = false; scr.scrollTop = 0; };
  { const r = document.createElement('div'); r.className = 'row ch'; r.innerHTML = `<button id="opgo">Opérations et améliorations</button><span>${D.ops.length} missions à médailles, une nouvelle chaque jour</span>`; $('go').after(r); r.hidden = $('go').hidden; new MutationObserver(() => r.hidden = $('go').hidden).observe($('go'), { attributes: true }); r.querySelector('button').onclick = O.open; }
  { const e = $('end').querySelector('.row'), b = document.createElement('button'); b.className = 'alt'; b.id = 'opend'; b.textContent = 'Opérations'; b.onclick = () => { $('end').hidden = true; O.reset(); O.open(); }; e.append(b); }
  const dl = document.querySelector('.keys.kb'); dl?.insertAdjacentHTML('beforeend', `<dt>T, H, Y</dt><dd>balayage des ennemis, trousse de soin et ${D.strike.toLowerCase()} (à débloquer dans Opérations)</dd>`);
  O.sv = sv; return O;
}
