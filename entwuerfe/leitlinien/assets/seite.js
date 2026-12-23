/* Nuno Labs – paralleler Entwurf P1: Rechner, Sensor-Film, Menü. Die Welle und die Prognosegrafik malt welle.js. */
(() => {
'use strict';
const Q = new URLSearchParams(location.search), RUHE = Q.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Rechner (Annahmen aus dem Nuno-Foliensatz „Business Model“) */
(() => { const $ = s => document.querySelector(s); if (!$('#r-mw')) return; const f = n => Math.round(n).toLocaleString('de-DE'); let eur = 1; const AE = 4, ANTEIL = .3;
  const rechne = () => { const mw = +$('#r-mw').value, vl = +$('#r-vl').value, mwh = mw * vl, sp = mwh * eur;
    $('#o-mw').textContent = f(mw) + ' MW'; $('#o-vl').textContent = f(vl) + ' h'; $('#o-sp').textContent = f(sp) + ' €';
    $('#o-mwh').textContent = f(mwh) + ' MWh'; $('#o-ohne').textContent = f(mwh * AE) + ' €'; $('#o-mit').textContent = f(mwh * (AE - eur)) + ' €';
    $('#o-nuno').textContent = f(sp * ANTEIL) + ' €'; $('#o-rest').textContent = f(sp * (1 - ANTEIL)) + ' €'; };
  const kn = [...document.querySelectorAll('.umsch button')];
  kn.forEach(b => b.addEventListener('click', () => { eur = +b.dataset.e; kn.forEach(x => x.setAttribute('aria-pressed', x === b)); rechne(); }));
  ['#r-mw', '#r-vl'].forEach(s => $(s).addEventListener('input', rechne)); rechne(); })();

/* Sensor Hub: der Film wird nachgeladen, sobald die Szene näher kommt, und folgt dann dem Scrollen */
(() => { const sek = document.querySelector('[data-hub]'); if (!sek) return; const v = sek.querySelector('video'), st = [...sek.querySelectorAll('[data-s]')];
  if (RUHE) { sek.classList.add('ruhig'); return; }
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect();
    fetch(v.dataset.src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { v.src = URL.createObjectURL(b); }).catch(() => { v.src = v.dataset.src; }); }, { rootMargin: '150% 0px' }).observe(sek);
  v.addEventListener('loadeddata', () => { v.currentTime = .001; }, { once: true }); v.addEventListener('seeked', () => v.classList.add('da'), { once: true });
  const SCHW = [.3, .5, .62, .74]; let ziel = 0, ist = 0, lauf = false;
  const fort = () => { const r = sek.getBoundingClientRect(); return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
  const tick = () => { ist += (ziel - ist) * .16; if (Math.abs(ziel - ist) < .0005) ist = ziel; const d = v.duration;
    if (d && v.readyState > 0 && !v.seeking) { const t = Math.min(d - .05, ist / .72 * d); if (Math.abs(v.currentTime - t) > .03) v.currentTime = t; }
    if (ist !== ziel || v.seeking) requestAnimationFrame(tick); else lauf = false; };
  const los = () => { if (!lauf) { lauf = true; requestAnimationFrame(tick); } };
  const neu = () => { const p = fort(); ziel = Math.min(.72, p); st.forEach(e => e.classList.toggle('an', p >= SCHW[+e.dataset.s])); los(); };
  addEventListener('scroll', neu, { passive: true }); addEventListener('resize', neu); v.addEventListener('loadedmetadata', neu); v.addEventListener('seeked', los); neu(); })();

/* Film auf der Technik-Seite: einmal abspielen, sobald er sichtbar ist */
document.querySelectorAll('.hubk video').forEach(v => { if (RUHE) return; const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { v.play().catch(() => {}); io.disconnect(); } }, { threshold: .35 }); io.observe(v); });

/* Handy-Menü: Kopfleiste bleibt weiß, solange es offen ist */
const mm = document.querySelector('.mm'); if (mm) mm.addEventListener('toggle', () => document.getElementById('nav').classList.toggle('offen', mm.open));
})();
