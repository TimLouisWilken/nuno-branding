/* Nuno Labs · Entwurf P4 · das Glas: Navigation mit Tropfen, Feld „Für wen“, Menü, wandernde Glanzkante,
   Glanzlicht am Zeiger, echte Brechung (nur Chromium, als Zugabe) und die Leistungsmessung (html.sparsam). */
(() => {
'use strict';
const L = window.LICHT; if (!L) return;
const { cl, RM, STILL, QS } = L, root = document.documentElement;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const leiste = $('.leiste'), nav = $('.nav');

/* ───── Wandernde Glanzkante: --roll läuft mit dem Scrollen einmal je 1200 px um ───── */
if (!RM) L.beiRollen(y => root.style.setProperty('--roll', ((y % 1200) / 1200).toFixed(4)));

/* ───── Navigation: schrumpft beim Abwärtsscrollen, wird über hellem Grund hell ───── */
if (leiste && nav) {
  let y0 = window.scrollY; const helle = $$('[data-grund="hell"]');
  const stand = y => {
    if (y < 120) leiste.classList.remove('klein'); else if (y > y0 + 2) leiste.classList.add('klein'); else if (y < y0 - 2) leiste.classList.remove('klein');
    y0 = y;
    let hell = false; for (const el of helle) { const r = el.getBoundingClientRect(); if (r.top < 62 && r.bottom > 30) { hell = true; break; } }
    nav.classList.toggle('auf-hell', hell);
  };
  L.beiRollen(stand); stand(window.scrollY);

  /* Tropfen hinter den Links: ruht unter der aktuellen Seite, gleitet zum überfahrenen Link */
  const feldLinks = $('.nav-links'), tropfen = $('.nav-tropfen');
  if (feldLinks && tropfen) {
    const ziele = $$('.nav-links > a, .nav-links > button', nav), ruhe = ziele.find(a => a.matches('[aria-current], .hier')) || null; let zt = 0;
    const setze = (el, streck) => {
      if (!el) { tropfen.style.opacity = 0; return; }
      tropfen.style.opacity = 1; tropfen.style.width = el.offsetWidth + 'px'; tropfen.style.setProperty('--x', el.offsetLeft + 'px');
      if (streck && !RM) { tropfen.style.setProperty('--sx', 1.12); clearTimeout(zt); zt = setTimeout(() => tropfen.style.setProperty('--sx', 1), 170); }
    };
    ziele.forEach(a => { a.addEventListener('pointerenter', () => setze(a, true)); a.addEventListener('focus', () => setze(a, true)); });
    feldLinks.addEventListener('pointerleave', () => setze(ruhe, true)); feldLinks.addEventListener('focusout', e => { if (!feldLinks.contains(e.relatedTarget)) setze(ruhe); });
    const neu = () => { tropfen.style.transition = 'none'; setze(ruhe); void tropfen.offsetWidth; tropfen.style.transition = ''; };
    L.beiGroesse(neu); neu();
  }

  /* Feld „Für wen“: eigenes Dichtglas unter der Pille, wächst aus dem Auslöser */
  const wen = $('.nav-wen'), feld = $('.nav-feld');
  if (wen && feld) {
    const auf = an => { if (an) { const r = wen.getBoundingClientRect(), lr = leiste.getBoundingClientRect(), w = feld.offsetWidth || 320, x = cl(r.left + r.width / 2 - w / 2, 12, window.innerWidth - w - 12);
        feld.style.left = (x - lr.left) + 'px'; feld.style.top = (nav.getBoundingClientRect().bottom - lr.top + 8) + 'px'; feld.style.transformOrigin = (r.left + r.width / 2 - x) + 'px 0'; }
      wen.setAttribute('aria-expanded', an); feld.classList.toggle('offen', an); feld.inert = !an; };
    feld.inert = true;
    wen.addEventListener('click', e => { e.preventDefault(); auf(wen.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', e => { if (!wen.contains(e.target) && !feld.contains(e.target)) auf(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && wen.getAttribute('aria-expanded') === 'true') { auf(false); wen.focus(); } });
    feld.addEventListener('focusout', e => { if (e.relatedTarget && !feld.contains(e.relatedTarget) && e.relatedTarget !== wen) auf(false); });
    L.beiRollen(() => { if (wen.getAttribute('aria-expanded') === 'true') auf(false); });
  }

  /* Menü unter 900 px: Dichtglas-Blatt über der Bühne */
  const mk = $('.menue-knopf'), menue = $('.menue');
  if (mk && menue) {
    const auf = an => { mk.setAttribute('aria-expanded', an); mk.setAttribute('aria-label', an ? 'Menü schließen' : 'Menü öffnen'); menue.classList.toggle('offen', an); menue.inert = !an; root.classList.toggle('menue-offen', an); };
    menue.inert = true;
    mk.addEventListener('click', e => { e.preventDefault(); auf(mk.getAttribute('aria-expanded') !== 'true'); });
    menue.addEventListener('click', e => { if (e.target.closest('a')) auf(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && mk.getAttribute('aria-expanded') === 'true') { auf(false); mk.focus(); } });
    L.beiGroesse(() => { if (window.innerWidth >= 900) auf(false); });
  }
}

/* ───── Glanzlicht am Zeiger: nur am Element unter dem Zeiger, je Bild einmal ───── */
if (!RM && matchMedia('(hover: hover)').matches) {
  let ev = null, wartet = false;
  document.addEventListener('pointermove', e => { ev = e; if (wartet) return; wartet = true; requestAnimationFrame(() => { wartet = false;
    const el = ev.target.closest && ev.target.closest('[data-glanz]'); if (!el) return; const r = el.getBoundingClientRect();
    el.style.setProperty('--lx', (ev.clientX - r.left).toFixed(0) + 'px'); el.style.setProperty('--ly', (ev.clientY - r.top).toFixed(0) + 'px'); }); }, { passive: true });
}

/* ───── Echte Brechung (KONZEPT 2.4): Verschiebungskarte je Fläche, als SVG-Filter im backdrop-filter.
   Das Glanzlicht per feSpecularLighting ist gestrichen (sah als heller Fleck unsauber aus); den Glanz trägt die CSS-Kante. ───── */
const kann = !!window.chrome && window.CSS && CSS.supports('backdrop-filter', 'url(#a)') && window.innerWidth >= 700
  && !matchMedia('(prefers-reduced-transparency: reduce)').matches && !matchMedia('(prefers-contrast: more)').matches && QS.get('brechung') !== '0';
const lager = $('#linsen');
if (kann && lager) {
  root.classList.add('brechung');
  const filter = new Map(); let nr = 0;
  function karten(w, h, r, rand) {
    const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = b.width = w; a.height = b.height = h;
    const ca = a.getContext('2d'), cb = b.getContext('2d'), ia = ca.createImageData(w, h), ib = cb.createImageData(w, h), da = ia.data, db = ib.data, hx = w / 2, hy = h / 2;
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
      const px = x + .5 - hx, py = y + .5 - hy, qx = Math.abs(px) - (hx - r), qy = Math.abs(py) - (hy - r), sx = px < 0 ? -1 : 1, sy = py < 0 ? -1 : 1;
      let d, nx, ny; /* d: Abstand zur Kante nach innen; n: Einwärts-Normale */
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy) || 1; d = r - l; nx = -sx * qx / l; ny = -sy * qy / l; }
      else if (qx > qy) { d = -qx + r; nx = -sx; ny = 0; } else { d = -qy + r; nx = 0; ny = -sy; }
      let R = 128, G = 128, al = 255;
      if (d < rand) { const u = cl(1 - d / rand), m = u * u; R = 128 + 127 * m * nx; G = 128 + 127 * m * ny; al = 255 * (1 - m); }
      if (d < 0) al = 0;
      da[o] = R; da[o + 1] = G; da[o + 2] = 128; da[o + 3] = 255; db[o] = db[o + 1] = db[o + 2] = 255; db[o + 3] = al; }
    ca.putImageData(ia, 0, 0); cb.putImageData(ib, 0, 0); return [a.toDataURL(), b.toDataURL()];
  }
  function linse(el) {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight); if (w < 12 || h < 12 || w * h > 4.2e5) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), klar = el.dataset.linse === 'klar', rand = klar ? 14 : Math.min(28, h * .45), key = w + 'x' + h + 'r' + Math.round(r) + (el.dataset.linse || '');
    let id = filter.get(key);
    if (!id) { id = 'linse-' + (++nr); filter.set(key, id); const [karte] = karten(w, h, r, rand), S = 2.6 * rand, kanal = (in1, aus, z) => `<feColorMatrix in="${in1}" type="matrix" values="${z}" result="${aus}"/>`;
      lager.insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceGraphic" stdDeviation="${klar ? .01 : el.dataset.linse === 'fein' ? 1.2 : el.classList.contains('nav') ? 12 : 6}" result="vor"/>
<feImage href="${karte}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="karte"/>
<feDisplacementMap in="vor" in2="karte" scale="${(S * 1.08).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="r0"/>${kanal('r0', 'r', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0')}
<feDisplacementMap in="vor" in2="karte" scale="${S.toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="g0"/>${kanal('g0', 'g', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0')}
<feDisplacementMap in="vor" in2="karte" scale="${(S * .92).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="b0"/>${kanal('b0', 'b', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0')}
<feComposite in="r" in2="g" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="rg"/>
<feComposite in="rg" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" result="bruch"/>
<feGaussianBlur in="bruch" stdDeviation="${klar ? .01 : 1.5}" result="weich"/>
<feColorMatrix in="weich" type="saturate" values="1.9"/></filter>`); }
    const wert = `url(#${id}) brightness(${el.classList.contains('nav') ? .74 : 1.05})`; el.style.backdropFilter = wert; el._linse = id;
  }
  const flaechen = $$('[data-linse]').slice(0, 6); /* höchstens sechs Filter je Seite (KONZEPT 2.4) */
  const alle = () => flaechen.forEach(linse);
  if ('ResizeObserver' in window) { let t = 0; const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(alle, 150); }); flaechen.forEach(el => ro.observe(el)); }
  alle();
}

/* ───── Leistung: Bildzeit der ersten 60 Scrollbilder; über 24 ms im Schnitt wird das Glas sparsamer ───── */
if (QS.has('sparsam')) root.classList.add('sparsam');
else if (!STILL) { let zahl = 0, summe = 0, p = 0;
  L.beiRollen(() => { if (zahl >= 60) return; const t = performance.now(); if (p && t - p < 200) { summe += t - p; zahl++; if (zahl === 60 && summe / 60 > 24) { root.classList.add('sparsam'); if (window.BUEHNE) window.BUEHNE.neu(); } } p = t; }); }
})();
