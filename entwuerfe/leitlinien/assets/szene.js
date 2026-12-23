(function () {
  const SUN = [1220, 430], SUN0 = [1220, 430], ORB = [1400, -370, 820], TH0 = Math.atan2(430 + 370, 1220 - 1400), PMAX = 38.6, SP = 13, RMAX = 6.1, INK = '#141312', OR = '#FF5218';
  const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const MAPS = {}; for (const k in NUNO_CLOUDS) { const m = NUNO_CLOUDS[k], b = atob(m.d), d = new Float32Array(b.length); for (let i = 0; i < b.length; i++) d[i] = b.charCodeAt(i) / 255; MAPS[k] = { w: m.w, h: m.h, r: m.r, d }; }
  const C = [
    { id: '01', m: 'b', w: 280, flip: 0, x0: 300, vx: 2250, y0: 545, vy: 10, det: .07, cls: .19, hit: 0 },
    { id: '02', m: 'a', w: 460, flip: 0, x0: -784, vx: 2300, y0: 195, vy: 50, det: .13, cls: .30, hit: 1, t0: .64, t1: .895 },
    { id: '03', m: 'b', w: 255, flip: 1, x0: -1500, vx: 2500, y0: 560, vy: 8, det: .62, cls: .74, hit: 0 },
    { id: '04', m: 'a', w: 420, flip: 1, x0: -2100, vx: 2700, y0: 185, vy: 50, det: .84, cls: .93, hit: 1, t0: 1.18, t1: 1.4 },
    { id: '', m: 'c', w: 115, flip: 0, x0: -260, vx: 2400, y0: 640, vy: -30, det: 9, cls: 9, hit: 0 }
  ];
  const $ = id => document.getElementById(id), world = $('world'), cv = $('cv'), ctx = cv.getContext('2d'), story = $('story');
  C.forEach(c => { c.h = c.w * MAPS[c.m].r; if (!c.id) return; c.det = Math.max(0, (-c.w - c.x0) / c.vx); c.cls = c.det; /* schon beim Eintritt ins Bild erfasst */ const d = document.createElement('div'); d.className = 'det' + (c.hit ? ' hit' : ''); d.style.width = (c.w + 24) + 'px'; d.style.height = (c.h + 24) + 'px'; d.innerHTML = `<i></i><i></i><i></i><i></i><b>Wolke ${c.id}<u> · 9,4 m/s</u></b><span></span>`; world.appendChild(d); c.d = d; c.s = d.querySelector('span'); });
  let tk = ''; for (let a = 0; a < 360; a += 15) { const r = a * Math.PI / 180, r0 = 74, r1 = a % 45 ? 82 : 92; tk += `<line class="tick" x1="${SUN[0] + r0 * Math.cos(r)}" y1="${SUN[1] + r0 * Math.sin(r)}" x2="${SUN[0] + r1 * Math.cos(r)}" y2="${SUN[1] + r1 * Math.sin(r)}"/>`; } $('ticks').innerHTML = tk;
  /* Zeitachse in Minuten: die Szene dauert 25 min, das Diagramm zeigt 20 min Rückblick und 120 min Prognose. */
  const MIN = 25, BACK = 20, AHEAD = 120;
  /* Wind: alle Wolken ziehen auf einem gemeinsamen Vektor schräg durchs Bild. ys = Höhe beim Durchgang an der Sonne. */
  const DRIFT = .15;
  C.forEach(c => { c.ys = c.y0 + c.vy * (1220 - c.w / 2 - c.x0) / c.vx; });
  const sunAt = pp => { const th = TH0 - (pp - .55) * .366; return [ORB[0] + ORB[2] * Math.cos(th), ORB[1] + ORB[2] * Math.sin(th)]; };
  function densAt(c, cx, cy, wx, wy) { const m = MAPS[c.m]; let u = (wx - cx) / c.w; const v = (wy - cy) / c.h; if (u < 0 || u > 1 || v < 0 || v > 1) return 0; if (c.flip) u = 1 - u;
    const fx = u * (m.w - 1), fy = v * (m.h - 1), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(m.w - 1, x0 + 1), y1 = Math.min(m.h - 1, y0 + 1), ax = fx - x0, ay = fy - y0, d = m.d;
    return (d[y0 * m.w + x0] * (1 - ax) + d[y0 * m.w + x1] * ax) * (1 - ay) + (d[y1 * m.w + x0] * (1 - ax) + d[y1 * m.w + x1] * ax) * ay; }
  /* Abdeckung der Sonne je Wolke und Minute, direkt aus der Geometrie im Bild: Wolkendichte über der Sonnenscheibe gemittelt.
     Damit fällt die Leistung genau dann, wenn eine Wolke im Bild vor der Sonne steht, und die Prognose kennt dieselben Zeitpunkte. */
  const U0 = -25, DU = .25, NU = Math.round((AHEAD + 30 - U0) / DU) + 1, DISC = [[0, 0]];
  for (const r of [26, 52]) for (let a = 0; a < 8; a++) DISC.push([r * Math.cos(a * Math.PI / 4 + r), r * Math.sin(a * Math.PI / 4 + r)]);
  /* Treffende Wolken so in der Höhe ausrichten, dass sie die (weiterwandernde) Sonne wirklich mit ihrem dichten Teil queren */
  const tot = c => { let sum = 0; for (let j = 0; j < NU; j += 2) { const pp = (U0 + j * DU) / MIN, x = c.x0 + pp * c.vx, y = c.ys + DRIFT * (x + c.w / 2 - 1220), S = sunAt(pp); sum += densAt(c, x, y, S[0], S[1]); } return sum; };
  C.forEach(c => { if (!c.hit) return; const y0 = c.ys; let best = -1, by = y0; for (let dy = -220; dy <= 220; dy += 10) { c.ys = y0 + dy; const v = tot(c) - .002 * Math.abs(dy); if (v > best) { best = v; by = c.ys; } } c.ys = by; });
  const GEO = C.map(c => { const tab = new Float32Array(NU);
    for (let j = 0; j < NU; j++) { const pp = (U0 + j * DU) / MIN, x = c.x0 + pp * c.vx, y = c.ys + DRIFT * (x + c.w / 2 - 1220), S = sunAt(pp);
      let d = 0; for (const [ox, oy] of DISC) d += densAt(c, x, y, S[0] + ox, S[1] + oy); tab[j] = Math.min(1, 1.35 * d / DISC.length); }
    return tab; });
  const occ = (k, u) => { const f = (u - U0) / DU; if (f <= 0 || f >= NU - 1) return 0; const i = f | 0, g = f - i; return GEO[k][i] * (1 - g) + GEO[k][i + 1] * g; };
  /* Countdown im Bild („trifft die Sonne in …“) aus derselben Geometrie */
  C.forEach((c, k) => { if (!c.hit) return; let j0 = -1, j1 = -1; GEO[k].forEach((v, j) => { if (v > .08) { if (j0 < 0) j0 = j; j1 = j; } }); if (j0 >= 0) { c.t0 = (U0 + j0 * DU) / MIN; c.t1 = (U0 + j1 * DU) / MIN; } });
  const OPT = .8; /* wie viel Licht eine dichte Wolke wegnimmt */
  const cover = p => Math.min(1, C.reduce((s, c, k) => s + occ(k, p * MIN), 0));
  const clr = u => 1 - .0000042 * u * u + .012 * Math.sin(u / 11) + .008 * Math.sin(u / 4.3 + 1);
  /* Später eine längere bewölkte Phase, deren Wolken die Kamera noch nicht sieht (kommen im Bild nicht vor): aufgelockert, mit wechselnder Dichte. */
  const LATE = { a: 74, b: 116, r: 7 };
  const late = (u, sh = 0) => { const a = LATE.a + sh, b = LATE.b + sh; if (u < a || u > b) return 0;
    return ss(a, a + LATE.r, u) * (1 - ss(b - LATE.r, b, u)) * Math.max(0, Math.min(1, .62 + .22 * Math.sin((u - a) * .5 + 1) + .14 * Math.sin((u - a) * 1.6))); };
  const att = (u, shs, dep) => { let v = 1; C.forEach((c, k) => { v *= 1 - Math.min(.95, OPT * (dep ? dep[k] : 1)) * occ(k, u + (shs ? shs[k] : 0)); }); return v; };
  const power = p => { const u = p * MIN; return PMAX * clr(u) * att(u) * (1 - .55 * late(u)) + .2 * Math.sin(p * 90) + .12 * Math.sin(p * 37); };
  /* Probabilistische Prognose als Ensemble: Zeitpunkt und Tiefe jedes Einbruchs streuen. Erfasste Wolken sind eng bestimmt,
     die spätere Phase deutlich unsicherer; die Unsicherheit wächst mit dem Horizont. */
  const M = innerWidth < 860 ? 25 : 41, iz = q => { const t = Math.sqrt(-2 * Math.log(q < .5 ? q : 1 - q)), z = t - (2.515517 + .802853 * t + .010328 * t * t) / (1 + 1.432788 * t + .189269 * t * t + .001308 * t * t * t); return q < .5 ? -z : z; };
  const Z = []; for (let i = 0; i < M; i++) Z.push(iz((i + .5) / M));
  const zz = (i, k, s) => Z[(i * (2 * k + 3) + k * s + s) % M];
  const qs = (a, q) => { const k = q * (a.length - 1), i = Math.floor(k), f = k - i; return a[i] + (a[Math.min(a.length - 1, i + 1)] - a[i]) * f; };
  function ens(p, tau) { const now = p * MIN, u = now + tau, base = PMAX * clr(u), out = [], shs = [], dep = [], NL = C.length;
    for (let i = 0; i < M; i++) {
      C.forEach((c, k) => { const seen = !c.id || p >= c.det, st = seen ? .25 + .025 * tau : .8 + .04 * tau; shs[k] = zz(i, k, 2) * st; dep[k] = 1 + (seen ? .08 : .25) * zz(i, k, 1) * Math.min(1, tau / 10); });
      const lead = Math.max(0, LATE.a - now), ls = zz(i, NL, 2) * (2.5 + .05 * lead), ld = .55 * (1 + .35 * zz(i, NL, 1));
      out.push(Math.max(0, Math.min(41, base * att(u, shs, dep) * (1 - Math.min(.9, ld) * late(u, ls))))); }
    return out.sort((x, y) => x - y); }
  const gx = tau => 4 + 312 * (tau + BACK) / (BACK + AHEAD), gy = v => 78 - (v / 42) * 70;
  { let h = ''; [[0, 'jetzt', 'middle'], [30, '+30 min', 'middle'], [60, '+1 h', 'middle'], [90, '+1,5 h', 'middle'], [120, '+2 h', 'end']].forEach(([m, l, an]) => { const x = gx(m).toFixed(1); if (m) h += `<line class="tk" x1="${x}" x2="${x}" y1="8" y2="82"/>`; h += `<text x="${x}" y="95" text-anchor="${an}">${l}</text>`; }); $('ax').innerHTML = h; }
  const copy = [...document.querySelectorAll('#copy>div')], bounds = [1 / 3, 2 / 3, 2];
  let K = 1, target = 0, p = 0, t = 0, LW = 0, LH = 0, VX0 = 0, VX1 = 1920, VY0 = 0, VY1 = 1080, NAR = false, lastP = -1;
  /* Handy: Ein- und Ausblenden der Adressleiste löst beim Scrollen resize aus. Das Canvas neu zu dimensionieren leert es (weißer Blitz) und lässt die Szene springen, also nur bei echter Größenänderung neu einpassen. */
  function fit() { const w = innerWidth, h = innerHeight; if (w === LW && Math.abs(h - LH) < 160 && matchMedia('(pointer:coarse)').matches) return; LW = w; LH = h; NAR = w < 860; let s = Math.max(w / 1920, h / 1080), dx = 0, dy = 0;
    /* Hochformat: kleiner zeichnen und die Sonne ins obere Drittel rücken, statt nur die Bildmitte zu zeigen */
    if (w / h < .8) { s = Math.max(w / 800, h / 1080 * .6); dx = .1 * w - (1205 - 960) * s; dy = -.2 * h - (430 - 540) * s; }
    world.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + s + ')'; world.style.setProperty('--ls', Math.max(1, .74 / s).toFixed(2)); K = Math.min(NAR ? 1.25 : 1.6, Math.max(.7, s * (devicePixelRatio || 1)));
    const cw = Math.round(1920 * K), ch = Math.round(1080 * K); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    /* sichtbarer Ausschnitt der Szene in Weltkoordinaten, nur dort Punkte zeichnen */
    const sh = Math.max(h, 560), m = 40; VX0 = Math.max(0, 960 - (w / 2 + dx) / s - m); VX1 = Math.min(1920, 960 + (w / 2 - dx) / s + m); VY0 = Math.max(0, 540 - (sh / 2 + dy) / s - m); VY1 = Math.min(1080, 540 + (sh / 2 - dy) / s + m); lastP = -1; }
  function dens(c, wx, wy) {
    const m = MAPS[c.m]; let u = (wx - c.x) / c.w; const v = (wy - c.y) / c.h; if (u < 0 || u > 1 || v < 0 || v > 1) return 0; if (c.flip) u = 1 - u;
    const fx = u * (m.w - 1), fy = v * (m.h - 1), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(m.w - 1, x0 + 1), y1 = Math.min(m.h - 1, y0 + 1), ax = fx - x0, ay = fy - y0, d = m.d;
    return (d[y0 * m.w + x0] * (1 - ax) + d[y0 * m.w + x1] * ax) * (1 - ay) + (d[y1 * m.w + x0] * (1 - ax) + d[y1 * m.w + x1] * ax) * ay;
  }
  const ROW = SP * .866;
  function draw() { const th = TH0 - (p - .55) * .366; SUN[0] = ORB[0] + ORB[2] * Math.cos(th); SUN[1] = ORB[1] + ORB[2] * Math.sin(th); const sunT = `translate(${(SUN[0] - SUN0[0]).toFixed(1)} ${(SUN[1] - SUN0[1]).toFixed(1)})`;
    t += .016; const cvr = cover(p);
    C.forEach((c, i) => { c.x = c.x0 + p * c.vx + 8 * Math.sin(t * .35 + i * 2); c.y = c.ys + DRIFT * (c.x + c.w / 2 - 1220) + 5 * Math.sin(t * .28 + i); });
    ctx.setTransform(K, 0, 0, K, 0, 0); ctx.clearRect(VX0 - 20, VY0 - 20, VX1 - VX0 + 40, VY1 - VY0 + 40);
    /* Grundraster + Sonnenhalo als Punkte */
    ctx.fillStyle = 'rgba(20,19,18,.2)'; ctx.beginPath();
    const halo = [];
    for (let j = Math.floor(VY0 / ROW), y = j * ROW; y < VY1; j++, y = j * ROW) for (let x = Math.floor(VX0 / SP) * SP + (j & 1) * SP / 2; x < VX1; x += SP) {
      const dx = x - SUN[0], dy = y - SUN[1], q = dx * dx + dy * dy;
      if (q < 460000) { const r = 5.2 * Math.exp(-q / 76000) * (1 - .78 * cvr); if (r > .75 && q > 9700) { halo.push(x, y, r); continue; } if (q <= 9700) continue; }
      ctx.moveTo(x + .8, y); ctx.arc(x, y, .8, 0, 6.283);
    }
    ctx.fill();
    ctx.fillStyle = OR; ctx.beginPath(); for (let i = 0; i < halo.length; i += 3) { ctx.moveTo(halo[i] + halo[i + 2], halo[i + 1]); ctx.arc(halo[i], halo[i + 1], halo[i + 2], 0, 6.283); } ctx.fill();
    /* Wolken als Rasterpunkte; nahe der Sonne orange hinterleuchtet */
    const lit = [];
    ctx.fillStyle = INK; ctx.beginPath();
    for (const c of C) {
      if (c.x > VX1 || c.x + c.w < VX0) continue;
      const j0 = Math.max(Math.floor(VY0 / ROW), Math.floor(c.y / ROW)), j1 = Math.min(Math.floor(VY1 / ROW), Math.ceil((c.y + c.h) / ROW));
      for (let j = j0; j <= j1; j++) { const y = j * ROW, off = (j & 1) * SP / 2; let x = Math.ceil((Math.max(VX0, c.x) - off) / SP) * SP + off;
        for (; x < Math.min(VX1, c.x + c.w); x += SP) { const d = dens(c, x, y); if (d < .035) continue; const r = RMAX * Math.pow(d, .62), dx = x - SUN[0], dy = y - SUN[1];
          if (c.hit && dx * dx + dy * dy < 21000) { lit.push(x, y, r); continue; }
          ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.283); } }
    }
    ctx.fill();
    ctx.fillStyle = OR; ctx.beginPath(); for (let i = 0; i < lit.length; i += 3) { ctx.moveTo(lit[i] + lit[i + 2], lit[i + 1]); ctx.arc(lit[i], lit[i + 1], lit[i + 2], 0, 6.283); } ctx.fill();
    /* Erkennung */
    $('sun').setAttribute('transform', sunT); $('ret').setAttribute('transform', sunT); $('sunlab').setAttribute('transform', sunT);
    let n = 0;
    C.forEach(c => { if (!c.d) return; const vis = c.x + c.w > -12 && c.x < 1940, on = p >= c.det && vis; if (p >= c.det) n++;
      c.d.style.transform = `translate3d(${(c.x - 12).toFixed(1)}px,${(c.y - 12).toFixed(1)}px,0)`; c.d.classList.toggle('on', on); c.d.classList.toggle('cls', p >= c.cls);
      let txt = 'zieht vorbei'; if (c.hit) txt = p < c.t0 ? 'trifft die Sonne in ' + mmss((c.t0 - p) * 1500) : p < c.t1 ? 'verdeckt die Sonne' : 'durchgezogen'; if (c.s.textContent !== txt) c.s.textContent = txt; });
    $('disc').style.opacity = 1 - cvr; 
    const k = bounds.findIndex(v => p < v); copy.forEach((d, i) => d.classList.toggle('on', i === k));
    $('hint').style.opacity = p < .03 ? 1 : 0; $('bar').style.transform = 'scaleX(' + p.toFixed(4) + ')';
    $('mw').textContent = power(p).toFixed(1).replace('.', ',');
    
    if (p === lastP) return; lastP = p;
    /* Diagramm: links gemessen, rechts die Prognose bis zwei Stunden voraus. Die Kurve wandert mit der Zeit nach links. */
    let m = ''; const now = p * MIN;
    for (let tau = -BACK; tau < 0; tau += .5) m += (m ? 'L' : 'M') + gx(tau).toFixed(1) + ' ' + gy(power((now + tau) / MIN)).toFixed(1);
    const y0 = gy(power(p)).toFixed(1), x0 = gx(0).toFixed(1); m += 'L' + x0 + ' ' + y0;
    /* Quantile je halbe Minute, leicht geglättet, damit die Bänder nicht flattern */
    const T = [], Q = [[], [], [], [], []], QQ = [.1, .25, .5, .75, .9];
    const ST = NAR ? 1 : .5; for (let tau = ST; tau <= AHEAD + .01; tau += ST) { const e = ens(p, tau); T.push(tau); QQ.forEach((q, j) => Q[j].push(qs(e, q))); }
    const sm = a => a.map((_, i) => { let s = 0, c = 0; for (let k = -3; k <= 3; k++) { const v = a[i + k]; if (v !== undefined && (i > 6 || k >= 0 || i + k >= 0)) { const w = 4 - Math.abs(k); s += v * w; c += w; } } return s / c; });
    const S = Q.map((a, j) => j === 2 ? a : sm(a)), P = (j, i) => gx(T[i]).toFixed(1) + ' ' + gy(S[j][i]).toFixed(1);
    let f = 'M' + x0 + ' ' + y0, u9 = '', u7 = '', l1 = '', l2 = '';
    for (let i = 0; i < T.length; i++) { f += 'L' + P(2, i); u9 += 'L' + P(4, i); u7 += 'L' + P(3, i); l1 = 'L' + P(0, i) + l1; l2 = 'L' + P(1, i) + l2; }
    $('me').setAttribute('d', m); $('fc').setAttribute('d', f);
    $('b1').setAttribute('d', 'M' + x0 + ' ' + y0 + u9 + l1 + 'Z'); $('b2').setAttribute('d', 'M' + x0 + ' ' + y0 + u7 + l2 + 'Z');
    $('nowl').setAttribute('x1', x0); $('nowl').setAttribute('x2', x0); $('dot').setAttribute('cx', x0); $('dot').setAttribute('cy', y0);
  }
  const forced = parseFloat(new URLSearchParams(location.search).get('p'));
  function read() { const r = story.getBoundingClientRect(), h = r.height - innerHeight; target = Math.min(1, Math.max(0, -r.top / h)); }
  function loop() { if (isNaN(forced)) { read(); p += (target - p) * .1; if (Math.abs(target - p) < .0002) p = target; } else p = forced; if (story.getBoundingClientRect().bottom > 0) draw(); requestAnimationFrame(loop); }
  addEventListener('resize', fit); fit(); loop();
})();