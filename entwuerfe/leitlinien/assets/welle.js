/* Nuno Labs – Startseite V29. Die Prognosewelle aus dem #NunoWrapped (licht.py, prognose()) im Browser gerechnet:
   links scharf (jetzt), nach rechts weicher (voraus). Adresse: #a-schwarz … #d-weiss; ?still=1 friert alles für Bildschirmfotos ein. */
(() => {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const QS = new URLSearchParams(location.search), STILL = QS.has('still'), RM = STILL || matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const MONO = 'Inter,system-ui,sans-serif', root = document.documentElement;

/* Farbskalen: Nacht wie im Wrapped; Weiß läuft von Papierweiß über Pfirsich in die volle Glut */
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

let thema = 'schwarz', motiv = 'a';
const farbe = a => thema === 'schwarz' ? `rgba(246,240,230,${a})` : `rgba(8,8,10,${a})`;

/* Malt Lamellen: je Streifen eine Lichtkurve f(y), zur rechten Kante hin abgedunkelt */
function male(cv, W, H, bars, korn = 1) {
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv._img = null; }
  const ctx = cv.getContext('2d'), img = cv._img || (cv._img = ctx.createImageData(W, H)), d = img.data, lut = LUTS[thema], amp = AMP[thema];
  const nb = bars.length, col = new Float32Array((nb + 1) * H), idx = new Int32Array(W).fill(nb), sh = new Float32Array(W);
  bars.forEach((b, i) => { for (let y = 0; y < H; y++) col[i * H + y] = b.f(y + .5);
    const x0 = Math.round(b.x0), x1 = Math.round(b.x1); for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) { idx[x] = i; sh[x] = (1 - .45 * Math.pow((x + .5 - x0) / (x1 - x0), 1.4)) * 1.25 * 255; } });
  for (let x = 0; x < W; x++) idx[x] *= H;
  let o = 0, r = 0;
  for (let y = 0; y < H; y++) { r = (y * 7919 + (y * y * 31)) % NS; for (let x = 0; x < W; x++) {
    let q = col[idx[x] + y] * sh[x] | 0; if (q > 255) q = 255; const n = RAUSCH[(r + x) & (NS - 1)] * amp[q] * korn, p = q * 3;
    d[o] = lut[p] + n; d[o + 1] = lut[p + 1] + n; d[o + 2] = lut[p + 2] + n; d[o + 3] = 255; o += 4; } }
  ctx.putImageData(img, 0, 0);
}
/* Eine Lamelle der Welle: heller Kern bei yc, Breite s, darunter fällt das Licht aus */
const lamelle = (yc, s, a, L, b) => { const s2 = s * s; return y => { const e = y - yc, k = a * Math.exp(-e * e / s2); return e > 0 ? Math.max(k, b * Math.exp(-e / L)) : k; }; };

/* ───── Die vier Motive: y(t) als Anteil der Höhe, weich(t) 0…1 ───── */
const MOTIV = {
  a: { name: 'Welle', w: 45, m: 30, y: t => .474 - .244 * Math.exp(-(((t - .56) / .27) ** 2)) - .019 * Math.sin(t * 9) * sst(.5, 1, t), weich: t => sst(.34, 1, t) ** 1.5 },
  b: { name: 'Einbruch', w: 45, m: 30, y: t => .262 + .02 * Math.sin(t * 7) + .25 * sst(.36, .44, t) * (1 - sst(.56, .66, t)) + .1 * sst(.78, 1, t), weich: t => sst(.4, 1, t) ** 1.5 * .9 },
  c: { name: 'Fein', w: 15, m: 11, y: t => .8 - .3 * Math.exp(-(((t - .6) / .25) ** 2)) - .05 * Math.exp(-(((t - .22) / .1) ** 2)), weich: t => sst(.42, 1, t) ** 1.4 },
  d: { name: 'Nah', w: 96, m: 48, y: t => .8 - .52 * Math.exp(-(((t - .74) / .25) ** 2)), weich: t => sst(.6, 1.05, t) ** 1.3 * 1.1, maske: t => sst(.3, .52, t) },
  /* V106: eigene Kopfbilder der Unterseiten (per data-motiv am #hero gewählt) */
  e: { name: 'Tagesbogen', w: 45, m: 30, y: t => .52 - .33 * Math.exp(-(((t - .5) / .24) ** 2)), weich: t => sst(.34, 1, t) ** 1.5 },
  f: { name: 'Deckel', w: 45, m: 30, y: t => Math.max(.25, .56 - .42 * Math.exp(-(((t - .56) / .3) ** 2))), weich: t => sst(.4, 1, t) ** 1.5 },
  g: { name: 'Stufen', w: 64, m: 36, y: t => .2 + .26 * Math.round((.5 + .5 * Math.cos(t * 5.4 + .4)) * 3) / 3, weich: t => sst(.38, 1, t) ** 1.5 },
  h: { name: 'Anstieg', w: 45, m: 30, y: t => .55 - .37 * sst(.04, .96, t) - .012 * Math.sin(t * 11), weich: t => sst(.4, 1, t) ** 1.5 },
  i: { name: 'Feinband', w: 15, m: 11, y: t => .46 - .26 * Math.exp(-(((t - .6) / .25) ** 2)) - .05 * Math.exp(-(((t - .22) / .1) ** 2)), weich: t => sst(.42, 1, t) ** 1.4 },
  j: { name: 'Nahband', w: 96, m: 48, y: t => .5 - .32 * Math.exp(-(((t - .7) / .27) ** 2)), weich: t => sst(.55, 1.05, t) ** 1.3 * 1.1 }
};
function welle(W, H, M, opt = {}) {
  const n = Math.max(6, Math.round(W / (opt.w || M.w))), w = W / n, z = opt.z || 0, auf = opt.auf ?? 1, bars = [], K = (opt.k || 1) * H;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n, we = M.weich(t), v = sst(0, 1, cl(auf * 1.7 - t * .7)), g = M.maske && !opt.ohneMaske ? M.maske(t) : 1;
    const yc = H * (M.y(t) + (1 - v) * .16 + (.006 + .02 * we) * Math.sin(z * .5 - t * 5.2) + .007 * Math.sin(z * .23 + t * 2.1)), s = Math.hypot((.0118 + .111 * we) * K * (1 + .14 * we * Math.sin(z * .7 + i * .9)), .0052 * K);
    bars.push({ x0: i * w, x1: (i + 1) * w, f: lamelle(yc, s, (1 - .5 * sst(.1, 1, we)) * v * g, (.089 + .148 * t) * K, .3 * (1 - .4 * sst(.1, 1, we)) * v * g) });
  }
  return bars;
}

/* ───── Startbild ───── */
const RASTER = .06; /* Stärke der Hintergrund-Lamellen, wie RLVL im Wrapped */
const hero = $('#hero'), hcv = $('#welle'); let HW = 0, HH = 0, vis = true, t0 = performance.now(), letzte = 0;
function maske() { const r = hero.getBoundingClientRect(), f = Math.min(1, Math.sqrt(1.5e6 / (r.width * r.height))); HW = Math.round(r.width * f); HH = Math.round(r.height * f); hero._f = f; }
function heroBild(jetzt) {
  if (!hcv || hero.classList.contains('kl')) return; /* V115: Unterseiten ohne Wellenbild im Kopf */
  const mob = HW / hero._f < 860, M = MOTIV[motiv], Mm = mob && (motiv === 'c' || motiv === 'd') ? { ...M, y: t => motiv === 'c' ? M.y(t) - .3 : .2 + (M.y(t) - .28) * .55, maske: null } : M;
  /* V112: im schmalen Kopf der Unterseiten liegt die Welle im oberen Teil, damit sie die Überschrift nicht kreuzt */
  const Mk = hero.classList.contains('kl') && !mob ? { ...Mm, y: t => .04 + .7 * Mm.y(t) } : Mm;
  const bars = welle(HW, HH, Mk, { w: (mob ? M.m : M.w) * hero._f, z: RM ? 0 : (jetzt - t0) / 1000, auf: RM ? 1 : cl((jetzt - t0) / 1500) });
  /* V108: wie im Wrapped (Variante Raster) das Lamellenraster ganz leicht über das ganze Startbild; nur Startseite, läuft nach unten aus */
  /* V109: Raster nicht mehr warm im Bild, sondern grau als Glas-Streifen per CSS (.hero.glas::before); hier nur die Lamellenbreite melden */
  /* V110: Raster wieder aus (Tim: nur auf manchen Bildschirmen sichtbar); CSS .hero.glas bleibt ungenutzt stehen */
  male(hcv, HW, HH, bars);
}
new IntersectionObserver(e => vis = e[0].isIntersecting).observe(hero);

/* ───── Drei kleine Bilder ───── */
const KLEIN = {
  sonne: (W, H) => { const n = 13, w = W / n, R = H * .31, cx = W / 2, cy = H / 2, b = []; for (let i = 0; i < n; i++) { const xc = (i + .5) * w, h = Math.sqrt(Math.max(0, R * R - (xc - cx) ** 2)), off = H * .012 * Math.sin(i * 1.9), dx = Math.max(0, Math.abs(xc - cx) - R) / R;
    b.push({ x0: i * w, x1: (i + 1) * w, f: y => { const e = Math.abs(y - cy - off) - h, u = Math.max(0, e) / R, inn = h > 0 ? sst(.03, -.09, e / H) * sst(.1, .5, h / R) : 0; return Math.max(inn * (.98 - .34 * cl((y - cy + R) / (2 * R))), .34 * Math.exp(-(u * u + dx * dx) / .16)); } }); } return b; },
  einbruch: (W, H) => welle(W, H, { ...MOTIV.b, y: t => MOTIV.b.y(t) + .1 }, { w: W / 16, k: 1.35 }),
  welle: (W, H) => welle(W, H, { ...MOTIV.a, y: t => MOTIV.a.y(t) * 1.25 }, { w: W / 13, k: 1.35 })
};
const mass = cv => { const r = cv.getBoundingClientRect(); return [Math.max(2, Math.round(r.width)), Math.max(2, Math.round(r.height))]; };
const klein = () => $$('canvas[data-bild]').forEach(cv => { const [W, H] = mass(cv); male(cv, W, H, KLEIN[cv.dataset.bild](W, H)); });
const schluss = () => { const cv = $('#schluss'); if (!cv) return; const [W, H] = mass(cv); male(cv, W, H, welle(W, H, { y: t => .86 - .5 * Math.exp(-(((t - .62) / .3) ** 2)), weich: t => sst(.4, 1, t) ** 1.3 }, { w: MOTIV[motiv].w === 96 ? 60 : MOTIV[motiv].w })); };

/* ───── Schaubilder ───── */
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
function flaeche(cv) { const [cw, ch] = mass(cv), dpr = Math.min(2, devicePixelRatio || 1), eng = cw < 620; if (cv.width !== cw * dpr || cv.height !== ch * dpr) { cv.width = cw * dpr; cv.height = ch * dpr; } return { cw, ch, dpr, eng, L: eng ? 30 : 44, T: 42, B: 30 }; }
function zeichne(cv, g, bars) { const off = cv._off || (cv._off = document.createElement('canvas')), ctx = cv.getContext('2d'); male(off, g.cw, g.ch, bars, .8); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(off, 0, 0, cv.width, cv.height); ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0); return ctx; }
function balken(g, x0, x1, y, weich, kraft, schweif = 1) { const yb = g.ch - g.B, hm = yb - g.T, f = lamelle(y, Math.max(2.6, .02 * hm) + .13 * hm * Math.pow(weich, 1.4), kraft * (1 - .42 * weich), (.45 + .3 * weich) * hm, .36 * kraft * (1 - .35 * weich) * schweif); return { x0, x1, f: q => q > yb ? 0 : f(q) }; }
function achsen(ctx, g, X, Y, T0, LEN, YM) {
  const { cw, ch, L, T, B, eng } = g; ctx.font = `400 12px ${MONO}`; ctx.textBaseline = 'middle';
  for (let v = 0; v <= YM; v += 20) { ctx.fillStyle = farbe(v ? .09 : .28); ctx.fillRect(L, Math.round(Y(v)), cw - L, .75); ctx.fillStyle = farbe(.58); ctx.textAlign = 'right'; ctx.fillText(v, L - 9, Y(v)); }
  ctx.fillText('%', L - 9, T - 16); ctx.textAlign = 'center';
  for (let m = (60 - T0 % 60) % 60; m <= LEN; m += 60) { const gr = (T0 + m) % (eng ? 180 : 60) === 0; ctx.fillStyle = farbe(.3); ctx.fillRect(Math.round(X(m)), ch - B, .75, gr ? 6 : 3); if (gr && X(m) < cw - 16 && X(m) > L + 8) { ctx.fillStyle = farbe(.58); ctx.fillText(hhmm(T0 + m), X(m), ch - B + 17); } }
}
const malen = [];
$$('[data-gap]').forEach(el => { const D = window.NUNO_GAP, cv = $('canvas', el), N = D.meas.length, LEN = N * D.step;
  malen.push(() => { const g = flaeche(cv), yb = g.ch - g.B, hm = yb - g.T, X = m => g.L + (g.cw - g.L) * m / LEN, Y = v => g.T + (yb - g.T) * (1 - v / D.ym), xm = i => X((i + .5) * D.step), bars = [];
    /* Nuno als ein durchgehendes glühendes Band: die Viertelstundenwerte werden weich verbunden (Catmull-Rom), gezeichnet in 1-px-Spalten; die Lamellen des Startbilds bleiben als leichte Helligkeitsstufen je Viertelstunde sichtbar. Keine Fläche darunter. */
    const s = Math.max(2.6, .017 * hm), i0 = D.nuno.findIndex(v => v != null), i1 = D.nuno.length - 1 - [...D.nuno].reverse().findIndex(v => v != null);
    const nv = i => { i = Math.max(i0, Math.min(i1, i)); let v = D.nuno[i]; for (let d = 1; v == null && d < 8; d++) v = D.nuno[i - d] ?? D.nuno[i + d]; return v ?? 0; };
    const kurve = m => { const u = m / D.step - .5, i = Math.floor(u), f = u - i, a = nv(i - 1), b = nv(i), c = nv(i + 1), d = nv(i + 2); return cl(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f), 0, D.ym); };
    const xa = Math.round(X((i0 + .5) * D.step)), xe = Math.round(X((i1 + .5) * D.step)), mx = x => (x - g.L) / (g.cw - g.L) * LEN;
    /* V82: Nuno wie die Variante „Fein“ im Startbild: schmale Lamellen, je Lamelle eine helle Oberkante auf dem Prognosewert, darunter fällt das Licht aus. */
    const nl = Math.max(40, Math.round((xe - xa) / (g.eng ? 3.6 : 4.4))), lw = (xe - xa) / nl, yl = i => Y(kurve(mx(xa + (i + .5) * lw))), s0 = Math.max(3.2, .022 * hm);
    for (let i = 0; i < nl; i++) { const x0 = xa + i * lw, y = yl(i), dy = Math.abs(yl(i + 1) - yl(i - 1)) / 2, a = 1 - .12 * (.5 + .5 * Math.sin(i * 2.4 + 1)), f = lamelle(y, Math.hypot(s0, .75 * dy), a, .17 * hm, .4 * a);
      bars.push({ x0, x1: x0 + lw, f: p => p > yb ? 0 : f(p) }); }
    const ctx = zeichne(cv, g, bars); achsen(ctx, g, X, Y, D.t0, LEN, D.ym); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const zug = A => { let an = false; ctx.beginPath(); A.forEach((v, i) => { if (v == null) return; if (!an) { ctx.moveTo(xm(i), Y(v)); an = true; } else ctx.lineTo(xm(i), Y(v)); }); };
    ctx.setLineDash([5, 5]); ctx.strokeStyle = farbe(.6); ctx.lineWidth = 1.3; zug(D.konv); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = farbe(.85); ctx.lineWidth = 1.2; zug(D.meas); ctx.stroke(); }); });
$$('[data-lam]').forEach(el => { const D = window.NUNO_M1_LIVE, cv = $('canvas', el), wrap = el.closest('[data-wrap]');
  const LS = D.leads, LM = LS[LS.length - 1], KM = D.fc.length - 1, N = (D.meas.length - 1) * D.step, Q = 5, NB = Math.ceil(N / Q), LEN = NB * Q; let k = Math.min(16, KM), da = false;
  const set = (n, t) => { const o = $(`[data-out="${n}"]`, wrap); if (o && o.textContent !== t) o.textContent = t; }, de = v => v.toFixed(1).replace('.', ',') + ' %';
  const ms = t => { t = cl(t, 0, N); const i = Math.min(D.meas.length - 2, Math.floor(t / D.step)), f = t / D.step - i; return D.meas[i] * (1 - f) + D.meas[i + 1] * f; };
  const lauf = (i, T) => { const a = D.issue0 + i * D.istep, l = T - a, r = D.fc[i]; if (l < 0 || l > LM + 1e-9) return null; if (l < LS[0]) return ms(a) + (r[0] - ms(a)) * l / LS[0]; let j = 0; while (j < LS.length - 2 && LS[j + 1] < l) j++; const f = Math.min(1, (l - LS[j]) / (LS[j + 1] - LS[j])); return r[j] * (1 - f) + r[j + 1] * f; };
  const pr = (q, T) => { const i = Math.floor(q), f = q - i, a = lauf(i, T), b = lauf(Math.min(KM, i + 1), T); return a == null ? b : b == null ? a : a * (1 - f) + b * f; };
  const BM = Array.from({ length: NB }, (_, b) => ms(b * Q + Q / 2));
  const bild = () => { const g = flaeche(cv), yb = g.ch - g.B, X = m => g.L + (g.cw - g.L) * m / LEN, Y = v => g.T + (yb - g.T) * (1 - v / D.ym), n = D.issue0 + k * D.istep, bars = [];
    for (let b = 0; b < NB; b++) { const a = b * Q, f = cl((n - a) / Q); let v = BM[b], we = 0, kr = 1; if (f < 1) { kr = cl((n + LM - a) / Q); if (kr <= 0) continue; const p = pr(k, cl(a + Q / 2, n + .01, n + LM)); if (p == null) continue; v = p * (1 - f) + v * f; we = cl((a + Q / 2 - n) / LM) * (1 - f); } bars.push(balken(g, X(a), X(a + Q), Y(cl(v, 0, D.ym)), we, kr, 0)); }
    const ctx = zeichne(cv, g, bars); achsen(ctx, g, X, Y, D.t0, LEN, D.ym); const c = (g.cw - g.L) / NB;
    for (let b = 0; b < NB; b++) if (n - b * Q < Q) { ctx.fillStyle = farbe(b * Q < n + LM ? .85 : .35); ctx.fillRect(X(b * Q) + c * .2, Math.round(Y(BM[b])) - 1, c * .6, 1.5); }
    ctx.fillStyle = farbe(.75); ctx.fillRect(Math.round(X(n)), g.T - 14, .75, yb - g.T + 14); const lab = 'JETZT ' + hhmm(D.t0 + n), lw = ctx.measureText(lab).width; ctx.textAlign = 'left'; ctx.fillStyle = farbe(1); ctx.fillText(lab, cl(X(n) - lw / 2, g.L, g.cw - lw), g.T - 26);
    const now = ms(n), P = j => pr(k, n + LS[j]); set('time', hhmm(D.t0 + n)); set('now', de(now)); D.cols.forEach(([l, j]) => set('p' + l, de(P(j)))); const r = (P(D.rampj ?? 0) - now) / now * 100; set('ramp', (r >= 0 ? '+' : '−') + Math.abs(r).toFixed(0) + ' %'); };
  malen.push(bild); if (RM) return; new IntersectionObserver(e => da = e[0].isIntersecting).observe(el);
  let p = 0, ruhe = 0, z = 0; (function loop(t) { requestAnimationFrame(loop); if (!da) { p = t; return; } if (t - z < 32) return; z = t; const dt = Math.min(64, t - p); p = t; if (ruhe > 0) { ruhe -= dt; if (ruhe <= 0) k = 0; } else { k += dt / (2400 * D.istep / 15); if (k >= KM) { k = KM; ruhe = 2500; } } bild(); })(0); });

/* ───── Karte: Deutschland und Österreich aus Lamellen. Umriss aus dem Punktraster der bisherigen Karte; je Lamelle leuchtet die Oberkante, das Licht fällt nach unten aus – wie im Startbild. ───── */
$$('canvas[data-karte]').forEach(cv => { const q = cv.parentElement.querySelector('.quelle'), VW = 438, VH = 516, pts = k => $$('circle.' + k, q).map(c => [+c.getAttribute('cx') + 6, +c.getAttribute('cy') + 6]), DE = pts('de'), AT = pts('at');
  malen.push(() => { const r = cv.getBoundingClientRect(); if (r.width < 2) return; const W = Math.round(r.width), H = Math.round(W * VH / VW), k = W / VW, n = 23, w = W / n, bars = [];
    const lauf = (P, i) => { const x0 = i * w / k, x1 = (i + 1) * w / k, ys = P.filter(p => p[0] >= x0 && p[0] < x1).map(p => p[1]).sort((a, b) => a - b), L = []; ys.forEach(y => { const l = L[L.length - 1]; if (l && y - l[1] < 40) l[1] = y; else L.push([y, y]); }); return L.map(l => [(l[0] - 5) * k, (l[1] + 5) * k]); };
    for (let i = 0; i < n; i++) { const d = lauf(DE, i), a = lauf(AT, i); if (!d.length && !a.length) continue; const st = .78 + .22 * Math.sin(i * 2.4 + 1);
      const feld = (L, kraft) => y => { let m = 0; for (const [o, u] of L) { if (y < o - 6 || y > u + 6) continue; const kante = sst(o - 5, o + 2, y) * (1 - sst(u - 2, u + 5, y)), t = (y - o) / Math.max(1, u - o), v = kraft * kante * (.34 + .66 * Math.exp(-t * 3.2) + .5 * Math.exp(-(((y - o) / (H * .018)) ** 2))); if (v > m) m = v; } return m; };
      const fd = feld(d, st), fa = feld(a, .42 * st); bars.push({ x0: i * w, x1: (i + 1) * w, f: y => Math.max(fd(y), fa(y)) }); }
    male(cv, W, H, bars); }); });

/* ───── 1–2 € je MWh: Lamellen laufen von breit und unscharf zu einer scharfen Linie zusammen; gleiche Rechnung und Farbskalen wie das Startbild, folgt dem Thema ───── */
$$('canvas[data-sparen]').forEach(sp => { let da = false, z0 = performance.now(), zl = 0, start = RM ? -1e9 : null;
  /* V81: Die Schärfe hängt am Scrollen: Sie beginnt, sobald das Bild unten ins Fenster kommt, und ist fertig, wenn das Bild mittig steht. Beim ersten Erscheinen ist alles unscharf; dann läuft die Schärfe von links nach rechts durch, bis rechts die Linie steht. Danach atmen die breiten Lamellen, und ein schwaches Licht wandert die Linie entlang. */
  const bild = jetzt => { const r = sp.getBoundingClientRect(); if (r.width < 2) return; const k = Math.min(1, Math.sqrt(1.1e6 / (r.width * r.height))), W = Math.round(r.width * k), H = Math.round(r.height * k), eng = r.width < 860, n = Math.max(10, Math.round(r.width / (eng ? 30 : 62))), w = W / n, yc = H * (+sp.dataset.y || (eng ? .36 : .46)), z = RM ? 0 : (jetzt - z0) / 1000, vh = innerHeight, p = RM ? 1 : sst(0, 1, cl((vh - r.top) / Math.max(1, vh * .5 + r.height * .5))), bars = []; sp.parentElement.classList.toggle('scharf', p > .86);
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, lok = sst(0, 1, cl(p * 1.7 - t * .7)), br = 1 - sst(.03, .68, t) * lok, sch = 1 - br,
      s = H * (.016 + .5 * Math.pow(br, 1.6)) * (1 + .1 * br * Math.sin(z * .6 + i * .9)),
      a = (1 - .52 * br) * (1 - .3 * br * (.5 + .5 * Math.sin(i * 2.4 + 1 + z * .3))) * (1 + .14 * sch * Math.sin(z * 1.5 - t * 16)),
      yo = yc + H * (.035 * br * Math.sin(i * 1.7 + z * .4) + .005 * Math.sin(z * .6 - t * 6));
      bars.push({ x0: i * w, x1: (i + 1) * w, f: y => a * Math.exp(-((y - yo) ** 2) / (s * s)) }); }
    male(sp, W, H, bars); };
  malen.push(() => bild(performance.now()));
  if (!RM) { new IntersectionObserver(e => { da = e[0].isIntersecting; if (da && start == null && e[0].intersectionRatio > .45) start = performance.now() + 250; }, { threshold: [0, .45, .8] }).observe(sp); (function loop(t) { requestAnimationFrame(loop); if (da && t - zl > 40) { zl = t; bild(t); } })(0); } });

/* ───── Umschalter ───── */
const alles = () => { maske(); heroBild(performance.now()); klein(); schluss(); malen.forEach(f => f()); };
function stelle(m, th, neu = true) { motiv = m; thema = th; root.dataset.motiv = m; root.dataset.thema = th; $$('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); $$('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === th)); if (neu) { try { history.replaceState(null, '', `#${m}-${th}`); } catch (e) {} } alles(); }
const FEST = hero.dataset.motiv, ausAdresse = () => { const q = /^#([a-j])-(schwarz|weiss)$/.exec(location.hash); return q ? [FEST || q[1], q[2]] : [FEST || 'a', 'weiss']; };
$$('[data-m]').forEach(b => b.onclick = () => { t0 = performance.now(); scrollTo({ top: 0 }); stelle(b.dataset.m, thema); }); $$('[data-t]').forEach(b => b.onclick = () => stelle(motiv, b.dataset.t));
false && addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const m = 'abcd'['1234'.indexOf(e.key)]; if (!FEST && '1234'.includes(e.key) && m) { t0 = performance.now(); stelle(m, thema); } if (e.key === 's') stelle(motiv, 'schwarz'); if (e.key === 'w') stelle(motiv, 'weiss'); });
$$('a.brand[href="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); }));
addEventListener('hashchange', () => stelle(...ausAdresse(), false)); let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(alles, 60); });

const rv = $$('[data-rv]'); if (RM) rv.forEach(e => e.classList.add('in')); else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 }); rv.forEach(e => io.observe(e)); }
const nav = $('#nav'), fest = () => nav.classList.toggle('fest', scrollY > 30); addEventListener('scroll', fest, { passive: true }); fest();
if (STILL) { root.classList.add('still'); if (QS.get('h')) hero.style.height = QS.get('h') + 'px'; }
stelle(...ausAdresse(), false);
if (!RM) (function loop(t) { requestAnimationFrame(loop); if (vis && t - letzte > 32) { letzte = t; heroBild(t); } })(0);
})();
