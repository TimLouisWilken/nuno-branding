/* Nuno Labs · Entwurf P4 · das Licht im Seitenfluss.
   Jeder Abschnitt mit data-licht="name" bekommt ein eigenes Canvas, das an seinem Platz im Dokument liegt (hinter den Glasflächen)
   und beim Scrollen ganz normal mitwandert. Nichts hängt am Scrollstand: keine feste Bühne, kein Umformen, kein Überblenden.
   Gemalt wird ein Canvas einmal, wenn es in die Nähe des Fensters kommt; danach nur noch, solange es sichtbar ist und sich etwas
   bewegt (Atmen im Kopf und im Schluss, Einblenden, Motivwechsel im Fensterband). Die Canvas malen durchsichtig und laufen oben
   und unten weich aus, das Korn des Grunds liegt als Kachel am html-Element.
   Leserichtung überall: links scharf = jetzt, rechts weich = zwei Stunden voraus.
   Licht und Text: hinter Glas steht volles Licht; nur wo Text frei auf dem Grund steht, wird es örtlich gedämpft. */
(() => {
'use strict';
const L = window.LICHT, feld = document.getElementById('licht');
if (!L || !feld || !document.createElement('canvas').getContext) return;
const { cl, sst, male, lamelle, MOTIV, RM, STILL, QS, RAUSCH, AMP } = L, root = document.documentElement;
const mix = (a, b, u) => a + (b - a) * u;

/* Zustände. kopf: Band von oben bis über den Text. lage/hoch: Bandmitte als Anteil der Abschnittshöhe, Bandhöhe als Anteil der
   Fensterhöhe (hohe Abschnitte bekommen mehrere Bänder). bind: Band als Anteil des Rechtecks von [data-decke]. pegel: Stärke des Schweifs. */
const ZUST = {
  kopf:     { kopf: [.05, .44], kopfM: [.07, .40], pegel: 1, wp: 0, atmen: true },
  kopfu:    { kopf: [.05, .46], kopfM: [.07, .40], pegel: 1, wp: 0, atmen: true },
  kopfk:    { kopf: [.05, .44], kopfM: [.07, .40], pegel: 1, wp: 0, atmen: true },
  tief:     { motiv: 'c', lage: .60, hoch: .30, pegel: .7, wp: .12 },
  tief2:    { motiv: 'b', lage: .58, hoch: .32, pegel: .7, wp: .12 },
  bogen:    { motiv: 'e', lage: .50, hoch: .36, pegel: .7, wp: .12 },
  rand:     { motiv: 'h', lage: .88, hoch: .14, pegel: .5, wp: .15 },
  sparen:   { maler: 'sparen', pegel: .85 },
  faecher:  { motiv: 'a', bind: [.08, .55], bindM: [.03, .97], pegel: 1, wp: 0 },
  ablauf:   { bind: [.02, .80], bindM: [.03, .97], pegel: .85, wp: 0 },
  scheiben: { motiv: 'b', maler: 'scheiben', pegel: 1 },
  team:     { motiv: 'h', bind: [.05, .95], bindM: [.05, .95], pegel: .8, wp: .05 },
  film:     null,
  aufgang:  { fest: true, pegel: 1, wp: 0, atmen: true }
};
const AUFGANG = { y: t => 1 - Math.exp(-(((t - .62) / .3) ** 2)), weich: t => sst(.4, 1, t) ** 1.3 };
const WEITERE = ['e', 'a', 'h', 'c']; /* Motive der zusätzlichen Bänder in hohen Abschnitten */
const SCHUTZ = .21; /* Lichtstärke hinter freiem Text (tiefes Glutrot, Kontrast zu Lichttinte über 4,5:1) */

/* Motive als Stützstellen, auf 0…1 gestreckt: höchster Punkt 0, tiefster 1 */
const NP = 256, lager = {};
function probe(key) {
  if (lager[key]) return lager[key];
  const M = MOTIV[key] || MOTIV.a, y = new Float32Array(NP + 1), w = new Float32Array(NP + 1); let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= NP; i++) { const v = M.y(i / NP); y[i] = v; w[i] = M.weich(i / NP); if (v < lo) lo = v; if (v > hi) hi = v; }
  const k = 1 / Math.max(1e-6, hi - lo); for (let i = 0; i <= NP; i++) y[i] = (y[i] - lo) * k;
  return (lager[key] = { y, w });
}
const lies = (A, t) => { const x = cl(t) * NP, i = Math.min(NP - 1, x | 0); return A[i] + (A[i + 1] - A[i]) * (x - i); };

let B = 0, Hs = 0, n = 0, mob = false, zonen = [];
const fuss = document.getElementById('fuss');
const sek = [...document.querySelectorAll('[data-licht]')].filter(el => ZUST[el.dataset.licht] !== null).map((el, nr) => { const Z = ZUST[el.dataset.licht] || ZUST.tief, m = el.dataset.motiv || Z.motiv || 'a';
  const cv = document.createElement('canvas'); if (nr === 0) cv.className = 'oben'; if (Z.fest) cv.className = 'unten'; feld.appendChild(cv);
  return { el, Z, m, cv, von: probe(m), nach: probe(m), decke: el.querySelector('[data-decke]'), text: Z.kopf ? el.querySelector('[data-kopftext]') : null,
    scheiben: Z.maler === 'scheiben' ? [...el.querySelectorAll('.scheibe')] : null, rechner: el.querySelector('.rechner'),
    top: 0, hc: 0, f: 1, baender: [], k: 1, t0: 0, auf: Z.kopf && !RM ? 0 : 1, a0: 0, da: false, neu: true, z: nr * 1.7 }; });
if (!sek.length) return;
/* Freier Text: alles Ausgezeichnete, dazu Überschriften und Absätze, die nicht auf Glas, Foto oder Film stehen */
const schutz = [...document.querySelectorAll('[data-schutz], main h2, main h3, main p, main .legende')]
  .filter(el => !el.closest('.glas, .film, .foto') && !(el.parentElement && el.parentElement.closest('[data-schutz]')));
const milch = [...document.querySelectorAll('main .glas--milch')];

/* Korn des Grunds: eine Kachel am html-Element, sie scrollt mit der Seite */
(() => { const k = document.createElement('canvas'), N = 192; k.width = k.height = N; const c = k.getContext('2d'), im = c.createImageData(N, N), d = im.data, a = AMP.schwarz[0];
  for (let i = 0, o = 0; i < N * N; i++, o += 4) { const r = RAUSCH[(i * 7 + 13) & (RAUSCH.length - 1)] * a; d[o] = 8 + r; d[o + 1] = 8 + r; d[o + 2] = 10 + r; d[o + 3] = 255; }
  c.putImageData(im, 0, 0); root.style.background = `#08080A url(${k.toDataURL()})`; })();

/* Lage aller Canvas und Bänder im Dokument (Pixel ab Seitenanfang). Hängt nur an der Gestalt der Seite, nie am Scrollstand. */
function messen() {
  B = document.documentElement.clientWidth; Hs = window.innerHeight; mob = B < 860; n = Math.max(6, Math.round(B / (mob ? 30 : 45)));
  const sy = window.scrollY, doc = el => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, o: r.top + sy, u: r.bottom + sy, b: r.width, h: r.height }; };
  zonen = [];
  for (const el of schutz) { const r = doc(el); if (r.b > 0 && r.h > 0) zonen.push([r.l - 36, r.r + 36, r.o - 20, r.u + 20, 0]); }
  for (const el of milch) { const r = doc(el); if (r.b > 0) zonen.push([r.l + 20, r.r - 20, r.o + 20, r.u - 20, 1]); }
  sek.forEach(S => { const Z = S.Z, r = doc(S.el), h = r.h; let unten = 240; S.baender = [];
    if (Z.kopf) { const b = (mob && Z.kopfM) || Z.kopf, frei = S.text ? doc(S.text).o - r.o - 48 : b[1] * Hs, o = b[0] * Hs;
      S.baender.push({ o: r.o + o, u: r.o + Math.max(o + .12 * Hs, Math.min(b[1] * Hs, frei)), P: null }); }
    else if (Z.fest) { const fh = fuss ? fuss.getBoundingClientRect().height : 0; unten = fh; S.baender.push({ o: r.o + h * (mob ? .46 : .26), u: r.u + fh * (mob ? .22 : .38), P: null }); }
    else if (Z.bind && S.decke) { const d = doc(S.decke), k1 = S.decke.firstElementChild, hoch = k1 && d.h > 1.5 * k1.getBoundingClientRect().height, b = (hoch && Z.bindM) || Z.bind;
      S.baender.push({ o: d.o + b[0] * d.h, u: d.o + b[1] * d.h, P: null }); }
    else if (Z.maler === 'sparen') { const q = S.rechner ? doc(S.rechner) : r; S.yc = mob ? r.o + Math.min(h * .12, 150) : q.o + q.h * .34; }
    else if (!Z.maler) { const k = Math.max(1, Math.round(h / (1.15 * Hs))), bh = Math.min(Z.hoch * Hs, .55 * h / k);
      for (let j = 0; j < k; j++) { const c = r.o + h * (j + Z.lage) / k; S.baender.push({ o: c - bh / 2, u: c + bh / 2, P: j ? probe(WEITERE[(j - 1) % WEITERE.length]) : null }); } }
    S.top = r.o; S.hc = Math.max(40, Math.round(h + unten));
    S.f = Math.min(1, Math.sqrt((Z.atmen || Z.bind ? (root.classList.contains('sparsam') ? .7e6 : 1.3e6) : 2e6) / (B * S.hc)));
    S.cv.style.top = S.top + 'px'; S.cv.style.height = S.hc + 'px'; S.neu = true; });
  bitte();
}

/* Motiv eines Abschnitts wechseln (Fensterband, Überfahren einer Karte): die Kurve formt sich in 520 ms um */
function motiv(el, key) {
  const S = sek.find(s => s.el === el); if (!S || !MOTIV[key] || S.m === key) return;
  const u = sst(0, 1, S.k), y = new Float32Array(NP + 1), w = new Float32Array(NP + 1);
  for (let i = 0; i <= NP; i++) { y[i] = mix(S.von.y[i], S.nach.y[i], u); w[i] = mix(S.von.w[i], S.nach.w[i], u); }
  S.von = { y, w }; S.nach = probe(key); S.m = key; S.k = RM ? 1 : 0; S.t0 = performance.now(); S.neu = true; bitte();
}

/* Lamellen eines Abschnitts: je Lamelle eine Lichtkurve über die Höhe seines Canvas (höchstes Licht aller Bänder) */
function kurven(S) {
  const Z = S.Z, f = S.f, K = Hs * f, pg = Z.pegel, pk = cl(pg / .5) * Math.max(.8, pg), z = S.z, auf = S.auf, u = sst(0, 1, S.k), fns = [];
  for (let i = 0; i < n; i++) { const t = (i + .5) / n;
    if (Z.maler === 'sparen') { /* breite, unscharfe Lamellen laufen nach rechts zu einer scharfen Linie zusammen */
      const br = 1 - sst(.03, .68, t), sch = 1 - br, yc = (S.yc - S.top) * f + K * .035 * br * Math.sin(i * 1.7);
      fns.push(lamelle(yc, K * (.012 + (mob ? .16 : .26) * Math.pow(br, 1.6)), mix(pk, pg, br) * (1 - .52 * br) * (1 - .3 * br * (.5 + .5 * Math.sin(i * 2.4 + 1))) * (1 + .14 * sch * Math.sin(-t * 16)), 1, 0)); continue; }
    const v = sst(0, 1, cl(auf * 1.7 - t * .7)), teile = [];
    for (const b of S.baender) { const P = b.P;
      let we = (Z.fest ? AUFGANG.weich(t) : P ? lies(P.w, t) : mix(lies(S.von.w, t), lies(S.nach.w, t), u)) + (Z.wp || 0); if (we > 1) we = 1;
      const yn = Z.fest ? AUFGANG.y(t) : P ? lies(P.y, t) : mix(lies(S.von.y, t), lies(S.nach.y, t), u);
      const y = (b.o - S.top + (b.u - b.o) * yn) * f + K * ((1 - v) * .16 + (.006 + .02 * we) * Math.sin(z * .5 - t * 5.2) + .007 * Math.sin(z * .23 + t * 2.1));
      teile.push(lamelle(y, Math.hypot((.0118 + .111 * we) * K * (1 + .14 * we * Math.sin(z * .7 + i * .9)), .0052 * K), (1 - .5 * sst(.1, 1, we)) * v * pk, (.089 + .148 * t) * K, .3 * (1 - .4 * sst(.1, 1, we)) * v * pg)); }
    fns.push(teile.length === 1 ? teile[0] : y => { let m = 0; for (const q of teile) { const w = q(y); if (w > m) m = w; } return m; }); }
  return fns;
}

/* Drei Scheiben (Technik): dasselbe Motiv einmal je Scheibe, auf deren Breite gestreckt und auf ihr Rechteck begrenzt.
   Die Schärfe kommt allein vom Glas (40 px, 12 px, klar). */
function fenster(S) {
  const gruppen = new Map(), bars = [], f = S.f, sy = window.scrollY, z = S.z;
  for (const el of S.scheiben) { const q = el.getBoundingClientRect(); if (q.width < 8) continue; const r = { left: q.left, width: q.width, top: q.top + sy - S.top, height: q.height };
    const k = Math.round(r.left) + ':' + Math.round(r.width); if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(r); }
  for (const g of gruppen.values()) { const r0 = g[0], nl = Math.max(5, Math.round(r0.width / (mob ? 30 : 44))), lw = r0.width / nl;
    for (let i = 0; i < nl; i++) { const t = (i + .5) / nl, yn = lies(S.nach.y, t), teile = [];
      for (const r of g) { const K = r.height * 1.25, yc = r.top + r.height * (.11 + .42 * yn + .006 * Math.sin(z * .5 - t * 5.2));
        teile.push([r.top * f, (r.top + r.height) * f, lamelle(yc * f, Math.hypot(.0118 * K, .0052 * K) * f, 1, (.089 + .148 * t) * K * f, .3)]); }
      const x0 = (r0.left + i * lw) * f;
      bars.push({ x0, x1: x0 + lw * f, f: y => { let m = 0; for (const q of teile) if (y >= q[0] && y <= q[1]) { const w = q[2](y); if (w > m) m = w; } return m; } }); } }
  return bars;
}

function male1(S) {
  const f = S.f, W = Math.max(2, Math.round(B * f)), H = Math.max(2, Math.round(S.hc * f)); let bars;
  if (S.Z.maler === 'scheiben') bars = fenster(S);
  else { const fns = kurven(S), w = W / n, o0 = S.top, u0 = S.top + S.hc, nahe = zonen.filter(q => q[3] > o0 - 80 && q[2] < u0 + 80); bars = [];
    for (let i = 0; i < n; i++) { let fn = fns[i];
      if (nahe.length) { const xc = (i + .5) * B / n, base = fn, nah = [];
        for (const q of nahe) { const dx = Math.max(0, q[0] - xc, xc - q[1]), wx = 1 - sst(0, q[4] ? 40 : 80, dx); if (wx > 0) nah.push([(q[2] - o0) * f, (q[3] - o0) * f, wx, q[4]]); }
        if (nah.length) fn = y => { let ms = 0, mb = 0; for (const q of nah) { const dy = Math.max(0, q[0] - y, y - q[1]), wy = (1 - sst(0, (q[3] ? 40 : 80) * f, dy)) * q[2]; if (q[3]) { if (wy > mb) mb = wy; } else if (wy > ms) ms = wy; }
          const v = base(y), w = ms > 0 ? mix(v, SCHUTZ * (1 - Math.exp(-v / SCHUTZ)), ms) : v; return w * (1 + .25 * mb * (1 - ms)); }; }
      bars.push({ x0: i * w, x1: (i + 1) * w, f: fn }); } }
  male(S.cv, W, H, bars, { durchsichtig: true, alpha: 3.2 });
  S.neu = false; S.gemalt = true;
}

/* Takt: gemalt wird nur, was sichtbar ist und sich bewegt oder noch nie gemalt wurde */
let geplant = false, letzte = 0;
function bitte() { if (!geplant) { geplant = true; requestAnimationFrame(bild); } }
function bild(now) {
  geplant = false; if (!n) return;
  if (now - letzte < 31) { bitte(); return; }
  const dt = Math.min(.1, (now - letzte) / 1000); letzte = now; let lebt = false, frisch = 0;
  for (const S of sek) {
    if (!S.da && !STILL) continue;
    let bewegt = false;
    if (S.auf < 1) { if (!S.a0) S.a0 = now; S.auf = cl((now - S.a0) / 1500); bewegt = true; }
    if (S.k < 1) { S.k = cl((now - S.t0) / 520); bewegt = true; }
    if (S.Z.atmen && !RM && S.sichtbar) { S.z += dt; bewegt = true; }
    if (S.neu && !bewegt) { if (frisch++ && !STILL) { lebt = true; continue; } } /* je Bild höchstens ein neues Canvas, damit das Scrollen nicht stockt */
    if (S.neu || bewegt) male1(S);
    if (bewegt) lebt = true;
  }
  if (lebt) bitte();
}

if ('IntersectionObserver' in window && !STILL) {
  /* nah: ein Fenster weit voraus malen; sichtbar: nur dann atmen */
  const nah = new IntersectionObserver(es => { for (const e of es) { const S = sek.find(s => s.cv === e.target); if (S) S.da = e.isIntersecting; } bitte(); }, { rootMargin: '100% 0px 100% 0px' });
  const sicht = new IntersectionObserver(es => { for (const e of es) { const S = sek.find(s => s.cv === e.target); if (S) S.sichtbar = e.isIntersecting; } bitte(); });
  sek.forEach(S => { nah.observe(S.cv); sicht.observe(S.cv); });
} else sek.forEach(S => { S.da = S.sichtbar = true; });

L.beiGroesse(messen);
if ('ResizeObserver' in window) { let h0 = 0, t = 0; new ResizeObserver(() => { const h = document.body.scrollHeight; if (Math.abs(h - h0) > 4) { h0 = h; clearTimeout(t); t = setTimeout(messen, 120); } }).observe(document.body); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) bitte(); });
window.BUEHNE = { motiv, tropfen: () => {}, neu: messen };
if (STILL) root.classList.add('still');
if (QS.has('sparsam')) root.classList.add('sparsam');
messen(); root.classList.add('buehne-an');
})();
