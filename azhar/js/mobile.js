// Téléphones et tablettes : menu qui tient à l'écran, bouton de départ toujours visible, plein écran couché.
if (matchMedia('(pointer:coarse)').matches) {
  const go = document.getElementById('go'), azhar = !!document.getElementById('jouer'), bar = azhar ? go.querySelector('.l') : go;
  bar.classList.add('mbar'); (azhar ? go : go.parentElement).append(bar);
  const r = document.documentElement; let fs = null;
  const plein = async () => { try { await (r.requestFullscreen || r.webkitRequestFullscreen).call(r, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch (e) { } };
  if (document.fullscreenEnabled || document.webkitFullscreenEnabled) { fs = document.createElement('button'); fs.className = 'alt'; fs.textContent = 'Plein écran'; fs.onclick = () => document.fullscreenElement ? document.exitFullscreen() : plein(); bar.append(fs); document.addEventListener('fullscreenchange', () => fs.textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran'); }
  const st = document.createElement('style'); st.textContent = `
.mbar{position:sticky;bottom:0;z-index:6;margin:0 -10px!important;padding:10px 10px calc(10px + env(safe-area-inset-bottom));gap:8px!important;background:linear-gradient(0deg,#120d0b 70%,#120d0b00)}
.mbar button{font-size:17px!important;padding:10px 14px!important;min-height:46px}
#menu>div{padding-top:16px!important;padding-bottom:0!important}
#menu h1{font-size:clamp(40px,min(13vh,15vw),72px)!important;line-height:.9}#menu h2{font-size:clamp(18px,5vh,26px)!important;margin:2px 0 8px!important}
#menu>div>p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-bottom:10px!important;font-size:15px!important;line-height:1.4}
#menu>div>p.tout{-webkit-line-clamp:unset}
#menu .ch,#menu .l{font-size:15px}#menu .row button.alt:not(.mbar *),#menu .l button.alt{min-height:42px}
#arm header{position:sticky;top:0;z-index:5;background:#14110f;padding:8px 0!important;margin-bottom:8px!important}#arm header h1{font-size:28px!important}#arm header button{font-size:15px!important;padding:6px 11px!important}#arm header #ax{order:-1}
@media(max-width:560px){#arm header h1{display:none}}`;
  document.head.append(st);
  const p = document.querySelector('#menu>div>p'); if (p) p.onclick = () => p.classList.toggle('tout');
}
