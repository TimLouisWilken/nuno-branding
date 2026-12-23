/* Nuno Labs · Entwurf P3 „Licht“ · Verhalten der Seite: Navigation, Erscheinen, Rechner, Film. Ohne Abhängigkeiten. */
(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const html = document.documentElement, QS = new URLSearchParams(location.search), STILL = QS.has('still');
const RM = STILL || matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ───── Navigation: Feld „Für wen“ ───── */
const wen = $('.nav-wen'), feld = $('.nav-feld');
if (wen && feld) {
  const zu = fokus => { if (wen.getAttribute('aria-expanded') !== 'true') return; wen.setAttribute('aria-expanded', 'false'); feld.hidden = true; if (fokus) wen.focus(); };
  wen.addEventListener('click', () => { const auf = wen.getAttribute('aria-expanded') !== 'true'; wen.setAttribute('aria-expanded', String(auf)); feld.hidden = !auf; });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-wen, .nav-feld')) zu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zu(true); });
}

/* ───── Menü am Handy: ganzflächiges Nacht-Blatt, Scrollen gesperrt, schließt bei Link, Esc, Größenänderung ───── */
const mk = $('.menue-knopf'), menue = $('.menue');
if (mk && menue) {
  const stelle = auf => { mk.setAttribute('aria-expanded', String(auf)); mk.setAttribute('aria-label', auf ? 'Menü schließen' : 'Menü öffnen'); menue.classList.toggle('offen', auf); menue.inert = !auf; html.classList.toggle('gesperrt', auf); };
  stelle(false);
  mk.addEventListener('click', () => stelle(mk.getAttribute('aria-expanded') !== 'true'));
  menue.addEventListener('click', e => { if (e.target.closest('a')) stelle(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mk.getAttribute('aria-expanded') === 'true') { stelle(false); mk.focus(); } });
  let b = innerWidth; addEventListener('resize', () => { if (innerWidth !== b) { b = innerWidth; stelle(false); } });
}

/* ───── Erscheinen: einmal, ab 15 % sichtbar. Ruhezustand ohne Skript = sichtbar. ───── */
const rv = $$('.rv');
if (RM || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('da'));
else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -4% 0px' }); rv.forEach(e => io.observe(e)); }

/* ───── Rechner: Ersparnis an Ausgleichsenergie ───── */
const re = $('[data-rechner]');
if (re) {
  const zahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), mw = $('#r-mw', re), vlh = $('#r-vlh', re);
  const setze = (id, t) => { const e = $(id, re); if (e) e.textContent = t; };
  const rechne = () => {
    const satz = Number(($('input[name=satz]:checked', re) || { value: 1 }).value), mwh = Number(mw.value) * Number(vlh.value), ers = mwh * satz, ohne = mwh * 4;
    setze('#o-mw', zahl.format(mw.value) + ' MW'); setze('#o-vlh', zahl.format(vlh.value) + ' h');
    setze('#o-ers', zahl.format(ers) + ' €'); setze('#o-mwh', zahl.format(mwh) + ' MWh');
    setze('#o-ohne', zahl.format(ohne) + ' €'); setze('#o-mit', zahl.format(ohne - ers) + ' €');
    setze('#o-nuno', zahl.format(ers * .3) + ' €'); setze('#o-rest', zahl.format(ers * .7) + ' €');
    [mw, vlh].forEach(r => r.style.setProperty('--f', ((r.value - r.min) / (r.max - r.min) * 100).toFixed(1) + '%'));
  };
  re.addEventListener('input', rechne); re.addEventListener('change', rechne); rechne();
}

/* ───── Film des Sensor Hubs: Scrollen spult. Der Film wird als Blob geladen, damit currentTime auch ohne Range-Antworten setzbar ist. ───── */
const film = $('.film');
if (film && !RM) {
  const lauf = $('.film-lauf', film), video = $('video', film), schritte = $$('.film-schritt', film);
  if (lauf && video) {
    html.classList.add('film-an');
    const START = 2.8; /* davor ist der Hub im Film kaum zu erkennen; bis der Film bereit ist, steht das Standbild */
    let bereit = false, geladen = false, da = false, laeuft = false, zeit = START, dauer = 9;
    const fortschritt = () => { const r = lauf.getBoundingClientRect(), weg = r.height - innerHeight; return weg > 0 ? cl(-r.top / weg) : 0; };
    const stelle = p => { const n = schritte.length, i = Math.min(n - 1, Math.floor(p * n * .999)); schritte.forEach((s, j) => s.classList.toggle('an', j === i)); };
    const bild = () => { if (!da) { laeuft = false; return; }
      const p = fortschritt(); stelle(p); zeit += (START + p * (dauer - START - .08) - zeit) * .12;
      if (bereit && !video.seeking && Math.abs(video.currentTime - zeit) > .012) { try { video.currentTime = zeit; } catch (e) { /* noch nicht suchbar */ } }
      requestAnimationFrame(bild); };
    const lade = () => { if (geladen) return; geladen = true; const quelle = video.dataset.src, setze = u => { video.preload = 'auto'; video.src = u; video.load(); };
      video.addEventListener('loadedmetadata', () => { if (isFinite(video.duration) && video.duration > 0) dauer = video.duration; });
      video.addEventListener('loadeddata', () => { bereit = true; try { video.currentTime = zeit; } catch (e) { /* egal */ } film.classList.add('film-bereit'); });
      video.addEventListener('error', () => { bereit = false; film.classList.remove('film-bereit'); });
      if (window.fetch && /^https?:$/.test(location.protocol)) fetch(quelle).then(a => { if (!a.ok) throw new Error('Film fehlt'); return a.blob(); }).then(b => setze(URL.createObjectURL(b))).catch(() => setze(quelle));
      else setze(quelle); };
    stelle(fortschritt());
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(e => { if (e[0].isIntersecting) lade(); }, { rootMargin: '150% 0px' }).observe(film);
      new IntersectionObserver(e => { da = e[0].isIntersecting; if (da && !laeuft) { laeuft = true; requestAnimationFrame(bild); } }, { rootMargin: '10% 0px' }).observe(film);
    } else { lade(); da = true; laeuft = true; requestAnimationFrame(bild); }
  }
}
})();
