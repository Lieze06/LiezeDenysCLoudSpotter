/* =========================================================
   VOORPAGINA — een levende lucht
   Zoals cumuluswolken op een zomerdag:
   - drijven:  elke wolk drijft traag en onregelmatig als geheel
   - vorm:     de contouren veranderen héél langzaam, bijna onmerkbaar
   - wind:     de muis (of je vinger) duwt de wolken opzij,
               zonder wiebelen of stuiteren
   - terug:    zonder wind drijven ze rustig terug naar hun plek
   - klik:     de wolk lost op, daarna ga je naar de editie
   ========================================================= */

(() => {
  'use strict';

  /* ---------- Instellingen: hier kun je alles bijregelen ---------- */
  const INSTELLINGEN = {
    drijven: {
      afstand: 16,           // px (op ontwerpformaat): hoe ver een wolk rond haar plek dwaalt
      traag: 26,             // seconden voor één grote, trage beweging
      onrust: 0.22,          // aandeel kleine, onregelmatige verschuivingen (0 = geen)
    },
    wind: {
      bereik: 300,           // px (op ontwerpformaat) waarbinnen de muis voelbaar is
      duw: 1.1,              // hoe hard de wolk opzij wordt geduwd
      meesleuren: 0.10,      // hoeveel de wolk mee drijft in de richting van de muis
      hoverVersterking: 1.5, // extra effect als je óp de wolk zit
      maxUitwijking: 110,    // px (op ontwerpformaat): verder wordt een wolk niet weggeduwd
      terugdrijven: 4.5,     // seconden: hoe traag een wolk terugkeert als de wind wegvalt
    },
    volgen: 0.9,             // seconden: traagheid waarmee de wolk haar doel volgt (geen veer → geen stuiteren)
    rek: 0.05,               // maximale uitrekking in de windrichting (5 %)
    rand: {
      vervorming: 5,         // hoe ver de randen mogen verschuiven (px) — klein houden
      frequentie: 0.0065,    // grootte van de "bobbels" in de rand
      verandering: 0.035,    // hoe sterk de vorm verandert (3,5 %)
      periode: 55,           // seconden voor één trage vormverandering
      elkeNFrames: 4,        // de randen maar af en toe bijwerken (traag genoeg, spaart rekenkracht)
    },
    vertrekDuur: 780,        // ms tussen klik en naar de editie gaan
  };

  /* ---------- Opzet ---------- */
  const lucht = document.getElementById('lucht');
  const filterDefs = document.getElementById('wolkfilters');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const minderBewegingQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let minderBeweging = minderBewegingQuery.matches;
  let randenAan = !minderBeweging;
  let vertrekt = false;

  // De "wind": positie en snelheid van muis of vinger
  const wind = { x: -9999, y: -9999, vx: 0, vy: 0, actief: false, laatsteTijd: 0 };

  // Schaal van het scherm t.o.v. het ontwerp (1280 × 1024)
  let schaal = 1;
  let schermB = window.innerWidth;
  let schermH = window.innerHeight;

  // Voorspelbaar "toeval" per wolk, zodat elke wolk een eigen karakter houdt
  function toeval(zaad) {
    let s = zaad * 9301 + 49297;
    return () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }
  const tussen = (r, a, b) => a + r() * (b - a);

  /* Vloeiende ruis: willekeurige punten, zacht met elkaar verbonden.
     Geeft onregelmatige beweging in plaats van een regelmatige golf. */
  function maakRuis(r) {
    const punten = Array.from({ length: 64 }, () => r() * 2 - 1);
    return (t) => {
      const i = Math.floor(t);
      const f = t - i;
      const zacht = f * f * f * (f * (f * 6 - 15) + 10);   // smootherstep: geen knikken
      const a = punten[((i % 64) + 64) % 64];
      const b = punten[(((i + 1) % 64) + 64) % 64];
      return a + (b - a) * zacht;
    };
  }

  // Afvlakking die onafhankelijk is van de framerate (tau in seconden)
  const naar = (huidig, doel, tau, dt) => huidig + (doel - huidig) * (1 - Math.exp(-dt / tau));

  /* ---------- Een wolk klaarmaken ---------- */
  function maakWolk(el) {
    const nr = Number(el.dataset.editie);
    const r = toeval(nr * 17 + 3);

    const wolk = {
      el,
      beeld: el.querySelector('.wolk__beeld'),
      nr,
      thuisX: 0, thuisY: 0, breedte: 0, hoogte: 0,
      ox: 0, oy: 0,              // huidige verschuiving
      windX: 0, windY: 0,        // opgebouwde verschuiving door de wind
      vx: 0, vy: 0,              // gemeten snelheid (voor het uitrekken)
      rek: 0, rekX: 1, rekY: 0,
      actief: false,
      ruisX: maakRuis(r), ruisY: maakRuis(r),
      ruisKleinX: maakRuis(r), ruisKleinY: maakRuis(r),
      tijdVerschil: tussen(r, 0, 60),
      tempo: tussen(r, 0.8, 1.25),
      rand: { fase1: tussen(r, 0, Math.PI * 2), fase2: tussen(r, 0, Math.PI * 2) },
    };

    maakRandFilter(wolk, r);
    koppelInteractie(wolk);
    return wolk;
  }

  /* Elke wolk krijgt een eigen filter dat de randen héél licht vervormt */
  function maakRandFilter(wolk, r) {
    const id = `vervorm-${wolk.nr}`;
    const filter = document.createElementNS(SVG_NS, 'filter');
    filter.setAttribute('id', id);
    filter.setAttribute('x', '-10%');
    filter.setAttribute('y', '-10%');
    filter.setAttribute('width', '120%');
    filter.setAttribute('height', '120%');
    filter.setAttribute('color-interpolation-filters', 'sRGB');

    const turb = document.createElementNS(SVG_NS, 'feTurbulence');
    turb.setAttribute('type', 'fractalNoise');
    turb.setAttribute('numOctaves', '1');
    turb.setAttribute('seed', String(Math.round(tussen(r, 1, 999))));
    turb.setAttribute('baseFrequency', INSTELLINGEN.rand.frequentie);
    turb.setAttribute('result', 'ruis');

    const disp = document.createElementNS(SVG_NS, 'feDisplacementMap');
    disp.setAttribute('in', 'SourceGraphic');
    disp.setAttribute('in2', 'ruis');
    disp.setAttribute('scale', INSTELLINGEN.rand.vervorming);
    disp.setAttribute('xChannelSelector', 'R');
    disp.setAttribute('yChannelSelector', 'G');
    disp.setAttribute('result', 'vervormd');

    // een lichte vervaging houdt de randen zacht en "fluffy"
    const zacht = document.createElementNS(SVG_NS, 'feGaussianBlur');
    zacht.setAttribute('in', 'vervormd');
    zacht.setAttribute('stdDeviation', '0.8');

    filter.append(turb, disp, zacht);
    filterDefs.append(filter);

    wolk.rand.turbulentie = turb;
    wolk.rand.verplaatsing = disp;
    wolk.rand.url = `url(#${id})`;
    if (randenAan) wolk.beeld.style.filter = wolk.rand.url;
  }

  /* ---------- Hover, focus, aanraken en klikken ---------- */
  function zetActief(wolk, aan) {
    wolk.actief = aan;
    wolk.el.classList.toggle('is-actief', aan);
  }

  let gesleept = false;      // voorkomt dat een windbeweging met de vinger per ongeluk een klik wordt
  let startX = 0, startY = 0;

  function koppelInteractie(wolk) {
    const { el } = wolk;

    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'touch') zetActief(wolk, true);
    });
    el.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch' && document.activeElement !== el) zetActief(wolk, false);
    });
    el.addEventListener('focus', () => zetActief(wolk, true));
    el.addEventListener('blur', () => { if (!el.matches(':hover')) zetActief(wolk, false); });

    el.addEventListener('click', (e) => {
      // Ctrl/Cmd-klik of middelste knop: gewoon in een nieuw tabblad openen
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      if (gesleept) return;
      vertrek(wolk);
    });
  }

  function vertrek(wolk) {
    if (vertrekt) return;
    vertrekt = true;
    zetActief(wolk, true);
    wolk.el.classList.add('is-vertrek');
    lucht.classList.add('is-vertrek');

    // De andere wolken drijven zachtjes opzij, alsof er een windvlaag doorheen gaat
    wolken.forEach((ander) => {
      if (ander === wolk) return;
      const dx = (ander.thuisX + ander.ox) - (wolk.thuisX + wolk.ox);
      const dy = (ander.thuisY + ander.oy) - (wolk.thuisY + wolk.oy);
      const d = Math.hypot(dx, dy) || 1;
      const afstand = (minderBeweging ? 8 : 45) * schaal;
      ander.windX += (dx / d) * afstand;
      ander.windY += (dy / d) * afstand;
    });

    const duur = minderBeweging ? 180 : INSTELLINGEN.vertrekDuur;
    setTimeout(() => { window.location.href = wolk.el.href; }, duur);
  }

  // Terugkomen met de terugknop van de browser: alles weer normaal
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    vertrekt = false;
    lucht.classList.remove('is-vertrek');
    wolken.forEach((w) => {
      w.el.classList.remove('is-vertrek');
      zetActief(w, false);
    });
  });

  /* ---------- De wind volgen ---------- */
  function volgWind(e) {
    const nu = performance.now();
    const dt = Math.max(8, nu - (wind.laatsteTijd || nu - 16));
    if (wind.actief) {
      const f = 16.67 / dt;
      // afgevlakte snelheid in px per frame
      wind.vx = wind.vx * 0.7 + (e.clientX - wind.x) * f * 0.3;
      wind.vy = wind.vy * 0.7 + (e.clientY - wind.y) * f * 0.3;
    }
    wind.x = e.clientX;
    wind.y = e.clientY;
    wind.laatsteTijd = nu;
    wind.actief = true;
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      if (!wind.actief) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) gesleept = true;
      volgWind(e);
      // de wolk onder je vinger wordt scherp (alternatief voor hover)
      const onder = document.elementFromPoint(e.clientX, e.clientY)?.closest('.wolk');
      wolken.forEach((w) => zetActief(w, w.el === onder));
      return;
    }
    volgWind(e);
  }, { passive: true });

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    gesleept = false;
    startX = e.clientX;
    startY = e.clientY;
    wind.x = e.clientX;
    wind.y = e.clientY;
    wind.vx = wind.vy = 0;
    wind.actief = true;
    const onder = e.target.closest('.wolk');
    wolken.forEach((w) => zetActief(w, w.el === onder));
  }, { passive: true });

  const loslaten = (e) => {
    if (e.pointerType !== 'touch') return;
    wind.actief = false;
    // even scherp laten, dan weer wazig
    setTimeout(() => {
      if (vertrekt) return;
      wolken.forEach((w) => { if (document.activeElement !== w.el) zetActief(w, false); });
    }, 500);
  };
  window.addEventListener('pointerup', loslaten);
  window.addEventListener('pointercancel', loslaten);

  // Muis verlaat het venster: de wind gaat liggen
  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget && e.pointerType !== 'touch') wind.actief = false;
  });

  /* ---------- Maten opnieuw bepalen bij een ander schermformaat ---------- */
  function meet() {
    schermB = window.innerWidth;
    schermH = window.innerHeight;
    const rechtop = schermB / schermH < 0.8;
    schaal = rechtop ? schermB / 620 : Math.min(schermB, schermH * 1.25) / 1280;
    schaal = Math.max(0.35, Math.min(schaal, 2));

    wolken.forEach((w) => {
      // offsetLeft/Top = het middelpunt (de wolk is met translate -50% gecentreerd)
      w.thuisX = w.el.offsetLeft;
      w.thuisY = w.el.offsetTop;
      w.breedte = w.el.offsetWidth;
      w.hoogte = w.el.offsetHeight;
    });
  }

  /* ---------- De animatielus ---------- */
  const TAU = Math.PI * 2;
  let vorige = performance.now();
  let frame = 0;

  // Prestaties bewaken: als het toestel het niet bijhoudt, gaan de randfilters uit
  let meetFrames = 0, meetTijd = 0;

  function lus(nu) {
    const dtMs = Math.min(50, nu - vorige);
    vorige = nu;
    const dt = dtMs / 1000;                 // seconden sinds het vorige frame
    const f = dtMs / 16.67;                 // 1 = één frame bij 60 fps
    const t = nu / 1000;
    frame++;

    if (randenAan && meetFrames < 150 && frame > 30) {
      meetFrames++;
      meetTijd += dtMs;
      if (meetFrames === 150 && meetTijd / meetFrames > 26) zetRanden(false);
    }

    const D = INSTELLINGEN.drijven;
    const W = INSTELLINGEN.wind;
    const bewegingsFactor = minderBeweging ? 0.3 : 1;

    // de wind gaat vanzelf liggen als de muis stilstaat
    wind.vx *= Math.pow(0.85, f);
    wind.vy *= Math.pow(0.85, f);

    for (const w of wolken) {
      // 1. Drijven: trage, onregelmatige baan (ruis i.p.v. een regelmatige golf)
      const tt = t * w.tempo + w.tijdVerschil;
      const groot = tt / D.traag;
      const klein = tt / (D.traag * 0.3);
      const afstand = D.afstand * schaal * bewegingsFactor;
      const drijfX = afstand * ((1 - D.onrust) * w.ruisX(groot) + D.onrust * w.ruisKleinX(klein));
      const drijfY = afstand * 0.6 * ((1 - D.onrust) * w.ruisY(groot + 17) + D.onrust * w.ruisKleinY(klein + 31));

      // 2. Wind: de wolk wordt opzij geduwd en houdt die verschuiving even vast
      if (wind.actief && !vertrekt) {
        const dx = (w.thuisX + w.ox) - wind.x;
        const dy = (w.thuisY + w.oy) - wind.y;
        const d = Math.hypot(dx, dy) || 1;
        const bereik = W.bereik * schaal * (w.actief ? 1.15 : 1);
        if (d < bereik) {
          const nabij = 1 - d / bereik;
          const sterkte = nabij * nabij * (w.actief ? W.hoverVersterking : 1) * bewegingsFactor;
          w.windX += ((dx / d) * W.duw * schaal + wind.vx * W.meesleuren) * sterkte * f;
          w.windY += ((dy / d) * W.duw * schaal + wind.vy * W.meesleuren) * sterkte * f;
        }
      }

      // Nooit verder dan de maximale uitwijking
      const max = W.maxUitwijking * schaal;
      const uit = Math.hypot(w.windX, w.windY);
      if (uit > max) {
        w.windX *= max / uit;
        w.windY *= max / uit;
      }

      // Zonder wind: rustig en geleidelijk terugdrijven
      w.windX = naar(w.windX, 0, W.terugdrijven, dt);
      w.windY = naar(w.windY, 0, W.terugdrijven, dt);

      // 3. Doel = drijfbaan + wind, binnen het scherm
      const marge = 0.42;
      const doelX = Math.min(Math.max(drijfX + w.windX, w.breedte * marge - w.thuisX), schermB - w.breedte * marge - w.thuisX);
      const doelY = Math.min(Math.max(drijfY + w.windY, w.hoogte * marge - w.thuisY), schermH - w.hoogte * marge - w.thuisY);

      // 4. Volgen zonder veer: de wolk glijdt naar haar doel en schiet er nooit voorbij
      const vorigeX = w.ox, vorigeY = w.oy;
      w.ox = naar(w.ox, doelX, INSTELLINGEN.volgen, dt);
      w.oy = naar(w.oy, doelY, INSTELLINGEN.volgen, dt);
      if (dt > 0) {
        w.vx = naar(w.vx, (w.ox - vorigeX) / dt, 0.25, dt);   // px per seconde, afgevlakt
        w.vy = naar(w.vy, (w.oy - vorigeY) / dt, 0.25, dt);
      }

      // 5. Licht uitrekken in de windrichting, alleen als de wolk echt geduwd wordt
      const snelheid = Math.hypot(w.vx, w.vy) / schaal;
      const rekDoel = minderBeweging ? 0 : Math.min(INSTELLINGEN.rek, Math.max(0, snelheid - 12) * 0.0009);
      w.rek = naar(w.rek, rekDoel, 0.5, dt);
      if (snelheid > 6) {
        w.rekX = naar(w.rekX, w.vx / (snelheid * schaal), 0.4, dt);
        w.rekY = naar(w.rekY, w.vy / (snelheid * schaal), 0.4, dt);
      }
      const rekHoek = Math.atan2(w.rekY, w.rekX) * (180 / Math.PI);

      w.el.style.transform = `translate3d(${w.ox.toFixed(2)}px, ${w.oy.toFixed(2)}px, 0)`;
      w.beeld.style.transform = w.rek > 0.0005
        ? `rotate(${rekHoek.toFixed(2)}deg) scale(${(1 + w.rek).toFixed(4)}, ${(1 - w.rek * 0.2).toFixed(4)}) rotate(${(-rekHoek).toFixed(2)}deg)`
        : 'none';

      // 6. Vorm: de contouren veranderen héél traag en maar een klein beetje
      if (randenAan && frame % INSTELLINGEN.rand.elkeNFrames === 0) {
        const R = INSTELLINGEN.rand;
        const basis = R.frequentie / Math.max(0.6, schaal);
        const fx = basis * (1 + R.verandering * Math.sin((TAU * t) / R.periode + w.rand.fase1));
        const fy = basis * (1 + R.verandering * Math.sin((TAU * t) / (R.periode * 1.37) + w.rand.fase2));
        w.rand.turbulentie.setAttribute('baseFrequency', `${fx.toFixed(6)} ${fy.toFixed(6)}`);
        w.rand.verplaatsing.setAttribute('scale', (R.vervorming * schaal).toFixed(2));
      }
    }

    requestAnimationFrame(lus);
  }

  function zetRanden(aan) {
    randenAan = aan;
    wolken.forEach((w) => { w.beeld.style.filter = aan ? w.rand.url : 'none'; });
  }

  minderBewegingQuery.addEventListener('change', (e) => {
    minderBeweging = e.matches;
    zetRanden(!minderBeweging);
  });

  /* ---------- Start ---------- */
  const wolken = [...document.querySelectorAll('.wolk')].map(maakWolk);
  meet();
  window.addEventListener('resize', meet);
  requestAnimationFrame(lus);
})();
