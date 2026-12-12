/* =========================================================
   EDITIE 5 — From earth to space
   Scrollen = stijgen. Geen diavoorstelling, maar één doorlopende reis:
   - de lucht is één kleurverloop dat bij elke pixel scroll verandert
   - de grond zakt onder je weg
   - wolken (uit je eigen foto's geknipt) schuiven op verschillende
     dieptes voorbij: je vliegt erdoorheen
   - boven de wolken ligt de wolkenzee onder je en zakt ze verder weg
   - de lucht wordt zwart, er flitst even noorderlicht, dan sterren
   ========================================================= */

(() => {
  'use strict';

  const canvas = document.getElementById('reis');
  const ctx = canvas.getContext('2d');
  const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // De reis start ONDERAAN de pagina: naar boven scrollen = stijgen, naar beneden = dalen.
  // Elke bezoek begint dus op de grond, helemaal onderaan.
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const naarDeGrond = () => window.scrollTo(0, document.documentElement.scrollHeight);
  naarDeGrond();
  window.addEventListener('load', naarDeGrond);
  window.addEventListener('pageshow', naarDeGrond);

  /* ---------- De reis in fases (0 = grond, 1 = ruimte) ---------- */
  const FASE = {
    grondWeg: 0.11,                       // tegen dan is de grond onder je verdwenen
    wolkjesVan: 0.015, wolkjesTot: 0.31,  // losse wolken in de lage lucht
    laagVan: 0.29, laagMidden: 0.38, laagTot: 0.45,   // door de wolkenlaag heen
    zeeVan: 0.35, zeeWeg: 0.86,           // de wolkenzee onder je
    sluierVan: 0.47, sluierTot: 0.64,     // dunne, hoge sluierwolken
    ruimteVan: 0.6,                       // vanaf hier scrol je door de foto's van de ruimte
  };

  // De ruimte: foto's die BOVEN ELKAAR liggen (van onder naar boven). Je scrolt er doorheen.
  // uitsnede = [x, y, breedte, hoogte] als deel van de foto; spiegel = horizontaal omdraaien
  const RUIMTE = [
    { bron: 'noorderlicht', dekking: 0.7 },   // iets zachter, zodat het niet te fel is in de blauwe lucht
    { bron: 'sterren' },
    { bron: 'sterren', uitsnede: [0, 0, 0.62, 0.6], spiegel: true },   // sterrenhemel zonder komeet
  ];
  const RUIMTE_HOOGTE = 1.5;     // elke ruimtefoto is minstens 1,5 schermhoogte hoog
  const RUIMTE_OVERLAP = 0.35;   // deel waarin twee foto's in elkaar overvloeien

  // Kleur van de lucht: [moment, boven, onder] (kleuren gemeten in je foto's)
  const LUCHT = [
    [0.00, [2, 90, 177],   [177, 217, 232]],   // de lucht boven het grasveld
    [0.12, [0, 96, 183],   [125, 188, 232]],
    [0.30, [0, 106, 190],  [160, 205, 240]],
    [0.42, [8, 119, 199],  [195, 222, 245]],   // boven de wolken
    [0.55, [6, 72, 152],   [70, 145, 215]],
    [0.67, [5, 32, 84],    [28, 84, 165]],
    [0.79, [4, 11, 34],    [12, 32, 74]],
    [0.90, [2, 4, 14],     [6, 12, 30]],
    [1.00, [1, 2, 8],      [3, 6, 16]],
  ];

  const BEELDEN = {
    grond: 'img/grond.jpg',
    zee: 'img/boven-de-wolken.jpg',
    sterren: 'img/sterren.jpg',
    noorderlicht: 'img/noorderlicht.jpg',
    wolken: ['a', 'b', 'c', 'd', 'e', 'g', 'i'].map((l) => `img/wolk-${l}.png`),
  };
  const HORIZON_GROND = 0.487;   // waar in de grasfoto de horizon ligt
  const RAND_ZEE = 0.344;        // waar in de wolkenfoto de wolkenzee begint

  /* ---------- Hulpjes ---------- */
  const klem = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const meng = (a, b, t) => a + (b - a) * t;
  const zacht = (a, b, v) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const heuvel = (a, m, b, v) => (v < m ? zacht(a, m, v) : 1 - zacht(m, b, v));
  const naar = (huidig, doel, tau, dt) => huidig + (doel - huidig) * (1 - Math.exp(-dt / tau));
  const mengKleur = (a, b, t) => [meng(a[0], b[0], t), meng(a[1], b[1], t), meng(a[2], b[2], t)];
  const kleur = (c, a = 1) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;

  function toeval(zaad) {
    let s = zaad >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const tussen = (r, a, b) => a + r() * (b - a);

  function luchtKleur(p) {
    for (let i = 0; i < LUCHT.length - 1; i++) {
      const [p0, b0, o0] = LUCHT[i];
      const [p1, b1, o1] = LUCHT[i + 1];
      if (p <= p1) {
        const t = zacht(p0, p1, p);
        return [mengKleur(b0, b1, t), mengKleur(o0, o1, t)];
      }
    }
    const l = LUCHT[LUCHT.length - 1];
    return [l[1], l[2]];
  }

  const laad = (src) => new Promise((klaar) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => klaar(img);
    img.onerror = () => klaar(null);
    img.src = src;
  });

  /* ---------- Maten ---------- */
  let W = 0, H = 0, dpr = 1, eenheid = 1, reisLengte = 1;
  let grond = null, zee = null;   // voorbereide versies met zachte bovenrand
  let img = {};

  function meet() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    eenheid = klem(Math.max(W, H * 1.2) / 1400, 0.5, 1.8);
    reisLengte = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  }

  /* Een foto schalen en de bovenkant laten vervagen, zodat ze opgaat in de lucht */
  function metZachteRand(beeld, randVan, randTot, breedte) {
    const schaal = breedte / beeld.naturalWidth;
    const c = document.createElement('canvas');
    const pix = Math.min(dpr, beeld.naturalWidth / breedte);
    c.width = Math.round(breedte * Math.max(pix, 0.5));
    c.height = Math.round(beeld.naturalHeight * schaal * Math.max(pix, 0.5));
    const g = c.getContext('2d');
    g.drawImage(beeld, 0, 0, c.width, c.height);
    const masker = g.createLinearGradient(0, c.height * randVan, 0, c.height * randTot);
    masker.addColorStop(0, 'rgba(0,0,0,0)');
    masker.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = masker;
    g.fillRect(0, 0, c.width, c.height);
    return { canvas: c, b: breedte, h: beeld.naturalHeight * schaal };
  }

  /* De ruimtefoto's één keer schalen, met zachte randen, en boven elkaar stapelen */
  let ruimte = [], ruimteHoogte = 0;
  function bereidRuimteVoor() {
    ruimte = [];
    let onder = 0;
    RUIMTE.forEach((deel, i) => {
      const bron = img[deel.bron];
      if (!bron) return;
      const [ux, uy, ub, uh] = deel.uitsnede || [0, 0, 1, 1];
      const sx = ux * bron.naturalWidth, sy = uy * bron.naturalHeight;
      const sw = ub * bron.naturalWidth, sh = uh * bron.naturalHeight;
      const schaal = Math.max(W / sw, (H * RUIMTE_HOOGTE) / sh);
      const b = sw * schaal, h = sh * schaal;
      const pix = Math.min(dpr, Math.max(0.5, sw / b * 1.5));
      const c = document.createElement('canvas');
      c.width = Math.round(b * pix);
      c.height = Math.round(h * pix);
      const g = c.getContext('2d');
      if (deel.spiegel) { g.translate(c.width, 0); g.scale(-1, 1); }
      g.drawImage(bron, sx, sy, sw, sh, 0, 0, c.width, c.height);
      g.setTransform(1, 0, 0, 1, 0, 0);
      // zachte onderrand (altijd) en bovenrand (behalve de bovenste foto)
      const laatste = i === RUIMTE.length - 1;
      const masker = g.createLinearGradient(0, 0, 0, c.height);
      masker.addColorStop(0, laatste ? 'rgba(0,0,0,1)' : 'rgba(0,0,0,0)');
      masker.addColorStop(laatste ? 0 : RUIMTE_OVERLAP, 'rgba(0,0,0,1)');
      masker.addColorStop(1 - RUIMTE_OVERLAP, 'rgba(0,0,0,1)');
      masker.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalCompositeOperation = 'destination-in';
      g.fillStyle = masker;
      g.fillRect(0, 0, c.width, c.height);
      if (ruimte.length) onder -= ruimte[ruimte.length - 1].h * RUIMTE_OVERLAP;
      ruimte.push({ canvas: c, b, h, onder, dekking: deel.dekking ?? 1 });
      onder += h;
    });
    ruimteHoogte = onder;
  }

  function bereidVoor() {
    bereidRuimteVoor();
    if (img.grond) {
      // breed genoeg voor het scherm, en hoog genoeg zodat het gras de onderkant vult
      const breedte = Math.max(W, (H * 0.55) / (1 - HORIZON_GROND) * (img.grond.naturalWidth / img.grond.naturalHeight));
      grond = metZachteRand(img.grond, HORIZON_GROND - 0.22, HORIZON_GROND - 0.02, breedte);
    }
    if (img.zee) {
      const breedte = Math.max(W * 1.25, H * 1.6 * (img.zee.naturalWidth / img.zee.naturalHeight));
      zee = metZachteRand(img.zee, RAND_ZEE - 0.12, RAND_ZEE + 0.08, breedte);
    }
  }

  /* ---------- De wolken die voorbij schuiven ---------- */
  const wolken = [];
  (function maakWolken() {
    const r = toeval(2026);
    const voeg = (aantal, van, tot, dieptes, grootte, extra = {}) => {
      for (let i = 0; i < aantal; i++) {
        const t = extra.midden ? (r() + r() + r()) / 3 : r();
        wolken.push({
          hoogte: meng(van, tot, t),
          diepte: tussen(r, dieptes[0], dieptes[1]),
          x: tussen(r, -0.2, 1.2),
          beeld: Math.floor(r() * BEELDEN.wolken.length),
          grootte: tussen(r, grootte[0], grootte[1]),
          plat: extra.plat ? tussen(r, 0.35, 0.55) : tussen(r, 0.9, 1.05),
          dekking: extra.dekking ?? 1,
          spiegel: r() > 0.5,
          drift: tussen(r, 5, 14),
        });
      }
    };
    voeg(26, FASE.wolkjesVan, FASE.wolkjesTot, [0.12, 0.9], [0.35, 0.8]);           // losse stapelwolken
    voeg(46, FASE.laagVan, FASE.laagTot, [0.3, 2.4], [0.7, 1.6], { midden: true });  // de wolkenlaag
    voeg(16, FASE.sluierVan, FASE.sluierTot, [0.18, 0.45], [0.8, 1.4], { plat: true, dekking: 0.35 });  // hoge sluiers
    wolken.sort((a, b) => a.diepte - b.diepte);   // verre wolken eerst
  })();

  /* ---------- Tekenen ---------- */
  let p = 0;
  let eersteBeeld = true;   // het eerste beeld meteen juist, zonder van de ruimte naar beneden te glijden
  let vorige = performance.now();

  function teken(nu) {
    const dt = Math.min(0.05, (nu - vorige) / 1000);
    vorige = nu;
    const t = nu / 1000;

    // onderaan = 0 (grond), bovenaan = 1 (ruimte)
    const doel = klem(1 - window.scrollY / reisLengte);
    p = (minderBeweging || eersteBeeld) ? doel : naar(p, doel, 0.18, dt);
    eersteBeeld = false;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 1. De lucht: één doorlopend verloop
    const [boven, onder] = luchtKleur(p);
    const lucht = ctx.createLinearGradient(0, 0, 0, H);
    lucht.addColorStop(0, kleur(boven));
    lucht.addColorStop(1, kleur(onder));
    ctx.fillStyle = lucht;
    ctx.fillRect(0, 0, W, H);

    // 2. De ruimte: de gestapelde foto's schuiven naar beneden terwijl je stijgt
    if (ruimte.length && p > FASE.ruimteVan - 0.01) {
      const q = klem((p - FASE.ruimteVan) / (1 - FASE.ruimteVan));
      const basis = q * ruimteHoogte;   // onderkant van de stapel: van bovenrand scherm (0) tot helemaal binnen beeld
      ctx.globalCompositeOperation = 'screen';
      for (const deel of ruimte) {
        const y = basis - (deel.onder + deel.h);
        if (y > H || y + deel.h < 0) continue;
        ctx.globalAlpha = deel.dekking;
        ctx.drawImage(deel.canvas, (W - deel.b) / 2, y, deel.b, deel.h);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    // 4. De wolkenzee onder je: verschijnt in de wolkenlaag en zakt daarna weg
    const zeeZicht = zacht(FASE.zeeVan, FASE.laagMidden + 0.02, p) * (1 - zacht(FASE.zeeWeg - 0.12, FASE.zeeWeg, p));
    if (zee && zeeZicht > 0.002) {
      const q = klem((p - FASE.laagMidden) / (FASE.zeeWeg - FASE.laagMidden));
      const schaal = meng(1.05, 0.72, Math.pow(q, 0.8));          // hoe hoger je bent, hoe verder de zee
      const randY = meng(H * 0.42, H * 0.9, Math.pow(q, 0.9));    // waar de bovenrand van de zee staat
      const b = zee.b * schaal, h = zee.h * schaal;
      const y = randY - h * RAND_ZEE;
      const drijf = minderBeweging ? 0 : Math.sin(t / 80) * W * 0.03;
      ctx.globalAlpha = zeeZicht;
      ctx.drawImage(zee.canvas, (W - b) / 2 + drijf, y, b, h);
      // de atmosfeer legt een steeds dikkere, donkere laag over de zee
      ctx.globalAlpha = zeeZicht * meng(0, 0.75, zacht(0.45, 0.85, p));
      const waas = ctx.createLinearGradient(0, randY - H * 0.12, 0, randY + H * 0.2);
      waas.addColorStop(0, kleur(onder, 0));
      waas.addColorStop(1, kleur(onder, 1));
      ctx.fillStyle = waas;
      ctx.fillRect(0, randY - H * 0.12, W, H);
      ctx.globalAlpha = 1;
    }

    // 5. De grond: zakt onder je weg
    if (grond && p < FASE.grondWeg + 0.01) {
      const q = klem(p / FASE.grondWeg);
      const horizonStart = H * 0.6;
      const horizonY = horizonStart + Math.pow(q, 1.15) * (H - horizonStart + H * 0.04);
      const y = horizonY - grond.h * HORIZON_GROND;
      ctx.drawImage(grond.canvas, (W - grond.b) / 2, y, grond.b, grond.h);
      // de ruimte onder de foto opvullen (nodig op hoge gsm-schermen)
      if (y + grond.h < H) {
        ctx.fillStyle = '#2e5a1a';
        ctx.fillRect(0, y + grond.h - 1, W, H - (y + grond.h) + 1);
      }
    }

    // 6. Voorbij schuivende wolken: hoe dichterbij, hoe groter en hoe sneller
    for (const w of wolken) {
      const beeld = img.wolken?.[w.beeld];
      if (!beeld) continue;
      if (!minderBeweging) w.x += (w.drift * (0.3 + w.diepte) * dt) / Math.max(W, 1);
      const breedte = beeld.naturalWidth * w.grootte * eenheid * (0.25 + w.diepte * 0.75);
      const hoogte = breedte * (beeld.naturalHeight / beeld.naturalWidth) * w.plat;
      const marge = breedte / W + 0.1;
      if (w.x > 1 + marge) w.x = -marge;

      const y = H * 0.42 - (w.hoogte - p) * reisLengte * w.diepte * 0.55;
      if (y < -hoogte || y > H + hoogte) continue;

      // verre wolken iets vager in de lucht, dichtbij helder wit
      // boven de atmosfeer zijn er geen wolken meer
      const hoogteZicht = 1 - zacht(0.6, 0.7, p);
      if (hoogteZicht <= 0) continue;
      ctx.globalAlpha = w.dekking * meng(0.75, 1, klem(w.diepte)) * hoogteZicht;
      const x = w.x * W - breedte / 2;
      if (w.spiegel) {
        ctx.save();
        ctx.translate(x + breedte, y - hoogte / 2);
        ctx.scale(-1, 1);
        ctx.drawImage(beeld, 0, 0, breedte, hoogte);
        ctx.restore();
      } else {
        ctx.drawImage(beeld, x, y - hoogte / 2, breedte, hoogte);
      }
    }
    ctx.globalAlpha = 1;

    // 7. Midden in de wolkenlaag: alles wit en zacht
    const inWolk = 0.82 * Math.exp(-Math.pow((p - FASE.laagMidden) / 0.028, 2));
    if (inWolk > 0.01) {
      const mist = ctx.createLinearGradient(0, 0, 0, H);
      mist.addColorStop(0, `rgba(235, 244, 252, ${inWolk * 0.85})`);
      mist.addColorStop(0.5, `rgba(255, 255, 255, ${inWolk})`);
      mist.addColorStop(1, `rgba(235, 244, 252, ${inWolk * 0.85})`);
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, W, H);
    }

    requestAnimationFrame(teken);
  }

  /* ---------- Start ---------- */
  meet();
  Promise.all([
    laad(BEELDEN.grond), laad(BEELDEN.zee), laad(BEELDEN.sterren), laad(BEELDEN.noorderlicht),
    Promise.all(BEELDEN.wolken.map(laad)),
  ]).then(([g, z, s, n, w]) => {
    img = { grond: g, zee: z, sterren: s, noorderlicht: n, wolken: w.filter(Boolean) };
    bereidVoor();
    let breedte = W, hoogte = H;
    window.addEventListener('resize', () => {
      meet();
      // op gsm verandert de hoogte als de adresbalk wegschuift: dan niet alles opnieuw voorbereiden
      if (W !== breedte || Math.abs(H - hoogte) > hoogte * 0.15) {
        bereidVoor();
        breedte = W;
        hoogte = H;
      }
    });
  });
  // al tekenen terwijl de foto's laden (de lucht is er meteen)
  requestAnimationFrame((nu) => { vorige = nu; teken(nu); });
})();
