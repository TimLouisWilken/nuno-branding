/* Nuno Labs · Parallelentwurf P2 Extern-B · Verhalten */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ruhig) html.classList.remove('bewegt'); else html.classList.add('bewegt');
  var NS = 'http://www.w3.org/2000/svg';
  var klemme = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var svg = function (name, attr, eltern) {
    var e = doc.createElementNS(NS, name);
    for (var k in attr) e.setAttribute(k, attr[k]);
    if (eltern) eltern.appendChild(e);
    return e;
  };
  var uhr = function (min) { var h = Math.floor(min / 60), m = Math.round(min % 60); return h + ':' + (m < 10 ? '0' : '') + m; };
  var zahl = function (v, n) { return v.toLocaleString('de-DE', { minimumFractionDigits: n || 0, maximumFractionDigits: n || 0 }); };

  /* ---------- Menü ---------- */
  (function () {
    var knopf = doc.querySelector('.menue-knopf'), menue = doc.getElementById('menue');
    var unterKnopf = doc.querySelector('.hat-unter > button');
    if (knopf && menue) {
      knopf.addEventListener('click', function () {
        var auf = knopf.getAttribute('aria-expanded') !== 'true';
        knopf.setAttribute('aria-expanded', auf);
        knopf.textContent = auf ? 'Schließen' : 'Menü';
        menue.classList.toggle('offen', auf);
      });
    }
    var zu = function () { if (unterKnopf) unterKnopf.setAttribute('aria-expanded', 'false'); };
    if (unterKnopf) {
      unterKnopf.addEventListener('click', function (e) {
        e.stopPropagation();
        unterKnopf.setAttribute('aria-expanded', unterKnopf.getAttribute('aria-expanded') !== 'true');
      });
      doc.addEventListener('click', function (e) { if (!e.target.closest('.hat-unter')) zu(); });
      unterKnopf.parentNode.addEventListener('focusout', function (e) { if (!unterKnopf.parentNode.contains(e.relatedTarget)) zu(); });
    }
    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (unterKnopf && unterKnopf.getAttribute('aria-expanded') === 'true') { zu(); unterKnopf.focus(); }
      if (knopf && knopf.getAttribute('aria-expanded') === 'true') { knopf.setAttribute('aria-expanded', 'false'); knopf.textContent = 'Menü'; menue.classList.remove('offen'); knopf.focus(); }
    });
  })();

  /* ---------- Einblenden ---------- */
  var beobachte = function (liste, fn, opt) {
    if (!('IntersectionObserver' in window)) { liste.forEach(function (e) { fn(e, true); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { fn(x.target, x.isIntersecting, io); }); }, opt || {});
    liste.forEach(function (e) { io.observe(e); });
  };
  beobachte([].slice.call(doc.querySelectorAll('[data-ein], .karte-bild')), function (e, da, io) {
    if (da) { e.classList.add('da'); if (io) io.unobserve(e); }
  }, { rootMargin: '0px 0px -12% 0px' });

  /* ---------- Scrollfortschritt als --p (Lichtkegel, Bildschein) ---------- */
  var laeufer = [].slice.call(doc.querySelectorAll('[data-lauf]'));
  var zeitlauf = doc.querySelector('.zeitlauf');
  var filmZiel = 0;
  var messen = function () {
    var vh = window.innerHeight;
    laeufer.forEach(function (e) {
      var r = e.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      e.style.setProperty('--p', klemme((vh - r.top) / (vh + r.height), 0, 1).toFixed(3));
    });
    if (zeitlauf && !ruhig) {
      var r = zeitlauf.getBoundingClientRect();
      var p = klemme(-r.top / Math.max(1, r.height - vh), 0, 1);
      filmZiel = p;
      var saetze = zeitlauf.querySelectorAll('.zeitlauf-saetze > div'), n = saetze.length;
      for (var i = 0; i < n; i++) {
        var a = i / n, b = (i + 1) / n, o;
        if (i === 0) o = klemme((b - p) / .06, 0, 1);
        else if (i === n - 1) o = klemme((p - a) / .06, 0, 1);
        else o = Math.min(klemme((p - a) / .06, 0, 1), klemme((b - p) / .06, 0, 1));
        saetze[i].style.setProperty('--o', o.toFixed(3));
      }
      zeitlauf.style.setProperty('--h', klemme(1 - p / .05, 0, 1).toFixed(2));
    }
  };
  var wartet = false;
  var beiScroll = function () { if (wartet) return; wartet = true; requestAnimationFrame(function () { wartet = false; messen(); }); };
  if (laeufer.length || zeitlauf) {
    window.addEventListener('scroll', beiScroll, { passive: true });
    window.addEventListener('resize', beiScroll);
    messen();
  }

  /* ---------- Film: erst beim Annähern laden, Scrollen lässt die Zeit laufen ---------- */
  (function () {
    if (!zeitlauf || ruhig) return;
    var film = zeitlauf.querySelector('video');
    if (!film) return;
    var geladen = false, sichtbar = false, ist = 0;
    beobachte([zeitlauf], function (e, da) {
      sichtbar = da;
      if (da && !geladen) { geladen = true; film.src = film.dataset.src; film.load(); }
      if (da) requestAnimationFrame(schritt);
    }, { rootMargin: '700px 0px' });
    function schritt() {
      if (!sichtbar) return;
      var d = film.duration;
      if (d && isFinite(d)) {
        var ziel = filmZiel * (d - .05);
        ist += (ziel - ist) * .18;
        if (Math.abs(film.currentTime - ist) > .03 && !film.seeking) { try { film.currentTime = ist; } catch (err) {} }
      }
      requestAnimationFrame(schritt);
    }
  })();

  /* ---------- Licht: Sonne hinter ziehenden Wolken, Strahlen folgen Maus und Scrollen ---------- */
  [].slice.call(doc.querySelectorAll('canvas.licht')).forEach(function (cv, nr) {
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var art = cv.dataset.licht || 'sonne', wirt = cv.parentNode;
    var MASS = .34, w = 0, h = 0, sichtbar = false, laeuft = false, letzte = 0;
    var mx = .5, my = .5, zx = .5, zy = .5;
    var saat = 7 + nr * 13 + art.length * 5;
    var zufall = function () { saat = (saat * 16807) % 2147483647; return (saat & 0xffff) / 0xffff; };
    var N = 20, strahlen = [], wolken = [], i;
    for (i = 0; i < N; i++) strahlen.push({ a: (i + (zufall() - .5) * .7) / N * Math.PI * 2, d: .028 + zufall() * .06, l: .55 + zufall() * .55, f: .12 + zufall() * .32, ph: zufall() * 6.283 });
    for (i = 0; i < 7; i++) wolken.push({ x: zufall() * 1.5, y: (zufall() - .42) * .3, r: .13 + zufall() * .2, v: .007 + zufall() * .012, o: .8 + zufall() * .2 });

    var groesse = function () {
      var r = cv.getBoundingClientRect();
      w = Math.max(2, Math.round(r.width * MASS)); h = Math.max(2, Math.round(r.height * MASS));
      cv.width = w; cv.height = h;
    };
    var sanft = function (p) { return p * p * (3 - 2 * p); };

    var male = function (sek) {
      mx += (zx - mx) * .06; my += (zy - my) * .06;
      var r = wirt.getBoundingClientRect(), vh = window.innerHeight;
      var sx, sy, kraft = 1, hochkant = w < h * .85;
      if (art === 'aufgang') {
        var p = sanft(klemme((vh - r.top) / (vh * .9 + r.height * .35), 0, 1));
        sx = .5 + (mx - .5) * .08; sy = 1.34 - .3 * p; kraft = .35 + .65 * p;
      } else if (art === 'kegel') {
        var q = klemme(-r.top / Math.max(1, r.height), 0, 1);
        sx = (hochkant ? .8 : .78) + (mx - .5) * .06; sy = (hochkant ? .1 : .08) + (my - .5) * .04 + q * .3; kraft = 1 - q * .5;
      } else {
        var s = klemme(-r.top / Math.max(1, r.height), 0, 1);
        sx = (hochkant ? .7 : .74) + (mx - .5) * .07; sy = (hochkant ? .24 : .34) + (my - .5) * .05 + s * .34; kraft = 1 - s * .55;
      }
      var X = sx * w, Y = sy * h, R = Math.sqrt(w * w + h * h);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = '#0c0a08'; ctx.fillRect(0, 0, w, h);

      // Schein
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(X, Y, 0, X, Y, R * .62);
      g.addColorStop(0, 'rgba(244,62,10,' + (.6 * kraft) + ')'); g.addColorStop(.22, 'rgba(244,62,10,' + (.24 * kraft) + ')'); g.addColorStop(.6, 'rgba(244,62,10,' + (.05 * kraft) + ')'); g.addColorStop(1, 'rgba(244,62,10,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // Strahlen
      var sg = ctx.createRadialGradient(X, Y, 0, X, Y, R);
      sg.addColorStop(0, 'rgba(244,62,10,1)'); sg.addColorStop(.35, 'rgba(244,62,10,.5)'); sg.addColorStop(1, 'rgba(244,62,10,0)');
      ctx.fillStyle = sg;
      var dreh = sek * .016 + (mx - .5) * .7;
      for (var i = 0; i < N; i++) {
        var b = strahlen[i], puls = .5 + .5 * Math.sin(sek * b.f + b.ph);
        var al = puls * puls * .3 * kraft; if (al < .01) continue;
        var a = b.a + dreh, L = R * b.l * (.75 + .25 * puls);
        ctx.globalAlpha = al;
        ctx.beginPath(); ctx.moveTo(X, Y);
        ctx.lineTo(X + Math.cos(a - b.d) * L, Y + Math.sin(a - b.d) * L);
        ctx.lineTo(X + Math.cos(a + b.d) * L, Y + Math.sin(a + b.d) * L);
        ctx.closePath(); ctx.fill();
      }
      // Kern
      ctx.globalAlpha = 1;
      var kr = Math.min(w, h) * (art === 'aufgang' ? .34 : .15);
      var kg = ctx.createRadialGradient(X, Y, 0, X, Y, kr);
      kg.addColorStop(0, 'rgba(244,62,10,' + kraft + ')'); kg.addColorStop(.42, 'rgba(244,62,10,' + (.85 * kraft) + ')'); kg.addColorStop(.62, 'rgba(244,62,10,' + (.3 * kraft) + ')'); kg.addColorStop(1, 'rgba(244,62,10,0)');
      ctx.fillStyle = kg; ctx.fillRect(X - kr, Y - kr, kr * 2, kr * 2);
      ctx.fillRect(X - kr, Y - kr, kr * 2, kr * 2);

      // Wolken ziehen davor
      ctx.globalCompositeOperation = 'source-over';
      var band = art === 'aufgang' ? Math.min(Y, h) - h * .16 : Y;
      for (var j = 0; j < wolken.length; j++) {
        var c = wolken[j];
        var cx = (((c.x + sek * c.v) % 1.6) - .3) * w, cy = band + c.y * h, cr = c.r * Math.max(w * .55, h * .5);
        ctx.save(); ctx.translate(cx, cy); ctx.scale(2.1, 1);
        var wg = ctx.createRadialGradient(0, 0, 0, 0, 0, cr);
        wg.addColorStop(0, 'rgba(12,10,8,' + c.o + ')'); wg.addColorStop(.5, 'rgba(12,10,8,' + (c.o * .72) + ')'); wg.addColorStop(1, 'rgba(12,10,8,0)');
        ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(0, 0, cr, 0, 6.2832); ctx.fill(); ctx.restore();
      }
    };

    var bild = function (t) {
      if (!sichtbar || doc.hidden) { laeuft = false; return; }
      requestAnimationFrame(bild);
      if (t - letzte < 30) return;
      letzte = t; male(t / 1000 + 40);
    };
    var los = function () { if (ruhig) { male(52); return; } if (!laeuft && sichtbar) { laeuft = true; requestAnimationFrame(bild); } };

    groesse();
    window.addEventListener('resize', function () { groesse(); if (ruhig) male(52); });
    if (!ruhig) {
      window.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        if (!sichtbar) return;
        var r = cv.getBoundingClientRect();
        zx = klemme((e.clientX - r.left) / r.width, 0, 1); zy = klemme((e.clientY - r.top) / r.height, 0, 1);
      }, { passive: true });
      doc.addEventListener('visibilitychange', los);
    }
    beobachte([wirt], function (e, da) { sichtbar = da; los(); }, { rootMargin: '60px' });
    if (ruhig) male(52);
  });

  /* ---------- Prognosegrafik: ein echter Tag ---------- */
  var pfad = function (werte, X, Y) {
    var d = '', offen = false;
    for (var i = 0; i < werte.length; i++) {
      if (werte[i] == null) { offen = false; continue; }
      d += (offen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(werte[i]).toFixed(1); offen = true;
    }
    return d;
  };
  var achsen = function (s, D, B, H, L, R, O, U, bis) {
    var Y = function (v) { return O + (H - O - U) * (1 - v / D.ym); };
    for (var v = 0; v <= D.ym; v += 20) {
      svg('line', { 'class': 'gitter', x1: L, x2: B - R, y1: Y(v), y2: Y(v) }, s);
      var t = svg('text', { x: L - 10, y: Y(v) + 4, 'text-anchor': 'end' }, s); t.textContent = v + (v === Math.floor(D.ym / 20) * 20 ? ' %' : '');
    }
    var von = Math.ceil(D.t0 / 60), X = function (m) { return L + (B - L - R) * (m - D.t0) / (bis - D.t0); };
    var weite = B < 520 ? 3 : (B < 860 ? 2 : 1);
    for (var hh = Math.ceil(von / weite) * weite; hh * 60 <= bis; hh += weite) {
      var tx = svg('text', { x: X(hh * 60), y: H - 8, 'text-anchor': 'middle' }, s); tx.textContent = hh + ' Uhr';
    }
    return { X: X, Y: Y };
  };

  [].slice.call(doc.querySelectorAll('.kurve[data-kurve="tag"]')).forEach(function (el) {
    var D = window.NUNO_GAP; if (!D) return;
    var B = Math.max(300, Math.round(el.clientWidth || 1000)), H = Math.round(B < 600 ? B * .8 : B * .46), L = 46, R = 8, O = 16, U = 36, n = D.meas.length, bis = D.t0 + (n - 1) * D.step;
    var s = svg('svg', { viewBox: '0 0 ' + B + ' ' + H, role: 'img', tabindex: '0', 'aria-label': 'Liniendiagramm eines echten Tages: gemessene Leistung, herkömmliche Prognose und Nuno-Prognose je Viertelstunde in Prozent der Anlagenleistung. Die Nuno-Linie folgt den Einbrüchen der Messung, die herkömmliche Prognose verläuft als glatter Bogen. Mit den Pfeiltasten lässt sich die Uhrzeit wählen.' });
    var k = achsen(s, D, B, H, L, R, O, U, bis);
    var X = function (i) { return k.X(D.t0 + i * D.step); }, Y = k.Y;
    var dm = pfad(D.meas, X, Y);
    svg('path', { 'class': 'gemessen-flaeche taucht', d: dm + 'L' + X(n - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z' }, s);
    svg('path', { 'class': 'konv taucht', d: pfad(D.konv, X, Y) }, s);
    var pm = svg('path', { 'class': 'gemessen zeichnet', d: dm }, s);
    var pn = svg('path', { 'class': 'nuno zeichnet', d: pfad(D.nuno, X, Y), style: '--v:.5s' }, s);
    var zeiger = svg('g', { visibility: 'hidden' }, s);
    var zl = svg('line', { 'class': 'zeiger', y1: O, y2: H - U }, zeiger);
    var pk = [svg('circle', { r: 5, fill: '#000' }, zeiger), svg('circle', { r: 4.5, fill: '#77726c' }, zeiger), svg('circle', { r: 9, 'class': 'schein' }, zeiger), svg('circle', { r: 5.5, 'class': 'punkt' }, zeiger)];
    el.appendChild(s);
    [pm, pn].forEach(function (p) { p.style.setProperty('--l', Math.ceil(p.getTotalLength()) + 'px'); });
    var wirt = el.closest('section') || doc;
    var aus = { m: wirt.querySelector('[data-wert="m"]'), k: wirt.querySelector('[data-wert="k"]'), n: wirt.querySelector('[data-wert="n"]'), t: wirt.querySelector('[data-wert="t"]') };
    var idx = -1;
    var zeige = function (i) {
      idx = klemme(i, 0, n - 1);
      var x = X(idx); zeiger.setAttribute('visibility', 'visible');
      zl.setAttribute('x1', x); zl.setAttribute('x2', x);
      var set = function (c, v) { if (v == null) { c.setAttribute('visibility', 'hidden'); } else { c.setAttribute('visibility', 'inherit'); c.setAttribute('cx', x); c.setAttribute('cy', Y(v)); } };
      set(pk[0], D.meas[idx]); set(pk[1], D.konv[idx]); set(pk[2], D.nuno[idx]); set(pk[3], D.nuno[idx]);
      var txt = function (v) { return v == null ? '–' : zahl(v) + ' %'; };
      if (aus.m) aus.m.textContent = txt(D.meas[idx]);
      if (aus.k) aus.k.textContent = txt(D.konv[idx]);
      if (aus.n) aus.n.textContent = txt(D.nuno[idx]);
      if (aus.t) aus.t.textContent = uhr(D.t0 + idx * D.step) + ' Uhr';
    };
    var ausZeiger = function (e) {
      var r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * B;
      zeige(Math.round((x - L) / (B - L - R) * (n - 1)));
    };
    s.addEventListener('pointermove', ausZeiger); s.addEventListener('pointerdown', ausZeiger);
    s.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { zeige(idx < 0 ? 0 : idx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { zeige(idx < 0 ? n - 1 : idx - 1); e.preventDefault(); }
    });
    beobachte([el], function (e, da, io) { if (da) { e.classList.add('da'); if (io) io.unobserve(e); } }, { rootMargin: '0px 0px -20% 0px' });
  });

  /* ---------- Technik: Prognose, die mit der Zeit läuft ---------- */
  [].slice.call(doc.querySelectorAll('.kurve[data-kurve="lauf"]')).forEach(function (el) {
    var D = window.NUNO_M1; if (!D) return;
    var B = Math.max(300, Math.round(el.clientWidth || 1000)), H = Math.round(B < 600 ? B * .8 : B * .46), L = 46, R = 8, O = 16, U = 36, n = D.meas.length, bis = D.t0 + (n - 1) * D.step;
    var s = svg('svg', { viewBox: '0 0 ' + B + ' ' + H, role: 'img', 'aria-label': 'Liniendiagramm: gemessene Leistung eines Solarparks über den Tag und die Prognose für die jeweils nächsten zwei Stunden. Der Zeitpunkt lässt sich mit dem Regler darunter wählen.' });
    var k = achsen(s, D, B, H, L, R, O, U, bis);
    var Xm = k.X, Y = k.Y, X = function (i) { return Xm(D.t0 + i * D.step); };
    var fenster = svg('rect', { 'class': 'fenster', y: O, height: H - O - U, rx: 14 }, s);
    svg('path', { 'class': 'blass', d: pfad(D.meas, X, Y) }, s);
    var pm = svg('path', { 'class': 'gemessen' }, s), pf = svg('path', { 'class': 'nuno' }, s);
    var hof = svg('circle', { r: 13, 'class': 'schein' }, s), pt = svg('circle', { r: 6, 'class': 'punkt' }, s);
    el.appendChild(s);
    var wirt = el.closest('section') || doc;
    var regler = wirt.querySelector('input[type="range"]'), aus = wirt.querySelector('output'), taste = wirt.querySelector('[data-zeit]');
    var setze = function (i) {
      i = klemme(i, 0, D.fc.length - 1);
      var a = D.issue0 + i * D.istep, mi = Math.round(a / D.step);
      pm.setAttribute('d', pfad(D.meas.slice(0, mi + 1), X, Y));
      var d = 'M' + X(mi).toFixed(1) + ' ' + Y(D.meas[mi]).toFixed(1);
      D.fc[i].forEach(function (v, j) { d += 'L' + Xm(D.t0 + a + D.leads[j]).toFixed(1) + ' ' + Y(v).toFixed(1); });
      pf.setAttribute('d', d);
      var x0 = X(mi), x1 = Xm(D.t0 + a + D.leads[D.leads.length - 1]);
      fenster.setAttribute('x', x0); fenster.setAttribute('width', Math.max(0, x1 - x0));
      [hof, pt].forEach(function (c) { c.setAttribute('cx', x0); c.setAttribute('cy', Y(D.meas[mi])); });
      if (aus) aus.textContent = uhr(D.t0 + a) + ' Uhr';
      if (regler) { regler.value = i; regler.style.setProperty('--f', (i / (D.fc.length - 1) * 100) + '%'); regler.setAttribute('aria-valuetext', uhr(D.t0 + a) + ' Uhr'); }
    };
    var takt = null, sichtbar = false;
    var halt = function () { if (takt) { clearInterval(takt); takt = null; } if (taste) taste.textContent = 'Zeit laufen lassen'; };
    var lauf = function () {
      if (takt) return;
      if (taste) taste.textContent = 'Zeit anhalten';
      takt = setInterval(function () { if (!sichtbar) return; var i = +regler.value + 1; setze(i >= D.fc.length ? 0 : i); }, 650);
    };
    if (regler) {
      regler.max = D.fc.length - 1;
      regler.addEventListener('input', function () { halt(); setze(+regler.value); });
    }
    if (taste) taste.addEventListener('click', function () { if (takt) halt(); else lauf(); });
    setze(ruhig ? 14 : 6);
    if (ruhig) halt(); else { lauf(); }
    beobachte([el], function (e, da) { sichtbar = da; }, {});
  });

  /* ---------- Rechner ---------- */
  (function () {
    var r = doc.querySelector('[data-rechner]'); if (!r) return;
    var mw = r.querySelector('#park-mw'), vls = r.querySelector('#park-vls');
    var q = function (n) { return r.querySelector('[data-aus="' + n + '"]'); };
    var fuell = function (e) { e.style.setProperty('--f', ((e.value - e.min) / (e.max - e.min) * 100) + '%'); };
    var rechne = function () {
      var satz = +(r.querySelector('input[name="satz"]:checked') || { value: 1 }).value;
      var mwh = mw.value * vls.value, spar = mwh * satz, ohne = mwh * 4, mit = ohne - spar;
      q('mw').textContent = zahl(+mw.value) + ' MW';
      q('vls').textContent = zahl(+vls.value) + ' h';
      q('spar').textContent = zahl(spar) + ' €';
      q('mwh').textContent = zahl(mwh) + ' MWh';
      q('ohne').textContent = zahl(ohne) + ' €';
      q('mit').textContent = zahl(mit) + ' €';
      q('nuno').textContent = zahl(spar * .3) + ' €';
      q('rest').textContent = zahl(spar * .7) + ' €';
      fuell(mw); fuell(vls);
    };
    r.addEventListener('input', rechne); r.addEventListener('change', rechne);
    rechne();
  })();
})();
