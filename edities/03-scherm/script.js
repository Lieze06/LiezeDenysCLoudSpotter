/* =========================================================
   EDITIE 3 — Wat zit er in de wolk?

   Bovenaan ligt jouw wolkenfoto, scherp. Waar je graaft scheurt hij
   open en schuiven stukjes wolk opzij; daaronder zit een donkerdere
   laag, en nog dieper het schaduwrijke binnenste.
   Een 'graafkaart' onthoudt hoe ver de wolk op elke plek open is:
     0 – 1  de buitenste pluimen gaan opzij      → ondiepe voorwerpen
     1 – 2  ook de middelste pluimen gaan opzij  → diepe voorwerpen
   Waar niemand graaft, sluit de wolk zich langzaam weer.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- De voorwerpen (jouw foto's uit de vorige editie 7) ---------- */
  const VOORWERPEN = ['appel', 'banaan', 'bloemkoolschaap', 'brommer', 'caution', 'citroen', 'eibaby', 'flesje', 'haai',
    'kegel', 'klok', 'koe', 'pizza', 'tijger', 'varken', 'ventilator', 'vis', 'was'];
  const VERSTOPT = () => 5;   // zoveel voorwerpen zitten er tegelijk in de wolk
  const MAX_LOS = 8;                          // zoveel blijven er rond de wolk zweven

  /* ---------- Basis ---------- */
  const doek = document.getElementById('wolk');
  let ctx = doek.getContext('2d');
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const aanraak = matchMedia('(pointer: coarse)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const klem = (v, a, b) => Math.min(b, Math.max(a, v));
  let W = 0, H = 0, dpr = 1, nu = 0;

  // de beelden
  const beelden = {};
  VOORWERPEN.forEach(n => { const im = new Image(); im.src = `img/voorwerpen/${n}.webp`; beelden[n] = im; });

  // de wolk zelf: jouw wolkenfoto (uitgeknipt van de zwarte achtergrond)
  const wolkFoto = new Image(); wolkFoto.src = 'img/wolk.webp';
  const luchtFoto = new Image(); luchtFoto.src = 'img/lucht.jpg';   // de lucht uit dezelfde foto

  /* ---------- De vorm van de wolk (uit de foto) ---------- */
  let wolk = { x: 0, y: 0, a: 1, b: 1, l: 0, t: 0, bw: 1, bh: 1 };   // midden, halve maten, linksboven, breedte/hoogte
  let fotoDoek = null, middenDoek = null, binnenDoek = null, alfa = null, q = 1;                           // de foto op schermmaat + zijn doorzichtigheid
  function binnen(x, y, marge = 0) {
    if (!alfa) return false;
    const i = Math.round((x - wolk.l) * q), j = Math.round((y - wolk.t) * q);
    if (i < 0 || j < 0 || i >= fotoDoek.width || j >= fotoDoek.height) return false;
    return alfa[j * fotoDoek.width + i] > klem(0.45 + marge * 2, 0.08, 0.95) * 255;
  }

  /* ---------- De graafkaart ---------- */
  let kaart = { c: 24, kol: 0, rij: 0, d: null, t: null, snel: null };
  function maakKaart() {
    kaart.c = Math.max(14, wolk.a / 26);
    kaart.kol = Math.ceil(W / kaart.c) + 2; kaart.rij = Math.ceil(H / kaart.c) + 2;
    kaart.d = new Float32Array(kaart.kol * kaart.rij);     // hoe open (0 – 2.2)
    kaart.t = new Float32Array(kaart.kol * kaart.rij);     // wanneer laatst aangeraakt
    kaart.snel = new Float32Array(kaart.kol * kaart.rij);  // sneller herstellen (na een voorwerp eruit)
  }
  function D(x, y) {
    const fx = x / kaart.c, fy = y / kaart.c, i = Math.floor(fx), j = Math.floor(fy);
    if (i < 0 || j < 0 || i >= kaart.kol - 1 || j >= kaart.rij - 1) return 0;
    const tx = fx - i, ty = fy - j, k = j * kaart.kol + i, d = kaart.d;
    return (d[k] * (1 - tx) + d[k + 1] * tx) * (1 - ty) + (d[k + kaart.kol] * (1 - tx) + d[k + kaart.kol + 1] * tx) * ty;
  }
  function graaf(x, y, straal, hoeveel, max = 2.2) {
    const c = kaart.c, r2 = straal * straal;
    const i0 = Math.max(0, Math.floor((x - straal) / c)), i1 = Math.min(kaart.kol - 1, Math.ceil((x + straal) / c));
    const j0 = Math.max(0, Math.floor((y - straal) / c)), j1 = Math.min(kaart.rij - 1, Math.ceil((y + straal) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = i * c - x, dy = j * c - y, a = dx * dx + dy * dy;
      if (a > r2) continue;
      const k = j * kaart.kol + i, f = 1 - Math.sqrt(a) / straal;
      const weerstand = kaart.d[k] > 1 ? 0.34 : 0.85;                    // de middenlaag is taaier: diep graven duurt langer
      kaart.d[k] = Math.min(max, kaart.d[k] + hoeveel * f * (0.4 + 0.6 * f) * weerstand);
      kaart.t[k] = nu;
    }
  }
  function herstel(dt) {
    const d = kaart.d, t = kaart.t, s = kaart.snel;
    for (let k = 0; k < d.length; k++) {
      if (d[k] <= 0) continue;
      const rust = nu - t[k];
      if (rust > 1.8 || s[k] > 0) d[k] = Math.max(0, d[k] - dt * (0.14 + Math.min(0.25, (rust - 1.8) * 0.04) + s[k]));
      if (s[k] > 0) s[k] = Math.max(0, s[k] - dt * 0.05);
    }
  }

  /* ---------- De pluimen: elk een stukje van de foto ---------- */
  let lagen = [];   // [binnenste, midden, buiten]
  function stukje(bron, cx, cy, r) {
    // een rond, zacht stukje van de foto rond (cx, cy)
    const n = Math.max(4, Math.ceil(r * 2 * q));
    const c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d');
    g.drawImage(bron, (cx - r) * q, (cy - r) * q, r * 2 * q, r * 2 * q, 0, 0, n, n);
    g.globalCompositeOperation = 'destination-in';
    const rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.62, 'rgba(0,0,0,1)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(0, 0, n, n);
    return c;
  }
  function bouwWolk() {
    const staand = W < H, verh = wolkFoto.naturalWidth / wolkFoto.naturalHeight || 1.73;
    if (staand) { wolk.bw = W * 1.6; wolk.bh = Math.min(H * 0.6, wolk.bw / verh * 1.3); }   // gsm: groot (zijkanten vallen eraf), iets hoger
    else { wolk.bw = Math.min(W * 0.92, H * 0.86 * verh); wolk.bh = wolk.bw / verh; }
    wolk.a = Math.min(wolk.bw, W) / 2; wolk.b = wolk.bh / 2;
    wolk.x = W / 2; wolk.y = staand ? H * 0.5 : H * 0.54;
    wolk.l = wolk.x - wolk.bw / 2; wolk.t = wolk.y - wolk.bh / 2;
    q = Math.min(2, dpr);
    fotoDoek = document.createElement('canvas');
    fotoDoek.width = Math.ceil(wolk.bw * q); fotoDoek.height = Math.ceil(wolk.bh * q);
    const fg = fotoDoek.getContext('2d', { willReadFrequently: true });
    fg.drawImage(wolkFoto, 0, 0, fotoDoek.width, fotoDoek.height);
    const data = fg.getImageData(0, 0, fotoDoek.width, fotoDoek.height).data;
    alfa = new Uint8Array(fotoDoek.width * fotoDoek.height);
    for (let k = 0; k < alfa.length; k++) alfa[k] = Math.min(255, data[k * 4 + 3] * 1.45);   // ook de grijze schaduwdelen tellen als dikke wolk
    // binnenin is de wolk niet doorzichtig: leg de echte lucht erachter (dan schemert niets door) en houd enkel de rand zacht
    const vorm = fg.createImageData(fotoDoek.width, fotoDoek.height);
    for (let k = 0; k < alfa.length; k++) vorm.data[k * 4 + 3] = alfa[k];
    const vormDoek = document.createElement('canvas'); vormDoek.width = fotoDoek.width; vormDoek.height = fotoDoek.height;
    vormDoek.getContext('2d').putImageData(vorm, 0, 0);
    if (luchtFoto.naturalWidth) {
      const sc = Math.max(W / luchtFoto.naturalWidth, H / luchtFoto.naturalHeight);
      const ox = (W - luchtFoto.naturalWidth * sc) / 2, oy = (H - luchtFoto.naturalHeight * sc) / 2;
      fg.globalCompositeOperation = 'destination-over';
      fg.drawImage(luchtFoto, (wolk.l - ox) / sc, (wolk.t - oy) / sc, wolk.bw / sc, wolk.bh / sc, 0, 0, fotoDoek.width, fotoDoek.height);
      fg.globalCompositeOperation = 'destination-in'; fg.drawImage(vormDoek, 0, 0);
      fg.globalCompositeOperation = 'source-over';
    }
    maakKaart();
    const alfaOp = (x, y) => { const i = Math.round((x - wolk.l) * q), j = Math.round((y - wolk.t) * q); return (i < 0 || j < 0 || i >= fotoDoek.width || j >= fotoDoek.height) ? 0 : alfa[j * fotoDoek.width + i] / 255; };
    // de laag onder de foto: dezelfde wolk gespiegeld en blauwer (zo lijkt het dieper)
    const laagVan = (spiegelX, spiegelY, tint, zacht) => {
      const c = document.createElement('canvas'); c.width = fotoDoek.width; c.height = fotoDoek.height;
      const g = c.getContext('2d');
      g.save(); g.translate(spiegelX ? c.width : 0, spiegelY ? c.height : 0); g.scale(spiegelX ? -1 : 1, spiegelY ? -1 : 1);
      if (zacht) g.filter = `blur(${zacht * q}px)`;
      g.drawImage(fotoDoek, 0, 0); g.restore(); g.filter = 'none';
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(fotoDoek, 0, 0);
      // gespiegeld kan de rand doorzichtig zijn: vul aan met een egale wolkkleur
      g.globalCompositeOperation = 'destination-over'; g.fillStyle = tint.replace(/,[\d.]+\)$/, ',1)'); g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(fotoDoek, 0, 0);
      return c;
    };
    middenDoek = laagVan(true, false, 'rgba(120,145,190,.3)', 0);
    binnenDoek = laagVan(false, true, 'rgba(95,115,160,.5)', 1.5);
    const maak = (stap, rFactor, minAlfa, soort) => {
      const lijst = [];
      for (let y = wolk.t; y < wolk.t + wolk.bh; y += stap * 0.86) {
        for (let x = wolk.l; x < wolk.l + wolk.bw; x += stap) {
          const px = x + rnd(-0.3, 0.3) * stap + ((Math.round(y / stap) % 2) ? stap / 2 : 0), py = y + rnd(-0.3, 0.3) * stap;
          if (alfaOp(px, py) < minAlfa) continue;
          const r = stap * rFactor * rnd(0.95, 1.12);
          const lx = px - wolk.l, ly = py - wolk.t;
          const spr = stukje(soort === 1 ? middenDoek : fotoDoek, lx, ly, r);
          lijst.push({ hx: px, hy: py, ox: 0, oy: 0, vx: 0, vy: 0, r, spr, hoek: rnd(0, Math.PI * 2) });
        }
      }
      return lijst;
    };
    const s = Math.max(staand ? 16 : 20, wolk.a * 0.07);
    lagen = [
      null,
      maak(s * 1.1, 1.1, 0.3, 1),     // midden: de donkerdere laag
      maak(s, 1.05, 0.06, 2),         // buiten: stukjes van de foto zelf
    ];
    // gatenkaarten: waar de foto (en de middenlaag) open gescheurd zijn
    const mc = kaart.c / 2;
    gaten.c = mc; gaten.kol = Math.ceil(wolk.bw / mc) + 2; gaten.rij = Math.ceil(wolk.bh / mc) + 2;
    gaten.ruis = new Float32Array(gaten.kol * gaten.rij).map(() => rnd(-1, 1));
    for (const k of ['boven', 'midden']) {
      const c = document.createElement('canvas'); c.width = gaten.kol; c.height = gaten.rij;
      gaten[k] = { c, g: c.getContext('2d'), data: c.getContext('2d').createImageData(gaten.kol, gaten.rij) };
    }
    const nieuw = () => { const c = document.createElement('canvas'); c.width = fotoDoek.width; c.height = fotoDoek.height; return c; };
    gaten.bovenDoek = nieuw(); gaten.middenLaag = nieuw(); gaten.schaduw = nieuw();
  }
  let gaten = { c: 10, kol: 0, rij: 0, ruis: null };
  const glad = (a, b, x) => { const t = klem((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // maak de foto (of de middenlaag) open waar gegraven is; geeft terug of er ergens een gat is
  function maakGat(welk, bron, doel, van, tot) {
    const gk = gaten[welk], d = gk.data.data, mc = gaten.c;
    let gat = false;
    for (let j = 0; j < gaten.rij; j++) for (let i = 0; i < gaten.kol; i++) {
      const k = j * gaten.kol + i;
      const v = D(wolk.l + (i - 0.5) * mc, wolk.t + (j - 0.5) * mc) + gaten.ruis[k] * 0.12;
      const a = 1 - glad(van, tot, v);
      if (a < 0.99) gat = true;
      d[k * 4 + 3] = a * 255;
    }
    const g = doel.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.drawImage(bron, 0, 0);
    if (gat) {
      gk.g.putImageData(gk.data, 0, 0);
      g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true;
      g.drawImage(gk.c, -0.5 * mc * q, -0.5 * mc * q, gaten.kol * mc * q, gaten.rij * mc * q);
    }
    g.globalCompositeOperation = 'source-over';
    return gat;
  }
  // zachte schaduw van de opengescheurde rand, enkel binnen de wolk (zo lijkt het gat diep)
  function schaduwVan(laag) {
    const g = gaten.schaduw.getContext('2d'), w = gaten.schaduw.width, h = gaten.schaduw.height, ver = w + 50;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    g.save(); g.shadowColor = 'rgba(35,55,105,.55)'; g.shadowBlur = 16 * q; g.shadowOffsetX = ver; g.shadowOffsetY = 7 * q;
    g.drawImage(laag, -ver, 0); g.restore();
    g.globalCompositeOperation = 'destination-in'; g.drawImage(fotoDoek, 0, 0);
    g.globalCompositeOperation = 'source-over';
    return gaten.schaduw;
  }

  /* ---------- Voorwerpen ---------- */
  let verstopt = [], los = [], pool = [], gepakt = null, bijvulTimer = 0;
  function maat(n) {
    const im = beelden[n], S = wolk.a * (W < H ? 0.44 : aanraak ? 0.3 : 0.26);
    const w0 = im.naturalWidth || 500, h0 = im.naturalHeight || 500, k = S / Math.max(w0, h0);
    return { b: w0 * k, h: h0 * k };
  }
  function vrijePlek(m) {
    for (let p = 0; p < 160; p++) {
      const x = wolk.x + rnd(-0.6, 0.6) * wolk.a, y = wolk.y + rnd(-0.35, 0.42) * wolk.b;
      // helemaal verstopt: overal rond het voorwerp moet de wolk dik genoeg zijn (niets mag uitsteken)
      let dik = true;
      for (const [fx, fy] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6], [0, -0.65], [0, 0.65], [-0.65, 0], [0.65, 0], [0, 0]])
        if (!binnen(x + fx * m.b, y + fy * m.h, W < H ? 0.12 : 0.18)) { dik = false; break; }
      if (!dik) continue;
      if (D(x, y) > 0.15) continue;                                         // niet waar het nu open is
      if (verstopt.some(o => Math.abs(o.x - x) < (o.b + m.b) * 0.5 && Math.abs(o.y - y) < (o.h + m.h) * 0.5)) continue;
      return { x, y };
    }
    return null;
  }
  function verstop(diep) {
    if (!pool.length) return false;
    const n = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const m = maat(n), plek = vrijePlek(m);
    if (!plek) { pool.push(n); return false; }
    verstopt.push({ n, ...m, ...plek, diep, open: 0, gezien: false, wiebel: 0, hoek: rnd(-0.25, 0.25) });
    return true;
  }
  function vulAan() {
    let diepen = verstopt.filter(o => o.diep).length;
    while (verstopt.length < VERSTOPT()) {
      const diep = diepen < Math.floor(VERSTOPT() / 2);
      if (!verstop(diep)) break;
      if (diep) diepen++;
    }
  }
  // hoeveel ligt een voorwerp al bloot? (kijkt naar 9 punten op het voorwerp)
  function hoeveelOpen(o) {
    const nodig = o.diep ? 1.7 : 0.78;
    let n = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (D(o.x + a * o.b * 0.3, o.y + b * o.h * 0.3) >= nodig) n++;
    return n / 9;
  }

  /* ---------- Muis en vinger ---------- */
  const wijzer = { x: -9999, y: -9999, px: 0, py: 0, neer: false, actief: false, id: null };
  const zweef = () => ({ x: rustig ? 0 : Math.sin(nu / 7) * 6, y: rustig ? 0 : Math.sin(nu / 5.3) * 8 });
  function plaats(e) { const z = zweef(); return { x: e.clientX - z.x, y: e.clientY - z.y }; }   // naar 'wolkcoördinaten'

  function raakVoorwerp(p) {
    for (let i = los.length - 1; i >= 0; i--) { const o = los[i]; if (Math.abs(p.x - o.x) < o.b * 0.45 && Math.abs(p.y - o.y) < o.h * 0.45) return { o, los: true }; }
    for (const o of verstopt) if (o.open >= 0.45 && Math.abs(p.x - o.x) < o.b * 0.42 && Math.abs(p.y - o.y) < o.h * 0.42) return { o, los: false };
    return null;
  }
  doek.addEventListener('pointerdown', e => {
    const p = plaats(e);
    wijzer.neer = true; wijzer.id = e.pointerId; wijzer.x = wijzer.px = p.x; wijzer.y = wijzer.py = p.y; wijzer.actief = true;
    doek.setPointerCapture(e.pointerId);
    const hit = raakVoorwerp(p);
    if (hit) {
      gepakt = { o: hit.o, los: hit.los, dx: hit.o.x - p.x, dy: hit.o.y - p.y, van: { x: hit.o.x, y: hit.o.y }, vx: 0, vy: 0 };
      hit.o.vast = true;
      if (hit.los) { los.splice(los.indexOf(hit.o), 1); los.push(hit.o); }   // bovenop
    }
  });
  doek.addEventListener('pointermove', e => {
    const p = plaats(e);
    if (!wijzer.actief) { wijzer.px = p.x; wijzer.py = p.y; }
    wijzer.x = p.x; wijzer.y = p.y; wijzer.actief = true;
    if (gepakt && e.pointerId === wijzer.id) {
      const o = gepakt.o, nx = p.x + gepakt.dx, ny = p.y + gepakt.dy;
      gepakt.vx = (nx - o.x) * 60; gepakt.vy = (ny - o.y) * 60;
    }
  });
  const loslaten = e => {
    if (e && wijzer.id !== null && e.pointerId !== wijzer.id) return;
    wijzer.neer = false; wijzer.id = null;
    if (aanraak) wijzer.actief = false;
    if (gepakt) laatGaan();
  };
  doek.addEventListener('pointerup', loslaten);
  doek.addEventListener('pointercancel', loslaten);
  doek.addEventListener('pointerleave', () => { if (!wijzer.neer) wijzer.actief = false; });

  function laatGaan() {
    const g = gepakt; gepakt = null;
    const o = g.o; o.vast = false;
    if (g.los) { o.vx = klem(g.vx, -1500, 1500) * 0.6; o.vy = klem(g.vy, -1500, 1500) * 0.6; return; }
    const ver = Math.hypot(o.x - g.van.x, o.y - g.van.y);
    if (ver > wolk.a * 0.28 || !binnen(o.x, o.y, -0.05)) {
      // eruit! een sprongetje en een draai; de wolk 'poeft' en sluit zich dan weer
      verstopt.splice(verstopt.indexOf(o), 1);
      Object.assign(o, { vx: klem(g.vx, -1200, 1200) * 0.5, vy: klem(g.vy, -1200, 1200) * 0.5 - 520, draai: (Math.random() < 0.5 ? -1 : 1) * rnd(7, 11), t: 0, pop: 0 });
      los.push(o);
      poef(g.van.x, g.van.y, Math.max(o.b, o.h) * 0.7);
      while (los.length > MAX_LOS) { const weg = los.shift(); weg.wegvliegen = true; los.unshift(weg); break; }
      bijvulTimer = 2.5;
    } else {
      // niet ver genoeg: hij zakt terug in zijn plekje
      o.terug = { van: { x: o.x, y: o.y }, t: 0, naar: g.van };
    }
  }
  function poef(x, y, straal) {
    for (const laag of [lagen[1], lagen[2]]) for (const p of laag) {
      const dx = p.hx + p.ox - x, dy = p.hy + p.oy - y, d = Math.hypot(dx, dy);
      if (d < straal * 1.8) { const f = (1 - d / (straal * 1.8)) * 900; p.vx += dx / (d || 1) * f; p.vy += dy / (d || 1) * f; }
    }
    // het gat herstelt sneller dan normaal
    const c = kaart.c;
    for (let j = 0; j < kaart.rij; j++) for (let i = 0; i < kaart.kol; i++) {
      if (Math.hypot(i * c - x, j * c - y) < straal * 1.6) { const k = j * kaart.kol + i; kaart.snel[k] = 0.25; kaart.t[k] = nu - 1.6; }
    }
  }

  /* ---------- Bijwerken ---------- */
  const straalGraaf = () => Math.max(aanraak ? 40 : 30, wolk.a * (aanraak ? 0.16 : 0.115));
  function stap(dt) {
    herstel(dt);
    // graven: bewegen opent de wolk een beetje, slepen (of vegen) veel meer
    if (wijzer.actief && !gepakt) {
      const bew = Math.hypot(wijzer.x - wijzer.px, wijzer.y - wijzer.py);
      if (binnen(wijzer.x, wijzer.y, -0.08)) {
        const kracht = wijzer.neer ? dt * (1.5 + 3.4 * Math.min(bew / Math.max(dt, 0.001) / 600, 1)) : 0;   // enkel slepen/vegen graaft, per seconde (los van de schermsnelheid)
        if (kracht > 0) graaf(wijzer.x, wijzer.y, straalGraaf(), kracht * (aanraak ? 1.5 : 1));
      }
    }
    // een voorwerp uit de wolk trekken: de wolk gaat voor hem opzij
    if (gepakt) {
      const o = gepakt.o, nx = wijzer.x + gepakt.dx, ny = wijzer.y + gepakt.dy;
      o.x += (nx - o.x) * Math.min(1, dt * 18); o.y += (ny - o.y) * Math.min(1, dt * 18);
      if (!gepakt.los) graaf(o.x, o.y, Math.max(o.b, o.h) * 0.55, dt * 4, 2.2);
    }
    wijzer.px = wijzer.x; wijzer.py = wijzer.y;

    // pluimen: opzij geduwd waar de wolk open is, zacht terug waar ze sluit
    const duw = straalGraaf() * 1.35;
    for (let l = 1; l <= 2; l++) {
      const drempel = l === 2 ? 0 : 1;
      for (const p of lagen[l]) {
        const d0 = D(p.hx, p.hy), open = klem(d0 - drempel, 0, 1);
        let tx = 0, ty = 0;
        if (open > 0.001) {
          const e = kaart.c;
          let gx = D(p.hx + e, p.hy) - D(p.hx - e, p.hy), gy = D(p.hx, p.hy + e) - D(p.hx, p.hy - e);
          const gl = Math.hypot(gx, gy);
          if (gl < 0.02) { gx = Math.cos(p.hoek); gy = Math.sin(p.hoek); } else { gx /= gl; gy /= gl; }
          const m = Math.pow(open, 0.8) * duw * (l === 1 ? 0.85 : 1);
          tx = -gx * m; ty = -gy * m;
          // niet buiten de wolk duwen (anders zie je losse bolletjes in de lucht)
          for (let n = 0; n < 4 && !binnen(p.hx + tx, p.hy + ty, 0.05); n++) { tx *= 0.6; ty *= 0.6; }
        }
        // veer naar het doel, met wat naveren (fluffy)
        p.vx += ((tx - p.ox) * 34 - p.vx * 9) * dt;
        p.vy += ((ty - p.oy) * 34 - p.vy * 9) * dt;
        p.ox += p.vx * dt; p.oy += p.vy * dt;
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.6) vuil = true;      // er beweegt iets: opnieuw tekenen
      }
    }
    // de muis voelt de wolk: pluimen vlak bij de muis wijken heel even (ook zonder te graven)
    if (wijzer.actief && !gepakt) {
      const r = straalGraaf() * 0.9;
      for (const p of lagen[2]) {
        const dx = p.hx + p.ox - wijzer.x, dy = p.hy + p.oy - wijzer.y, d = Math.hypot(dx, dy);
        if (d < r) { const f = (1 - d / r) * 160 * dt * 60 * dt; p.vx += dx / (d || 1) * f * 30; p.vy += dy / (d || 1) * f * 30; }
      }
    }

    // verstopte voorwerpen: hoeveel ligt bloot? bij de eerste keer: een klein wiebeltje (verrassing!)
    for (const o of verstopt) {
      if (o.vast || o.wiebel > 0 || o.terug) vuil = true;
      if (o.vast) continue;
      o.open = hoeveelOpen(o);
      if (o.open >= 0.45 && !o.gezien) { o.gezien = true; o.wiebel = 1; }
      o.wiebel = Math.max(0, o.wiebel - dt * 1.4);
      if (o.terug) {
        o.terug.t += dt * 3;
        const k = Math.min(1, o.terug.t), z = 1 - Math.pow(1 - k, 3);
        o.x = o.terug.van.x + (o.terug.naar.x - o.terug.van.x) * z; o.y = o.terug.van.y + (o.terug.naar.y - o.terug.van.y) * z;
        if (k >= 1) o.terug = null;
      }
      if (o.open < 0.15) o.gezien = false;   // weer dichtgegroeid: volgende keer opnieuw een verrassing
    }

    // losse voorwerpen: sprongetje, draai, en dan zachtjes zweven rond de wolk
    for (let i = los.length - 1; i >= 0; i--) {
      const o = los[i];
      if (o.vast) continue;
      o.t = (o.t || 0) + dt;
      if (o.wegvliegen) {
        o.vy -= 900 * dt; o.y += o.vy * dt; o.x += o.vx * dt; o.hoek += 1.2 * dt;
        if (o.y < -o.h * 1.5) { los.splice(i, 1); pool.push(o.n); }
        continue;
      }
      o.vy += (o.t < 0.5 ? 1400 : 0) * dt;                       // het sprongetje: omhoog en terug
      o.vx *= Math.pow(0.12, dt); o.vy *= Math.pow(o.t < 0.5 ? 0.6 : 0.12, dt);
      // niet op de wolk blijven liggen: zacht naar buiten (dan kan je verder graven)
      if (binnen(o.x, o.y, 0.1)) { const dx = o.x - wolk.x, dy = o.y - (wolk.y - wolk.b * 0.2), d = Math.hypot(dx, dy) || 1; o.vx += dx / d * 260 * dt; o.vy += dy / d * 260 * dt; }
      o.x += o.vx * dt; o.y += o.vy * dt + (rustig ? 0 : Math.sin(o.t * 1.4 + o.n.length) * 8 * dt);
      o.x = klem(o.x, o.b * 0.4, W - o.b * 0.4); o.y = klem(o.y, o.h * 0.4 + 10, H - o.h * 0.4);
      // draai: snel rond, dan rustig terug naar bijna recht
      if (o.draai) { o.hoek += o.draai * dt; o.draai *= Math.pow(0.04, dt); if (Math.abs(o.draai) < 0.2) o.draai = 0; }
      else o.hoek += (Math.round(o.hoek / (Math.PI * 2)) * Math.PI * 2 + Math.sin(o.t * 0.7 + o.n.length) * 0.06 - o.hoek) * Math.min(1, dt * 2);
      o.pop = Math.min(1, (o.pop || 0) + dt * 2.2);
    }

    // nieuwe voorwerpen in de wolk verstoppen (zodat je kan blijven graven)
    bijvulTimer -= dt;
    if (bijvulTimer <= 0 && verstopt.length < VERSTOPT()) { vulAan(); bijvulTimer = 1.5; }

    // cursor
    if (!aanraak) {
      const hit = gepakt ? null : raakVoorwerp({ x: wijzer.x, y: wijzer.y });
      doek.className = 'wolk' + (gepakt ? ' pakt' : hit ? ' kan-pakken' : binnen(wijzer.x, wijzer.y, -0.05) ? ' over-wolk' : '');
    }
  }

  /* ---------- Tekenen ---------- */
  // enkel de stukjes die opzij geschoven zijn (de rest zit al scherp in de foto)
  function tekenLaag(laag) {
    ctx.globalAlpha = 1;
    for (const p of laag) if (Math.abs(p.ox) + Math.abs(p.oy) > 1.2) ctx.drawImage(p.spr, p.hx + p.ox - p.r, p.hy + p.oy - p.r, p.r * 2, p.r * 2);
  }
  function tekenVoorwerp(o, extra = 1) {
    const im = beelden[o.n];
    if (!im.complete || !im.naturalWidth) return;
    let s = extra, hoek = o.hoek || 0;
    if (o.wiebel) hoek += Math.sin(o.wiebel * 22) * 0.12 * o.wiebel;
    if (o.pop !== undefined && o.pop < 1) s *= 1 + Math.sin(o.pop * Math.PI) * 0.22;
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(hoek); ctx.scale(s, s);
    ctx.drawImage(im, -o.b / 2, -o.h / 2, o.b, o.h);
    ctx.restore();
  }
  // de wolk zelf wordt in een buffer getekend, en enkel opnieuw als er iets beweegt
  let buffer = null, bctx = null, vuil = true, aantalVerstopt = -1;
  function tekenWolkBuffer() {
    if (!buffer || buffer.width !== doek.width || buffer.height !== doek.height) {
      buffer = document.createElement('canvas'); buffer.width = doek.width; buffer.height = doek.height; bctx = buffer.getContext('2d');
    }
    const echt = ctx; ctx = bctx;            // de tekenfuncties tekenen nu in de buffer
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const L = wolk.l, T = wolk.t, BW = wolk.bw, BH = wolk.bh;
    const gatBoven = maakGat('boven', fotoDoek, gaten.bovenDoek, 0.3, 0.8);
    if (!gatBoven) { ctx.drawImage(fotoDoek, L, T, BW, BH); tekenLaag(lagen[2]); ctx = echt; return; }   // nergens open: gewoon de foto
    const gatMidden = maakGat('midden', middenDoek, gaten.middenLaag, 1.25, 1.8);
    if (gatMidden) {
      ctx.drawImage(binnenDoek, L, T, BW, BH);
      for (const o of verstopt) if (o.diep && !o.vast) tekenVoorwerp(o);
      ctx.drawImage(schaduwVan(gaten.middenLaag), L, T, BW, BH);
    }
    ctx.drawImage(gaten.middenLaag, L, T, BW, BH);
    tekenLaag(lagen[1]);
    for (const o of verstopt) if (!o.diep && !o.vast) tekenVoorwerp(o);
    ctx.drawImage(schaduwVan(gaten.bovenDoek), L, T, BW, BH);
    ctx.drawImage(gaten.bovenDoek, L, T, BW, BH);
    tekenLaag(lagen[2]);
    ctx = echt;
  }
  function teken() {
    if (verstopt.length !== aantalVerstopt) { vuil = true; aantalVerstopt = verstopt.length; }
    if (vuil) { tekenWolkBuffer(); vuil = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, doek.width, doek.height);
    const z = zweef();
    ctx.drawImage(buffer, Math.round(z.x * dpr * 10) / 10, Math.round(z.y * dpr * 10) / 10);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(z.x, z.y);
    // wat je uit de wolk trekt en wat erbuiten zweeft
    ctx.globalAlpha = 1;
    for (const o of los) if (!o.vast) {
      ctx.save(); ctx.shadowColor = 'rgba(20,50,110,.28)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; tekenVoorwerp(o); ctx.restore();
    }
    if (gepakt) { ctx.save(); ctx.shadowColor = 'rgba(20,50,110,.32)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 12; tekenVoorwerp(gepakt.o, 1.08); ctx.restore(); }
  }

  /* ---------- Start ---------- */
  function maten() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    doek.width = W * dpr; doek.height = H * dpr;
  }
  function start() {
    maten(); bouwWolk(); vuil = true;
    pool = VOORWERPEN.slice(); verstopt = []; los = []; gepakt = null;
    vulAan();
  }
  let vorige = performance.now();
  function lus(t) {
    const dt = Math.min(0.033, (t - vorige) / 1000); vorige = t; nu += dt;
    stap(dt); teken();
    requestAnimationFrame(lus);
  }
  // wachten tot de voorwerpen geladen zijn (voor hun juiste maat)
  Promise.all([wolkFoto, luchtFoto, ...Object.values(beelden)].map(im => im.decode ? im.decode().catch(() => {}) : null)).then(() => {
    start();
    requestAnimationFrame(t => { vorige = t; lus(t); });
  });
  let maatTimer, breed = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(maatTimer);
    maatTimer = setTimeout(() => {
      if (Math.abs(innerWidth - breed) < 2 && Math.abs(innerHeight - H) < H * 0.15) { maten(); return; }   // gsm-adresbalk: niets herbouwen
      breed = innerWidth;
      const terugNaarPool = [...verstopt.map(o => o.n), ...los.map(o => o.n)];
      start(); pool = VOORWERPEN.slice(); verstopt = []; vulAan();
      void terugNaarPool;
    }, 150);
  });
  window.__wolk = { get vuil() { return vuil; }, get verstopt() { return verstopt; }, get los() { return los; }, D: (x, y) => D(x, y), graaf: (x, y, r, h) => graaf(x, y, r, h), get kaart() { return kaart; } };
})();
