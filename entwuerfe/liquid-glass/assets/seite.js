/* Nuno Labs · Entwurf P4 · Inhalte der Seite: Erscheinen, Datenbilder, Karte, Rechner, Fensterband, Ablauf, Film. */
(() => {
'use strict';
const L = window.LICHT, root = document.documentElement;
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
if (!L) { root.classList.remove('js'); return; }
const { cl, sst, male, lamelle, RM, STILL } = L, INTER = 'Inter,system-ui,sans-serif', HAT_IO = 'IntersectionObserver' in window;
const tinte = a => `rgba(246,240,230,${a})`;
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
const mass = cv => { const r = cv.getBoundingClientRect(); return [Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height))]; };
const neu = []; L.beiGroesse(() => neu.forEach(f => f()));

/* ───── Erscheinen: einmal, direkt am Element (nie an einem Elternteil, das Glas enthält) ───── */
const rv = $$('[data-rv]');
if (RM || !HAT_IO) rv.forEach(el => el.classList.add('in'));
else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -4% 0px' }); rv.forEach(el => io.observe(el)); }
requestAnimationFrame(() => root.classList.add('bereit'));

/* bild(auf) wird einmal beim Erscheinen von 0 nach 1 gefahren */
function einmal(el, dauer, bild, schwelle = .3) {
  let stand = RM || !HAT_IO ? 1 : 0; neu.push(() => bild(stand)); bild(stand); if (stand) return;
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); let t0 = 0;
    (function lauf(t) { if (!t0) t0 = t; stand = cl((t - t0) / dauer); bild(stand); if (stand < 1) requestAnimationFrame(lauf); })(performance.now()); }, { threshold: schwelle });
  io.observe(el);
}

/* ───── Schaubilder: durchsichtig gemalt, das Band liegt als Licht in der Glastafel ───── */
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
function flaeche(cv, T) { const [cw, ch] = mass(cv), k = dpr(), eng = cw < 620; if (cv.width !== cw * k || cv.height !== ch * k) { cv.width = cw * k; cv.height = ch * k; } return { cw, ch, dpr: k, eng, L: eng ? 28 : 40, T, B: 28 }; }
function zeichne(cv, g, bars) { const off = cv._off || (cv._off = document.createElement('canvas')), ctx = cv.getContext('2d'); male(off, g.cw, g.ch, bars, { durchsichtig: true, alpha: 3.6, korn: .8 });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, cv.width, cv.height); ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0); return ctx; }
function balken(g, x0, x1, y, weich, kraft) { const yb = g.ch - g.B, hm = yb - g.T, f = lamelle(y, Math.max(2.6, .02 * hm) + .13 * hm * Math.pow(weich, 1.4), kraft * (1 - .42 * weich), (.45 + .3 * weich) * hm, 0); return { x0, x1, f: q => q > yb ? 0 : f(q) }; }
function achsen(ctx, g, X, Y, T0, LEN, YM) {
  const { cw, ch, L: li, B, eng } = g; ctx.font = `400 12px ${INTER}`; ctx.textBaseline = 'middle';
  for (let v = 0; v <= YM; v += 20) { ctx.fillStyle = tinte(v ? .1 : .3); ctx.fillRect(li, Math.round(Y(v)), cw - li, .75); ctx.fillStyle = tinte(.72); ctx.textAlign = 'right'; ctx.fillText(v, li - 9, Y(v)); }
  ctx.fillText('%', li - 9, Math.max(8, Y(YM) - (YM % 20 ? 4 : 18))); ctx.textAlign = 'center';
  for (let m = (60 - T0 % 60) % 60; m <= LEN; m += 60) { const gr = (T0 + m) % (eng ? 180 : 60) === 0; ctx.fillStyle = tinte(.3); ctx.fillRect(Math.round(X(m)), ch - B, .75, gr ? 6 : 3); if (gr && X(m) < cw - 16 && X(m) > li + 8) { ctx.fillStyle = tinte(.72); ctx.fillText(hhmm(T0 + m), X(m), ch - B + 17); } }
}
/* Probestücke der Legende: ein glühendes Lamellenstück in voller Stärke */
$$('canvas[data-probe]').forEach(cv => { const bild = () => { const [w, h] = mass(cv), k = dpr(), W = Math.round(w * k), H = Math.round(h * k), n = 6, bars = [];
  for (let i = 0; i < n; i++) bars.push({ x0: i * W / n, x1: (i + 1) * W / n, f: cv.dataset.probe === 'prognose' ? (y => Math.exp(-(((y - .5 * H) / (.2 * H)) ** 2))) : lamelle(.3 * H, .17 * H, 1, .5 * H, .55) });
  male(cv, W, H, bars, { durchsichtig: true, alpha: 4, korn: .4 }); }; neu.push(bild); bild(); });

/* Vergleich: Nuno als feines Lamellenband, Messung durchgezogen, herkömmliche Prognose gestrichelt */
$$('[data-gap]').forEach(el => { const D = window.NUNO_GAP, cv = $('canvas', el); if (!D || !cv) return;
  const N = D.meas.length, LEN = N * D.step;
  einmal(el, 1400, auf => { const g = flaeche(cv, 26), yb = g.ch - g.B, hm = yb - g.T, X = m => g.L + (g.cw - g.L) * m / LEN, Y = v => g.T + (yb - g.T) * (1 - v / D.ym), xm = i => X((i + .5) * D.step), bars = [];
    const i0 = D.nuno.findIndex(v => v != null), i1 = D.nuno.length - 1 - [...D.nuno].reverse().findIndex(v => v != null);
    const nv = i => { i = Math.max(i0, Math.min(i1, i)); let v = D.nuno[i]; for (let d = 1; v == null && d < 8; d++) v = D.nuno[i - d] ?? D.nuno[i + d]; return v ?? 0; };
    const kurve = m => { const u = m / D.step - .5, i = Math.floor(u), f = u - i, a = nv(i - 1), b = nv(i), c = nv(i + 1), d = nv(i + 2); return cl(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f), 0, D.ym); };
    const xa = Math.round(X((i0 + .5) * D.step)), xe = Math.round(X((i1 + .5) * D.step)), mx = x => (x - g.L) / (g.cw - g.L) * LEN;
    const nl = Math.max(40, Math.round((xe - xa) / (g.eng ? 3.6 : 4.4))), lw = (xe - xa) / nl, yl = i => Y(kurve(mx(xa + (i + .5) * lw))), s0 = Math.max(3.2, .022 * hm);
    for (let i = 0; i < nl; i++) { const da = cl((auf * (nl + 14) - i) / 14); if (da <= 0) break; const x0 = xa + i * lw, y = yl(i), dy = Math.abs(yl(i + 1) - yl(i - 1)) / 2, a = (1 - .12 * (.5 + .5 * Math.sin(i * 2.4 + 1))) * da, f = lamelle(y, Math.hypot(s0, .75 * dy), a, .17 * hm, .4 * a);
      bars.push({ x0, x1: x0 + lw, f: p => p > yb ? 0 : f(p) }); }
    const ctx = zeichne(cv, g, bars); achsen(ctx, g, X, Y, D.t0, LEN, D.ym); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const zug = A => { let an = false; ctx.beginPath(); A.forEach((v, i) => { if (v == null) return; if (!an) { ctx.moveTo(xm(i), Y(v)); an = true; } else ctx.lineTo(xm(i), Y(v)); }); };
    ctx.setLineDash([5, 5]); ctx.strokeStyle = tinte(.6); ctx.lineWidth = g.eng ? 1 : 1.3; zug(D.konv); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = tinte(.85); ctx.lineWidth = g.eng ? 1 : 1.2; zug(D.meas); ctx.stroke();
  }, .3); });

/* Laufendes Prognosebild (Technik): links von „Jetzt“ die Messung, rechts die Prognose als Lamellen, nach rechts weicher.
   „Jetzt“ ist das Zeitglas, es wandert mit der Schleife. Kein Leistungswert in MW, kein Band (offene Inhaltsfragen). */
$$('[data-lam]').forEach(el => { const D = window.NUNO_M1_LIVE, cv = $('canvas', el), glas = $('.zeitglas', el), uhr = $('.zeitglas-uhr', el); if (!D || !cv) return;
  const LS = D.leads, LM = LS[LS.length - 1], KM = D.fc.length - 1, N = (D.meas.length - 1) * D.step, Q = 5, NB = Math.ceil(N / Q), LEN = NB * Q; let k = Math.min(16, KM), da = false;
  const ms = t => { t = cl(t, 0, N); const i = Math.min(D.meas.length - 2, Math.floor(t / D.step)), f = t / D.step - i; return D.meas[i] * (1 - f) + D.meas[i + 1] * f; };
  const lauf = (i, T) => { const a = D.issue0 + i * D.istep, l = T - a, r = D.fc[i]; if (l < 0 || l > LM + 1e-9) return null; if (l < LS[0]) return ms(a) + (r[0] - ms(a)) * l / LS[0]; let j = 0; while (j < LS.length - 2 && LS[j + 1] < l) j++; const f = Math.min(1, (l - LS[j]) / (LS[j + 1] - LS[j])); return r[j] * (1 - f) + r[j + 1] * f; };
  const pr = (q, T) => { const i = Math.floor(q), f = q - i, a = lauf(i, T), b = lauf(Math.min(KM, i + 1), T); return a == null ? b : b == null ? a : a * (1 - f) + b * f; };
  const BM = Array.from({ length: NB }, (_, b) => ms(b * Q + Q / 2));
  const bild = () => { const g = flaeche(cv, 26), yb = g.ch - g.B, X = m => g.L + (g.cw - g.L) * m / LEN, Y = v => g.T + (yb - g.T) * (1 - v / D.ym), n = D.issue0 + k * D.istep, bars = [];
    for (let b = 0; b < NB; b++) { const a = b * Q, f = cl((n - a) / Q); let v = BM[b], we = 0, kr = .35; if (f < 1) { kr = cl((n + LM - a) / Q); if (kr <= 0) continue; const p = pr(k, cl(a + Q / 2, n + .01, n + LM)); if (p == null) continue; v = p * (1 - f) + v * f; we = cl((a + Q / 2 - n) / LM) * (1 - f); kr *= 1 - .65 * f; } bars.push(balken(g, X(a), X(a + Q), Y(cl(v, 0, D.ym)), we, kr)); }
    const ctx = zeichne(cv, g, bars); achsen(ctx, g, X, Y, D.t0, LEN, D.ym);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = tinte(.85); ctx.lineWidth = g.eng ? 1 : 1.2; ctx.beginPath(); ctx.moveTo(X(0), Y(D.meas[0]));
    for (let i = 1; i * D.step < n; i++) ctx.lineTo(X(i * D.step), Y(D.meas[i])); ctx.lineTo(X(n), Y(ms(n))); ctx.stroke();
    if (glas) { const gw = glas.offsetWidth || 72; glas.style.transform = `translateX(${(cl(X(n) - gw / 2, 0, g.cw - gw)).toFixed(1)}px)`; glas.style.top = (g.T - 8) + 'px'; glas.style.height = (yb - g.T + 16) + 'px'; }
    if (uhr) { const t = hhmm(D.t0 + n), zi = uhr.lastElementChild; if (zi && zi.textContent !== t) zi.textContent = t; const uw = (glas && glas.offsetWidth) || 72; uhr.style.width = uw + 'px'; uhr.style.top = (g.T + 6) + 'px'; uhr.style.transform = `translateX(${cl(X(n) - uw / 2, 0, g.cw - uw).toFixed(1)}px)`; } };
  neu.push(bild); bild(); if (RM) return; if (HAT_IO) new IntersectionObserver(es => da = es[es.length - 1].isIntersecting).observe(el); else da = true;
  let p = 0, ruhe = 0, z = 0; (function loop(t) { requestAnimationFrame(loop); if (!da) { p = t; return; } if (t - z < 32) return; z = t; const dt = Math.min(64, t - p); p = t; if (ruhe > 0) { ruhe -= dt; if (ruhe <= 0) k = 0; } else { k += dt / (2400 * D.istep / 15); if (k >= KM) { k = KM; ruhe = 2500; } } bild(); })(0); });

/* ───── Karte: Deutschland und Österreich aus Lamellen, je Lamelle leuchtet die Oberkante; Standorte als Lichtpunkte ───── */
$$('[data-karte]').forEach(el => { const K = window.NUNO_KARTE, cv = $('canvas', el); if (!K || !cv) return;
  const KX = Math.cos(51 * Math.PI / 180), alle = [...K.DEU, ...K.AUT], lonMin = Math.min(...alle.map(p => p[0])), lonMax = Math.max(...alle.map(p => p[0])), latMin = Math.min(...alle.map(p => p[1])), latMax = Math.max(...alle.map(p => p[1]));
  const BW = (lonMax - lonMin) * KX, BH = latMax - latMin, NL = 31, svgNS = 'http://www.w3.org/2000/svg'; let svg = null, breite = 0;
  const lage = () => { const [W, H] = mass(cv), rand = W * .06, k = Math.min((W - 2 * rand) / BW, (H - 2 * rand) / BH), ox = (W - BW * k) / 2, oy = (H - BH * k) / 2; return { W, H, k, ox, oy, px: lon => ox + (lon - lonMin) * KX * k, py: lat => oy + (latMax - lat) * k }; };
  const schnitte = (ring, xc, G) => { const ys = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], xa = G.px(a[0]), xb = G.px(b[0]); if ((xa <= xc) === (xb <= xc)) continue; ys.push(G.py(a[1]) + (xc - xa) / (xb - xa) * (G.py(b[1]) - G.py(a[1]))); } ys.sort((p, q) => p - q); const Li = []; for (let i = 0; i + 1 < ys.length; i += 2) Li.push([ys[i], ys[i + 1]]); return Li; };
  const punkte = G => { if (svg) svg.remove(); svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'karte-punkte');
    K.punkte.forEach(p => { for (const [r, kl] of [[7, 'hof'], [2, 'kern']]) { const c = document.createElementNS(svgNS, 'circle'); c.setAttribute('cx', G.px(p[0]).toFixed(1)); c.setAttribute('cy', G.py(p[1]).toFixed(1)); c.setAttribute('r', r); c.setAttribute('class', kl); svg.appendChild(c); } }); el.appendChild(svg); };
  einmal(el, 1200, auf => { const G = lage(), w = BW * G.k / NL, bars = [], T = auf * 1500;
    for (let i = 0; i < NL; i++) { const x0 = G.ox + i * w, xc = x0 + w / 2, d = schnitte(K.DEU, xc, G), a = schnitte(K.AUT, xc, G); if (!d.length && !a.length) continue;
      const an = sst(0, 1, cl((T - i * 32) / 500)); if (an <= 0) continue; const st = (.78 + .22 * Math.sin(i * 2.4 + 1)) * an;
      const feld = (Li, kraft) => y => { let m = 0; for (const [o, u0] of Li) { const u = o + (u0 - o) * an; if (y < o - 6 || y > u + 6) continue; const kante = sst(o - 5, o + 2, y) * (1 - sst(u - 2, u + 5, y)), t = (y - o) / Math.max(1, u - o), v = kraft * kante * (.34 + .66 * Math.exp(-t * 3.2) + .5 * Math.exp(-(((y - o) / (G.H * .018)) ** 2))); if (v > m) m = v; } return m; };
      const fd = feld(d, st), fa = feld(a, .6 * st); bars.push({ x0, x1: x0 + w, f: y => Math.max(fd(y), fa(y)) }); }
    male(cv, G.W, G.H, bars, { durchsichtig: true, alpha: 3.6 });
    if (!svg || breite !== G.W) { breite = G.W; punkte(G); }
    svg.classList.toggle('da', auf >= 1);
  }, .3); });

/* ───── Rechner: Ersparnis je Park ───── */
$$('[data-rechner]').forEach(el => {
  const zahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }), euro = v => zahl.format(Math.round(v)) + ' €';
  const mw = $('[name="mw"]', el), vlh = $('[name="vlh"]', el), wahl = $$('[name="satz"]', el), aus = n => $(`[data-aus="${n}"]`, el), schalter = $('.umschalter', el);
  const rechne = () => {
    const a = +mw.value, h = +vlh.value, satz = +(wahl.find(r => r.checked) || wahl[0]).value, erz = a * h, ohne = 4 * erz, spar = satz * erz;
    aus('mw').textContent = zahl.format(a) + ' MW'; aus('vlh').textContent = zahl.format(h) + ' h';
    aus('spar').textContent = euro(spar); aus('erz').textContent = zahl.format(erz) + ' MWh'; aus('ohne').textContent = euro(ohne); aus('mit').textContent = euro(ohne - spar);
    aus('nuno').textContent = euro(spar * .3); aus('rest').textContent = euro(spar * .7);
    for (const r of [mw, vlh]) r.parentElement.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)).toFixed(4));
    if (schalter) schalter.dataset.wahl = wahl.findIndex(r => r.checked);
  };
  [mw, vlh, ...wahl].forEach(r => { r.addEventListener('input', rechne); r.addEventListener('change', rechne); });
  rechne();
});

/* ───── Fensterband: Überfahren oder Fokus einer Karte formt die Kurve zum Motiv der Zielseite;
   auf Geräten ohne Zeiger bestimmt die Karte, die der Fenstermitte am nächsten ist ───── */
$$('[data-faecher]').forEach(el => { const sek = el.closest('[data-licht]'), karten = $$('[data-m]', el), B = () => window.BUEHNE; if (!sek || !karten.length) return;
  const grund = sek.dataset.motiv || 'a';
  if (matchMedia('(hover: hover)').matches) { karten.forEach(k => { k.addEventListener('pointerenter', () => B() && B().motiv(sek, k.dataset.m)); k.addEventListener('focus', () => B() && B().motiv(sek, k.dataset.m)); k.addEventListener('blur', () => B() && B().motiv(sek, grund)); });
    el.addEventListener('pointerleave', () => B() && B().motiv(sek, grund)); }
  /* ohne Zeiger bleibt die Kurve, wie sie ist: nichts hängt am Scrollstand */
});

/* ───── Ablauf: ein Glastropfen wandert scrollgebunden über die Schiene; links von ihm ist die Kurve scharf ───── */
$$('[data-schiene]').forEach(el => { const tr = $('.schiene-tropfen', el), sek = el.closest('[data-licht]'); if (!tr) return;
  const stand = () => { const r = el.getBoundingClientRect(), vh = window.innerHeight, hoch = r.height > r.width, p = RM ? 1 : cl((.70 * vh - r.top) / (.35 * vh));
    if (hoch) tr.style.transform = `translate(-50%, ${(p * (r.height - tr.offsetHeight)).toFixed(1)}px)`;
    else tr.style.transform = `translate(${(p * (r.width - tr.offsetWidth)).toFixed(1)}px, -50%)`; };
  L.beiRollen(stand); neu.push(stand); stand(); });

/* ───── Film des Sensor Hubs: Scrollen spult. Der Film wird als Blob geladen, damit currentTime auch an einem Server ohne Range-Antworten setzbar ist. ───── */
$$('[data-film]').forEach(el => { const video = $('video', el), texte = $$('.film-text', el), tafel = $('.film-tafel', el); if (!video) return;
  const START = 2.8; /* davor ist der Hub im Film kaum zu erkennen */
  if (RM) { el.classList.add('steht'); return; }
  let bereit = false, geladen = false, da = false, laeuft = false, zeit = START, dauer = 9, stufe = -1;
  const fortschritt = () => { const r = el.getBoundingClientRect(); return cl(-r.top / Math.max(1, r.height - window.innerHeight)); };
  const stelle = p => { const s = p < .34 ? 0 : p < .67 ? 1 : 2; if (s === stufe) return; stufe = s; texte.forEach((t, i) => { t.classList.toggle('an', i === s); t.setAttribute('aria-hidden', i !== s); }); if (tafel && texte[s]) tafel.style.height = (texte[s].offsetHeight + 2 * parseFloat(getComputedStyle(tafel).paddingTop)) + 'px'; };
  const schritt = () => { laeuft = false; if (!da) return; const p = fortschritt(); stelle(p); const ziel = START + p * (dauer - START - .08); zeit += (ziel - zeit) * .12;
    if (bereit && !video.seeking && Math.abs(video.currentTime - zeit) > .012) { try { video.currentTime = zeit; } catch (e) { /* noch nicht suchbar */ } }
    if (Math.abs(ziel - zeit) > .01) { laeuft = true; requestAnimationFrame(schritt); } };
  const los = () => { if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); } };
  const lade = () => { if (geladen) return; geladen = true; const q = video.dataset.src;
    video.addEventListener('loadedmetadata', () => { if (isFinite(video.duration) && video.duration > 0) dauer = video.duration; });
    video.addEventListener('loadeddata', () => { bereit = true; try { video.currentTime = zeit; } catch (e) { /* egal */ } el.classList.add('bereit'); los(); });
    if (window.fetch) fetch(q).then(a => a.blob()).then(b => { video.src = URL.createObjectURL(b); video.load(); }).catch(() => { video.src = q; video.load(); }); else { video.src = q; video.load(); } };
  el.classList.add('rollt'); stelle(0); neu.push(() => { stufe = -1; stelle(fortschritt()); });
  if (HAT_IO) new IntersectionObserver(es => { da = es[es.length - 1].isIntersecting; if (da) { lade(); los(); } }, { rootMargin: '600px 0px' }).observe(el); else { da = true; lade(); }
  L.beiRollen(los); });

/* ───── Sprungziel „Offene Stellen ansehen“: weich, wenn Bewegung erlaubt ist ───── */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const z = document.getElementById(a.getAttribute('href').slice(1)); if (!z) return; e.preventDefault(); z.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); if (!z.hasAttribute('tabindex')) z.setAttribute('tabindex', '-1'); z.focus({ preventScroll: true }); }));
})();
