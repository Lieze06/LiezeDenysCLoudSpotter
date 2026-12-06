/* =========================================================
   VOORPAGINA — een lucht die zich langzaam opent
   1. onthullen: een dik wolkendek drijft na enkele seconden uit elkaar
   2. wind:      de muis (of je vinger) duwt de wolken weg;
                 daarna drijven ze rustig terug
   3. zweven:    de zeven voorwerpen bewegen heel licht
   4. windstroom: af en toe trekt een windvlaag door de lucht
                 en maakt ze een voorwerp vrij (in willekeurige volgorde)
   Alle wolken laten klikken door: de voorwerpen blijven altijd klikbaar.
   ========================================================= */

(() => {
  'use strict';

  /* ---------- Instellingen (hier kun je bijregelen) ---------- */
  const INSTELLINGEN = {
    onthullen: {
      wachten: [2.2, 8.5],     // seconden voor een wolk begint weg te drijven (elk eigen moment)
      duur: [6, 10],           // seconden die het wegdrijven duurt
    },
    wind: {
      bereik: 210,             // eenheden van het ontwerp rond de muis
      kracht: 1100,            // hoe hard de wolken worden weggeduwd
      meesleuren: 0.22,        // hoeveel de wolken mee bewegen met de muis
    },
    windstroom: {
      eerste: 20,              // seconden na het openen (bij terugkomen sneller)
      tussen: [12, 20],        // seconden tussen twee windvlagen
      duur: 7.5,
      kracht: 75,
      vrijmaken: 240,          // hoe sterk de vlaag wolken wegduwt rond 'zijn' voorwerp
    },
    zweven: { afstand: [4, 11], draaien: 2.2 },
  };

  // De wolkenbeelden: hergebruikt uit editie 5 (e5-…) en uit het wolkenvel (vel-…)
  const BEELDEN = {
    'e5-a': [900, 263], 'e5-b': [620, 710], 'e5-c': [460, 490], 'e5-d': [690, 500],
    'e5-e': [810, 340], 'e5-g': [1100, 543], 'e5-i': [876, 420],
    'vel-1': [746, 485], 'vel-2': [875, 481], 'vel-3': [817, 411], 'vel-4': [900, 385],
    'vel-5': [900, 411], 'vel-6': [566, 324], 'vel-7': [789, 424], 'vel-8': [835, 429], 'vel-9': [844, 357],
  };
  const DIK = ['vel-1', 'vel-2', 'vel-3', 'vel-4', 'vel-5', 'vel-7', 'vel-8', 'vel-9', 'e5-b', 'e5-c', 'e5-d'];
  const LICHT = ['e5-a', 'e5-e', 'e5-g', 'e5-d', 'e5-c', 'vel-6', 'vel-9', 'e5-b', 'vel-3'];

  // Rustplekken voor de wolken die blijven (in de open stukken van het ontwerp)
  const PLEKKEN = {
    breed: [[.025, .04], [.60, .10], [.975, .05], [.16, .56], [.635, .39], [.39, .85], [.91, .88], [.30, .33], [.72, .97], [.02, .97]],
    staand: [[.12, .03], [.50, .22], [.92, .21], [.05, .50], [.95, .44], [.52, .66], [.10, .92], [.95, .97], [.50, .50]],
  };

  /* ---------- Opzet ---------- */
  const ONTWERP = { b: 1575.13, h: 1024 };
  const hemel = document.getElementById('hemel');
  const laagAchter = document.getElementById('wolken-achter');
  const laagVoor = document.getElementById('wolken-voor');
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const tussen = ([a, b]) => rnd(a, b);
  const kies = l => l[Math.floor(Math.random() * l.length)];
  const klem = (v, a, b) => Math.min(b, Math.max(a, v));
  const zacht = p => p * p * p * (p * (p * 6 - 15) + 10);   // traag vertrekken, traag aankomen
  const naar = (t) => 1 - Math.exp(-t);

  let W = 1, H = 1, s = 1, sw = 1, staand = false;
  let start = 0;                  // tijdstip waarop het onthullen begint
  const windRichting = Math.random() < 0.5 ? -1 : 1;

  // Al eens naar een editie geweest (in dit bezoek)? Dan staat de lucht meteen open.
  const BEZOCHT = 'cloudspotter-bezocht';
  let terug = false;
  try { terug = sessionStorage.getItem(BEZOCHT) === '1'; } catch (_) {}
  document.querySelectorAll('.voorwerp').forEach(a => a.addEventListener('click', () => {
    try { sessionStorage.setItem(BEZOCHT, '1'); } catch (_) {}
  }));

  /* ---------- De voorwerpen ---------- */
  const voorwerpen = [...document.querySelectorAll('.voorwerp')].map((el, i) => ({
    el,
    d: el.dataset,
    x: 0, y: 0, w: 0, h: 0,
    ax: tussen(INSTELLINGEN.zweven.afstand), ay: tussen(INSTELLINGEN.zweven.afstand) * 1.2,
    tx: rnd(8, 14), ty: rnd(6, 11), fx: rnd(0, 6.28), fy: rnd(0, 6.28),
    draai: i % 2 === 0 ? rnd(0.8, INSTELLINGEN.zweven.draaien) : rnd(0, 0.5), tr: rnd(9, 16), fr: rnd(0, 6.28),
  }));

  /* ---------- De wolken ---------- */
  const wolken = [];

  function maakWolk(opties) {
    const [bw, bh] = BEELDEN[opties.beeld];
    const el = new Image();
    el.className = 'wolk';
    el.src = `home/img/wolken/${opties.beeld}.webp`;
    el.alt = '';
    el.draggable = false;
    el.decoding = 'async';
    el.style.opacity = opties.dekking ?? 1;
    (opties.laag === 'achter' ? laagAchter : laagVoor).appendChild(el);
    const w = {
      el, verhouding: bh / bw, spiegel: Math.random() < 0.5 ? -1 : 1,
      breedte: opties.breedte,           // in eenheden van het ontwerp
      soort: opties.soort,               // 'onthul' | 'blijf' | 'reis'
      fx: opties.fx, fy: opties.fy,      // plek als deel van het scherm
      kant: opties.kant || 0, ver: opties.ver || 0, dy: opties.dy || 0,
      wacht: opties.wacht || 0, duur: opties.duur || 1,
      drift: opties.drift || 15, dtx: rnd(20, 42), dty: rnd(16, 34), dfx: rnd(0, 6.28), dfy: rnd(0, 6.28),
      snel: opties.snel || 0,
      // elke wolk reageert anders op de wind
      k: rnd(0.55, 1.5), traag: rnd(0.25, 0.8), terug: rnd(2.8, 6),
      D: { x: 0, y: 0 }, V: { x: 0, y: 0 },
      hw: 0, hh: 0, x: 0, y: 0,
    };
    wolken.push(w);
    return w;
  }

  function maakLucht() {
    staand = innerWidth / innerHeight < 0.8;

    // 1. het wolkendek dat de voorwerpen eerst verbergt
    const kol = staand ? 3 : 6, rij = staand ? 6 : 3;
    const cellen = [];
    for (let r = 0; r < rij; r++) for (let c = 0; c < kol; c++) cellen.push([(c + 0.5) / kol, (r + 0.5) / rij]);
    cellen.push([.3, .45], [.5, .55], [.7, .4]);
    const dik = [...DIK].sort(() => Math.random() - 0.5);
    // bij terugkomen blijven er maar één of twee wolken even hangen
    const blijvers = new Set();
    if (terug) {
      const n = Math.random() < 0.5 ? 1 : 2;
      while (blijvers.size < n) blijvers.add(Math.floor(Math.random() * (cellen.length - 3)));
    }
    cellen.forEach(([cx, cy], i) => {
      const fx = cx + rnd(-0.06, 0.06), fy = cy + rnd(-0.06, 0.06);
      let kant = fx < 0.4 ? -1 : fx > 0.6 ? 1 : windRichting;
      if (Math.random() < 0.2) kant = windRichting;               // soms drijft er eentje dwars over alles
      maakWolk({
        soort: 'onthul', beeld: dik[i % dik.length], laag: 'voor',
        breedte: staand ? rnd(560, 760) : rnd(640, 900),
        fx, fy, kant, ver: rnd(0, 0.08), dy: rnd(-0.18, 0.18),
        wacht: !terug ? tussen(INSTELLINGEN.onthullen.wachten) : blijvers.has(i) ? rnd(1.5, 4) : -100,
        duur: !terug ? tussen(INSTELLINGEN.onthullen.duur) : rnd(5, 8),
        drift: rnd(10, 22),
      });
    });

    // 2. wolken die blijven, op verschillende dieptes
    const plekken = PLEKKEN[staand ? 'staand' : 'breed'];
    plekken.forEach(([fx, fy], i) => {
      const voor = i % 2 === 1 || Math.random() < 0.2;
      maakWolk({
        soort: 'blijf', beeld: kies(LICHT), laag: voor ? 'voor' : 'achter',
        breedte: voor ? rnd(240, 360) : rnd(260, 440),
        dekking: voor ? rnd(0.75, 0.92) : rnd(0.8, 0.95),
        fx, fy, drift: voor ? rnd(50, 90) : rnd(20, 45),
      });
    });

    // 3. verre wolkjes die traag de lucht oversteken
    for (let i = 0; i < 3; i++) {
      maakWolk({
        soort: 'reis', beeld: kies(['e5-a', 'e5-e', 'e5-g']), laag: 'achter',
        breedte: rnd(150, 230), dekking: rnd(0.45, 0.7),
        fx: Math.random(), fy: rnd(0.05, 0.9), snel: rnd(7, 15) * windRichting, drift: 10,
      });
    }
  }

  /* ---------- Plaatsen (ook bij draaien of vergroten van het scherm) ---------- */
  function plaats() {
    W = hemel.clientWidth; H = hemel.clientHeight;
    staand = W / H < 0.8;
    s = staand ? W / 760 : Math.min(W / ONTWERP.b, H / ONTWERP.h);
    sw = staand ? W / 560 : Math.max(s, 0.45);

    for (const v of voorwerpen) {
      v.w = +v.d.w * s; v.h = +v.d.h * s;
      v.x = staand ? (+v.d.mx / 100) * W : (+v.d.x / ONTWERP.b) * W;
      v.y = staand ? (+v.d.my / 100) * H : (+v.d.y / ONTWERP.h) * H;
      v.el.style.width = `${v.w}px`;
      v.el.style.height = `${v.h}px`;
    }
    for (const w of wolken) {
      const px = w.breedte * sw;
      w.hw = px / 2; w.hh = (px * w.verhouding) / 2;
      w.el.style.width = `${px}px`;
    }
  }

  /* ---------- Wind: muis of vinger ---------- */
  const wind = { x: 0, y: 0, vx: 0, vy: 0, actief: false, t: 0, aanraking: false };

  function windNaar(e) {
    const nu = performance.now();
    const dt = Math.max(8, nu - wind.t) / 1000;
    if (wind.t && wind.actief) {
      wind.vx += ((e.clientX - wind.x) / dt - wind.vx) * 0.35;
      wind.vy += ((e.clientY - wind.y) / dt - wind.vy) * 0.35;
    }
    wind.x = e.clientX; wind.y = e.clientY; wind.t = nu;
  }
  hemel.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && !wind.aanraking) return;
    windNaar(e);
    wind.actief = true;
  });
  hemel.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    wind.aanraking = true; wind.t = 0;
    windNaar(e); wind.actief = true;
    e.target.closest?.('.voorwerp')?.classList.add('is-aangeraakt');
  });
  const windWeg = e => {
    if (e.type !== 'pointerleave' && e.pointerType === 'mouse') return;
    wind.actief = false; wind.aanraking = false; wind.vx = wind.vy = 0;
    document.querySelectorAll('.is-aangeraakt').forEach(el => el.classList.remove('is-aangeraakt'));
  };
  hemel.addEventListener('pointerup', windWeg);
  hemel.addEventListener('pointercancel', windWeg);
  hemel.addEventListener('pointerleave', windWeg);
  addEventListener('blur', () => { wind.actief = false; });

  /* ---------- Windstroom: een vlaag die af en toe een voorwerp vrijmaakt ---------- */
  const vlaag = { actief: false, t: 0, volgende: terug ? 8 : INSTELLINGEN.windstroom.eerste, dx: 1, dy: 0, doel: null, vorige: null };

  function startVlaag(tijd) {
    const kandidaten = voorwerpen.filter(v => v !== vlaag.vorige);
    vlaag.doel = kies(kandidaten);              // geen vaste volgorde: elke keer een ander, willekeurig
    vlaag.vorige = vlaag.doel;
    const hoek = rnd(-0.45, 0.45) + (Math.random() < 0.5 ? 0 : Math.PI);
    vlaag.dx = Math.cos(hoek); vlaag.dy = Math.sin(hoek) * 0.6;
    vlaag.actief = true; vlaag.t = 0;
    vlaag.volgende = tijd + INSTELLINGEN.windstroom.duur + tussen(INSTELLINGEN.windstroom.tussen);
  }

  /* ---------- Eén animatielus ---------- */
  let vorige = 0;

  function lus(nu) {
    const dt = Math.min(0.05, (nu - vorige) / 1000 || 0.016);
    vorige = nu;
    const t = (nu - start) / 1000;

    // windvlaag
    let golf = 0;
    if (!rustig) {
      if (!vlaag.actief && t > vlaag.volgende) startVlaag(t);
      if (vlaag.actief) {
        vlaag.t += dt;
        const p = vlaag.t / INSTELLINGEN.windstroom.duur;
        golf = p < 1 ? Math.sin(Math.PI * p) ** 2 : 0;
        vlaag.doel.el.classList.toggle('is-geroepen', golf > 0.3);
        if (p >= 1) { vlaag.actief = false; vlaag.doel.el.classList.remove('is-geroepen'); }
      }
    }
    if (wind.actief) { wind.vx *= Math.exp(-dt * 3); wind.vy *= Math.exp(-dt * 3); }

    // wolken
    const bereik = INSTELLINGEN.wind.bereik * Math.max(s, 0.5);
    for (const w of wolken) {
      // 1. de plek waar de wolk 'hoort'
      let bx, by;
      const zwaai = rustig ? 0 : 1;
      const driftX = Math.sin(t * 6.283 / w.dtx + w.dfx) * w.drift * sw * zwaai;
      const driftY = Math.sin(t * 6.283 / w.dty + w.dfy) * w.drift * 0.45 * sw * zwaai;
      if (w.soort === 'onthul') {
        const p = rustig ? 1 : zacht(klem((t - w.wacht) / w.duur, 0, 1));
        const sx = w.fx * W, sy = w.fy * H;
        const rx = w.kant < 0 ? -w.hw * 1.15 - w.ver * W : W + w.hw * 1.15 + w.ver * W;
        const ry = (w.fy + w.dy) * H;
        bx = sx + (rx - sx) * p; by = sy + (ry - sy) * p;
      } else if (w.soort === 'reis') {
        w.fx += (w.snel * sw * dt * zwaai) / W;
        const marge = (w.hw * 2.2) / W;
        if (w.fx > 1 + marge) w.fx = -marge; else if (w.fx < -marge) w.fx = 1 + marge;
        bx = w.fx * W; by = w.fy * H;
      } else {
        bx = w.fx * W; by = w.fy * H;
      }
      bx += driftX; by += driftY;

      // 2. de wind duwt de wolk weg van de muis / vinger
      const cx = bx + w.D.x, cy = by + w.D.y;
      let gx = -w.D.x / w.terug, gy = -w.D.y / w.terug;          // zonder wind: rustig terug
      if (wind.actief) {
        const dx = cx - wind.x, dy = cy - wind.y;
        const d = Math.hypot(dx, dy) || 1;
        const R = bereik + Math.min(w.hw, w.hh * 1.6) * 0.75;
        if (d < R) {
          const f = (1 - d / R) ** 1.5 * w.k;
          gx += (dx / d) * f * INSTELLINGEN.wind.kracht * s + wind.vx * f * INSTELLINGEN.wind.meesleuren;
          gy += (dy / d) * f * INSTELLINGEN.wind.kracht * s * 0.75 + wind.vy * f * INSTELLINGEN.wind.meesleuren;
        }
      }
      // 3. de windstroom: alles een beetje dezelfde kant uit, en weg van 'zijn' voorwerp
      if (golf > 0) {
        gx += vlaag.dx * golf * INSTELLINGEN.windstroom.kracht * s * w.k;
        gy += vlaag.dy * golf * INSTELLINGEN.windstroom.kracht * s * w.k;
        const v = vlaag.doel, dx = cx - v.x, dy = cy - v.y, d = Math.hypot(dx, dy) || 1;
        const R = Math.max(v.w, v.h) * 0.6 + w.hw * 0.8 + 120 * s;
        if (d < R) {
          const f = (1 - d / R) * golf * INSTELLINGEN.windstroom.vrijmaken * s * w.k;
          gx += (dx / d) * f; gy += (dy / d) * f;
        }
      }
      // traag op gang komen en traag uitbollen (geen stuiteren)
      const a = naar(dt / w.traag);
      w.V.x += (gx - w.V.x) * a; w.V.y += (gy - w.V.y) * a;
      w.D.x = klem(w.D.x + w.V.x * dt, -W, W);
      w.D.y = klem(w.D.y + w.V.y * dt, -H, H);

      w.x = bx + w.D.x; w.y = by + w.D.y;
      w.el.style.transform =
        `translate3d(${(w.x - w.hw).toFixed(1)}px, ${(w.y - w.hh).toFixed(1)}px, 0) scaleX(${w.spiegel})`;
    }

    // voorwerpen: héél licht zweven
    for (const v of voorwerpen) {
      let ox = 0, oy = 0, r = 0;
      if (!rustig) {
        ox = Math.sin(t * 6.283 / v.tx + v.fx) * v.ax * s;
        oy = Math.sin(t * 6.283 / v.ty + v.fy) * v.ay * s;
        r = Math.sin(t * 6.283 / v.tr + v.fr) * v.draai;
      }
      v.el.style.transform =
        `translate3d(${(v.x - v.w / 2 + ox).toFixed(1)}px, ${(v.y - v.h / 2 + oy).toFixed(1)}px, 0) rotate(${r.toFixed(2)}deg)`;
    }

    requestAnimationFrame(lus);
  }

  /* ---------- Start ---------- */
  if (terug) document.body.classList.add('is-terugkomst');
  maakLucht();
  plaats();
  addEventListener('resize', plaats);

  // wacht tot de wolken er zijn, zodat de voorwerpen niet even 'bloot' verschijnen
  const klaar = Promise.all(wolken.filter(w => w.soort === 'onthul').map(w => w.el.decode().catch(() => {})));
  Promise.race([klaar, new Promise(r => setTimeout(r, 2500))]).then(() => {
    start = performance.now();
    document.body.classList.remove('laden');
  });
  start = performance.now();
  requestAnimationFrame(lus);
})();
