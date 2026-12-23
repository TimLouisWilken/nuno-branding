/* Nuno Labs · Entwurf P2 Extern-C · gemeinsames Skript, ohne Abhängigkeiten */
(function () {
  'use strict';
  var html = document.documentElement;
  html.classList.add('js');
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  function alle(sel, wurzel) { return Array.prototype.slice.call((wurzel || document).querySelectorAll(sel)); }
  function klemme(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function svg(name, attr, eltern) {
    var e = document.createElementNS(NS, name);
    for (var k in attr) { e.setAttribute(k, attr[k]); }
    if (eltern) { eltern.appendChild(e); }
    return e;
  }
  function uhr(min) {
    var h = Math.floor(min / 60), m = Math.round(min % 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  var zahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

  /* ---------- Menü: Aufklapper schließen ---------- */
  var klappen = alle('.nav details');
  document.addEventListener('click', function (e) {
    klappen.forEach(function (d) {
      if (d.open && (!d.contains(e.target) || (e.target.closest && e.target.closest('.nav-klappe a, .nav-blatt a')))) { d.open = false; }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') { return; }
    klappen.forEach(function (d) {
      if (d.open) { d.open = false; var s = d.querySelector('summary'); if (s) { s.focus(); } }
    });
  });

  /* ---------- Einblenden beim Scrollen, einmalig ---------- */
  var ziele = alle('.zeig, .ruf, .landkarte, .grafik');
  if ('IntersectionObserver' in window && !ruhig) {
    var seher = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('da'); seher.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    ziele.forEach(function (z) { seher.observe(z); });
  } else {
    ziele.forEach(function (z) { z.classList.add('da'); });
  }

  /* ---------- Grafiken ---------- */
  function pfad(werte, x, y) {
    var d = '', offen = false;
    werte.forEach(function (v, i) {
      if (v === null || v === undefined) { offen = false; return; }
      d += (offen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1);
      offen = true;
    });
    return d;
  }

  /* Gemeinsames Gerüst: Achsen, Netz, Maßstab. minuten = Dauer ab t0. */
  function geruest(flaeche, t0, minuten, ymax) {
    var B = Math.max(280, Math.round(flaeche.clientWidth || 800));
    var schmal = B < 620;
    var H = Math.round(schmal ? B * 0.72 : B * 0.42);
    var r = { l: 40, r: 6, o: 10, u: 30 };
    while (flaeche.firstChild) { flaeche.removeChild(flaeche.firstChild); }
    var s = svg('svg', { viewBox: '0 0 ' + B + ' ' + H, width: B, height: H, 'aria-hidden': 'true', focusable: 'false' }, flaeche);
    var x = function (min) { return r.l + (min / minuten) * (B - r.l - r.r); };
    var y = function (v) { return H - r.u - (v / ymax) * (H - r.o - r.u); };
    for (var v = 0; v <= ymax; v += 20) {
      svg('line', { 'class': 'netz', x1: r.l, x2: B - r.r, y1: y(v), y2: y(v) }, s);
      var t = svg('text', { x: r.l - 10, y: y(v) + 4, 'text-anchor': 'end' }, s);
      t.textContent = v + (v === 0 ? '' : ' %');
    }
    var schritt = schmal ? 180 : 120;
    var erste = Math.ceil(t0 / schritt) * schritt;
    for (var m = erste; m <= t0 + minuten; m += schritt) {
      var tx = svg('text', { x: x(m - t0), y: H - 8, 'text-anchor': 'middle' }, s);
      tx.textContent = uhr(m);
    }
    return { s: s, x: x, y: y, B: B, H: H, r: r };
  }

  function vergleich(fig) {
    var D = window.NUNO_GAP, fl = fig.querySelector('.grafik-flaeche');
    if (!D || !fl) { return; }
    var n = D.meas.length, g = geruest(fl, D.t0, (n - 1) * D.step, D.ym);
    var xi = function (i) { return g.x(i * D.step); };
    var dm = pfad(D.meas, xi, g.y);
    svg('path', { 'class': 'f-mess', d: dm + 'L' + xi(n - 1).toFixed(1) + ' ' + g.y(0).toFixed(1) + 'L' + xi(0).toFixed(1) + ' ' + g.y(0).toFixed(1) + 'Z' }, g.s);
    svg('path', { 'class': 'l-konv zug', pathLength: 1, d: pfad(D.konv, xi, g.y) }, g.s);
    svg('path', { 'class': 'l-mess zug z2', pathLength: 1, d: dm }, g.s);
    svg('path', { 'class': 'l-nuno zug z3', pathLength: 1, d: pfad(D.nuno, xi, g.y) }, g.s);
  }

  function verlauf(fig) {
    var D = window.NUNO_M1, fl = fig.querySelector('.grafik-flaeche');
    var regler = fig.querySelector('input[type=range]'), aus = fig.querySelector('output');
    if (!D || !fl || !regler) { return; }
    var n = D.meas.length, g = geruest(fl, D.t0, (n - 1) * D.step, D.ym);
    var xi = function (i) { return g.x(i * D.step); };
    svg('path', { 'class': 'l-blass', d: pfad(D.meas, xi, g.y) }, g.s);
    var bisher = svg('path', { 'class': 'l-mess' }, g.s);
    var prognose = svg('path', { 'class': 'l-nuno' }, g.s);
    var strich = svg('line', { 'class': 'jetzt', y1: g.r.o, y2: g.H - g.r.u }, g.s);
    regler.max = D.fc.length - 1;
    function zeichne() {
      var k = klemme(parseInt(regler.value, 10) || 0, 0, D.fc.length - 1);
      var jetzt = D.issue0 + k * D.istep;               /* Minuten nach t0 */
      var idx = Math.floor(jetzt / D.step);
      bisher.setAttribute('d', pfad(D.meas.slice(0, idx + 1), xi, g.y));
      var d = 'M' + g.x(jetzt).toFixed(1) + ' ' + g.y(D.meas[idx]).toFixed(1);
      D.fc[k].forEach(function (v, j) {
        var t = jetzt + D.leads[j];
        if (t <= (n - 1) * D.step) { d += 'L' + g.x(t).toFixed(1) + ' ' + g.y(klemme(v, 0, D.ym)).toFixed(1); }
      });
      prognose.setAttribute('d', d);
      strich.setAttribute('x1', g.x(jetzt)); strich.setAttribute('x2', g.x(jetzt));
      if (aus) { aus.textContent = uhr(D.t0 + jetzt) + ' Uhr'; }
    }
    regler.oninput = zeichne;
    zeichne();
  }

  var grafiken = alle('[data-grafik]');
  function zeichneAlle() {
    grafiken.forEach(function (f) {
      if (f.getAttribute('data-grafik') === 'verlauf') { verlauf(f); } else { vergleich(f); }
    });
  }
  if (grafiken.length) {
    zeichneAlle();
    var breite = window.innerWidth, warte;
    window.addEventListener('resize', function () {
      if (window.innerWidth === breite) { return; }
      breite = window.innerWidth;
      clearTimeout(warte); warte = setTimeout(zeichneAlle, 160);
    });
  }

  /* ---------- Rechner ---------- */
  var re = document.querySelector('[data-rechner]');
  if (re) {
    var mw = re.querySelector('#r-mw'), vlh = re.querySelector('#r-vlh');
    var setze = function (id, text) { var e = re.querySelector(id); if (e) { e.textContent = text; } };
    var rechne = function () {
      var satzEl = re.querySelector('input[name=satz]:checked');
      var satz = satzEl ? Number(satzEl.value) : 1;
      var mwh = Number(mw.value) * Number(vlh.value);
      var ers = mwh * satz, ohne = mwh * 4, mit = ohne - ers;
      setze('#o-mw', zahl.format(mw.value) + ' MW');
      setze('#o-vlh', zahl.format(vlh.value));
      setze('#o-ers', zahl.format(ers) + ' €');
      setze('#o-mwh', zahl.format(mwh) + ' MWh');
      setze('#o-ohne', zahl.format(ohne) + ' €');
      setze('#o-mit', zahl.format(mit) + ' €');
      setze('#o-nuno', zahl.format(ers * 0.3) + ' €');
      setze('#o-rest', zahl.format(ers * 0.7) + ' €');
    };
    re.addEventListener('input', rechne);
    re.addEventListener('change', rechne);
    rechne();
  }

  /* ---------- Szene: Film des Sensor Hubs folgt dem Scrollen ---------- */
  var sz = document.querySelector('.szene');
  if (sz) {
    var gross = window.matchMedia('(min-width: 1024px) and (hover: hover)');
    var lauf = sz.querySelector('.szene-lauf');
    var video = sz.querySelector('video');
    var schritte = alle('.szene-schritt', sz).map(function (e) {
      return { e: e, von: parseFloat(e.getAttribute('data-von')), bis: parseFloat(e.getAttribute('data-bis')) };
    });
    if (gross.matches && !ruhig && lauf && video) {
      html.classList.add('film');
      var START = 1.6;            /* davor ist der Film schwarz */
      var bereit = false, geladen = false, sichtbar = false, laeuft = false, zeit = START, dauer = 9;

      var fortschritt = function () {
        var r = lauf.getBoundingClientRect();
        var weg = r.height - window.innerHeight;
        return weg > 0 ? klemme(-r.top / weg, 0, 1) : 0;
      };
      var stelle = function (p) {
        sz.style.setProperty('--p', p.toFixed(3));
        schritte.forEach(function (s) { s.e.classList.toggle('an', p >= s.von && p < s.bis); });
      };
      var bild = function () {
        if (!sichtbar) { laeuft = false; return; }
        var p = fortschritt();
        stelle(p);
        var ziel = START + p * (dauer - START - 0.08);
        zeit += (ziel - zeit) * 0.12;
        if (bereit && !video.seeking && Math.abs(video.currentTime - zeit) > 0.012) {
          try { video.currentTime = zeit; } catch (err) { /* noch nicht suchbar */ }
        }
        window.requestAnimationFrame(bild);
      };
      var lade = function () {
        if (geladen) { return; }
        geladen = true;
        var quelle = video.getAttribute('data-src');
        var setzeQuelle = function (u) { video.src = u; video.load(); };
        video.addEventListener('loadedmetadata', function () { if (isFinite(video.duration) && video.duration > 0) { dauer = video.duration; } });
        video.addEventListener('loadeddata', function () {
          bereit = true;
          try { video.currentTime = zeit; } catch (err) { /* egal */ }
          sz.classList.add('film-bereit');
        });
        video.addEventListener('error', function () { bereit = false; sz.classList.remove('film-bereit'); });
        if (window.fetch && /^https?:$/.test(window.location.protocol)) {
          fetch(quelle).then(function (a) { if (!a.ok) { throw new Error('Film fehlt'); } return a.blob(); })
            .then(function (b) { setzeQuelle(URL.createObjectURL(b)); })
            .catch(function () { setzeQuelle(quelle); });
        } else {
          setzeQuelle(quelle);     /* lokal geöffnet (file://): ohne fetch */
        }
      };
      stelle(fortschritt());
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) { if (e[0].isIntersecting) { lade(); } }, { rootMargin: '150% 0px' }).observe(sz);
        new IntersectionObserver(function (e) {
          sichtbar = e[0].isIntersecting;
          if (sichtbar && !laeuft) { laeuft = true; window.requestAnimationFrame(bild); }
        }, { rootMargin: '10% 0px' }).observe(sz);
      } else {
        lade(); sichtbar = true; laeuft = true; window.requestAnimationFrame(bild);
      }
    }
  }
})();
