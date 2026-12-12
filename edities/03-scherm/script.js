/* =========================================================
   EDITIE 3 — De lucht stofzuigen

   Een retro tafelventilator in de lucht:
   - sleep hem waar je wil; de stroomkabel sleept mee (een echte 'touw'-simulatie)
   - toetsen op de voet: uit · 1 · 2 · 3
   - draaiknop: blazen (wolken waaien weg) of zuigen (wolken worden opgezogen)
   - houd de lucht ergens ingedrukt: je maakt een draaikolk die de wolken laat rondtollen
   - er komen altijd nieuwe wolken bij, dus je kan blijven wegblazen
   - op gsm is er geen ventilator: tik op het windknopje en blaas in je gsm (microfoon) om de wolken weg te duwen
   ========================================================= */
(() => {
  'use strict';

  /* ---------- Instellingen ---------- */
  const FOTO = { b: 603, h: 1005 };              // maat van de ventilatorfoto
  const NAAF = { x: 182, y: 356 };               // waar de lucht uit (of in) gaat
  const STEKKER = { x: 556, y: 893 };            // waar de kabel uit de voet komt (net binnen de voet, zodat hij er echt aan vast zit)
  const BLAZEN = [0, 650, 1900, 4200, 7500];      // kracht per stand: uit · 1 · 2 · 3 · turbo (px/s²)
  const ZUIGEN = [0, 320, 900, 2400, 4200];
  const DRAAI = [0, 6, 14, 26, 46];              // toerental bladen per stand (rad/s)
  const WOLKEN_AANTAL = () => (innerWidth < 700 ? 26 : 48);

  // jouw wolkencutouts (dezelfde als op de voorpagina) — [bestand, hoogte/breedte]
  const W_MAP = '../../home/img/wolken/';
  const WOLKBEELDEN = [
    ['e5-a', 263 / 900], ['e5-b', 710 / 620], ['e5-c', 490 / 460], ['e5-d', 500 / 690], ['e5-e', 340 / 810], ['e5-g', 543 / 1100],
    ['vel-1', 485 / 746], ['vel-2', 481 / 875], ['vel-3', 411 / 817], ['vel-4', 385 / 900], ['vel-5', 411 / 900],
    ['vel-6', 324 / 566], ['vel-7', 424 / 789], ['vel-8', 429 / 835], ['vel-9', 357 / 844],
  ].map(([n, v]) => ({ src: `${W_MAP}${n}.webp`, v }));

  /* ---------- Basis ---------- */
  const $ = id => document.getElementById(id);
  const doek = $('wolken'), ctx = doek.getContext('2d');
  const venEl = $('ventilator'), draaiEl = $('draai'), beeldEl = $('beeld');
  const scherp = $('bladenScherp'), wazig = $('bladenWazig');
  const kabelLijn = $('kabelLijn'), kabelGlans = $('kabelGlans'), kabelSchaduw = $('kabelSchaduw');
  const knop = $('knop'), toetsen = [...document.querySelectorAll('.toets')];
  const zakEl = $('zak'), zakWolken = $('zakWolken');
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // op gsm is er geen ventilator: daar kan je enkel blazen (in de microfoon)
  const GSM = matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('gsm', GSM);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const klem = (v, a, b) => Math.min(b, Math.max(a, v));
  let W = innerWidth, H = innerHeight, dpr = 1;

  /* ---------- De ventilator: plaats, grootte, richting ---------- */
  const ven = {
    sc: 0.4, b: 0, h: 0,
    x: 0, y: 0,            // linksboven (scherm)
    doelX: 0, doelY: 0,
    vx: 0, vy: 0,
    kant: 1,               // 1 = blaast naar links (zoals op de foto), -1 = gespiegeld, naar rechts
    spiegel: 1,            // huidige spiegeling (loopt zacht naar kant)
    kanteling: 0,
    stand: 0,              // 0 uit, 1-3
    zuigen: false,
    hoek: 0, toeren: 0,    // bladen
    vast: false,
    opgezogen: 0,
  };

  function maten() {
    W = innerWidth; H = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    doek.width = W * dpr; doek.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const staand = W < H;
    const hoog = staand ? Math.min(H * 0.3, W * 0.75 * FOTO.h / FOTO.b) : Math.min(H * 0.4, 420);   // iets kleiner dan voordien
    ven.sc = hoog / FOTO.h;
    ven.b = FOTO.b * ven.sc; ven.h = FOTO.h * ven.sc;
    venEl.style.width = `${ven.b}px`; venEl.style.height = `${ven.h}px`;
    beeldEl.style.transform = `scale(${ven.sc})`;
    $('kabel').setAttribute('viewBox', `0 0 ${W} ${H}`);
    kabelLijn.style.strokeWidth = Math.max(4, 15 * ven.sc);
    kabelGlans.style.strokeWidth = Math.max(1.2, 4 * ven.sc);
    kabelSchaduw.style.strokeWidth = Math.max(6, 24 * ven.sc);
  }
  function binnenScherm(x, y) {
    return [klem(x, 4, W - ven.b - 4), klem(y, 8, H - ven.h - 4)];
  }
  function startPlek() {
    const staand = W < H;
    [ven.x, ven.y] = binnenScherm(staand ? W * 0.55 - ven.b / 2 : W * 0.64 - ven.b / 2, H - ven.h - H * 0.04);
    ven.doelX = ven.x; ven.doelY = ven.y;
  }

  // een punt van de foto (in fotopixels) → schermpositie (met spiegeling en kanteling)
  function punt(p) {
    const cx = ven.x + ven.b / 2, by = ven.y + ven.h;
    let x = (p.x * ven.sc - ven.b / 2) * ven.spiegel, y = p.y * ven.sc - ven.h;
    const k = ven.kanteling, c = Math.cos(k), s = Math.sin(k);
    return { x: cx + x * c - y * s, y: by + x * s + y * c };
  }
  // in welke richting blaast hij? (naar links, of naar rechts als hij gespiegeld staat)
  const richting = () => ({ x: -ven.kant, y: -0.06 });

  function zetVentilator() {
    // turbo: de hele ventilator trilt van de kracht
    const tr = (ven.tril || 0) * Math.max(1.5, 4 * ven.sc * 2.5);
    const jx = tr ? (Math.random() - 0.5) * tr : 0, jy = tr ? (Math.random() - 0.5) * tr : 0;
    venEl.style.transform = `translate3d(${(ven.x + jx).toFixed(1)}px, ${(ven.y + jy).toFixed(1)}px, 0)`;
    draaiEl.style.transform = `rotate(${ven.kanteling.toFixed(4)}rad) scaleX(${ven.spiegel.toFixed(3)})`;
  }

  /* ---------- Slepen ---------- */
  let greep = null;
  venEl.addEventListener('pointerdown', e => {
    if (e.target.closest('.toets, .knop, .paneel')) return;           // de knoppen zijn geen handvat
    e.preventDefault();
    venEl.setPointerCapture(e.pointerId);
    greep = { dx: e.clientX - ven.x, dy: e.clientY - ven.y, id: e.pointerId };
    ven.vast = true; venEl.classList.add('is-vast');
  });
  venEl.addEventListener('pointermove', e => {
    if (!greep || e.pointerId !== greep.id) return;
    [ven.doelX, ven.doelY] = binnenScherm(e.clientX - greep.dx, e.clientY - greep.dy);
  });
  const los = e => { if (greep && (!e || e.pointerId === greep.id)) { greep = null; ven.vast = false; venEl.classList.remove('is-vast'); } };
  venEl.addEventListener('pointerup', los);
  venEl.addEventListener('pointercancel', los);

  /* ---------- Draaikolk: houd de lucht ingedrukt ---------- */
  const kolk = { x: 0, y: 0, kracht: 0, aan: false, draai: 1, id: null, vx: 0, vy: 0, deeltjes: [] };
  addEventListener('pointerdown', e => {
    if (GSM) return;                                   // op gsm: enkel blazen
    if (e.target.closest('.ventilator, .terug, a, button')) return;
    kolk.aan = true; kolk.id = e.pointerId; kolk.x = e.clientX; kolk.y = e.clientY; kolk.vx = kolk.vy = 0;
    document.body.classList.add('maakt-kolk');
  });
  addEventListener('pointermove', e => {
    if (!kolk.aan || e.pointerId !== kolk.id) return;
    const dx = e.clientX - kolk.x, dy = e.clientY - kolk.y;
    // in rondjes bewegen bepaalt de draairichting
    const kruis = kolk.vx * dy - kolk.vy * dx;
    if (Math.abs(kruis) > 4) kolk.draai += (Math.sign(kruis) - kolk.draai) * 0.15;
    kolk.vx = dx; kolk.vy = dy; kolk.x = e.clientX; kolk.y = e.clientY;
  });
  const kolkLos = e => { if (kolk.aan && e.pointerId === kolk.id) { kolk.aan = false; document.body.classList.remove('maakt-kolk'); } };
  addEventListener('pointerup', kolkLos);
  addEventListener('pointercancel', kolkLos);

  function kolkStap(dt) {
    kolk.kracht = kolk.aan ? Math.min(1, kolk.kracht + dt / 0.7) : Math.max(0, kolk.kracht - dt / 1.4);
    const R = Math.max(W, H) * (W < H ? 0.55 : 0.42) * (0.6 + 0.4 * kolk.kracht), ring = Math.max(W, H) * (W < H ? 0.1 : 0.075);
    const dr = kolk.draai >= 0 ? 1 : -1;
    // luchtdeeltjes die rondtollen (maken de draaikolk zichtbaar)
    const nDeel = Math.round(40 * kolk.kracht);
    while (kolk.deeltjes.length < nDeel) kolk.deeltjes.push({ hk: rnd(0, 6.28), r: rnd(ring * 0.4, R * 0.7), t: 0, leven: rnd(0.8, 1.8), l: rnd(0.25, 0.6) });
    for (let i = kolk.deeltjes.length - 1; i >= 0; i--) {
      const q = kolk.deeltjes[i];
      q.t += dt; q.hk += dr * dt * (2.2 + 3 * ring / Math.max(q.r, 1)); q.r = Math.max(ring * 0.2, q.r - dt * R * 0.12);
      if (q.t > q.leven || i >= nDeel) kolk.deeltjes.splice(i, 1);
    }
    if (kolk.kracht <= 0) return;
    for (const w of wolken) {
      const rx = w.x - kolk.x, ry = w.y - kolk.y, d = Math.hypot(rx, ry) || 1;
      if (d > R) continue;
      const val = Math.pow(1 - d / R, 0.6) * kolk.kracht;
      const tx = -ry / d * dr, ty = rx / d * dr;                       // rondom
      const snel = (90 + 260 * Math.min(1, ring / d)) * (0.7 + w.z * 0.4) * Math.min(1, d / (ring * 0.5));
      const naarRing = (ring - d) * 1.6;                                 // naar een ring rond je vinger (spiraal naar binnen)
      const doelX = tx * snel + rx / d * naarRing, doelY = ty * snel + ry / d * naarRing;
      const k = Math.min(1, dt * 3 * val);
      w.vx += (doelX - w.vx) * k; w.vy += (doelY - w.vy) * k;
      w.inKolk = Math.max(w.inKolk || 0, val);
    }
  }

  /* ---------- Blazen in de gsm (microfoon) ---------- */
  const adem = { aan: false, niveau: 0, vloer: -70, analyser: null, buf: null, ctxA: null };
  const ademKnop = $('adem');
  const isGsm = matchMedia('(pointer: coarse)').matches;
  if (isGsm && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) ademKnop.hidden = false;
  ademKnop.addEventListener('click', async e => {
    e.stopPropagation();
    if (adem.aan) {                                     // nog eens tikken = microfoon weer uit
      adem.aan = false; ademKnop.classList.remove('is-aan');
      try { adem.stroom.getTracks().forEach(t => t.stop()); adem.ctxA.close(); } catch (_) {}
      return;
    }
    try {
      // geen ruisonderdrukking: die zou het blazen net wegfilteren
      const stroomM = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ctxA = new (window.AudioContext || window.webkitAudioContext)();
      const bron = ctxA.createMediaStreamSource(stroomM);
      const an = ctxA.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.3;
      bron.connect(an);
      Object.assign(adem, { aan: true, analyser: an, buf: new Float32Array(an.frequencyBinCount), ctxA, stroom: stroomM, vloer: -70 });
      ademKnop.classList.add('is-aan');
      ademKnop.setAttribute('aria-label', 'Microfoon staat aan: blaas in je gsm (tik om uit te zetten)');
    } catch (_) {
      ademKnop.hidden = true;                           // geen toestemming: knopje gewoon weg
    }
  });
  // hoe hard blaas je? blazen = veel ruis in de lage tonen
  function ademMeten(dt) {
    if (!adem.aan || !adem.analyser) { adem.niveau = Math.max(0, adem.niveau - dt * 3); return; }
    const an = adem.analyser, buf = adem.buf;
    an.getFloatFrequencyData(buf);
    const hz = adem.ctxA.sampleRate / an.fftSize;
    let laag = 0, nl = 0, hoog = 0, nh = 0, logSom = 0, som = 0, nv = 0;
    for (let i = 1; i < buf.length; i++) {
      const f = i * hz, e = Math.pow(10, buf[i] / 10);
      if (f < 500) { laag += e; nl++; } else if (f < 4000) { hoog += e; nh++; }
      if (f > 60 && f < 2500) { logSom += Math.log(e + 1e-14); som += e; nv++; }
    }
    // ruisig (blazen) of met duidelijke tonen (praten, zingen, muziek)?
    const vlak = Math.exp(logSom / Math.max(nv, 1)) / (som / Math.max(nv, 1) + 1e-14);
    const dbLaag = 10 * Math.log10(laag / Math.max(nl, 1) + 1e-12);
    const dbHoog = 10 * Math.log10(hoog / Math.max(nh, 1) + 1e-12);
    // achtergrondgeluid volgen (traag omhoog, snel omlaag)
    adem.vloer += (dbLaag - adem.vloer) * (dbLaag < adem.vloer ? 0.2 : dt * 0.15);
    const boven = dbLaag - adem.vloer;
    // blazen: lage tonen veel luider dan normaal, en ook ruis in de hogere tonen (praten heeft dat minder)
    const doel = klem((boven - 14) / 22, 0, 1) * (dbHoog > adem.vloer - 25 ? 1 : 0.4) * klem((vlak - 0.04) / 0.12, 0, 1);
    adem.vlak = vlak;
    adem.niveau += (doel - adem.niveau) * Math.min(1, dt * (doel > adem.niveau ? 12 : 3));
    ademKnop.style.setProperty('--adem', adem.niveau.toFixed(3));
  }
  // de adem duwt de wolken weg: van onderaan (waar je mond is) naar boven en opzij
  function ademStap(dt) {
    ademMeten(dt);
    if (adem.niveau < 0.03) return;
    const mx = W / 2, my = H + H * 0.15;
    for (const w of wolken) {
      const rx = w.x - mx, ry = w.y - my, d = Math.hypot(rx, ry) || 1;
      const f = 1700 * adem.niveau * (0.5 + w.z * 0.6) * (0.4 + 0.6 * Math.exp(-d / (Math.max(W, H) * 0.9)));
      w.vx += rx / d * f * dt * 1.3; w.vy += ry / d * f * dt;
      w.inKolk = Math.max(w.inKolk || 0, adem.niveau * 0.6);   // even niet terug naar rustig drijven
    }
    // zichtbare windstrepen, en de ventilator draait mee op je adem
    if (Math.random() < adem.niveau * dt * 14 && stroom.length < 80) {
      const hk = -Math.PI / 2 + rnd(-0.75, 0.75);                  // waaiert uit vanaf onderaan
      const sp = rnd(500, 900) * (0.4 + adem.niveau * 0.6);
      stroom.push({ x: mx + Math.cos(hk) * H * 0.2, y: H + 10, vx: Math.cos(hk) * sp, vy: Math.sin(hk) * sp, t: 0, leven: rnd(0.5, 0.9), l: rnd(18, 40), adem: true });
    }
    if (ven.stand === 0) ven.hoek += adem.niveau * dt * 16;
  }

  /* ---------- Bediening ---------- */
  // stand 4 = turbo: nog eens op toets 3 drukken (op gsm: verder tikken op het toetsenpaneel)
  function zetStand(n) {
    ven.stand = n;
    toetsen.forEach(t => t.setAttribute('aria-pressed', String(+t.dataset.stand === Math.min(n, 3))));
    venEl.classList.toggle('is-turbo', n === 4);
    toetsen[3].setAttribute('aria-label', n >= 3 ? (n === 4 ? 'Turbo (nog eens: terug naar stand 3)' : 'Stand 3 (nog eens: turbo)') : 'Stand 3');
  }
  toetsen.forEach(t => t.addEventListener('click', e => {
    e.stopPropagation();
    const n = +t.dataset.stand;
    zetStand(n === 3 && ven.stand === 3 ? 4 : n === 3 && ven.stand === 4 ? 3 : n);
    klik();
  }));
  $('paneel').addEventListener('click', e => { e.stopPropagation(); zetStand((ven.stand + 1) % 5); klik(); });
  knop.addEventListener('click', e => {
    e.stopPropagation();
    ven.zuigen = !ven.zuigen;
    knop.setAttribute('aria-pressed', String(ven.zuigen));
    knop.setAttribute('aria-label', ven.zuigen ? 'Zuigen (klik om te blazen)' : 'Blazen (klik om te zuigen)');
    klik();
  });
  addEventListener('keydown', e => {
    if (e.key >= '0' && e.key <= '4') zetStand(+e.key);
    else if (e.key === ' ' && document.activeElement === document.body) { e.preventDefault(); knop.click(); }
  });
  // een zacht mechanisch klikje
  let audio = null;
  function klik() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(300, t + 0.03);
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.06);
    } catch (_) {}
  }

  /* ---------- De kabel: een slap touw (verlet) ---------- */
  const kabel = { p: [], n: 44, seg: 20 };
  let KABEL_DEMP = 0.95, KABEL_STIJF = 0.05, KABEL_WRIJF = 0.6;
  function kabelAnker() { return { x: W + 30, y: H - Math.max(6, 18 * ven.sc) }; }   // stopcontact net buiten beeld, rechtsonder
  function maakKabel() {
    const a = punt(STEKKER), z = kabelAnker();
    const lengte = Math.hypot(W, H) * 1.16;                     // zo lang dat hij nooit strak komt te staan; de rest ligt op de grond
    kabel.seg = lengte / (kabel.n - 1);
    kabel.p = Array.from({ length: kabel.n }, (_, i) => {
      const t = i / (kabel.n - 1);
      const x = a.x + (z.x - a.x) * t, y = Math.min(H - 6, a.y + (z.y - a.y) * t + Math.sin(t * Math.PI) * 80);
      return { x, y, ox: x, oy: y };
    });
  }
  // het touw rekent altijd in vaste stapjes (anders zwiept het op snelle schermen)
  const KABEL_STAP = 1 / 60;
  let kabelTijd = 0;
  function kabelBijwerken(dt) {
    kabelTijd = Math.min(kabelTijd + dt, KABEL_STAP * 4);
    while (kabelTijd >= KABEL_STAP) { kabelStap(KABEL_STAP); kabelTijd -= KABEL_STAP; }
  }
  function kabelStap(dt) {
    const p = kabel.p, n = p.length, vloer = H - Math.max(4, 7 * ven.sc);
    const g = 2200 * dt * dt;
    for (let i = 1; i < n - 1; i++) {
      const q = p[i];
      const vx = (q.x - q.ox) * KABEL_DEMP, vy = (q.y - q.oy) * KABEL_DEMP;
      q.ox = q.x; q.oy = q.y;
      q.x += vx; q.y += vy + g;
    }
    const a = punt(STEKKER), z = kabelAnker();
    for (let it = 0; it < 14; it++) {
      p[0].x = a.x; p[0].y = a.y; p[n - 1].x = z.x; p[n - 1].y = z.y;
      for (let i = 0; i < n - 1; i++) {
        const q = p[i], r = p[i + 1];
        const dx = r.x - q.x, dy = r.y - q.y, d = Math.hypot(dx, dy) || 0.001;
        const f = (d - kabel.seg) / d * 0.5;
        if (i > 0) { q.x += dx * f; q.y += dy * f; }
        if (i + 1 < n - 1) { r.x -= dx * f; r.y -= dy * f; }
      }
      // stijfheid: de kabel knikt niet scherp (buigt in een vloeiende boog)
      for (let i = 1; i < n - 1; i++) {
        const q = p[i], l = p[i - 1], r = p[i + 1];
        const mx = (l.x + r.x) / 2, my = (l.y + r.y) / 2;
        q.x += (mx - q.x) * KABEL_STIJF; q.y += (my - q.y) * KABEL_STIJF;
      }
      for (let i = 1; i < n - 1; i++) if (p[i].y >= vloer - 0.5) { p[i].y = vloer; p[i].oy = vloer; p[i].ox += (p[i].x - p[i].ox) * KABEL_WRIJF; }   // ligt op de grond, met wrijving
    }
    // het stukje vlak bij de stekker komt mooi uit de voet (niet in een hoek)
    p[1].x += (p[0].x + ven.kant * 34 * ven.sc - p[1].x) * 0.5; p[1].y += (p[0].y + 6 * ven.sc - p[1].y) * 0.5;
  }
  function tekenKabel() {
    const p = kabel.p;
    let d = `M${p[0].x.toFixed(1)},${p[0].y.toFixed(1)}`;
    for (let i = 1; i < p.length - 1; i++) {
      const mx = (p[i].x + p[i + 1].x) / 2, my = (p[i].y + p[i + 1].y) / 2;
      d += ` Q${p[i].x.toFixed(1)},${p[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    d += ` L${p[p.length - 1].x.toFixed(1)},${p[p.length - 1].y.toFixed(1)}`;
    kabelLijn.setAttribute('d', d);
    kabelGlans.setAttribute('d', d);
    kabelGlans.setAttribute('transform', `translate(0 ${(-Math.max(1.2, 4 * ven.sc)).toFixed(1)})`);
    kabelSchaduw.setAttribute('d', d);
    kabelSchaduw.setAttribute('transform', `translate(0 ${(6 * ven.sc).toFixed(1)})`);
  }

  /* ---------- Wolken ---------- */
  const beelden = WOLKBEELDEN.map(w => { const im = new Image(); im.src = w.src; im.decoding = 'async'; return { im, v: w.v }; });
  let wolken = [];
  const MAX_WOLKEN = () => (innerWidth < 700 ? 60 : 95);     // inclusief afgebroken stukken
  function nieuweWolk(rand) {
    const z = rnd(0.35, 1);                                // diepte: ver = klein, traag, iets doorzichtig
    const bld = beelden[Math.floor(Math.random() * beelden.length)];
    const b = (W < H ? W * 0.4 : Math.max(W * 0.16, 160)) * (0.35 + z * 0.7);
    const w = {
      bld, z, b, h: b * bld.v,
      x: 0, y: rnd(0.04, 0.72) * H,
      vx: 0, vy: 0,
      drift: (6 + z * 16) * (Math.random() < 0.85 ? 1 : -0.6),   // de meeste drijven zacht naar rechts
      a: 1, schaal: 1, rek: 1, rekHoek: 0, fase: rnd(0, 6.28), spiegel: Math.random() < 0.5 ? -1 : 1,
      weg: false, opzuig: 0,
      hoek: 0, spin: 0,          // draaien (zuigen, turbo)
      stress: 0, gen: 0,         // hoeveel wind hij al te verduren kreeg; hoe vaak al gebroken
      wind: 0,                   // hoe hard de wind hier nu waait (voor het vervormen)
    };
    if (rand === 'binnen') { w.x = rnd(-0.05, 1.05) * W; w.a = 1; }
    else if (rand === 'ontstaan') { w.x = rnd(0.02, 0.98) * W; w.y = rnd(0.03, 0.8) * H; w.a = 0; w.vx = w.drift; return w; }   // een wolk die zich vormt in de lucht
    else {
      // nieuwe wolken komen geleidelijk vanuit de schermrand
      const kant = rand || (Math.random() < 0.75 ? 'links' : (Math.random() < 0.5 ? 'boven' : 'rechts'));
      if (kant === 'links') w.x = -w.b * 0.6;
      else if (kant === 'rechts') { w.x = W + w.b * 0.6; w.drift = -Math.abs(w.drift) * 0.7; }
      else { w.x = rnd(0.1, 0.9) * W; w.y = -w.h * 0.6; w.vy = 8; }
      w.a = 0;
    }
    w.vx = w.drift;
    return w;
  }
  function vulLucht() {
    wolken = Array.from({ length: WOLKEN_AANTAL() }, () => nieuweWolk('binnen'));
    wolken.sort((a, b) => a.z - b.z);
  }
  let spawnTimer = 0;

  /* --- wolken breken: een stuk van de foto, met een zachte breukrand --- */
  function knipStuk(bron, u0, u1) {
    const im = bron.im, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const sx = Math.floor(u0 * iw), sw = Math.max(4, Math.floor((u1 - u0) * iw));
    const c = document.createElement('canvas');
    const sc = Math.min(1, 420 / sw);                         // stukken hoeven niet groter dan nodig
    c.width = Math.max(4, Math.round(sw * sc)); c.height = Math.max(4, Math.round(ih * sc));
    const g = c.getContext('2d');
    g.drawImage(im, sx, 0, sw, ih, 0, 0, c.width, c.height);
    // zachte, rafelige randen waar hij gebroken is
    g.globalCompositeOperation = 'destination-in';
    const zacht = c.width * 0.22;
    const lg = g.createLinearGradient(0, 0, c.width, 0);
    lg.addColorStop(0, u0 > 0.01 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
    lg.addColorStop(Math.min(0.45, zacht / c.width), 'rgba(0,0,0,1)');
    lg.addColorStop(Math.max(0.55, 1 - zacht / c.width), 'rgba(0,0,0,1)');
    lg.addColorStop(1, u1 < 0.99 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
    g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
    // rafels: een paar zachte hapjes uit de breukrand
    g.globalCompositeOperation = 'destination-out';
    for (const kant of [u0 > 0.01 ? 0 : null, u1 < 0.99 ? c.width : null]) {
      if (kant === null) continue;
      for (let i = 0; i < 5; i++) {
        const r = rnd(0.08, 0.2) * c.height, y = rnd(0.1, 0.9) * c.height;
        const rg = g.createRadialGradient(kant, y, 0, kant, y, r);
        rg.addColorStop(0, 'rgba(0,0,0,.8)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(kant - r, y - r, r * 2, r * 2);
      }
    }
    return { im: c, v: c.height / c.width };
  }
  function breek(w) {
    const n = w.b > 260 && Math.random() < 0.5 ? 3 : 2;
    const sneden = [0];
    for (let i = 1; i < n; i++) sneden.push(i / n + rnd(-0.12, 0.12));
    sneden.push(1);
    const c = Math.cos(w.hoek), s = Math.sin(w.hoek);
    const stukken = [];
    for (let i = 0; i < n; i++) {
      const u0 = sneden[i], u1 = sneden[i + 1];
      const bld = knipStuk(w.bld, u0, u1);
      const b = w.b * (u1 - u0) * w.schaal;
      const lx = ((u0 + u1) / 2 - 0.5) * w.b * w.spiegel * w.schaal;      // waar dit stuk in de wolk zat
      const st = {
        ...w, bld, b, h: b * bld.v * (w.h / w.b) / (w.bld.v || 1),
        x: w.x + lx * c, y: w.y + lx * s,
        vx: w.vx + (lx / Math.max(1, Math.abs(lx))) * rnd(60, 220) * c + rnd(-80, 80),
        vy: w.vy + rnd(-140, 140),
        spin: w.spin + rnd(-1.5, 1.5), stress: 0, gen: w.gen + 1, schaal: 1, breek: false, weg: false,
      };
      st.h = b * bld.v;
      // als hij gespiegeld was, staan de stukken in omgekeerde volgorde: spiegel het beeld mee
      stukken.push(st);
    }
    return stukken;
  }

  /* --- losgewaaide pluimpjes: kleine stukjes wolk die wegschieten --- */
  const pluimBeelden = [];
  function maakPluimBeelden() {
    for (const bld of beelden) {
      const im = bld.im; if (!im.naturalWidth) continue;
      for (let k = 0; k < 2; k++) {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d');
        const r = Math.min(im.naturalWidth, im.naturalHeight) * rnd(0.18, 0.3);
        const cx = rnd(0.3, 0.7) * im.naturalWidth, cy = rnd(0.35, 0.65) * im.naturalHeight;
        g.drawImage(im, cx - r, cy - r, r * 2, r * 2, 0, 0, 64, 64);
        g.globalCompositeOperation = 'destination-in';
        const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        rg.addColorStop(0, 'rgba(0,0,0,1)'); rg.addColorStop(0.55, 'rgba(0,0,0,.8)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
        pluimBeelden.push(c);
      }
    }
  }
  const pluimen = [];
  function nieuwePluim(x, y, vx, vy, grootte, a) {
    if (!pluimBeelden.length || pluimen.length > (W < 700 ? 90 : 170)) return;
    pluimen.push({ spr: pluimBeelden[Math.floor(Math.random() * pluimBeelden.length)], x, y, vx, vy,
      g: grootte, t: 0, leven: rnd(0.7, 1.6), a, hoek: rnd(0, 6.28), spin: rnd(-3, 3) });
  }

  // stromende luchtdeeltjes: maken de luchtstroom zichtbaar
  const stroom = [];

  // turbo: een paar wervelingen die door de lucht zwerven
  const wervels = Array.from({ length: 3 }, (_, i) => ({ fx: rnd(0, 6.28), fy: rnd(0, 6.28), sx: rnd(0.05, 0.11), sy: rnd(0.06, 0.13), draai: i % 2 ? 1 : -1 }));
  let tijdT = 0;

  const STAND_NAAM = ['uit', '1', '2', '3', 'turbo'];

  function wolkStap(dt) {
    tijdT += dt;
    const mond = punt(NAAF), r = richting();
    const rl = Math.hypot(r.x, r.y), dx0 = r.x / rl, dy0 = r.y / rl;
    const kracht = ven.zuigen ? ZUIGEN[ven.stand] : BLAZEN[ven.stand];
    const aan = ven.stand > 0 && Math.abs(ven.toeren) > 2;
    const effect = aan ? klem(Math.abs(ven.toeren) / DRAAI[ven.stand], 0, 1) : 0;   // loopt op met de bladen
    const mondR = 150 * ven.sc;                                                   // 'opening' van de ventilator
    const groot = Math.max(W, H);
    const turbo = ven.stand === 4 ? effect : 0;

    for (const w of wolken) {
      w.fase += dt;
      // klein = licht: kleine wolken vliegen veel harder weg dan grote
      const licht = klem(Math.pow(230 / w.b, 0.7), 0.55, 2.4);
      let ax = (w.drift - w.vx) * 0.35, ay = (Math.sin(w.fase * 0.4) * 3 - w.vy) * 0.35;   // terug naar rustig drijven
      const rx = w.x - mond.x, ry = w.y - mond.y, d = Math.hypot(rx, ry) || 1;
      let doel = 1, wind = 0;

      if (effect > 0 && !ven.zuigen) {
        // BLAZEN: een kegel lucht voor de ventilator (hoe hoger de stand, hoe breder en verder)
        const langs = rx * dx0 + ry * dy0;
        const spreid = [0, 0.42, 0.58, 0.75, 1.15][ven.stand], bereik = [0, 0.55, 0.9, 1.4, 2.4][ven.stand] * groot;
        if (langs > -mondR * 0.5) {
          const dwars = Math.abs(-rx * dy0 + ry * dx0);
          const breed = mondR + Math.max(0, langs) * spreid;
          if (dwars < breed * 1.25) {
            const kegel = Math.pow(klem(1 - dwars / (breed * 1.25), 0, 1), 1.2);
            const ver = Math.exp(-Math.max(0, langs) / bereik);
            const f = kracht * effect * kegel * ver * (0.6 + w.z * 0.5) * licht;
            const zij = (-rx * dy0 + ry * dx0) > 0 ? 1 : -1;
            // wat schommeling in de wind: hij duwt niet strak, hij buldert
            const vlaag = 1 + Math.sin(tijdT * 7 + w.fase * 3) * 0.25 * (ven.stand / 3);
            ax += dx0 * f * vlaag + (-dy0) * zij * f * 0.22;
            ay += dy0 * f * vlaag + (dx0) * zij * f * 0.22;
            wind = f / licht;
          }
        }
      } else if (effect > 0 && ven.zuigen) {
        // ZUIGEN: naar de mond toe; hoe dichter, hoe sneller hij rondtolt en hoe kleiner hij wordt
        const bereik = [0, 0.34, 0.65, 2, 3][ven.stand] * groot;
        if (d < bereik) {
          const dicht01 = 1 - d / bereik;
          const f = kracht * effect * (0.35 + 0.65 * Math.pow(dicht01, 0.6)) * (1 + mondR * 2 / (d + mondR)) * 0.6 * Math.sqrt(licht);
          const draaiK = 0.2 + 1.1 * dicht01 * dicht01;                                  // spiraal: dichterbij = meer rond
          ax += (-rx / d) * f + (ry / d) * f * draaiK * ven.kant;
          ay += (-ry / d) * f + (-rx / d) * f * draaiK * ven.kant;
          w.spin += (ven.kant * (1 + 14 * dicht01 * dicht01) * effect - w.spin) * Math.min(1, dt * 2);
          doel = klem(0.25 + 0.75 * Math.pow(d / (mondR * 7), 0.7), 0.25, 1);
          wind = f;
          const dicht = mondR * 3.5;
          if (d < dicht) {
            // vlak bij de opening: niet meer rondcirkelen, maar recht naar binnen
            const k = d / dicht, ux = -rx / d, uy = -ry / d;
            const radiaal = w.vx * ux + w.vy * uy;
            let tx = w.vx - radiaal * ux, ty = w.vy - radiaal * uy;
            const rem = Math.exp(-dt * 7 * (1 - k));
            tx *= rem; ty *= rem;
            const naarBinnen = Math.max(radiaal, (180 + 700 * (1 - k)) * effect);
            w.vx = tx + ux * naarBinnen; w.vy = ty + uy * naarBinnen;
            ax = 0; ay = 0;
            doel = 0.08 + 0.17 * Math.pow(k, 0.8);
            w.opzuig = 1 - k;
          } else w.opzuig = Math.max(0, w.opzuig - dt);
          if (d < mondR * 0.7) { w.weg = true; opgezogen(w); }
        }
      }
      if (turbo > 0) {
        // TURBO: de hele lucht komt in beweging; wervelingen, alle kanten op
        const tk = turbo * (0.6 + w.z * 0.5) * licht;
        ax += dx0 * 380 * tk * (ven.zuigen ? -0.3 : 1); ay += dy0 * 380 * tk;
        for (const v of wervels) {
          const vx = (0.5 + 0.42 * Math.sin(tijdT * v.sx * 6.28 + v.fx)) * W, vy = (0.5 + 0.4 * Math.sin(tijdT * v.sy * 6.28 + v.fy)) * H;
          const qx = w.x - vx, qy = w.y - vy, qd = Math.hypot(qx, qy) || 1, R = groot * 0.38;
          if (qd < R) {
            const f = 3400 * tk * Math.pow(1 - qd / R, 0.8);
            ax += (-qy / qd) * f * v.draai - qx / qd * f * 0.15; ay += (qx / qd) * f * v.draai - qy / qd * f * 0.15;
          }
        }
        w.spin += (Math.sin(w.fase * 1.7) * 6 * turbo - w.spin) * Math.min(1, dt * 1.5);
        wind = Math.max(wind, 2500 * turbo);
      }
      if (!ven.zuigen || effect === 0) w.opzuig = Math.max(0, w.opzuig - dt * 2);
      w.wind += (wind - w.wind) * Math.min(1, dt * 4);

      w.vx += ax * dt; w.vy += ay * dt;
      const v = Math.hypot(w.vx, w.vy), vmax = 2600 * licht;
      if (v > vmax) { w.vx *= vmax / v; w.vy *= vmax / v; }
      w.x += w.vx * dt; w.y += w.vy * dt;
      w.schaal += (doel - w.schaal) * Math.min(1, dt * 3);
      // draaien: tollen bij zuigen en turbo, en weer rustig rechtop komen als het kalm is
      if (Math.abs(w.spin) < 0.05 && !turbo) w.hoek *= Math.exp(-dt * 0.8);
      w.hoek += w.spin * dt;
      if (!ven.zuigen && !turbo) w.spin *= Math.exp(-dt * 1.2);
      // vervormen: uitrekken in de richting waarin hij vliegt (hoe harder, hoe langer)
      const rekDoel = 1 + klem((v - 60) / 650, 0, 0.85) + w.opzuig * 1.0;   // uitrekken, maar wel pluizig blijven
      w.rek += (rekDoel - w.rek) * Math.min(1, dt * 5);
      if (v > 20) w.rekHoek = Math.atan2(w.vy, w.vx);
      if (w.opzuig > 0.05) w.rekHoek = Math.atan2(mond.y - w.y, mond.x - w.x);

      // breken: grote wolken houden harde wind niet lang vol
      if (w.wind > 1100) w.stress += (w.wind / 1000) * dt; else w.stress = Math.max(0, w.stress - dt * 0.5);
      if (w.stress > 1.3 && w.b > (W < 700 ? 80 : 110) && w.gen < 3 && w.opzuig < 0.3 && wolken.length < MAX_WOLKEN() && w.bld.im.naturalWidth !== 0) w.breek = true;
      // pluimpjes die loskomen bij harde wind
      if (w.wind > 900 && Math.random() < (w.wind / 2500) * dt * 6 * (w.b / 200)) {
        const hk = Math.atan2(w.vy, w.vx);
        nieuwePluim(w.x + rnd(-0.3, 0.3) * w.b, w.y + rnd(-0.3, 0.3) * w.h,
          w.vx * rnd(1.1, 1.6) + Math.cos(hk + rnd(-0.6, 0.6)) * 200, w.vy * rnd(1.1, 1.6) + Math.sin(hk + rnd(-0.6, 0.6)) * 200,
          rnd(0.12, 0.3) * w.b, 0.85 * (0.7 + w.z * 0.3));
      }

      // verschijnen aan de rand
      if (w.a < 1 && !w.weg) w.a = Math.min(1, w.a + dt * 0.8);
      // ver buiten beeld: weg (er komt later een nieuwe)
      const m = Math.max(w.b, w.h) * 1.2 * w.rek;
      if ((w.inKolk || 0) > 0.05) { w.x = klem(w.x, -m, W + m); w.y = klem(w.y, -m, H + m); }   // de draaikolk houdt ze vast
      if (turbo > 0.3 && !ven.zuigen) {
        // turbo: wat er aan de ene kant uit vliegt, komt aan de andere kant terug binnen (de lucht blijft vol chaos)
        if (w.x < -m) w.x = W + m * 0.9; else if (w.x > W + m) w.x = -m * 0.9;
        if (w.y < -m) w.y = H + m * 0.9; else if (w.y > H + m) w.y = -m * 0.9;
      } else if (w.x < -m * 1.5 || w.x > W + m * 1.5 || w.y < -m * 1.5 || w.y > H + m * 1.5) w.weg = true;
    }

    // botsen: wolken op ongeveer dezelfde diepte duwen elkaar weg (verder of dichter schuiven ze gewoon over elkaar)
    const harde = ven.stand >= 2 || turbo > 0;
    if (harde) for (let i = 0; i < wolken.length; i++) {
      const a = wolken[i];
      for (let j = i + 1; j < wolken.length; j++) {
        const b = wolken[j];
        if (Math.abs(a.z - b.z) > 0.18) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const ra = Math.min(a.b, a.h * 1.6) * 0.4 * a.schaal, rb = Math.min(b.b, b.h * 1.6) * 0.4 * b.schaal;
        const min = ra + rb, d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 < 1) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv > -50) continue;                                  // enkel echte botsingen, niet rustig drijvende wolken
        const ma = a.b * a.h, mb = b.b * b.h, j2 = -(1 + 0.5) * rv / (1 / ma + 1 / mb);
        a.vx -= nx * j2 / ma; a.vy -= ny * j2 / ma; b.vx += nx * j2 / mb; b.vy += ny * j2 / mb;
        // een duw opzij en een tikje draai
        a.spin -= rv * 0.004; b.spin += rv * 0.004;
        a.stress += 0.15; b.stress += 0.15;
      }
    }

    // breken uitvoeren
    const nieuw = [];
    for (const w of wolken) {
      if (w.breek && !w.weg && w.gen < 3) {
        try { nieuw.push(...breek(w)); w.weg = true; } catch (_) { w.breek = false; }
      }
    }
    wolken = wolken.filter(w => !w.weg).concat(nieuw);
    if (nieuw.length) wolken.sort((a, b) => a.z - b.z);

    // nieuwe wolken: geleidelijk, niet allemaal tegelijk; als de ventilator uit staat drijven ze rustig terug binnen
    spawnTimer -= dt;
    const heel = wolken.filter(w => w.gen === 0).length + wolken.filter(w => w.gen > 0).length * 0.35;
    if (heel < WOLKEN_AANTAL() && wolken.length < MAX_WOLKEN() && spawnTimer <= 0) {
      let kant;
      // tijdens het blazen: nieuwe wolken vormen zich overal of drijven aan, zodat de wind er altijd vat op heeft
      if (ven.stand && !ven.zuigen) kant = Math.random() < 0.55 ? 'ontstaan' : (Math.random() < 0.6 ? (ven.kant === 1 ? 'rechts' : 'links') : 'boven');
      const w = nieuweWolk(kant);
      wolken.push(w); wolken.sort((a, b) => a.z - b.z);
      spawnTimer = ven.stand ? [0, 0.22, 0.12, 0.06, 0.04][ven.stand] * rnd(0.6, 1.4) : rnd(0.2, 0.6);   // hoe harder de wind, hoe sneller er nieuwe bijkomen
    }

    // luchtdeeltjes
    const nDeel = effect > 0 ? Math.round([0, 10, 22, 40, 70][ven.stand] * effect) : 0;
    while (stroom.filter(s => !s.adem).length < nDeel) stroom.push(nieuwDeeltje(mond, dx0, dy0, mondR));
    for (let i = stroom.length - 1; i >= 0; i--) {
      const s = stroom[i];
      s.t += dt;
      if (ven.zuigen && !s.adem) {
        const qx = mond.x - s.x, qy = mond.y - s.y, qd = Math.hypot(qx, qy) || 1;
        const sp = (240 + ven.stand * 200) * (0.4 + 0.6 * (1 - Math.min(1, qd / 600)) + 0.3);
        const rond = 0.2 + 0.9 * Math.max(0, 1 - qd / (mondR * 6));
        s.vx = qx / qd * sp + qy / qd * sp * rond * ven.kant; s.vy = qy / qd * sp - qx / qd * sp * rond * ven.kant;
        if (qd < mondR * 0.3) s.t = s.leven;
      }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.t >= s.leven || (!s.adem && i >= nDeel + 20)) stroom.splice(i, 1);
    }
    // kleine wolkenpluimpjes die voorbijschieten (stand 2 en hoger)
    if (effect > 0 && !ven.zuigen && ven.stand >= 2 && Math.random() < [0, 0, 3, 7, 14][ven.stand] * dt * effect) {
      const zij = rnd(-1, 1) * mondR * 0.7, sp = [0, 0, 700, 1100, 1700][ven.stand] * rnd(0.8, 1.2);
      nieuwePluim(mond.x + (-dy0) * zij, mond.y + dx0 * zij, dx0 * sp + rnd(-60, 60), dy0 * sp + rnd(-60, 60), rnd(40, 90) * Math.max(0.6, ven.sc * 2), 0.7);
    }
    for (let i = pluimen.length - 1; i >= 0; i--) {
      const p = pluimen[i];
      p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 0.6); p.vy *= Math.exp(-dt * 0.6); p.hoek += p.spin * dt;
      if (p.t > p.leven || p.x < -200 || p.x > W + 200 || p.y < -200 || p.y > H + 200) pluimen.splice(i, 1);
    }
    // turbo: de ventilator trilt
    ven.tril = turbo;
  }
  function nieuwDeeltje(mond, dx, dy, mondR) {
    if (ven.zuigen) {
      const hk = rnd(0, Math.PI * 2), rr = rnd(mondR * 2.5, mondR * (ven.stand === 4 ? 12 : 7));
      return { x: mond.x + Math.cos(hk) * rr, y: mond.y + Math.sin(hk) * rr, vx: 0, vy: 0, t: 0, leven: rnd(0.8, 1.6), l: rnd(18, 40) * Math.max(0.6, ven.sc * 2) };
    }
    const zij = rnd(-1, 1) * mondR * 0.8, sp = [0, 380, 700, 1100, 1700][ven.stand] * rnd(0.7, 1.2);
    const sprei = rnd(-0.22, 0.22) * (ven.stand === 4 ? 2 : 1);
    return { x: mond.x + (-dy) * zij, y: mond.y + dx * zij, vx: (dx + -dy * sprei) * sp, vy: (dy + dx * sprei) * sp, t: 0, leven: rnd(0.9, 1.8), l: rnd(26, 60) * Math.max(0.6, ven.sc * 2) * (1 + ven.stand * 0.25) };
  }
  function opgezogen(w) {
    ven.opgezogen++;
    // in de zak: een extra pluisje, en de zak wordt boller
    const n = Math.min(ven.opgezogen, 26);
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const hk = rnd(0, Math.PI * 2), rr = rnd(0, 48);
    c.setAttribute('cx', (100 + Math.cos(hk) * rr * 1.1).toFixed(1));
    c.setAttribute('cy', (105 + Math.sin(hk) * rr * 0.8).toFixed(1));
    c.setAttribute('r', rnd(10, 20).toFixed(1));
    c.setAttribute('opacity', rnd(0.7, 0.95).toFixed(2));
    zakWolken.appendChild(c);
    while (zakWolken.children.length > 26) zakWolken.firstChild.remove();
    zakEl.style.transform = `scale(${(0.55 + n * 0.022).toFixed(3)})`;
  }

  function tekenEen(w, dx, dy, alfa) {
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.translate(w.x + dx, w.y + dy);
    // uitrekken langs de vliegrichting, met wat flapperen van de randen in harde wind
    const flap = 1 + Math.sin(w.fase * 13 + w.b) * Math.min(0.09, w.wind / 30000);
    ctx.rotate(w.rekHoek); ctx.scale(w.rek * flap, 1 / Math.pow(w.rek, 0.3) / flap); ctx.rotate(-w.rekHoek);
    ctx.rotate(w.hoek);
    ctx.scale(w.schaal * w.spiegel, w.schaal);
    ctx.drawImage(w.bld.im, -w.b / 2, -w.h / 2, w.b, w.h);
    ctx.restore();
  }
  function tekenWolken() {
    ctx.clearRect(0, 0, W, H);
    // luchtstroom (achter de wolken): dunne, vluchtige strepen
    ctx.lineCap = 'round';
    for (const s of stroom) {
      const k = s.t / s.leven, a = Math.sin(Math.PI * k) * (s.adem ? 0.35 : 0.3 + ven.stand * 0.04);
      const v = Math.hypot(s.vx, s.vy) || 1;
      ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 2.2 * ven.sc * 2);
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx / v * s.l, s.y - s.vy / v * s.l); ctx.stroke();
    }
    // draaikolk: dunne gebogen strepen rond je vinger
    for (const q of kolk.deeltjes) {
      const a = Math.sin(Math.PI * q.t / q.leven) * 0.4 * kolk.kracht;
      ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.lineWidth = 2;
      const dr = kolk.draai >= 0 ? 1 : -1;
      ctx.beginPath(); ctx.arc(kolk.x, kolk.y, q.r, q.hk - dr * q.l, q.hk, dr < 0); ctx.stroke();
    }
    for (const w of wolken) {
      const im = w.bld.im;
      if (im instanceof HTMLImageElement && (!im.complete || !im.naturalWidth)) continue;
      const alfa = w.a * (0.7 + w.z * 0.3) * klem(w.schaal * 2.2, 0, 1);
      // snelle wolken laten een zacht spoor na (de randen waaien uit)
      const v = Math.hypot(w.vx, w.vy);
      if (v > 380) {
        const k = Math.min(1, (v - 380) / 900);
        tekenEen(w, -w.vx * 0.05, -w.vy * 0.05, alfa * 0.22 * k);
        tekenEen(w, -w.vx * 0.025, -w.vy * 0.025, alfa * 0.35 * k);
      }
      tekenEen(w, 0, 0, alfa);
    }
    // losgewaaide pluimpjes (voor de wolken)
    for (const p of pluimen) {
      const k = p.t / p.leven, a = p.a * Math.sin(Math.PI * Math.min(1, k * 1.4 + 0.1)) * (1 - k);
      if (a <= 0.01) continue;
      const v = Math.hypot(p.vx, p.vy), rek = 1 + Math.min(1.6, v / 700);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.scale(rek, 1 / Math.sqrt(rek)); ctx.rotate(p.hoek);
      ctx.drawImage(p.spr, -p.g / 2, -p.g / 2, p.g, p.g);
      ctx.restore();
    }
  }

  /* ---------- Eén animatielus ---------- */
  let vorige = performance.now();
  function lus(nu) {
    const dt = Math.min(0.033, (nu - vorige) / 1000); vorige = nu;

    // ventilator volgt de vinger/muis soepel, met een beetje zwaai
    const oudX = ven.x, oudY = ven.y;
    const k = 1 - Math.exp(-dt * (ven.vast ? 22 : 10));
    ven.x += (ven.doelX - ven.x) * k; ven.y += (ven.doelY - ven.y) * k;
    ven.vx = (ven.x - oudX) / Math.max(dt, 0.001); ven.vy = (ven.y - oudY) / Math.max(dt, 0.001);
    const kantelDoel = rustig ? 0 : klem(ven.vx / 2600, -0.16, 0.16);
    ven.kanteling += (kantelDoel - ven.kanteling) * Math.min(1, dt * 8);
    // hij kijkt altijd naar het midden van het scherm (draait om als je hem naar de andere kant sleept)
    const midden = ven.x + ven.b / 2;
    if (ven.kant === 1 && midden < W * 0.44) ven.kant = -1;
    else if (ven.kant === -1 && midden > W * 0.56) ven.kant = 1;
    ven.spiegel += (ven.kant - ven.spiegel) * Math.min(1, dt * 7);
    if (Math.abs(ven.spiegel) < 0.04) ven.spiegel = ven.kant * 0.04;   // nooit helemaal plat
    zetVentilator();

    // bladen: lopen op en uit met traagheid, zuigen = andere draairichting
    const toerDoel = DRAAI[ven.stand] * (ven.zuigen ? -1 : 1);
    ven.toeren += (toerDoel - ven.toeren) * Math.min(1, dt * (ven.stand ? 1.1 : 0.7));
    ven.hoek += ven.toeren * dt;
    const graden = (ven.hoek * 180 / Math.PI) % 360;
    scherp.style.transform = wazig.style.transform = `rotate(${graden.toFixed(2)}deg)`;
    const blur = klem((Math.abs(ven.toeren) - 4) / 9, 0, 1);
    wazig.style.opacity = blur.toFixed(3);
    scherp.style.opacity = (1 - blur * 0.85).toFixed(3);

    if (!GSM) { kabelBijwerken(dt); tekenKabel(); }
    kolkStap(dt);
    ademStap(dt);
    wolkStap(dt);
    tekenWolken();
    requestAnimationFrame(lus);
  }

  /* ---------- Start ---------- */
  maten(); startPlek(); zetVentilator(); maakKabel();
  for (let i = 0; i < 120; i++) kabelStap(1 / 60);            // de kabel ligt al mooi voor je kijkt
  vulLucht();
  Promise.all(beelden.map(b => b.im.decode().catch(() => {}))).then(maakPluimBeelden);
  requestAnimationFrame(t => { vorige = t; lus(t); });
  let maatTimer;
  addEventListener('resize', () => {
    clearTimeout(maatTimer);
    maatTimer = setTimeout(() => {
      const fx = (ven.x + ven.b / 2) / W, fy = (ven.y + ven.h) / H;
      maten();
      [ven.x, ven.y] = binnenScherm(fx * W - ven.b / 2, fy * H - ven.h);
      ven.doelX = ven.x; ven.doelY = ven.y;
      maakKabel(); for (let i = 0; i < 60; i++) kabelStap(1 / 60);
    }, 120);
  });

  // handig om te testen of te tonen: ?stand=1..3 en &zuigen=1
  const q = new URLSearchParams(location.search);
  if (q.get('zuigen') === '1') knop.click();
  if (q.get('stand')) zetStand(klem(+q.get('stand') || 0, 0, 4));
  window.__ven = ven;   // (voor de controle)
  window.__kolk = kolk; window.__pluimen = pluimen; window.__adem = adem; window.__wolken = () => wolken;
  window.__kabelInst = (d, st, w) => { KABEL_DEMP = d; KABEL_STIJF = st; KABEL_WRIJF = w; };
})();
