/* =========================================================
   EDITIE 1 — Wolken en wind

   WOLKEN: de vorm van het woord (img/wolken.png uit het ontwerp) wordt
   gevuld met honderden zachte wolkenpluimen. Aan de randen zijn ze groter,
   zodat de letters bolle, onregelmatige wolkcontouren krijgen.
   - de letters zweven traag, elk een beetje op zichzelf
   - de muis is wind: pluimen worden in de richting van de muis weggeblazen,
     drijven verder, lossen op, en de letter vormt zich daarna langzaam opnieuw

   WIND: achter de muis verschijnt het woord "Wind" (in jouw lettertype),
   telkens met een andere grootte, draaiing en afstand. Het drijft weg en vervaagt.
   ========================================================= */

(() => {
  'use strict';

  /* ---------- Instellingen ---------- */
  const INSTELLINGEN = {
    woordBreedte: 0.86,      // maximaal deel van de schermbreedte voor "Wolken"
    pluimAfstand: 9,         // afstand tussen pluimen (px bij een woord van 996 px breed)
    drijven: 5,              // hoe ver een letter rond zijn plek zweeft (px)
    windBereik: 130,         // px rond de muis waarin de wind voelbaar is
    windKracht: 0.55,
    losAfstand: 3.2,         // × pluimAfstand: zo ver weggeduwd = de pluim komt los
    vervagen: [1.1, 2.2],    // seconden waarin een losse pluim oplost
    wachtTijd: [0.6, 1.6],   // seconden voor een pluim terugkomt
    herstelTijd: [1.6, 2.8], // seconden waarin een pluim weer volledig verschijnt
    spoor: {
      afstand: [38, 130],    // px tussen twee keer "Wind"
      grootte: [10, 36],     // hoogte van het woord (px): meestal klein
      groot: [50, 72],       // af en toe eens een grote
      grootKans: 0.07,       // hoe vaak een grote (7 %)
      levensduur: [1.8, 3.2],
      maximum: 70,
    },
  };

  // Grenzen van de letters in wolken.png (996 × 275): W, o, l, k, e, n
  const LETTERGRENZEN = [37, 306, 444, 520.5, 674, 803, 960];
  const BEELD_B = 996, BEELD_H = 275;

  /* ---------- Opzet ---------- */
  const canvas = document.getElementById('lucht');
  const ctx = canvas.getContext('2d');
  const windPad = new Path2D(document.getElementById('wind-vorm').getAttribute('d'));
  const WIND_MIDDEN = { x: 1198.8, y: 845.2, h: 29.6 };   // midden en hoogte van "Wind" in het ontwerp
  const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, dpr = 1;
  let woord = { x: 0, y: 0, b: 0, h: 0, schaal: 1 };
  let letters = [];      // { basis: canvas, x, y, b, h, pluimen: [], ruis }
  let pluimSprites = [], schaduwSprite = null;
  let pluimStap = 9;

  const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const tussen = (a, b) => a + Math.random() * (b - a);
  const naar = (h, d, tau, dt) => h + (d - h) * (1 - Math.exp(-dt / tau));

  // Vloeiende ruis voor het trage zweven (onregelmatig, geen golf)
  function maakRuis() {
    const p = Array.from({ length: 48 }, () => Math.random() * 2 - 1);
    return (t) => {
      const i = Math.floor(t), f = t - i, z = f * f * f * (f * (f * 6 - 15) + 10);
      const a = p[((i % 48) + 48) % 48], b = p[(((i + 1) % 48) + 48) % 48];
      return a + (b - a) * z;
    };
  }

  /* ---------- Een zachte wolkenpluim (één keer getekend, daarna hergebruikt) ---------- */
  function maakSprite(kleur, zachtheid) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${kleur}, 1)`);
    grad.addColorStop(zachtheid, `rgba(${kleur}, 0.85)`);
    grad.addColorStop(1, `rgba(${kleur}, 0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  }

  /* ---------- Het woord opbouwen uit pluimen ---------- */
  function bouw(beeld) {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    // grootte en plaats van het woord: in het midden, zoals in het ontwerp
    const ontwerpSchaal = Math.min(W / 1280, H / 1024);
    const b = Math.min(W * INSTELLINGEN.woordBreedte, BEELD_B * ontwerpSchaal * 1.15);
    woord = { b, h: b * BEELD_H / BEELD_B, schaal: b / BEELD_B };
    woord.x = (W - woord.b) / 2;
    woord.y = (H - woord.h) / 2;

    // de vorm uitlezen
    const m = document.createElement('canvas');
    m.width = Math.round(woord.b);
    m.height = Math.round(woord.h);
    const mg = m.getContext('2d');
    mg.drawImage(beeld, 0, 0, m.width, m.height);
    const data = mg.getImageData(0, 0, m.width, m.height).data;
    const binnen = (x, y) => {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= m.width || y >= m.height) return false;
      return data[(y * m.width + x) * 4 + 3] > 128;
    };

    pluimStap = Math.max(4.5, INSTELLINGEN.pluimAfstand * woord.schaal);
    const s = pluimStap;

    letters = [];
    for (let i = 0; i < LETTERGRENZEN.length - 1; i++) {
      const x0 = Math.floor(LETTERGRENZEN[i] * woord.schaal);
      const x1 = Math.ceil(LETTERGRENZEN[i + 1] * woord.schaal);
      // de letter zelf als zachte basis (vult kleine gaatjes tussen de pluimen)
      const basis = document.createElement('canvas');
      basis.width = Math.max(1, x1 - x0);
      basis.height = m.height;
      const bg = basis.getContext('2d');
      bg.filter = `blur(${Math.max(1, s * 0.35)}px)`;
      bg.drawImage(m, x0, 0, x1 - x0, m.height, 0, 0, x1 - x0, m.height);
      letters.push({ basis, x0, pluimen: [], ruisX: maakRuis(), ruisY: maakRuis(), tijd: Math.random() * 40, ox: 0, oy: 0 });
    }

    // pluimen strooien: een raster met wat toeval, grotere pluimen aan de rand
    const richtingen = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
    for (let y = s / 2; y < m.height; y += s * 0.86) {
      for (let x = s / 2; x < m.width; x += s) {
        const px = x + tussen(-0.35, 0.35) * s + ((Math.round(y / s) % 2) ? s / 2 : 0);
        const py = y + tussen(-0.35, 0.35) * s;
        if (!binnen(px, py)) continue;
        const rand = richtingen.some(([dx, dy]) => !binnen(px + dx * s * 1.5, py + dy * s * 1.5));
        const r = rand ? s * tussen(1.25, 1.85) : s * tussen(0.95, 1.4);
        // bij welke letter hoort deze pluim?
        const bx = px / woord.schaal;
        let li = LETTERGRENZEN.findIndex((g, k) => k < LETTERGRENZEN.length - 1 && bx >= g && bx < LETTERGRENZEN[k + 1]);
        if (li < 0) li = bx < LETTERGRENZEN[0] ? 0 : letters.length - 1;
        letters[li].pluimen.push({
          hx: px, hy: py,               // thuispositie in het woord
          x: woord.x + px, y: woord.y + py, vx: 0, vy: 0,   // meteen op de juiste plek
          r, r0: r,
          a: 1,                          // zichtbaarheid
          staat: 'vast',                 // vast | los | weg | terug
          timer: 0, duur: 1,
          rand,
          // tint: bovenaan helder wit, onderaan iets blauwgrijs (zoals echte stapelwolken)
          tint: Math.min(2, Math.floor((py / m.height) * 1.9 + Math.random() * 0.9)),
        });
      }
    }
  }

  /* ---------- De muis (of vinger) als wind ---------- */
  const wind = { x: -9999, y: -9999, vx: 0, vy: 0, actief: false, tijd: 0 };
  const volger = { x: 0, y: 0, vx: 0, vy: 0, klaar: false, afgelegd: 0, volgende: 60 };

  function beweeg(e) {
    const nu = performance.now();
    const dt = Math.max(8, nu - (wind.tijd || nu - 16));
    if (wind.actief) {
      const f = 16.67 / dt;
      wind.vx = wind.vx * 0.6 + (e.clientX - wind.x) * f * 0.4;
      wind.vy = wind.vy * 0.6 + (e.clientY - wind.y) * f * 0.4;
    } else {
      volger.x = e.clientX; volger.y = e.clientY; volger.klaar = true;
    }
    wind.x = e.clientX;
    wind.y = e.clientY;
    wind.tijd = nu;
    wind.actief = true;
  }
  canvas.addEventListener('pointermove', beweeg);
  canvas.addEventListener('pointerdown', (e) => { wind.actief = false; beweeg(e); });
  const stop = () => { wind.actief = false; };
  canvas.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') stop(); });
  canvas.addEventListener('pointercancel', stop);
  canvas.addEventListener('pointerleave', stop);

  /* ---------- Het windspoor ---------- */
  const spoor = [];

  function maakWind(x, y, vx, vy) {
    const S = INSTELLINGEN.spoor;
    const toeval = Math.random();
    const h = Math.random() < S.grootKans
      ? tussen(...S.groot)                                                        // af en toe groot
      : S.grootte[0] + Math.pow(toeval, 1.8) * (S.grootte[1] - S.grootte[0]);     // meestal klein
    const schaal = Math.min(1.2, Math.max(0.6, Math.min(W, H) / 800));
    const zijwaarts = tussen(-1, 1) * 26 * schaal;
    const lengte = Math.hypot(vx, vy) || 1;
    spoor.push({
      x: x + (-vy / lengte) * zijwaarts,
      y: y + (vx / lengte) * zijwaarts,
      vx: minderBeweging ? 0 : vx * 0.12 + tussen(-0.25, 0.25),
      vy: minderBeweging ? 0 : vy * 0.12 + tussen(-0.3, 0.15),
      h: h * schaal,
      hoek: (Math.random() < 0.7 ? tussen(-8, 8) : tussen(-26, 26)) * Math.PI / 180,
      draai: tussen(-0.08, 0.08),
      leeftijd: 0,
      leven: tussen(...S.levensduur) * (minderBeweging ? 0.6 : 1),
      fase: Math.random() * 6.3,
    });
    if (spoor.length > S.maximum) spoor.shift();
  }

  function werkSpoorBij(dt) {
    // de volger loopt de muis achterna: zo verschijnt "Wind" met een kleine vertraging
    if (wind.actief && volger.klaar) {
      const oudX = volger.x, oudY = volger.y;
      volger.x = naar(volger.x, wind.x, 0.09, dt);
      volger.y = naar(volger.y, wind.y, 0.09, dt);
      const stap = Math.hypot(volger.x - oudX, volger.y - oudY);
      volger.vx = (volger.x - oudX) / Math.max(dt * 60, 0.001);
      volger.vy = (volger.y - oudY) / Math.max(dt * 60, 0.001);
      volger.afgelegd += stap;
      if (volger.afgelegd > volger.volgende) {
        volger.afgelegd = 0;
        volger.volgende = tussen(...INSTELLINGEN.spoor.afstand) * (minderBeweging ? 2 : 1);
        maakWind(volger.x, volger.y, volger.vx, volger.vy);
      }
    }
    for (let i = spoor.length - 1; i >= 0; i--) {
      const w = spoor[i];
      w.leeftijd += dt;
      if (w.leeftijd >= w.leven) { spoor.splice(i, 1); continue; }
      if (!minderBeweging) {
        w.x += w.vx * dt * 60;
        w.y += w.vy * dt * 60 + Math.sin(w.leeftijd * 2 + w.fase) * 0.15;
        w.vx *= Math.pow(0.985, dt * 60);
        w.vy *= Math.pow(0.985, dt * 60);
        w.hoek += w.draai * dt;
      }
    }
  }

  function tekenSpoor() {
    ctx.fillStyle = '#ffffff';
    for (const w of spoor) {
      const t = w.leeftijd / w.leven;
      const zicht = Math.min(1, w.leeftijd / 0.18) * (1 - t * t);   // snel verschijnen, traag vervagen
      ctx.save();
      ctx.globalAlpha = 0.85 * zicht;
      ctx.translate(w.x, w.y);
      ctx.rotate(w.hoek);
      const k = w.h / WIND_MIDDEN.h;
      ctx.scale(k, k);
      ctx.translate(-WIND_MIDDEN.x, -WIND_MIDDEN.y);
      ctx.fill(windPad);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- De wolkenletters ---------- */
  function werkWolkenBij(dt, t) {
    const I = INSTELLINGEN;
    const bereik = I.windBereik * Math.max(0.7, woord.schaal * 1.1);
    const snelheid = Math.hypot(wind.vx, wind.vy);
    const losAfstand = I.losAfstand * pluimStap;

    for (const L of letters) {
      // trage, onregelmatige zweefbeweging per letter
      if (!minderBeweging) {
        L.tijd += dt;
        L.ox = L.ruisX(L.tijd / 9) * I.drijven * Math.max(0.6, woord.schaal);
        L.oy = L.ruisY(L.tijd / 11 + 20) * I.drijven * 0.8 * Math.max(0.6, woord.schaal);
      }
      for (const p of L.pluimen) {
        const thuisX = woord.x + p.hx + L.ox;
        const thuisY = woord.y + p.hy + L.oy;

        if (p.staat === 'vast') {
          // wind: hoe dichter de muis, hoe harder de pluim in de windrichting geduwd wordt
          if (wind.actief && snelheid > 0.4) {
            const dx = p.x - wind.x, dy = p.y - wind.y;
            const d = Math.hypot(dx, dy);
            if (d < bereik) {
              const nabij = Math.pow(1 - d / bereik, 2);
              const kracht = nabij * I.windKracht * Math.min(snelheid, 40) * dt * 60;
              if (minderBeweging) {
                p.a = Math.max(0.35, p.a - nabij * dt * 2);    // rustige versie: enkel even vervagen
              } else {
                p.vx += (wind.vx / snelheid) * kracht * 0.9 + (dx / (d || 1)) * kracht * 0.2;
                p.vy += (wind.vy / snelheid) * kracht * 0.9 + (dy / (d || 1)) * kracht * 0.2;
              }
            }
          }
          if (minderBeweging && p.a < 1) p.a = Math.min(1, p.a + dt * 0.5);
          p.x += p.vx * dt * 60;
          p.y += p.vy * dt * 60;
          p.vx *= Math.pow(0.86, dt * 60);
          p.vy *= Math.pow(0.86, dt * 60);
          // te ver weggeblazen: de pluim komt los
          const uit = Math.hypot(p.x - thuisX, p.y - thuisY);
          if (uit > losAfstand) {
            p.staat = 'los';
            p.duur = tussen(...I.vervagen);
            p.timer = 0;
          } else {
            // anders glijdt hij rustig terug, zonder na te wiebelen
            p.x = naar(p.x, thuisX, 0.45, dt);
            p.y = naar(p.y, thuisY, 0.45, dt);
          }
        } else if (p.staat === 'los') {
          // drijft verder met de wind, waaiert uit en lost op
          p.timer += dt;
          p.x += p.vx * dt * 60;
          p.y += p.vy * dt * 60 - 0.06 * dt * 60;
          p.vx = p.vx * Math.pow(0.975, dt * 60) + tussen(-0.04, 0.04);
          p.vy = p.vy * Math.pow(0.975, dt * 60) + tussen(-0.04, 0.04);
          p.r += p.r0 * 0.45 * dt;
          p.a = Math.max(0, 1 - p.timer / p.duur);
          if (p.a <= 0) {
            p.staat = 'weg';
            p.timer = 0;
            p.duur = tussen(...I.wachtTijd);
          }
        } else if (p.staat === 'weg') {
          p.timer += dt;
          const d = Math.hypot(thuisX - wind.x, thuisY - wind.y);
          if (p.timer > p.duur && (!wind.actief || d > bereik * 1.2)) {
            p.staat = 'terug';
            p.timer = 0;
            p.duur = tussen(...I.herstelTijd);
            p.x = thuisX; p.y = thuisY; p.vx = p.vy = 0;
          }
        } else if (p.staat === 'terug') {
          // de letter vormt zich langzaam opnieuw
          p.timer += dt;
          const k = klem(p.timer / p.duur);
          const z = k * k * (3 - 2 * k);
          p.a = z;
          p.r = p.r0 * (0.45 + 0.55 * z);
          p.x = thuisX; p.y = thuisY;
          if (k >= 1) { p.staat = 'vast'; p.r = p.r0; p.a = 1; }
        }
      }
    }
  }

  function tekenWolken() {
    // 1. de zachte basis per letter: vervaagt mee wanneer de letter wegwaait
    for (const L of letters) {
      let som = 0;
      for (const p of L.pluimen) som += (p.staat === 'vast' || p.staat === 'terug') ? p.a : 0;
      const heel = L.pluimen.length ? som / L.pluimen.length : 0;
      if (heel > 0.01) {
        ctx.globalAlpha = Math.pow(heel, 3) * 0.92;
        ctx.drawImage(L.basis, woord.x + L.x0 + L.ox, woord.y + L.oy);
      }
    }
    // 2. schaduwkant van de pluimen (geeft volume en wolkentextuur)
    for (const L of letters) {
      for (const p of L.pluimen) {
        if (p.a <= 0.01) continue;
        const r = p.r * 1.05;
        ctx.globalAlpha = p.a * (p.staat === 'los' ? 0.25 : 0.42);
        ctx.drawImage(schaduwSprite, p.x - r, p.y - r + p.r0 * 0.28, r * 2, r * 2);
      }
    }
    // 3. de witte pluimen zelf (eerst de donkere onderkant, dan de heldere toppen)
    for (let tint = 2; tint >= 0; tint--) for (const L of letters) {
      for (const p of L.pluimen) {
        if (p.tint !== tint) continue;
        if (p.a <= 0.01) continue;
        ctx.globalAlpha = p.a * (p.staat === 'los' ? 0.8 : 1);
        ctx.drawImage(pluimSprites[p.tint], p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- De lus ---------- */
  let vorige = performance.now();
  function lus(nu) {
    const dt = Math.min(0.05, (nu - vorige) / 1000);
    vorige = nu;
    wind.vx *= Math.pow(0.85, dt * 60);
    wind.vy *= Math.pow(0.85, dt * 60);

    werkSpoorBij(dt);
    werkWolkenBij(dt, nu / 1000);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    tekenSpoor();      // de wind waait achter de wolken
    tekenWolken();
    requestAnimationFrame(lus);
  }

  /* ---------- Start ---------- */
  pluimSprites = [maakSprite('255, 255, 255', 0.45), maakSprite('244, 247, 253', 0.45), maakSprite('228, 236, 249', 0.45)];
  schaduwSprite = maakSprite('120, 150, 205', 0.35);
  const beeld = new Image();
  beeld.onload = () => {
    bouw(beeld);
    let breedte = W, hoogte = H;
    window.addEventListener('resize', () => {
      if (canvas.clientWidth !== breedte || Math.abs(canvas.clientHeight - hoogte) > hoogte * 0.15) {
        bouw(beeld);
        breedte = W; hoogte = H;
      } else {
        W = canvas.clientWidth; H = canvas.clientHeight;
        canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
        woord.x = (W - woord.b) / 2;
        woord.y = (H - woord.h) / 2;
      }
    });
    requestAnimationFrame((nu) => { vorige = nu; lus(nu); });
  };
  beeld.src = 'img/wolken.png';
})();
