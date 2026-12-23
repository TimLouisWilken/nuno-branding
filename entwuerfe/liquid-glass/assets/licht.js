/* Nuno Labs · Entwurf P4 „Liquid Glass“ · die Malerei.
   SKALA, LUTS, AMP, RAUSCH, male(), lamelle(), MOTIV und welle() stammen aus vorgabe/welle_hauptlinie.js (dort unverändert).
   Umbau: kein globales Thema (die Seite ist durchgehend Nacht), male() kann durchsichtig malen (Licht in einer Glastafel),
   Motive k (Band) und l (Horizont) sind neu. Dazu ein gemeinsamer Scroll-Takt für alle Skripte.
   ?still=1 friert alles im Endzustand ein (für Bildschirmfotos), ?y=… scrollt dazu an eine Stelle. */
(() => {
'use strict';
const QS = new URLSearchParams(location.search), STILL = QS.has('still'), RM = STILL || matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };

/* Farbskalen der Vorgabe; benutzt wird nur die Nacht */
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

/* Malt Lamellen: je Streifen eine Lichtkurve f(y), zur rechten Kante hin abgedunkelt.
   opt.durchsichtig: Alpha folgt der Helligkeit (min(255, q · opt.alpha)), Korn nur dort, wo Licht ist. */
function male(cv, W, H, bars, opt = {}) {
  if (W < 2 || H < 2) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv._img = null; }
  const ctx = cv.getContext('2d'), img = cv._img || (cv._img = ctx.createImageData(W, H)), d = img.data, lut = LUTS.schwarz, amp = AMP.schwarz;
  const korn = opt.korn ?? 1, klar = !!opt.durchsichtig, fa = opt.alpha || 3.2;
  const nb = bars.length, col = new Float32Array((nb + 1) * H), idx = new Int32Array(W).fill(nb), sh = new Float32Array(W);
  bars.forEach((b, i) => { for (let y = 0; y < H; y++) col[i * H + y] = b.f(y + .5);
    const x0 = Math.round(b.x0), x1 = Math.round(b.x1); for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { idx[x] = i; sh[x] = (1 - .45 * Math.pow((x + .5 - x0) / (x1 - x0), 1.4)) * 1.25 * 255; } });
  for (let x = 0; x < W; x++) idx[x] *= H;
  let o = 0, r = 0;
  for (let y = 0; y < H; y++) { r = (y * 7919 + (y * y * 31)) % NS; for (let x = 0; x < W; x++) {
    let q = col[idx[x] + y] * sh[x] | 0; if (q > 255) q = 255; else if (q < 0) q = 0; const p = q * 3;
    if (klar) { const al = q * fa, n = al > 6 ? RAUSCH[(r + x) & (NS - 1)] * amp[q] * korn : 0; d[o] = lut[p] + n; d[o + 1] = lut[p + 1] + n; d[o + 2] = lut[p + 2] + n; d[o + 3] = al > 255 ? 255 : al; }
    else { const n = RAUSCH[(r + x) & (NS - 1)] * amp[q] * korn; d[o] = lut[p] + n; d[o + 1] = lut[p + 1] + n; d[o + 2] = lut[p + 2] + n; d[o + 3] = 255; }
    o += 4; } }
  ctx.putImageData(img, 0, 0);
}
/* Eine Lamelle der Welle: heller Kern bei yc, Breite s, darunter fällt das Licht aus */
const lamelle = (yc, s, a, L, b) => { const s2 = s * s; return y => { const e = y - yc, k = a * Math.exp(-e * e / s2); return e > 0 ? Math.max(k, b * Math.exp(-e / L)) : k; }; };

/* Motive: y(t) als Anteil der Höhe, weich(t) 0…1. a–j aus der Vorgabe; k und l aus KONZEPT 5.2.
   Die Bühne passt jedes Motiv in ihr Band ein und benutzt überall dieselbe Lamellenbreite (w und m bleiben ungenutzt). */
const MOTIV = {
  a: { name: 'Welle', w: 45, m: 30, y: t => .474 - .244 * Math.exp(-(((t - .56) / .27) ** 2)) - .019 * Math.sin(t * 9) * sst(.5, 1, t), weich: t => sst(.34, 1, t) ** 1.5 },
  b: { name: 'Einbruch', w: 45, m: 30, y: t => .262 + .02 * Math.sin(t * 7) + .25 * sst(.36, .44, t) * (1 - sst(.56, .66, t)) + .1 * sst(.78, 1, t), weich: t => sst(.4, 1, t) ** 1.5 * .9 },
  c: { name: 'Fein', w: 15, m: 11, y: t => .8 - .3 * Math.exp(-(((t - .6) / .25) ** 2)) - .05 * Math.exp(-(((t - .22) / .1) ** 2)), weich: t => sst(.42, 1, t) ** 1.4 },
  d: { name: 'Nah', w: 96, m: 48, y: t => .8 - .52 * Math.exp(-(((t - .74) / .25) ** 2)), weich: t => sst(.6, 1.05, t) ** 1.3 * 1.1 },
  e: { name: 'Tagesbogen', w: 45, m: 30, y: t => .52 - .33 * Math.exp(-(((t - .5) / .24) ** 2)), weich: t => sst(.34, 1, t) ** 1.5 },
  f: { name: 'Deckel', w: 45, m: 30, y: t => Math.max(.25, .56 - .42 * Math.exp(-(((t - .56) / .3) ** 2))), weich: t => sst(.4, 1, t) ** 1.5 },
  g: { name: 'Stufen', w: 64, m: 36, y: t => .2 + .26 * Math.round((.5 + .5 * Math.cos(t * 5.4 + .4)) * 3) / 3, weich: t => sst(.38, 1, t) ** 1.5 },
  h: { name: 'Anstieg', w: 45, m: 30, y: t => .55 - .37 * sst(.04, .96, t) - .012 * Math.sin(t * 11), weich: t => sst(.4, 1, t) ** 1.5 },
  i: { name: 'Feinband', w: 15, m: 11, y: t => .46 - .26 * Math.exp(-(((t - .6) / .25) ** 2)) - .05 * Math.exp(-(((t - .22) / .1) ** 2)), weich: t => sst(.42, 1, t) ** 1.4 },
  j: { name: 'Nahband', w: 96, m: 48, y: t => .5 - .32 * Math.exp(-(((t - .7) / .27) ** 2)), weich: t => sst(.55, 1.05, t) ** 1.3 * 1.1 },
  k: { name: 'Band', w: 45, m: 30, y: t => .30 + .22 * sst(.22, .40, t) - .22 * sst(.62, .80, t), weich: t => sst(.4, 1, t) ** 1.5 },
  l: { name: 'Horizont', w: 45, m: 30, y: t => .50 - .12 * Math.exp(-(((t - .6) / .32) ** 2)), weich: t => sst(.3, 1, t) ** 1.4 }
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

/* Ein Scroll-Listener für die ganze Seite (passiv, je Bild gebündelt); ebenso für Größenänderungen */
const rollen = [], groessen = []; let wartet = false, rt = 0;
const lauf = () => { wartet = false; const y = window.scrollY; for (const f of rollen) f(y); };
addEventListener('scroll', () => { if (!wartet) { wartet = true; requestAnimationFrame(lauf); } }, { passive: true });
const neuMessen = () => { for (const f of groessen) f(); lauf(); };
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(neuMessen, 90); });
addEventListener('load', neuMessen);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(neuMessen);

window.LICHT = { QS, STILL, RM, cl, sst, SKALA, LUTS, AMP, RAUSCH, male, lamelle, MOTIV, welle,
  beiRollen: f => rollen.push(f), beiGroesse: f => groessen.push(f), rolle: lauf };

/* Standbild: an die gewünschte Stelle scrollen (für Bildschirmfotos) */
if (STILL && QS.get('y')) addEventListener('load', () => { scrollTo(0, +QS.get('y')); lauf(); });
})();
