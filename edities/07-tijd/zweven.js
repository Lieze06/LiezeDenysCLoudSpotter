/* =========================================================
   EDITIE 7 — voorwerpen die door de lucht waaien
   Een aanvulling op script.js (dat blijft ongewijzigd): af en toe waait er
   een vreemd voorwerp door de lucht. Wélk voorwerp hangt af van het echte
   weer op de gekozen plaats (toestandNu, weerNu en de wind uit script.js).

   Elk voorwerp wordt door 'lucht' gedragen: een windveld met vlagen.
   Lichte dingen volgen de wind snel en wispelturig, zware traag en rustig.
   Daarbovenop beweegt elk soort voorwerp op zijn eigen manier:
     tol (slippers) · tuimel (wanten) · schommel (paraplu) · dwarrel (bladeren)
     bocht (vliegtuigje) · zwem (vis) · kantel (ijsje, met druppels) · ...
   Paren (slippers, wanten, sokken, laarzen) komen los van elkaar.
   De muis (of je vinger) maakt wind: voorwerpen en wolken reageren erop.
   ========================================================= */
(() => {
  'use strict';

  /* ---------- De voorwerpen ---------- */
  const MAP = 'img/zweven/';
  //  m: [breedte, hoogte] · stijl: hoe hij beweegt · licht: 0 (zwaar) … 1 (vederlicht) · grootte
  const VOORWERPEN = {
    'blad-eik':       { m: [318, 520], stijl: 'dwarrel',  licht: 0.95, grootte: 0.7 },
    'blad-esdoorn':   { m: [222, 226], stijl: 'dwarrel',  licht: 1.0,  grootte: 0.55 },
    'blad-rood':      { m: [249, 520], stijl: 'dwarrel',  licht: 0.95, grootte: 0.7 },
    'gieter':         { m: [520, 480], stijl: 'zwaar',    licht: 0.15, grootte: 1.0 },
    'want-links':     { m: [237, 420], stijl: 'tuimel',   licht: 0.6,  grootte: 0.62 },
    'want-rechts':    { m: [247, 420], stijl: 'tuimel',   licht: 0.6,  grootte: 0.62 },
    'vliegtuigje':    { m: [520, 398], stijl: 'bocht',    licht: 0.85, grootte: 0.8 },
    'paraplu':        { m: [520, 490], stijl: 'schommel', licht: 0.5,  grootte: 1.25 },
    'plasticzak':     { m: [351, 520], stijl: 'zak',      licht: 1.0,  grootte: 0.95 },
    'regenhoedje':    { m: [478, 342], stijl: 'frisbee',  licht: 0.55, grootte: 0.8 },
    'regenlaars':     { m: [319, 429], stijl: 'zwaar',    licht: 0.2,  grootte: 0.75 },
    'laars-stip':     { m: [270, 460], stijl: 'zwaar',    licht: 0.2,  grootte: 0.8 },
    'sjaal':          { m: [198, 520], stijl: 'wapper',   licht: 0.75, grootte: 1.0 },
    'slipper-links':  { m: [160, 420], stijl: 'tol',      licht: 0.55, grootte: 0.55 },
    'slipper-rechts': { m: [160, 420], stijl: 'tol',      licht: 0.55, grootte: 0.55 },
    'ijsje':          { m: [281, 439], stijl: 'kantel',   licht: 0.35, grootte: 0.75 },
    'sneeuwman':      { m: [302, 520], stijl: 'zwaar',    licht: 0.08, grootte: 1.1 },
    'sok':            { m: [188, 460], stijl: 'tuimel',   licht: 0.7,  grootte: 0.62 },
    'zonnebril':      { m: [377, 172], stijl: 'tol',      licht: 0.5,  grootte: 0.7 },
    'vis':            { m: [520, 163], stijl: 'zwem',     licht: 0.3,  grootte: 1.0 },
    'vlieger':        { m: [371, 520], stijl: 'schommel', licht: 0.8,  grootte: 1.25 },
  };
  // paren: het tweede exemplaar komt later en waait zijn eigen weg (spiegel = gespiegeld beeld)
  const PAREN = {
    slippers: [['slipper-links'], ['slipper-rechts']],
    wanten:   [['want-links'], ['want-rechts']],
    sokken:   [['sok'], ['sok', true]],
    laarzen:  [['laars-stip'], ['laars-stip', true]],
  };

  // welk weer → welke voorwerpen (een naam uit PAREN brengt een paar)
  const REGEN = ['paraplu', 'laarzen', 'regenlaars', 'regenhoedje', 'vis', 'gieter', 'paraplu'];
  const ZON = ['ijsje', 'zonnebril', 'slippers', 'vliegtuigje', 'vlieger', 'ijsje', 'slippers'];
  const WIND = ['blad-eik', 'blad-esdoorn', 'blad-rood', 'vlieger', 'vliegtuigje', 'plasticzak', 'regenhoedje'];
  const KOU = ['sjaal', 'wanten', 'sneeuwman', 'sokken', 'wanten', 'sjaal'];
  const BEWOLKT = ['blad-eik', 'blad-esdoorn', 'blad-rood', 'vliegtuigje', 'plasticzak', 'sokken'];
  const MIST = ['blad-rood', 'sokken', 'sjaal', 'plasticzak', 'vliegtuigje'];
  const VREEMD = ['vis', 'gieter', 'sneeuwman', 'ijsje', 'plasticzak', 'regenlaars', 'slippers'];   // onweer: alles door elkaar
  const ALLES = [...Object.keys(VOORWERPEN).filter(n => !Object.values(PAREN).some(p => p.some(([q]) => q === n))), ...Object.keys(PAREN)];

  /* ---------- Basis ---------- */
  const laag = document.getElementById('zweven');
  if (!laag) return;
  const weerBlok = document.getElementById('weer');
  const luchtLagen = [...document.querySelectorAll('#luchten .lucht')];
  const mistLaag = document.getElementById('mist');
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = (a, b) => a + Math.random() * (b - a);
  const kies = l => l[Math.floor(Math.random() * l.length)];
  const kl = (v, a, b) => Math.min(b, Math.max(a, v));
  let B = innerWidth, Hh = innerHeight;
  addEventListener('resize', () => { B = innerWidth; Hh = innerHeight; });
  for (const n in VOORWERPEN) { const im = new Image(); im.src = `${MAP}${n}.webp`; }   // alvast laden

  /* ---------- Het weer lezen (uit script.js) ---------- */
  function weer() {
    let toestand = null, temp = null, wind = 15, richting = 1;
    try { toestand = toestandNu; } catch (_) {}
    try { temp = weerNu ? weerNu.temp : null; } catch (_) {}
    try { wind = Math.abs(doel.wind); richting = Math.sign(doel.wind) || 1; } catch (_) {}
    return { toestand, temp, wind, richting };
  }
  function pot() {
    const w = weer();
    if (!w.toestand) return null;                          // nog geen echt weer: niets tonen (geen gok)
    let p;
    if (w.toestand === 'regen' || w.toestand === 'zware-regen') p = [...REGEN];
    else if (w.toestand === 'onweer') p = [...VREEMD, ...REGEN];
    else if (w.toestand === 'sneeuw') p = [...KOU, ...KOU];
    else if (w.toestand === 'mist') p = [...MIST];
    else if (['zon', 'zonnig', 'lichtbewolkt'].includes(w.toestand)) p = w.temp != null && w.temp < 12 ? [...WIND, 'zonnebril', 'vliegtuigje'] : [...ZON];
    else p = [...BEWOLKT];
    if (w.temp != null && w.temp <= 5 && w.toestand !== 'sneeuw') p.push(...KOU);
    if (w.temp != null && w.temp >= 22 && w.toestand !== 'zon') p.push(...ZON.slice(0, 3));
    if (w.wind > 45) p.push(...WIND, ...WIND);
    return p;
  }

  /* ---------- De lucht: wind met vlagen, en de wind die jij maakt ---------- */
  const muis = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0, actief: false, kracht: 0 };
  function muisNaar(e) {
    const nu = performance.now(), dt = Math.max(8, nu - muis.t) / 1000;
    if (muis.t && muis.actief) {
      muis.vx += ((e.clientX - muis.x) / dt - muis.vx) * 0.4;
      muis.vy += ((e.clientY - muis.y) / dt - muis.vy) * 0.4;
    }
    muis.x = e.clientX; muis.y = e.clientY; muis.t = nu; muis.actief = true;
  }
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0) muisNaar(e); });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { muis.t = 0; muisNaar(e); } });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') muis.actief = false; });

  // de wind op een plek: weer-wind + traag golvende vlagen + jouw wind
  function windOp(x, y, t, w) {
    const basis = w.richting * (55 + Math.min(90, w.wind * 1.1));   // de voorwerpen steken het scherm over in zo'n 15 à 25 seconden
    const vlaag = 1 + 0.45 * Math.sin(t * 0.37 + x * 0.002) * Math.sin(t * 0.23 + 1.7);
    let wx = basis * vlaag + 12 * Math.sin(t * 0.5 + y * 0.004);
    let wy = 10 * Math.sin(t * 0.31 + x * 0.003) + 6 * Math.sin(t * 0.83 + y * 0.01);
    if (muis.kracht > 0.01) {
      const dx = x - muis.x, dy = y - muis.y, d = Math.hypot(dx, dy), R = Math.max(220, Math.min(B, Hh) * 0.32);
      if (d < R) {
        const f = (1 - d / R) ** 1.6 * muis.kracht;
        wx += muis.vx * 0.55 * f + dx / (d || 1) * 140 * f;
        wy += muis.vy * 0.55 * f + dy / (d || 1) * 140 * f;
      }
    }
    return [wx, wy];
  }

  /* ---------- Zwevers ---------- */
  const zwevers = [];
  const wachtrij = [];                                    // tweede exemplaar van een paar
  let volgende = r(1, 3), stilTot = 0, tijd = 0;
  const weerRect = () => { const rc = weerBlok ? weerBlok.getBoundingClientRect() : null; return rc && rc.width ? rc : null; };

  function kiesNaam(p) {
    let naam = Math.random() < 0.12 ? kies(ALLES) : kies(p);
    const bezig = n => zwevers.some(z => z.groep === n) || wachtrij.some(q => q.groep === n);
    for (let i = 0; i < 6 && bezig(naam); i++) naam = kies(p);
    return bezig(naam) ? null : naam;
  }

  function lanceer(naam, groep, spiegel, opties = {}) {
    const def = VOORWERPEN[naam];
    const w = weer();
    const basis = Math.min(B, Hh) * (B < Hh ? 0.55 : 0.32);   // flink groot
    const verrassing = opties.verrassing || false;
    const soorten = def.stijl === 'dwarrel' ? ['val', 'val', 'drijf'] : def.stijl === 'bocht' ? ['drijf', 'drijf', 'nader'] : ['drijf', 'drijf', 'boog', 'nader', 'ver'];
    const soort = opties.soort || (verrassing ? 'nader' : kies(soorten));
    const dir = opties.dir || (Math.random() < 0.8 ? w.richting : -w.richting);
    const diep = soort === 'ver' ? r(0.38, 0.55) : soort === 'nader' ? 0.45 : r(0.75, 1.1);
    const grootte = basis * def.grootte * diep * (verrassing ? 2 : 1);
    const max = Math.max(def.m[0], def.m[1]);
    const wb = def.m[0] / max * grootte, hb = def.m[1] / max * grootte;

    // een vrije baan (niet vlak bij andere voorwerpen, liefst niet achter de weersinformatie)
    const rc = weerRect();
    let y = opties.y ?? 0;
    if (opties.y == null) {
      let beste = -1;
      for (let k = 0; k < 10; k++) {
        const kand = r(0.08, 0.86) * Hh;
        let afst = zwevers.length ? Math.min(...zwevers.map(z => Math.abs(z.y - kand))) : 999;
        if (rc && kand > rc.top - hb * 0.3 && kand < rc.bottom + hb * 0.3) afst *= 0.25;
        if (afst > beste) { beste = afst; y = kand; }
      }
    }
    const z = {
      naam, groep, def, soort, wb, hb, diep, verrassing, spiegel: spiegel ? -1 : 1,
      x: dir > 0 ? -wb * 0.7 : B + wb * 0.7, y,
      vx: dir * r(30, 60), vy: r(-8, 8),
      hoek: r(-25, 25), draai: 0, schaal: 1, groei: 0,
      fase: r(0, 100), t: 0, dekking: 0, binnen: false,
      // eigen karakter
      zin: Math.random() < 0.5 ? -1 : 1,
      tolSnel: r(2.2, 4.5), wiebel: r(6, 14), wisselT: r(1.5, 4),
      koers: 0, bochtSnel: r(-0.5, 0.5),
      reactie: kies(['duw', 'draai', 'keer', 'duw', 'draai', 'hop']),
      el: null, druppelT: r(0.8, 2.5),
    };
    if (soort === 'boog') { z.vy = r(-70, -35); z.y = r(0.45, 0.85) * Hh; }
    if (soort === 'val') { z.y = -hb; z.x = dir > 0 ? r(-0.05, 0.55) * B : r(0.45, 1.05) * B; z.vy = r(20, 45); }
    if (soort === 'nader') { z.x = r(0.22, 0.78) * B; z.y = r(0.2, 0.62) * Hh; z.schaal = 0.22; z.groei = r(0.17, 0.27) * (verrassing ? 1.3 : 1); z.binnen = true; z.vx = dir * r(15, 35); }
    if (def.stijl === 'bocht') { z.koers = dir > 0 ? r(-0.25, 0.1) : Math.PI + r(-0.1, 0.25); }
    if (def.stijl === 'zwem') z.hoek = 0;

    const el = document.createElement('img');
    el.src = `${MAP}${naam}.webp`; el.alt = ''; el.draggable = false;
    el.className = 'zwever';
    el.style.width = `${wb}px`; el.style.height = `${hb}px`;
    el.addEventListener('pointerenter', () => { if (!z.vast) reageer(z); });
    el.addEventListener('pointerdown', e => pak(z, e));
    z.el = el;
    laag.appendChild(el);
    zwevers.push(z);
    return z;
  }

  function nieuw() {
    const p = pot(); if (!p) return;
    const naam = kiesNaam(p); if (!naam) return;
    const verrassing = Math.random() < 0.07;
    if (PAREN[naam]) {
      const [[a, sa], [b, sb]] = Math.random() < 0.5 ? PAREN[naam] : [...PAREN[naam]].reverse();
      const eerste = lanceer(a, naam, sa, { verrassing });
      // de tweede komt even later, niet altijd van dezelfde kant en met een eigen baan
      if (Math.random() < 0.85) wachtrij.push({ naam: b, spiegel: sb, groep: naam, t: r(0.3, 1.5),
        dir: Math.random() < 0.75 ? Math.sign(eerste.vx) || 1 : -(Math.sign(eerste.vx) || 1),
        y: kl(eerste.y + r(-0.3, 0.3) * Hh, 0.08 * Hh, 0.86 * Hh) });
    } else lanceer(naam, naam, false, { verrassing });
  }

  // muis erover of tikken: niet elk voorwerp reageert hetzelfde
  function reageer(z) {
    if (z.reactieT > 0) return;
    z.reactieT = 1.2;
    const dx = z.x - muis.x, dy = z.y - muis.y, d = Math.hypot(dx, dy) || 1;
    if (z.reactie === 'duw') { z.vx += dx / d * r(180, 280); z.vy += dy / d * r(180, 280); z.draai += r(-140, 140); }
    else if (z.reactie === 'draai') z.draai += z.zin * r(300, 520);
    else if (z.reactie === 'keer') { z.vx = -z.vx * r(1, 1.5); z.koers += Math.PI * 0.8; z.draai += r(-120, 120); }
    else { z.vy -= r(150, 230); z.draai += r(-200, 200); }
  }

  /* ---------- Vastnemen en weggooien ---------- */
  function pak(z, e) {
    if (!e.isPrimary || z.vast) return;
    e.preventDefault(); e.stopPropagation();
    try { z.el.setPointerCapture(e.pointerId); } catch (_) {}
    z.vast = { id: e.pointerId, dx: z.x - e.clientX, dy: z.y - e.clientY, px: e.clientX, py: e.clientY, t: performance.now() };
    z.vx = 0; z.vy = 0; z.groei = 0;
    z.el.classList.add('vast');
    const los = ev => {
      if (!z.vast || ev.pointerId !== z.vast.id) return;
      // loslaten: hij vliegt verder met de snelheid waarmee je hem gooide
      const v = Math.hypot(z.vx, z.vy), vmax = 1400;
      if (v > vmax) { z.vx *= vmax / v; z.vy *= vmax / v; }
      z.draai = kl(z.vx * 0.35, -500, 500) + r(-60, 60);
      z.vast = null; z.t = Math.min(z.t, 30); z.binnen = true;
      z.el.classList.remove('vast');
      z.el.removeEventListener('pointermove', zet); z.el.removeEventListener('pointerup', los); z.el.removeEventListener('pointercancel', los);
    };
    const zet = ev => {
      if (!z.vast || ev.pointerId !== z.vast.id) return;
      const nu = performance.now(), dt = Math.max(8, nu - z.vast.t) / 1000;
      z.vx += ((ev.clientX - z.vast.px) / dt - z.vx) * 0.5;
      z.vy += ((ev.clientY - z.vast.py) / dt - z.vy) * 0.5;
      z.vast.px = ev.clientX; z.vast.py = ev.clientY; z.vast.t = nu;
    };
    z.el.addEventListener('pointermove', zet); z.el.addEventListener('pointerup', los); z.el.addEventListener('pointercancel', los);
  }

  /* ---------- Druppels van het ijsje ---------- */
  const druppels = [];
  function druppel(z) {
    const el = document.createElement('div');
    el.className = 'druppel';
    const g = Math.max(4, z.wb * z.schaal * 0.05);
    el.style.width = `${g}px`; el.style.height = `${g * 1.35}px`;
    laag.appendChild(el);
    const hk = (z.hoek * Math.PI) / 180;
    druppels.push({ el, x: z.x + Math.sin(hk) * z.hb * 0.3, y: z.y + Math.cos(hk) * z.hb * 0.35, vx: z.vx * 0.6, vy: z.vy + 20, t: 0 });
  }

  /* ---------- Animatie ---------- */
  let vorige = performance.now();
  const luchtWind = { x: 0, y: 0, vx: 0, vy: 0 };
  function lus(nu) {
    const dt = Math.min(0.05, (nu - vorige) / 1000); vorige = nu; tijd += dt;
    const w = weer();

    // jouw wind: groeit als je beweegt, sterft uit als je stilhoudt
    const snel = Math.hypot(muis.vx, muis.vy);
    muis.kracht += ((muis.actief ? kl(snel / 900, 0, 1) : 0) - muis.kracht) * Math.min(1, dt * (snel > 50 ? 6 : 1.5));
    muis.vx *= Math.exp(-dt * 2.5); muis.vy *= Math.exp(-dt * 2.5);

    // de wolken op de achtergrond schuiven en vervormen een klein beetje mee (traag, met veerkracht)
    const doelX = kl(muis.vx * muis.kracht * 0.012, -18, 18), doelY = kl(muis.vy * muis.kracht * 0.006, -8, 8);
    luchtWind.vx += ((doelX - luchtWind.x) * 10 - luchtWind.vx * 5) * dt;
    luchtWind.vy += ((doelY - luchtWind.y) * 10 - luchtWind.vy * 5) * dt;
    luchtWind.x += luchtWind.vx * dt; luchtWind.y += luchtWind.vy * dt;
    if (!rustig) {
      const sk = kl(luchtWind.x * 0.06, -1.2, 1.2);
      const tr = `translate3d(${luchtWind.x.toFixed(2)}px, ${luchtWind.y.toFixed(2)}px, 0) skewX(${(-sk).toFixed(3)}deg) scale(${(1 + Math.abs(luchtWind.x) * 0.0008).toFixed(4)})`;
      for (const l of luchtLagen) l.style.transform = tr;
      if (mistLaag) mistLaag.style.transform = `translate3d(${(luchtWind.x * 1.8).toFixed(1)}px, 0, 0)`;
      try { nu_wind_bij(); } catch (_) {}
    }

    // wanneer komt er een nieuw voorwerp?
    if (!rustig && w.toestand) {
      // telkens maar één voorwerp tegelijk; het volgende komt pas als het vorige weg is
      if (zwevers.length === 0) {
        if (wachtrij.length) {
          // het tweede exemplaar van een paar komt kort na het eerste
          const q = wachtrij[0]; q.t -= dt;
          if (q.t <= 0) { wachtrij.shift(); lanceer(q.naam, q.groep, q.spiegel, { dir: q.dir }); volgende = r(2, 5); }
        } else if (volgende <= 0 && tijd > stilTot) {
          nieuw();
          volgende = r(1.5, 5);
          if (Math.random() < 0.12) stilTot = tijd + r(6, 12);          // soms een tijdje niets
        } else volgende -= dt;
      }
    }

    const rc = weerRect();
    for (let i = zwevers.length - 1; i >= 0; i--) {
      const z = zwevers[i], d = z.def, st = d.stijl;
      if (z.vast) {
        // je houdt hem vast: hij volgt je hand en zwaait een beetje mee
        const v = z.vast;
        if (performance.now() - v.t > 60) { z.vx *= Math.exp(-dt * 12); z.vy *= Math.exp(-dt * 12); }
        z.x = v.px + v.dx; z.y = v.py + v.dy;
        z.hoek += (kl(z.vx * 0.04, -35, 35) - z.hoek) * Math.min(1, dt * 8);
        z.el.style.transform = `translate3d(${(z.x - z.wb / 2).toFixed(1)}px, ${(z.y - z.hb / 2).toFixed(1)}px, 0) rotate(${z.hoek.toFixed(1)}deg) scale(${(z.schaal * 1.06 * z.spiegel).toFixed(3)}, ${(z.schaal * 1.06).toFixed(3)})`;
        continue;
      }
      z.t += dt; z.fase += dt; z.reactieT = Math.max(0, (z.reactieT || 0) - dt);
      // 1. de lucht draagt hem: lichte voorwerpen volgen de wind snel, zware traag
      const [wx, wy] = windOp(z.x, z.y, tijd, w);
      const volg = 0.25 + d.licht * 1.6;                           // hoe snel hij de wind volgt
      let ax = (wx - z.vx) * volg, ay = (wy - z.vy) * volg;
      // zwaartekracht tegen opwaartse lucht: zware dingen zakken een beetje, een zak stijgt
      ay += (0.4 - d.licht) * 14 + (st === 'zak' ? -10 : 0);
      // 2. eigen manier van bewegen
      let kantel = 0, sx = 1, sy = 1, skew = 0;
      if (st === 'dwarrel') {
        // vallend blad: heen en weer pendelen, met de helling in de richting van de beweging, af en toe omslaan
        const p = Math.sin(z.fase * 1.9 + Math.sin(z.fase * 0.7) * 1.5);
        ax += p * 95; ay += 18 + Math.abs(p) * 10 - (1 - Math.abs(p)) * 14;
        kantel = p * 38; sy = Math.cos(z.fase * 0.9) > -0.85 ? 1 : -1;
        z.draai += (Math.sin(z.fase * 0.5) * 30 - z.draai) * dt;
      } else if (st === 'tol') {
        // slipper of bril: tolt om zijn eigen as (je ziet hem smal en breed worden)
        sx = Math.cos(z.fase * z.tolSnel);
        z.draai += (z.zin * 60 - z.draai) * dt * 0.5;
      } else if (st === 'tuimel') {
        // want of sok: tuimelt, en verandert af en toe van richting
        z.wisselT -= dt;
        if (z.wisselT <= 0) { z.zin = -z.zin; z.wisselT = r(1.2, 3.5); z.vy += r(-50, 50); ax += r(-80, 80); }
        z.draai += (z.zin * r(90, 160) - z.draai) * dt * 1.2;
      } else if (st === 'schommel') {
        // paraplu of vlieger: kantelt en schommelt, deint licht op en neer
        kantel = Math.sin(z.fase * 1.1) * 18 + Math.sin(z.fase * 2.7) * 4;
        ay += Math.sin(z.fase * 1.1 + 1.3) * 22;
        z.hoek += (-z.hoek * 0.6) * dt;
        z.draai += (-z.draai) * dt;
      } else if (st === 'bocht') {
        // papieren vliegtuigje: glijdt in zijn kijkrichting en maakt bochten
        z.koers += (z.bochtSnel + Math.sin(z.fase * 0.6) * 0.5) * dt;
        const v = 110 + d.licht * 60;
        ax += (Math.cos(z.koers) * v - z.vx) * 1.2; ay += (Math.sin(z.koers) * v - z.vy) * 1.2;
        z.hoek = (Math.atan2(z.vy, z.vx) * 180) / Math.PI + (z.vx < 0 ? 180 : 0); z.draai = 0;
        sx = z.vx < 0 ? -1 : 1;
        kantel = Math.sin(z.fase * 2.3) * 5;
      } else if (st === 'zwem') {
        // vis: zwemt met zijn kop vooruit en kronkelt
        kantel = Math.sin(z.fase * 7) * 6; skew = Math.sin(z.fase * 7 + 1) * 8;
        z.hoek = kl((Math.atan2(z.vy, Math.abs(z.vx)) * 180) / Math.PI, -25, 25); z.draai = 0;
        sx = z.vx < 0 ? -1 : 1;
        ay += Math.sin(z.fase * 1.4) * 25;
      } else if (st === 'kantel') {
        // ijsje: kantelt traag heen en weer en verliest af en toe een druppel
        kantel = Math.sin(z.fase * 0.7) * 22;
        z.draai += (-z.draai) * dt;
        z.druppelT -= dt;
        if (z.druppelT <= 0 && z.dekking > 0.5) { druppel(z); z.druppelT = r(0.7, 2.2); }
      } else if (st === 'zwaar') {
        // zware dingen: traag, rustig, nauwelijks wispelturig
        kantel = Math.sin(z.fase * 0.45) * 7;
        z.draai += (z.zin * 8 - z.draai) * dt * 0.3;
      } else if (st === 'zak') {
        // plastic zak: bolt op en zakt in, schiet met de vlagen alle kanten op
        sx = 1 + Math.sin(z.fase * 2.3) * 0.08; sy = 1 - Math.sin(z.fase * 2.3) * 0.06;
        ax += Math.sin(z.fase * 1.3) * 60; ay += Math.cos(z.fase * 0.9) * 50;
        z.draai += (Math.sin(z.fase * 0.8) * 70 - z.draai) * dt;
      } else if (st === 'wapper') {
        // sjaal: wappert als stof
        skew = Math.sin(z.fase * 5) * 10; kantel = Math.sin(z.fase * 1.3) * 15;
        z.draai += (z.zin * 25 - z.draai) * dt * 0.5;
      } else if (st === 'frisbee') {
        // hoedje: draait plat als een frisbee
        sy = 0.75 + 0.25 * Math.cos(z.fase * 3);
        z.draai += (z.zin * 140 - z.draai) * dt;
      }
      // jouw wind laat sommige voorwerpen sneller draaien of omkeren
      if (muis.kracht > 0.2) {
        const md = Math.hypot(z.x - muis.x, z.y - muis.y);
        if (md < 260) {
          if (z.reactie === 'draai') z.draai += z.zin * 400 * muis.kracht * dt;
          if (z.reactie === 'keer' && !z.gekeerd && muis.kracht > 0.5) { z.gekeerd = true; z.vx = -z.vx; z.koers += Math.PI; }
        }
      }
      z.vx += ax * dt; z.vy += ay * dt;
      const v = Math.hypot(z.vx, z.vy), vmax = 520;
      if (v > vmax) { z.vx *= vmax / v; z.vy *= vmax / v; }
      z.x += z.vx * dt; z.y += z.vy * dt;
      if (st !== 'bocht' && st !== 'zwem') z.hoek += z.draai * dt;
      if (z.groei) z.schaal = Math.min(3.2, z.schaal + z.groei * z.schaal * dt);

      // 3. in en uit beeld
      const hw = z.wb * z.schaal / 2, hh = z.hb * z.schaal / 2;
      if (!z.binnen && z.x > -hw * 0.5 && z.x < B + hw * 0.5 && z.y > -hh * 0.5 && z.y < Hh + hh * 0.5) z.binnen = true;
      const uit = z.x < -hw * 1.4 || z.x > B + hw * 1.4 || z.y < -hh * 1.8 || z.y > Hh + hh * 1.4;
      // vastgelopen? (stilstaand of te lang onderweg) → een duwtje met de wind mee
      if (z.t > 45) { z.vx += w.richting * 120 * dt; }
      z.dekking = 1;                                              // nooit doorzichtig
      // een voorwerp dat naar je toe kwam, zwenkt daarna snel uit beeld
      if (z.soort === 'nader' && z.schaal >= 3.2) { const k = z.x < B / 2 ? -1 : 1; z.vx += k * 900 * dt; }
      if ((z.binnen && uit) || z.t > 75) { z.el.remove(); zwevers.splice(i, 1); continue; }
      z.el.style.transform = `translate3d(${(z.x - z.wb / 2).toFixed(1)}px, ${(z.y - z.hb / 2).toFixed(1)}px, 0) rotate(${(z.hoek + kantel).toFixed(1)}deg) scale(${(z.schaal * sx * z.spiegel).toFixed(3)}, ${(z.schaal * sy).toFixed(3)}) skewX(${skew.toFixed(1)}deg)`;
    }
    // druppels vallen en verdwijnen
    for (let i = druppels.length - 1; i >= 0; i--) {
      const p = druppels[i]; p.t += dt; p.vy += 420 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      p.el.style.opacity = Math.max(0, 1 - p.t / 1.4).toFixed(2);
      if (p.t > 1.4 || p.y > Hh + 20) { p.el.remove(); druppels.splice(i, 1); }
    }
    requestAnimationFrame(lus);
  }
  // de regen en sneeuw (uit script.js) hellen ook een beetje mee met jouw wind
  function nu_wind_bij() { if (muis.kracht > 0.02) nu.wind += kl(muis.vx, -900, 900) * muis.kracht * 0.004; }
  requestAnimationFrame(t => { vorige = t; lus(t); });

  window.__zweven = { zwevers, nieuw, pot, lanceer, muis };       // (voor de controle)
})();

