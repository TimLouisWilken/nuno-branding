/* Nuno Labs · Entwurf P3 „Licht“ · die eine Malfunktion der Seite.
   SKALA, male(), lamelle(), MOTIV und welle() stammen aus vorgabe/welle_hauptlinie.js (dort unverändert) und sind hier umgebaut:
   das Thema (schwarz/weiss) gilt je Canvas statt global, Achsen stehen in Inter, jede Schleife läuft nur im Sichtfeld.
   Leserichtung überall: links scharf = jetzt, rechts weich = zwei Stunden voraus.
   ?still=1 friert alles im Endzustand ein (für Bildschirmfotos), genauso wie prefers-reduced-motion. */
(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const QS = new URLSearchParams(location.search), STILL = QS.has('still'), RM = STILL || matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const INTER = 'Inter,system-ui,sans-serif';
const HAT_IO = 'IntersectionObserver' in window;

/* Farbskalen der Vorgabe: Nacht wie im Wrapped; Weiß läuft von Papierweiß über Pfirsich in die volle Glut */
const SKALA = {
  schwarz: [[0, 8, 8, 10], [.16, 58, 10, 4], [.34, 168, 30, 6], [.55, 255, 82, 24], [.76, 255, 150, 36], [.92, 255, 214, 150], [1, 255, 240, 220]],
  weiss: [[0, 255, 255, 255], [.14, 255, 240, 229], [.34, 255, 206, 170], [.55, 255, 152, 78], [.76, 255, 98, 30], [.92, 244, 62, 10], [1, 214, 42, 4]]
};
const LUTS = {}, AMP = {};
for (const n in SKALA) { const S = SKALA[n], L = LUTS[n] = new Float32Array(768), A = AMP[n] = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const v = i / 255; let k = 0; while (k < S.length - 2 && v > S[k + 1][0]) k++; const a = S[k], b = S[k + 1], f = cl((v - a[0]) / (b[0] - a[0]));
    for (let c = 0; c < 3; c++) L[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
    const lum = (L[i * 3] + L[i * 3 + 1] + L[i * 3 + 2]) / 765; A[i] = n === 'schwarz' ? 3.5 + 13 * Math.sqrt(lum) * (1.15 - lum * .6) : 1 + 11 * Math.min(1, v * 2.2); } }
/* Korn, normalverteilt wie im Original */
const NS = 1 << 18, RAUSCH = new Float32Array(NS); for (let i = 0; i < NS; i++) RAUSCH[i] = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
const tinte = (th, a) => th === 'schwarz' ? `rgba(246,240,230,${a})` : `rgba(10,10,12,${a})`;

/* Malt Lamellen: je Streifen eine Lichtkurve f(y), zur rechten Kante hin abgedunkelt */
function male(cv, W, H, bars, th = 'weiss', korn = 1) {
  if (W < 2 || H < 2) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv._img = null; }
  const ctx = cv.getContext('2d'), img = cv._img || (cv._img = ctx.createImageData(W, H)), d = img.data, lut = LUTS[th], amp = AMP[th];
  const nb = bars.length, col = new Float32Array((nb + 1) * H), idx = new Int32Array(W).fill(nb), sh = new Float32Array(W);
  bars.forEach((b, i) => { for (let y = 0; y < H; y++) col[i * H + y] = b.f(y + .5);
    const x0 = Math.round(b.x0), x1 = Math.round(b.x1); for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { idx[x] = i; sh[x] = (1 - .45 * Math.pow((x + .5 - x0) / (x1 - x0), 1.4)) * 1.25 * 255; } });
  for (let x = 0; x < W; x++) idx[x] *= H;
  let o = 0, r = 0;
  for (let y = 0; y < H; y++) { r = (y * 7919 + (y * y * 31)) % NS; for (let x = 0; x < W; x++) {
    let q = col[idx[x] + y] * sh[x] | 0; if (q > 255) q = 255; else if (q < 0) q = 0; const n = RAUSCH[(r + x) & (NS - 1)] * amp[q] * korn, p = q * 3;
    d[o] = lut[p] + n; d[o + 1] = lut[p + 1] + n; d[o + 2] = lut[p + 2] + n; d[o + 3] = 255; o += 4; } }
  ctx.putImageData(img, 0, 0);
}
/* Eine Lamelle der Welle: heller Kern bei yc, Breite s, darunter fällt das Licht aus */
const lamelle = (yc, s, a, L, b) => { const s2 = s * s; return y => { const e = y - yc, k = a * Math.exp(-e * e / s2); return e > 0 ? Math.max(k, b * Math.exp(-e / L)) : k; }; };

/* Motive: y(t) als Anteil der Höhe, weich(t) 0…1. a–j aus der Vorgabe, k und l neu (KONZEPT Abschnitt 4). */
const MOTIV = {
  a: { name: 'Welle', w: 45, m: 30, y: t => .474 - .244 * Math.exp(-(((t - .56) / .27) ** 2)) - .019 * Math.sin(t * 9) * sst(.5, 1, t), weich: t => sst(.34, 1, t) ** 1.5 },
  b: { name: 'Einbruch', w: 45, m: 30, y: t => .262 + .02 * Math.sin(t * 7) + .25 * sst(.36, .44, t) * (1 - sst(.56, .66, t)) + .1 * sst(.78, 1, t), weich: t => sst(.4, 1, t) ** 1.5 * .9 },
  e: { name: 'Tagesbogen', w: 45, m: 30, y: t => .52 - .33 * Math.exp(-(((t - .5) / .24) ** 2)), weich: t => sst(.34, 1, t) ** 1.5 },
  f: { name: 'Deckel', w: 45, m: 30, y: t => Math.max(.25, .56 - .42 * Math.exp(-(((t - .56) / .3) ** 2))), weich: t => sst(.4, 1, t) ** 1.5 },
  g: { name: 'Stufen', w: 64, m: 36, y: t => .2 + .26 * Math.round((.5 + .5 * Math.cos(t * 5.4 + .4)) * 3) / 3, weich: t => sst(.38, 1, t) ** 1.5 },
  h: { name: 'Anstieg', w: 45, m: 30, y: t => .55 - .37 * sst(.04, .96, t) - .012 * Math.sin(t * 11), weich: t => sst(.4, 1, t) ** 1.5 },
  i: { name: 'Feinband', w: 15, m: 11, y: t => .46 - .26 * Math.exp(-(((t - .6) / .25) ** 2)) - .05 * Math.exp(-(((t - .22) / .1) ** 2)), weich: t => sst(.42, 1, t) ** 1.4 },
  k: { name: 'Gegenbogen', w: 45, m: 30, y: t => .24 + .30 * Math.exp(-(((t - .55) / .24) ** 2)) + .012 * Math.sin(t * 10), weich: t => sst(.4, 1, t) ** 1.5 },
  l: { name: 'Horizont', w: 45, m: 30, y: t => .40 - .06 * Math.sin(Math.PI * t), weich: t => sst(.5, 1, t) ** 1.5 * .7 }
};
function welle(W, H, M, opt = {}) {
  const n = opt.n || Math.max(6, Math.round(W / (opt.w || M.w))), w = W / n, z = opt.z || 0, auf = opt.auf ?? 1, bars = [], K = (opt.k || 1) * H;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, we = M.weich(t), v = sst(0, 1, cl(auf * 1.7 - t * .7));
    const yc = H * (M.y(t) + (1 - v) * .16 + (.006 + .02 * we) * Math.sin(z * .5 - t * 5.2) + .007 * Math.sin(z * .23 + t * 2.1)), s = Math.hypot((.0118 + .111 * we) * K * (1 + .14 * we * Math.sin(z * .7 + i * .9)), .0052 * K);
    bars.push({ x0: i * w, x1: (i + 1) * w, f: lamelle(yc, s, (1 - .5 * sst(.1, 1, we)) * v, (.089 + .148 * t) * K, .3 * (1 - .4 * sst(.1, 1, we)) * v) });
  }
  return bars;
}

/* ───── Hilfen: Maße, Sichtfeld, einmaliger Aufbau ───── */
const neu = []; /* alles, was bei Größenänderung neu gemalt wird */
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
const mass = cv => { const r = cv.getBoundingClientRect(); return [Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height))]; };
function imFenster(el, fn, opt) { if (!HAT_IO) { fn(true); return; } new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), opt).observe(el); }
/* bild(auf) wird einmal beim Erscheinen von 0 nach 1 gefahren; davor steht 0, danach 1 */
function einmal(el, dauer, bild, schwelle = .3) {
  let stand = RM || !HAT_IO ? 1 : 0;
  neu.push(() => bild(stand)); bild(stand);
  if (stand) return;
  const io = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; io.disconnect(); let t0 = 0;
    (function lauf(t) { if (!t0) t0 = t; stand = cl((t - t0) / dauer); bild(stand); if (stand < 1) requestAnimationFrame(lauf); })(performance.now()); }, { threshold: schwelle });
  io.observe(el);
}

/* ───── Kopf: die Prognosewelle. Baut sich auf, atmet, wird beim Scrollen von links her scharf ───── */
const kopf = $('.kopf');
if (kopf && $('canvas', kopf)) {
  const cv = $('canvas', kopf), text = $('.kopf-text', kopf), th = kopf.dataset.thema || 'weiss', M = MOTIV[kopf.dataset.motiv] || MOTIV.a, start = kopf.classList.contains('kopf-start');
  let W = 0, H = 0, f = 1, hoehe = 1, zone = .5, mob = false, da = true, t0 = performance.now(), letzte = 0;
  const sp = [1, 0]; for (let i = 0; i <= 60; i++) { const v = M.y(i / 60); sp[0] = Math.min(sp[0], v); sp[1] = Math.max(sp[1], v); } /* Spanne des Motivs */
  const messen = () => { const r = kopf.getBoundingClientRect(); f = Math.min(1, Math.sqrt(1.5e6 / (r.width * r.height))); W = Math.round(r.width * f); H = Math.round(r.height * f); hoehe = r.height; mob = r.width < 860; zone = text ? text.offsetTop / r.height : .5; };
  const bild = jetzt => {
    /* Lage. sig(t) ist der weiche Schein über dem Kern einer Lamelle (Anteil der Höhe); er zählt mit, damit nichts hinter der Navigation liegt.
       Startseite: um 8 % nach oben (Handy: oberes Drittel); reicht der Text höher als geplant, rückt die Welle mit; berührt der Schein die Navigation, sinkt sie um höchstens 5 %.
       Unterseiten: das Motiv füllt das Band zwischen Navigation (Oberkante nie über 116 px) und Überschrift (Kern mindestens 48 px darüber). */
    const sig = t => .9 * (.0118 + .111 * M.weich(t)), oben = 116 / hoehe;
    let y;
    if (start) { const s = Math.min(1, zone / .46), y0 = mob ? t => (.05 + .6 * M.y(t)) * s : t => (M.y(t) - .08) * s; let m = 1; for (let i = 0; i <= 40; i++) m = Math.min(m, y0(i / 40) - sig(i / 40)); const d = cl(110 / hoehe - m, 0, .05); y = t => y0(t) + d; }
    else { const unten = Math.max(oben + .05, zone - 48 / hoehe); let k = 1.5, c = 0;
      for (let n = 0; n < 24; n++, k -= .05) { c = unten - k * sp[1]; let m = 1; for (let i = 0; i <= 40; i++) m = Math.min(m, c + k * M.y(i / 40) - sig(i / 40)); if (m >= oben || k <= .35) break; }
      let m = 1; for (let i = 0; i <= 40; i++) m = Math.min(m, c + k * M.y(i / 40) - sig(i / 40)); if (m > oben) c -= (m - oben) * .5; /* flache Motive (Horizont) mittig ins Band */
      const cc = c, kk = k; y = t => cc + kk * M.y(t); }
    const p = RM ? 0 : cl(scrollY / hoehe);
    const Mk = { y, weich: t => M.weich(cl(t - .4 * p)) };
    male(cv, W, H, welle(W, H, Mk, { w: (mob ? M.m : M.w) * f, z: RM ? 0 : (jetzt - t0) / 1000, auf: RM ? 1 : cl((jetzt - t0) / 1500) }), th);
  };
  const alles = () => { messen(); bild(performance.now()); };
  neu.push(alles); alles();
  imFenster(kopf, v => da = v);
  if (!RM) (function lauf(t) { requestAnimationFrame(lauf); if (da && t - letzte > 32) { letzte = t; bild(t); } })(0);
}

/* ───── Kleine Bilder: Motiv der Zielseite, die Sonne der Team-Kacheln, die drei Schärfen der Technik-Seite ───── */
/* Die fünf Zeichen der Zielgruppen: dieselben Motive wie in den Köpfen, für 200 × 96 px vereinfacht und auf 18 %–78 % der Höhe gelegt */
const ZEICHEN = {
  b: { n: 10, y: t => .22 + .56 * sst(.32, .4, t) * (1 - sst(.6, .68, t)) },                 /* Einbruch: oben, fällt, kommt zurück */
  e: { n: 11, y: t => .78 - .6 * Math.sin(Math.PI * t) },                                   /* Tagesbogen von Rand zu Rand */
  g: { n: 12, y: t => .78 - .6 * Math.min(3, Math.floor(t * 4)) / 3 },                      /* vier Stufen */
  f: { n: 10, y: t => .78 - .5 * cl(t / .28) },                                             /* steiler Anstieg, dann Deckel */
  k: { n: 11, y: t => .2 + .58 * Math.exp(-(((t - .5) / .22) ** 2)) }                       /* Gegenbogen: mittags unten */
};
const SCHAERFE = { wetter: [4, .86], satellit: [9, .42], kamera: [28, .03] };
function kleinBars(art, W, H, auf) {
  if (art === 'sonne') { const n = 13, w = W / n, R = H * .31, cx = W / 2, cy = H / 2, b = []; for (let i = 0; i < n; i++) { const xc = (i + .5) * w, h = Math.sqrt(Math.max(0, R * R - (xc - cx) ** 2)), off = H * .012 * Math.sin(i * 1.9), dx = Math.max(0, Math.abs(xc - cx) - R) / R;
    b.push({ x0: i * w, x1: (i + 1) * w, f: y => { const e = Math.abs(y - cy - off) - h, u = Math.max(0, e) / R, inn = h > 0 ? sst(.03, -.09, e / H) * sst(.1, .5, h / R) : 0; return Math.max(inn * (.98 - .34 * cl((y - cy + R) / (2 * R))), .34 * Math.exp(-(u * u + dx * dx) / .16)) * cl(auf) * (1 - sst(.36, .5, Math.hypot(xc - cx, y - cy) / H)); } }); } return b; }
  if (SCHAERFE[art]) { const [n, we] = SCHAERFE[art]; return welle(W, H, { y: t => MOTIV.b.y(t) * 1.1 + .04, weich: () => we }, { n, k: 1.35, auf }); }
  const Z = ZEICHEN[art] || ZEICHEN.b; return welle(W, H, { y: Z.y, weich: t => sst(.5, 1, t) ** 1.5 * .55 }, { n: Z.n, k: 1.9, auf });
}
$$('canvas[data-klein]').forEach(cv => {
  const art = cv.dataset.klein, th = cv.dataset.thema || 'weiss'; let lauf = 0;
  /* data-boden: Grundhelligkeit; .14 ist in der weißen Skala genau die Pfirsich-Fläche der Team-Kacheln */
  const boden = +cv.dataset.boden || 0, heben = bars => boden ? bars.map(b => ({ x0: b.x0, x1: b.x1, f: y => Math.max(boden, b.f(y)) })) : bars;
  const staerke = +cv.dataset.staerke || 1;
  const bild = (auf = 1) => { const [w, h] = mass(cv), k = dpr(), W = Math.round(w * k), H = Math.round(h * k); male(cv, W, H, heben(kleinBars(art, W, H, auf * staerke)), th, boden || staerke < 1 ? .5 : 1); };
  neu.push(() => bild()); bild();
  /* Bei Hover oder Tastaturfokus baut sich das Bild der Zeile einmal neu auf (nur Geräte mit Zeiger) */
  const zeile = cv.closest('a.zeile');
  if (zeile && !RM && matchMedia('(hover: hover)').matches) { const los = () => { const id = ++lauf; let t0 = 0; (function schritt(t) { if (id !== lauf) return; if (!t0) t0 = t; const a = cl((t - t0) / 900); bild(a); if (a < 1) requestAnimationFrame(schritt); })(performance.now()); };
    zeile.addEventListener('mouseenter', los); zeile.addEventListener('focus', los); }
});
/* Probestücke in den Legenden: Nuno-Band (Kante mit Lichtschweif), Prognose (scharfes Stück), Band (breites weiches Stück) */
$$('canvas[data-probe]').forEach(cv => { const art = cv.dataset.probe;
  const bild = () => { const [w, h] = mass(cv), k = dpr(), W = Math.round(w * k), H = Math.round(h * k), n = 6, bars = [];
    for (let i = 0; i < n; i++) { const f = art === 'band' ? (y => .72 * Math.exp(-(((y - .5 * H) / (.42 * H)) ** 2))) : art === 'prognose' ? (y => Math.exp(-(((y - .5 * H) / (.16 * H)) ** 2))) : lamelle(.28 * H, .16 * H, 1, .5 * H, .55);
      bars.push({ x0: i * W / n, x1: (i + 1) * W / n, f }); }
    male(cv, W, H, bars, 'weiss', .4); };
  neu.push(bild); bild(); });

/* ───── Schaubilder ───── */
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
function flaeche(cv, T) { const [cw, ch] = mass(cv), k = dpr(), eng = cw < 620; if (cv.width !== cw * k || cv.height !== ch * k) { cv.width = cw * k; cv.height = ch * k; } return { cw, ch, dpr: k, eng, L: eng ? 28 : 40, T, B: 28 }; }
function zeichne(cv, g, bars) { const off = cv._off || (cv._off = document.createElement('canvas')), ctx = cv.getContext('2d'); male(off, g.cw, g.ch, bars, 'weiss', .8); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, cv.width, cv.height); ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0); return ctx; }
function balken(g, x0, x1, y, weich, kraft, schweif = 1) { const yb = g.ch - g.B, hm = yb - g.T, f = lamelle(y, Math.max(2.6, .02 * hm) + .13 * hm * Math.pow(weich, 1.4), kraft * (1 - .42 * weich), (.45 + .3 * weich) * hm, .36 * kraft * (1 - .35 * weich) * schweif); return { x0, x1, f: q => q > yb ? 0 : f(q) }; }
function achsen(ctx, g, X, Y, T0, LEN, YM) {
  const { cw, ch, L, T, B, eng } = g; ctx.font = `400 12px ${INTER}`; ctx.textBaseline = 'middle';
  for (let v = 0; v <= YM; v += 20) { ctx.fillStyle = tinte('weiss', v ? .09 : .28); ctx.fillRect(L, Math.round(Y(v)), cw - L, .75); ctx.fillStyle = tinte('weiss', .62); ctx.textAlign = 'right'; ctx.fillText(v, L - 9, Y(v)); }
  ctx.fillText('%', L - 9, Math.max(8, Y(YM) - (YM % 20 ? 4 : 18))); ctx.textAlign = 'center';
  for (let m = (60 - T0 % 60) % 60; m <= LEN; m += 60) { const gr = (T0 + m) % (eng ? 180 : 60) === 0; ctx.fillStyle = tinte('weiss', .3); ctx.fillRect(Math.round(X(m)), ch - B, .75, gr ? 6 : 3); if (gr && X(m) < cw - 16 && X(m) > L + 8) { ctx.fillStyle = tinte('weiss', .62); ctx.fillText(hhmm(T0 + m), X(m), ch - B + 17); } }
}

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
    ctx.setLineDash([5, 5]); ctx.strokeStyle = tinte('weiss', .6); ctx.lineWidth = g.eng ? 1 : 1.3; zug(D.konv); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = tinte('weiss', .88); ctx.lineWidth = g.eng ? 1 : 1.2; zug(D.meas); ctx.stroke();
  }, .3); });

/* Laufendes Prognosebild (Technik): gemessene Viertelstunden scharf, die Prognose davor wird nach rechts weicher */
$$('[data-lam]').forEach(el => { const D = window.NUNO_M1_LIVE, cv = $('canvas', el), wrap = el.closest('[data-wrap]') || el; if (!D || !cv) return;
  const LS = D.leads, LM = LS[LS.length - 1], KM = D.fc.length - 1, N = (D.meas.length - 1) * D.step, Q = 5, NB = Math.ceil(N / Q), LEN = NB * Q; let k = Math.min(16, KM), da = false;
  const set = (n, t) => { const o = $(`[data-out="${n}"]`, wrap); if (o && o.textContent !== t) o.textContent = t; }, de = v => v.toFixed(1).replace('.', ',');
  const ms = t => { t = cl(t, 0, N); const i = Math.min(D.meas.length - 2, Math.floor(t / D.step)), f = t / D.step - i; return D.meas[i] * (1 - f) + D.meas[i + 1] * f; };
  const lauf = (i, T) => { const a = D.issue0 + i * D.istep, l = T - a, r = D.fc[i]; if (l < 0 || l > LM + 1e-9) return null; if (l < LS[0]) return ms(a) + (r[0] - ms(a)) * l / LS[0]; let j = 0; while (j < LS.length - 2 && LS[j + 1] < l) j++; const f = Math.min(1, (l - LS[j]) / (LS[j + 1] - LS[j])); return r[j] * (1 - f) + r[j + 1] * f; };
  const pr = (q, T) => { const i = Math.floor(q), f = q - i, a = lauf(i, T), b = lauf(Math.min(KM, i + 1), T); return a == null ? b : b == null ? a : a * (1 - f) + b * f; };
  const BM = Array.from({ length: NB }, (_, b) => ms(b * Q + Q / 2));
  const bild = () => { const g = flaeche(cv, 44), yb = g.ch - g.B, X = m => g.L + (g.cw - g.L) * m / LEN, Y = v => g.T + (yb - g.T) * (1 - v / D.ym), n = D.issue0 + k * D.istep, bars = [];
    for (let b = 0; b < NB; b++) { const a = b * Q, f = cl((n - a) / Q); let v = BM[b], we = 0, kr = .35; if (f < 1) { kr = cl((n + LM - a) / Q); if (kr <= 0) continue; const p = pr(k, cl(a + Q / 2, n + .01, n + LM)); if (p == null) continue; v = p * (1 - f) + v * f; we = cl((a + Q / 2 - n) / LM) * (1 - f); kr *= 1 - .65 * f; } bars.push(balken(g, X(a), X(a + Q), Y(cl(v, 0, D.ym)), we, kr, 0)); }
    const ctx = zeichne(cv, g, bars); achsen(ctx, g, X, Y, D.t0, LEN, D.ym);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = tinte('weiss', .88); ctx.lineWidth = g.eng ? 1 : 1.2; ctx.beginPath(); ctx.moveTo(X(0), Y(D.meas[0]));
    for (let i = 1; i * D.step < n; i++) ctx.lineTo(X(i * D.step), Y(D.meas[i])); ctx.lineTo(X(n), Y(ms(n))); ctx.stroke();
    ctx.fillStyle = tinte('weiss', .75); ctx.fillRect(Math.round(X(n)), g.T - 14, .75, yb - g.T + 14);
    ctx.font = `600 12px ${INTER}`; const lab = 'Jetzt ' + hhmm(D.t0 + n), lw = ctx.measureText(lab).width; ctx.textAlign = 'left'; ctx.fillStyle = tinte('weiss', 1); ctx.fillText(lab, cl(X(n) - lw / 2, g.L, g.cw - lw), g.T - 26);
    set('zeit', hhmm(D.t0 + n)); set('jetzt', de(ms(n))); };
  neu.push(bild); bild(); if (RM) return; imFenster(el, v => da = v);
  let p = 0, ruhe = 0, z = 0; (function loop(t) { requestAnimationFrame(loop); if (!da) { p = t; return; } if (t - z < 32) return; z = t; const dt = Math.min(64, t - p); p = t; if (ruhe > 0) { ruhe -= dt; if (ruhe <= 0) k = 0; } else { k += dt / (2400 * D.istep / 15); if (k >= KM) { k = KM; ruhe = 2500; } } bild(); })(0); });

/* ───── Unsicherheit schrumpft: breite, unscharfe Lamellen laufen zu einer scharfen Linie zusammen.
   data-sparen: hängt am Scrollen und atmet leicht. data-schiene: steht still (Zeitschiene über dem Ablauf). ───── */
function schrumpfBars(W, H, breite, p, z, yAnteil) { const eng = breite < 860, n = Math.max(10, Math.round(breite / (eng ? 30 : 62))), w = W / n, yc = H * yAnteil, bars = [];
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, lok = sst(0, 1, cl(p * 1.7 - t * .7)), br = 1 - sst(.03, .68, t) * lok, sch = 1 - br,
    s = H * (.016 + .5 * Math.pow(br, 1.6)) * (1 + .1 * br * Math.sin(z * .6 + i * .9)),
    a = (1 - .52 * br) * (1 - .3 * br * (.5 + .5 * Math.sin(i * 2.4 + 1 + z * .3))) * (1 + .14 * sch * Math.sin(z * 1.5 - t * 16)),
    yo = yc + H * (.035 * br * Math.sin(i * 1.7 + z * .4) + .005 * Math.sin(z * .6 - t * 6));
    bars.push({ x0: i * w, x1: (i + 1) * w, f: y => a * Math.exp(-((y - yo) ** 2) / (s * s)) }); }
  return bars; }
$$('canvas[data-sparen]').forEach(sp => { let da = false, z0 = performance.now(), zl = 0;
  const bild = jetzt => { const r = sp.getBoundingClientRect(); if (r.width < 2) return; const k = Math.min(1, Math.sqrt(1.1e6 / (r.width * r.height))), W = Math.round(r.width * k), H = Math.round(r.height * k), vh = innerHeight,
    p = RM ? 1 : sst(0, 1, cl((vh - r.top) / Math.max(1, vh * .5 + r.height * .5)));
    male(sp, W, H, schrumpfBars(W, H, r.width, p, RM ? 0 : (jetzt - z0) / 1000, r.width < 860 ? .42 : .48), 'weiss'); };
  neu.push(() => bild(performance.now())); bild(performance.now());
  if (!RM) { imFenster(sp, v => da = v); (function loop(t) { requestAnimationFrame(loop); if (da && t - zl > 40) { zl = t; bild(t); } })(0); } });
$$('canvas[data-schiene]').forEach(cv => { const bild = () => { const r = cv.getBoundingClientRect(); if (r.width < 2) return; const k = dpr() > 1 ? 1.5 : 1, W = Math.round(r.width * k), H = Math.round(r.height * k); male(cv, W, H, schrumpfBars(W, H, r.width, 1, 0, .5), 'weiss'); };
  neu.push(bild); bild(); });

/* ───── Karte: Deutschland und Österreich aus Lamellen. Je Lamelle die senkrechten Abschnitte, in denen die Spaltenmitte im Land liegt;
   Oberkante hell, das Licht fällt nach unten aus. Standorte der Parks als Punkte darüber. ───── */
$$('[data-karte]').forEach(el => { const K = window.NUNO_KARTE, cv = $('canvas', el); if (!K || !cv) return;
  const KX = Math.cos(51 * Math.PI / 180), alle = [...K.DEU, ...K.AUT], lonMin = Math.min(...alle.map(p => p[0])), lonMax = Math.max(...alle.map(p => p[0])), latMin = Math.min(...alle.map(p => p[1])), latMax = Math.max(...alle.map(p => p[1]));
  const BW = (lonMax - lonMin) * KX, BH = latMax - latMin, NL = 31, svgNS = 'http://www.w3.org/2000/svg'; let svg = null;
  const lage = () => { const [W, H] = mass(cv), rand = W * .09, k = Math.min((W - 2 * rand) / BW, (H - 2 * rand) / BH), ox = (W - BW * k) / 2, oy = (H - BH * k) / 2; return { W, H, k, ox, oy, px: lon => ox + (lon - lonMin) * KX * k, py: lat => oy + (latMax - lat) * k }; };
  const schnitte = (ring, xc, G) => { const ys = []; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], xa = G.px(a[0]), xb = G.px(b[0]); if ((xa <= xc) === (xb <= xc)) continue; ys.push(G.py(a[1]) + (xc - xa) / (xb - xa) * (G.py(b[1]) - G.py(a[1]))); } ys.sort((p, q) => p - q); const L = []; for (let i = 0; i + 1 < ys.length; i += 2) L.push([ys[i], ys[i + 1]]); return L; };
  const punkte = G => { if (svg) svg.remove(); svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'karte-punkte');
    K.punkte.forEach(p => { const c = document.createElementNS(svgNS, 'circle'); c.setAttribute('cx', G.px(p[0]).toFixed(1)); c.setAttribute('cy', G.py(p[1]).toFixed(1)); c.setAttribute('r', '2'); svg.appendChild(c); }); el.appendChild(svg); };
  let breite = 0;
  einmal(el, 1500, auf => { const G = lage(), w = BW * G.k / NL, bars = [], T = auf * 1500;
    for (let i = 0; i < NL; i++) { const x0 = G.ox + i * w, xc = x0 + w / 2, d = schnitte(K.DEU, xc, G), a = schnitte(K.AUT, xc, G); if (!d.length && !a.length) continue;
      const an = sst(0, 1, cl((T - i * 32) / 500)); if (an <= 0) continue; const st = (.78 + .22 * Math.sin(i * 2.4 + 1)) * an;
      const feld = (L, kraft) => y => { let m = 0; for (const [o, u0] of L) { const u = o + (u0 - o) * an; if (y < o - 6 || y > u + 6) continue; const kante = sst(o - 5, o + 2, y) * (1 - sst(u - 2, u + 5, y)), t = (y - o) / Math.max(1, u - o), v = kraft * kante * (.34 + .66 * Math.exp(-t * 3.2) + .5 * Math.exp(-(((y - o) / (G.H * .018)) ** 2))); if (v > m) m = v; } return m; };
      const fd = feld(d, st), fa = feld(a, .6 * st); bars.push({ x0, x1: x0 + w, f: y => Math.max(fd(y), fa(y)) }); }
    male(cv, G.W, G.H, bars, 'schwarz');
    if (!svg || breite !== G.W) { breite = G.W; punkte(G); }
    svg.classList.toggle('da', auf >= 1);
  }, .3); });

/* ───── Schluss: der Bogen am unteren Rand, wie ein Sonnenaufgang hinter dem Horizont.
   Am Rechner y = .94 − .5·exp(…), unter 700 px tiefer und flacher (.90 − .34·exp(…)). Der Scheitel (mit Schein) bleibt mindestens 40 px unter dem Text;
   reicht der Platz nicht, wird der Bogen flacher. ───── */
$$('canvas[data-schluss]').forEach(cv => { const text = $('.innen', cv.parentElement);
  einmal(cv, 1500, auf => { const r = cv.getBoundingClientRect(); if (r.width < 2) return; const f = Math.min(1, Math.sqrt(1.2e6 / (r.width * r.height))), W = Math.round(r.width * f), H = Math.round(r.height * f), eng = r.width < 700;
    const fuss = eng ? .90 : .94, frei = text ? (text.offsetTop + text.offsetHeight + 40) / r.height : 0, hub = Math.max(.1, Math.min(eng ? .34 : .5, fuss - .05 - frei));
    const M = { y: t => fuss - hub * Math.exp(-(((t - .62) / .3) ** 2)), weich: t => sst(.4, 1, t) ** 1.3 };
    male(cv, W, H, welle(W, H, M, { w: (r.width < 860 ? 30 : 45) * f, auf }), 'schwarz'); }, .25); });

/* ───── Größenänderung und nachgeladene Schrift: alles neu malen ───── */
let rt, bw = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { bw = innerWidth; neu.forEach(f => f()); }, 80); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => neu.forEach(f => f()));
addEventListener('load', () => neu.forEach(f => f()));
})();
