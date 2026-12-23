/* Nuno Labs · Parallelentwurf P2 Extern-A */
(function () {
  'use strict';
  var doc = document;
  var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  doc.documentElement.classList.add('js');

  function alle(sel, wurzel) { return Array.prototype.slice.call((wurzel || doc).querySelectorAll(sel)); }
  function zahl(n, stellen) { return n.toLocaleString('de-DE', { minimumFractionDigits: stellen || 0, maximumFractionDigits: stellen || 0 }); }
  function uhr(min) { var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function grenze(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- Menü ---------- */
  var leiste = doc.querySelector('.kopfleiste');
  if (leiste) {
    var mk = leiste.querySelector('.menue-knopf');
    var uk = leiste.querySelector('.hat-unter > button');
    function zu() { leiste.classList.remove('offen'); mk.setAttribute('aria-expanded', 'false'); if (uk) uk.setAttribute('aria-expanded', 'false'); }
    mk.addEventListener('click', function () {
      var auf = !leiste.classList.contains('offen');
      leiste.classList.toggle('offen', auf);
      mk.setAttribute('aria-expanded', String(auf));
    });
    if (uk) {
      uk.addEventListener('click', function (e) {
        e.stopPropagation();
        var mitMaus = window.matchMedia && window.matchMedia('(hover: hover)').matches && window.innerWidth > 900 && uk.parentNode.matches(':hover');
        if (mitMaus && uk.getAttribute('aria-expanded') === 'true') return;
        uk.setAttribute('aria-expanded', String(uk.getAttribute('aria-expanded') !== 'true'));
      });
      var eltern = uk.parentNode;
      eltern.addEventListener('mouseenter', function () { if (window.innerWidth > 900) uk.setAttribute('aria-expanded', 'true'); });
      eltern.addEventListener('mouseleave', function () { if (window.innerWidth > 900) uk.setAttribute('aria-expanded', 'false'); });
    }
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') zu(); });
    doc.addEventListener('click', function (e) { if (!leiste.contains(e.target)) zu(); });
  }

  /* ---------- Einblenden ---------- */
  var sichtbar = alle('.auf, .grafik');
  if ('IntersectionObserver' in window && !ruhig) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('da'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    sichtbar.forEach(function (el) { io.observe(el); });
  } else {
    sichtbar.forEach(function (el) { el.classList.add('da'); });
  }

  /* ---------- Prognosegrafik: Gemessen, herkömmlich, Nuno ---------- */
  function pfad(werte, x, y) {
    var d = '', offen = false;
    werte.forEach(function (v, i) {
      if (v === null || v === undefined) { offen = false; return; }
      d += (offen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1);
      offen = true;
    });
    return d;
  }

  function vergleich(huelle) {
    var D = window.NUNO_GAP;
    if (!D) return;
    var feld = huelle.querySelector('.grafik');
    var ables = huelle.querySelector('.ablesung');
    var aus = { mess: false, konv: false, nuno: false };
    var n = D.meas.length, zeig = -1, B, H, x, y, m;

    function zeichne() {
      B = Math.max(300, feld.clientWidth);
      var schmal = B < 620;
      H = Math.round(grenze(B * (schmal ? 0.78 : 0.44), 260, 560));
      m = { l: schmal ? 38 : 52, r: schmal ? 10 : 20, o: 20, u: 38 };
      x = function (i) { return m.l + (B - m.l - m.r) * i / (n - 1); };
      y = function (v) { return m.o + (H - m.o - m.u) * (1 - v / D.ym); };
      var s = '<svg viewBox="0 0 ' + B + ' ' + H + '" width="' + B + '" height="' + H + '" aria-hidden="true">';
      s += '<defs><linearGradient id="tageslicht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F43E0A" stop-opacity=".3"/><stop offset="1" stop-color="#F43E0A" stop-opacity="0"/></linearGradient></defs>';
      for (var v = 0; v <= D.ym; v += 20) {
        s += '<line class="raster" x1="' + m.l + '" x2="' + (B - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>';
        s += '<text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + (v === D.ym ? ' %' : '') + '</text>';
      }
      var schritt = schmal ? 240 : 120;
      for (var i = 0; i < n; i++) {
        var t = D.t0 + i * D.step;
        if (t % schritt === 0) s += '<text x="' + x(i) + '" y="' + (H - 10) + '" text-anchor="middle">' + uhr(t) + '</text>';
      }
      s += '<g class="linien">';
      if (!aus.mess) {
        s += '<path fill="url(#tageslicht)" d="' + pfad(D.meas, x, y) + 'L' + x(n - 1) + ' ' + y(0) + 'L' + x(0) + ' ' + y(0) + 'Z"/>';
        s += '<path class="l-mess" d="' + pfad(D.meas, x, y) + '"/>';
      }
      if (!aus.konv) s += '<path class="l-konv" d="' + pfad(D.konv, x, y) + '"/>';
      if (!aus.nuno) s += '<path class="l-nuno" d="' + pfad(D.nuno, x, y) + '"/>';
      s += '</g>';
      if (zeig >= 0) {
        s += '<line class="zeiger" x1="' + x(zeig) + '" x2="' + x(zeig) + '" y1="' + m.o + '" y2="' + y(0) + '"/>';
        if (!aus.mess) s += '<circle cx="' + x(zeig) + '" cy="' + y(D.meas[zeig]) + '" r="5" fill="#111"/>';
        if (!aus.konv && D.konv[zeig] != null) s += '<circle cx="' + x(zeig) + '" cy="' + y(D.konv[zeig]) + '" r="5" fill="#8d8a86"/>';
        if (!aus.nuno && D.nuno[zeig] != null) s += '<circle cx="' + x(zeig) + '" cy="' + y(D.nuno[zeig]) + '" r="6.5" fill="#F43E0A" stroke="#fff" stroke-width="2"/>';
      }
      s += '</svg>';
      feld.innerHTML = s;
    }

    function lies() {
      if (zeig < 0) { ables.innerHTML = '<span class="leise">Über die Kurve fahren oder mit den Pfeiltasten wandern, um Werte abzulesen.</span>'; return; }
      var w = function (v) { return v == null ? 'kein Wert' : zahl(v, 1) + ' %'; };
      ables.innerHTML = '<b>' + uhr(D.t0 + zeig * D.step) + ' Uhr</b>' +
        (aus.mess ? '' : '<span>Gemessen <b>' + w(D.meas[zeig]) + '</b></span>') +
        (aus.konv ? '' : '<span>Herkömmliche Prognose <b>' + w(D.konv[zeig]) + '</b></span>') +
        (aus.nuno ? '' : '<span class="n">Nuno <b>' + w(D.nuno[zeig]) + '</b></span>');
    }

    function setze(i) { zeig = grenze(i, 0, n - 1); zeichne(); lies(); }
    function vonZeiger(e) {
      var r = feld.getBoundingClientRect();
      setze(Math.round((e.clientX - r.left - m.l) / (r.width - m.l - m.r) * (n - 1)));
    }
    feld.addEventListener('pointermove', vonZeiger);
    feld.addEventListener('pointerdown', vonZeiger);
    feld.addEventListener('keydown', function (e) {
      var s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!s) return;
      e.preventDefault();
      setze((zeig < 0 ? Math.floor(n / 2) : zeig) + s);
    });
    alle('.legende button', huelle).forEach(function (k) {
      k.addEventListener('click', function () {
        var r = k.getAttribute('data-reihe');
        aus[r] = !aus[r];
        k.setAttribute('aria-pressed', String(!aus[r]));
        zeichne(); lies();
      });
    });
    var warte;
    window.addEventListener('resize', function () { clearTimeout(warte); warte = setTimeout(zeichne, 120); });
    zeichne(); lies();
  }
  alle('[data-vergleich]').forEach(vergleich);

  /* ---------- Rechner ---------- */
  alle('[data-rechner]').forEach(function (r) {
    var mw = r.querySelector('[name=mw]'), vls = r.querySelector('[name=vls]');
    var satz = 1;
    function fuell(el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
    function setz(name, text) { var el = r.querySelector('[data-aus=' + name + ']'); if (el) el.textContent = text; }
    function rechne() {
      var mwh = mw.value * vls.value;
      var ersparnis = mwh * satz;
      var ohne = mwh * 4;
      var mit = ohne - ersparnis;
      fuell(mw); fuell(vls);
      setz('mw', zahl(+mw.value) + ' MW');
      setz('vls', zahl(+vls.value) + ' h');
      setz('ersparnis', zahl(ersparnis) + ' €');
      setz('mwh', zahl(mwh) + ' MWh');
      setz('ohne', zahl(ohne) + ' €');
      setz('mit', zahl(mit) + ' €');
      setz('nuno', zahl(ersparnis * 0.3) + ' €');
      setz('rest', zahl(ersparnis * 0.7) + ' €');
      var b = r.querySelector('.balken.mit');
      if (b) b.style.width = (mit / ohne * 100) + '%';
    }
    mw.addEventListener('input', rechne);
    vls.addEventListener('input', rechne);
    alle('.wahl button', r).forEach(function (k) {
      k.addEventListener('click', function () {
        satz = +k.getAttribute('data-satz');
        alle('.wahl button', r).forEach(function (o) { o.setAttribute('aria-pressed', String(o === k)); });
        rechne();
      });
    });
    rechne();
  });

  /* ---------- Film vom Sensor Hub: erst beim Annähern laden, dann mit dem Scrollen drehen ---------- */
  alle('video[data-src]').forEach(function (v) {
    if (ruhig || !('IntersectionObserver' in window)) return; // Standbild bleibt stehen
    var art = v.getAttribute('data-art');
    var geladen = false, nah = false, ziel = 0, laeuft = false;
    function lade() {
      if (geladen) return;
      geladen = true;
      var q = v.getAttribute('data-src');
      if (art === 'rollen' && window.fetch) {
        // als Blob laden: so lässt sich der Film auch ohne Range-Unterstützung des Servers spulen
        fetch(q).then(function (a) { return a.blob(); }).then(function (b) { v.src = URL.createObjectURL(b); v.load(); })
          .catch(function () { v.src = q; v.load(); });
      } else { v.src = q; v.load(); }
      if (art === 'schleife') { v.loop = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    }
    function schritt() {
      laeuft = false;
      if (!nah || !v.duration || v.readyState < 2) return;
      if (Math.abs(v.currentTime - ziel) > 0.03 && !v.seeking) v.currentTime = ziel;
      if (Math.abs(v.currentTime - ziel) > 0.03) { laeuft = true; requestAnimationFrame(schritt); }
    }
    function rolle() {
      if (!nah || art === 'schleife') return;
      var r = v.getBoundingClientRect();
      var p = grenze((window.innerHeight - r.top) / (window.innerHeight + r.height), 0, 1);
      ziel = p * ((v.duration || 9) - 0.1);
      if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
    }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        nah = e.isIntersecting;
        if (nah) { lade(); rolle(); if (art === 'schleife' && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (art === 'schleife' && geladen) v.pause();
      });
    }, { rootMargin: '500px 0px' }).observe(v);
    v.addEventListener('loadeddata', rolle);
    window.addEventListener('scroll', rolle, { passive: true });
  });

  /* ---------- Technik: Scrollen lässt die Zeit laufen ---------- */
  alle('[data-zeitlauf]').forEach(function (sek) {
    var D = window.NUNO_M1;
    if (!D) return;
    var buehne = sek.querySelector('.zl-buehne');
    var feld = sek.querySelector('.zl-grafik div');
    var wert = sek.querySelector('[data-zl=wert]');
    var zeit = sek.querySelector('[data-zl=zeit]');
    var n = D.meas.length, ende = D.t0 + (n - 1) * D.step, letzt = -1;
    var B = 640, H = 300, m = { l: 40, r: 12, o: 14, u: 30 };
    function x(t) { return m.l + (B - m.l - m.r) * (t - D.t0) / (ende - D.t0); }
    function y(v) { return m.o + (H - m.o - m.u) * (1 - v / D.ym); }
    function zeichne(k) {
      if (k === letzt) return;
      letzt = k;
      var jetzt = D.t0 + D.issue0 + k * D.istep;
      var ij = Math.round((jetzt - D.t0) / D.step);
      var s = '<svg viewBox="0 0 ' + B + ' ' + H + '" aria-hidden="true">';
      s += '<defs><linearGradient id="zl-licht" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F43E0A" stop-opacity=".28"/><stop offset="1" stop-color="#F43E0A" stop-opacity="0"/></linearGradient></defs>';
      for (var v = 0; v <= D.ym; v += 30) s += '<text x="' + (m.l - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
      for (var t = D.t0 + 60; t <= ende; t += 180) s += '<text x="' + x(t) + '" y="' + (H - 6) + '" text-anchor="middle">' + uhr(t) + '</text>';
      var d = '';
      for (var i = 0; i <= ij; i++) d += (i ? 'L' : 'M') + x(D.t0 + i * D.step).toFixed(1) + ' ' + y(D.meas[i]).toFixed(1);
      s += '<path d="' + d + '" fill="none" stroke="#111" stroke-width="2.2" stroke-linejoin="round"/>';
      var f = 'M' + x(jetzt).toFixed(1) + ' ' + y(D.meas[ij]).toFixed(1), letztX = x(jetzt);
      D.fc[k].forEach(function (p, j) {
        var tt = jetzt + D.leads[j];
        if (tt > ende) return;
        letztX = x(tt);
        f += 'L' + letztX.toFixed(1) + ' ' + y(p).toFixed(1);
      });
      s += '<path d="' + f + 'L' + letztX.toFixed(1) + ' ' + y(0) + 'L' + x(jetzt).toFixed(1) + ' ' + y(0) + 'Z" fill="url(#zl-licht)"/>';
      s += '<path d="' + f + '" fill="none" stroke="#F43E0A" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>';
      s += '<circle cx="' + x(jetzt) + '" cy="' + y(D.meas[ij]) + '" r="6" fill="#111" stroke="#fff" stroke-width="2"/>';
      s += '</svg>';
      feld.innerHTML = s;
      wert.textContent = zahl(D.meas[ij], 1) + ' %';
      zeit.textContent = uhr(jetzt) + ' Uhr';
      buehne.style.setProperty('--hell', grenze(D.meas[ij] / D.ym, 0, 1).toFixed(3));
    }
    function rolle() {
      var r = sek.getBoundingClientRect();
      var weg = r.height - window.innerHeight;
      var p = weg > 0 ? grenze(-r.top / weg, 0, 1) : 0;
      buehne.style.setProperty('--p', p.toFixed(4));
      zeichne(Math.round(p * (D.fc.length - 1)));
    }
    window.addEventListener('scroll', rolle, { passive: true });
    window.addEventListener('resize', rolle);
    rolle();
  });
})();
