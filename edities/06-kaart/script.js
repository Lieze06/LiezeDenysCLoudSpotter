/* =========================================================
   Editie 6 — De kaart
   - drie satellieten vliegen traag rond over de getekende kaart
   - pinnetjes openen een satellietbeeld van het continent
   - zoomen (scrollwiel / twee vingers) en verslepen
   ========================================================= */

/* ---------- 1. Instellingen: hier pas je gemakkelijk iets aan ---------- */

// Satellietbeelden per continent. Een foto vervangen of toevoegen?
// Zet het bestand in img/fotos/ en pas hier de bestandsnaam aan.
// Laat "foto" leeg ('') zolang er nog geen beeld is: dan verschijnt een tijdelijke plek.
const CONTINENTEN = {
  'noord-amerika': { naam: 'Noord-Amerika', foto: 'img/fotos/noord-amerika.jpg' },
  'zuid-amerika':  { naam: 'Zuid-Amerika',  foto: 'img/fotos/zuid-amerika.jpg' },
  'europa':        { naam: 'Europa',        foto: 'img/fotos/europa.jpg' },
  'afrika':        { naam: 'Afrika',        foto: 'img/fotos/afrika.jpg' },
  'azie':          { naam: 'Azië',          foto: 'img/fotos/azie.jpg' },
  'oceanie':       { naam: 'Oceanië',       foto: 'img/fotos/oceanie.jpg' },
};

// De routes van de satellieten. Elke satelliet vliegt een eigen, gesloten
// rondje boven de kaart en blijft dus altijd in beeld.
//  vorm:      'lus' (een golvend rondje) of 'acht' (een liggende acht)
//  midden:    middelpunt van de route (de kaart is 1280 × 1024)
//  straal:    hoe breed en hoe hoog de route is
//  golf:      kleine extra slingering van de route [breedte, hoogte]
//  rondje:    seconden voor één volledig rondje (hoger = trager)
//  richting:  1 of -1 (met of tegen de klok)
//  spoor:     lengte van de stippellijn en het streepjespatroon (streep, gat, ...)
const SATELLIETEN = {
  A: { vorm: 'lus',  midden: [660, 300], straal: [430, 190], golf: [50, 40],  rondje: 150, richting: 1,
       spoor: { lengte: 430, patroon: [19.5, 15.5] } },
  B: { vorm: 'lus',  midden: [540, 700], straal: [380, 210], golf: [-50, 45], rondje: 190, richting: -1,
       spoor: { lengte: 380, patroon: [19.5, 15.5] } },
  C: { vorm: 'acht', midden: [880, 560], straal: [260, 160], golf: [0, 0],    rondje: 130, richting: 1,
       spoor: { lengte: 190, patroon: [15, 11, 1.5, 11] } },
};

// Als je met de muis bij een satelliet komt, remt hij zacht af tot stilstand.
const AFREMMEN = { afstand: 48, zachtheid: 0.45 };

const ZOOM = {
  max: 6,              // hoe ver je kan inzoomen
  wielGevoel: 0.0022,  // gevoeligheid van het scrollwiel
  traagheid: 0.11,     // hoe zacht zoomen/herstellen naloopt (seconden)
};

/* ---------- 2. Basis ---------- */

const KAART_B = 1280, KAART_H = 1024;
const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const wereld = document.getElementById('wereld');
const lagen = [...wereld.querySelectorAll('svg.laag')];
const pinnen = [...wereld.querySelectorAll('.pin')];
const raakCirkels = pinnen.map(p => p.querySelector('.pin__raak'));
const herstelKnop = document.getElementById('herstel');

const beeld = document.getElementById('beeld');
const beeldFoto = document.getElementById('beeld-foto');
const beeldNaam = document.getElementById('beeld-naam');
const beeldSluit = document.getElementById('beeld-sluit');

// zachte, frame-onafhankelijke nadering (geen veer, dus geen gewiebel)
const naar = (huidig, doel, tau, dt) => huidig + (doel - huidig) * (1 - Math.exp(-dt / tau));
const klem = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- 3. Camera: zoomen en verschuiven via de viewBox ---------- */

const cam = { k: 1, x: KAART_B / 2, y: KAART_H / 2 };   // huidig
const doel = { k: 1, x: KAART_B / 2, y: KAART_H / 2 };  // waar we naartoe glijden
let basis = { b: KAART_B, h: KAART_H };
let schermB = innerWidth, schermH = innerHeight;

function meetBasis() {
  schermB = wereld.clientWidth || innerWidth;
  schermH = wereld.clientHeight || innerHeight;
  const verhouding = schermB / schermH;
  // de hele kaart past op het scherm; de rest wordt lucht
  basis = verhouding > KAART_B / KAART_H
    ? { b: KAART_H * verhouding, h: KAART_H }
    : { b: KAART_B, h: KAART_B / verhouding };
}

function begrens(c) {
  c.k = klem(c.k, 1, ZOOM.max);
  const vb = basis.b / c.k, vh = basis.h / c.k;
  c.x = vb >= KAART_B ? KAART_B / 2 : klem(c.x, vb / 2, KAART_B - vb / 2);
  c.y = vh >= KAART_H ? KAART_H / 2 : klem(c.y, vh / 2, KAART_H - vh / 2);
  return c;
}

let vorigeZoom = 0;
function toonCamera() {
  const vb = basis.b / cam.k, vh = basis.h / cam.k;
  const box = `${cam.x - vb / 2} ${cam.y - vh / 2} ${vb} ${vh}`;
  for (const l of lagen) l.setAttribute('viewBox', box);

  if (cam.k !== vorigeZoom) {
    vorigeZoom = cam.k;
    // pinnetjes blijven ook klein op de gsm goed aan te tikken (min. 22 px straal)
    const pxPerEenheid = schermB / vb;
    const r = Math.max(24, 22 / pxPerEenheid);
    for (const c of raakCirkels) c.setAttribute('r', r.toFixed(1));
    const ingezoomd = cam.k > 1.02;
    herstelKnop.classList.toggle('is-zichtbaar', ingezoomd);
    wereld.classList.toggle('kan-slepen', ingezoomd);
  }
}

// schermpunt → kaartcoördinaat
function naarKaart(px, py, c = cam) {
  const vb = basis.b / c.k, vh = basis.h / c.k;
  return [c.x + (px / schermB - 0.5) * vb, c.y + (py / schermH - 0.5) * vh];
}

// zoom rond een punt op het scherm (dat punt blijft onder je muis/vingers)
function zoomRond(px, py, nieuweK, zacht) {
  const bron = zacht ? doel : cam;
  const [mx, my] = naarKaart(px, py, bron);
  const k = klem(nieuweK, 1, ZOOM.max);
  const vb = basis.b / k, vh = basis.h / k;
  const nieuw = begrens({ k, x: mx - (px / schermB - 0.5) * vb, y: my - (py / schermH - 0.5) * vh });
  Object.assign(doel, nieuw);
  if (!zacht || rustig) Object.assign(cam, nieuw);
}

function herstel() {
  Object.assign(doel, { k: 1, x: KAART_B / 2, y: KAART_H / 2 });
  if (rustig) Object.assign(cam, doel);
}

/* ---------- 4. Satellieten ---------- */

const ROND = Math.PI * 2;

function positie(r, hoek) {
  if (r.vorm === 'acht') {
    return [r.midden[0] + r.straal[0] * Math.sin(hoek), r.midden[1] + r.straal[1] * Math.sin(2 * hoek)];
  }
  return [
    r.midden[0] + r.straal[0] * Math.cos(hoek) + r.golf[0] * Math.cos(2 * hoek + 0.7),
    r.midden[1] + r.straal[1] * Math.sin(hoek) + r.golf[1] * Math.sin(3 * hoek + 1.3),
  ];
}

const banen = Object.entries(SATELLIETEN).map(([id, r]) => {
  const el = wereld.querySelector(`.satelliet[data-satelliet="${id}"]`);
  const spoor = wereld.querySelector(`.spoor[data-satelliet="${id}"]`);
  const beeldEl = el.querySelector('image');
  // start op het punt van de route dat het dichtst bij de plek uit het ontwerp ligt
  const [ax, ay] = el.getAttribute('transform').match(/[-\d.]+/g).map(Number);
  let hoek = 0, best = Infinity;
  for (let i = 0; i < 720; i++) {
    const h = (i / 720) * ROND, [x, y] = positie(r, h);
    const d = (x - ax) ** 2 + (y - ay) ** 2;
    if (d < best) { best = d; hoek = h; }
  }
  spoor.setAttribute('stroke-dasharray', r.spoor.patroon.join(' '));
  return {
    r, el, spoor, hoek,
    halveBreedte: Number(beeldEl.getAttribute('width')) / 2,
    afgelegd: 0,          // totale afstand, zodat de streepjes op hun plek blijven liggen
    tempo: 1,             // 1 = normaal, 0 = stil (muis erbij)
    pos: positie(r, hoek),
  };
});

let muis = null; // laatste muispositie op het scherm

function tekenSpoor(b) {
  // loop vanaf de satelliet terug langs zijn route tot het spoor lang genoeg is
  const r = b.r, stap = -b.r.richting * (ROND / 900);
  const punten = [];
  let [px, py] = b.pos, lengte = 0, h = b.hoek;
  const begin = b.halveBreedte * 0.35; // het spoor begint achter de satelliet
  for (let i = 0; i < 900 && lengte < r.spoor.lengte; i++) {
    h += stap;
    const [x, y] = positie(r, h);
    lengte += Math.hypot(x - px, y - py);
    px = x; py = y;
    if (lengte >= begin) punten.push(x.toFixed(1) + ' ' + y.toFixed(1));
  }
  punten.reverse(); // van het uiteinde naar de satelliet
  b.spoor.setAttribute('d', punten.length > 1 ? 'M' + punten.join('L') : '');
  const patroon = r.spoor.patroon.reduce((a, c) => a + c, 0);
  const verschuiving = (((b.afgelegd - lengte) % patroon) + patroon) % patroon;
  b.spoor.setAttribute('stroke-dashoffset', verschuiving.toFixed(2));
}

function zetSatellieten(dt) {
  const vb = basis.b / cam.k, vh = basis.h / cam.k;
  const pxPerEenheid = schermB / vb;
  for (const b of banen) {
    // afremmen als de muis in de buurt is
    let doelTempo = 1;
    if (muis) {
      const sx = (b.pos[0] - (cam.x - vb / 2)) * pxPerEenheid;
      const sy = (b.pos[1] - (cam.y - vh / 2)) * pxPerEenheid;
      const grens = Math.max(AFREMMEN.afstand, b.halveBreedte * pxPerEenheid * 0.8);
      if (Math.hypot(sx - muis.x, sy - muis.y) < grens) doelTempo = 0;
    }
    b.tempo = naar(b.tempo, doelTempo, AFREMMEN.zachtheid, dt);

    b.hoek += b.r.richting * (ROND / b.r.rondje) * b.tempo * dt;
    const nieuw = positie(b.r, b.hoek);
    b.afgelegd += Math.hypot(nieuw[0] - b.pos[0], nieuw[1] - b.pos[1]);
    b.pos = nieuw;
    b.el.setAttribute('transform', `translate(${nieuw[0].toFixed(2)} ${nieuw[1].toFixed(2)})`);
    tekenSpoor(b);
  }
}

/* ---------- 5. Eén animatielus voor alles ---------- */

let vorige = performance.now();
function lus(nu) {
  const dt = Math.min(0.1, (nu - vorige) / 1000);
  vorige = nu;

  // camera glijdt zacht naar zijn doel (alleen bij scrollwiel en herstel)
  if (!sleept) {
    const lk = naar(Math.log(cam.k), Math.log(doel.k), ZOOM.traagheid, dt);
    cam.k = Math.exp(lk);
    cam.x = naar(cam.x, doel.x, ZOOM.traagheid, dt);
    cam.y = naar(cam.y, doel.y, ZOOM.traagheid, dt);
    if (Math.abs(cam.k - doel.k) < 1e-4) cam.k = doel.k;
    begrens(cam);
  }
  toonCamera();

  if (!rustig) zetSatellieten(dt);
  requestAnimationFrame(lus);
}

/* ---------- 6. Muis, touch en toetsenbord ---------- */

const vingers = new Map();
let sleept = false;
let start = null;      // gegevens van het begin van een tik/sleep
let knijp = null;      // gegevens van het begin van twee vingers

function middenVingers() {
  const [a, b] = [...vingers.values()];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
}

function beginKnijp() {
  const m = middenVingers();
  knijp = { d: m.d, k: cam.k, punt: naarKaart(m.x, m.y) };
}

wereld.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  wereld.setPointerCapture(e.pointerId);
  vingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  Object.assign(doel, cam); // stop een lopende zachte zoom
  sleept = true;
  if (vingers.size === 1) {
    start = { x: e.clientX, y: e.clientY, tijd: performance.now(), pin: e.target.closest('.pin'), bewogen: false };
  } else if (vingers.size === 2) {
    start && (start.bewogen = true);
    beginKnijp();
  }
});

wereld.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') muis = { x: e.clientX, y: e.clientY };
  const v = vingers.get(e.pointerId);
  if (!v) return;
  const dx = e.clientX - v.x, dy = e.clientY - v.y;
  v.x = e.clientX; v.y = e.clientY;

  if (vingers.size >= 2 && knijp) {
    const m = middenVingers();
    const k = klem(knijp.k * (m.d / knijp.d), 1, ZOOM.max);
    const vb = basis.b / k, vh = basis.h / k;
    Object.assign(cam, begrens({ k, x: knijp.punt[0] - (m.x / schermB - 0.5) * vb, y: knijp.punt[1] - (m.y / schermH - 0.5) * vh }));
    Object.assign(doel, cam);
    return;
  }

  if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start.bewogen = true;
  if (start && start.bewogen) {
    cam.x -= dx / schermB * (basis.b / cam.k);
    cam.y -= dy / schermH * (basis.h / cam.k);
    begrens(cam);
    Object.assign(doel, cam);
    wereld.classList.add('sleept');
  }
});

function loslaten(e) {
  if (!vingers.has(e.pointerId)) return;
  vingers.delete(e.pointerId);

  if (vingers.size === 1) {          // van twee naar één vinger: verder slepen zonder sprong
    knijp = null;
    const [v] = vingers.values();
    start = { x: v.x, y: v.y, tijd: 0, pin: null, bewogen: true };
    return;
  }
  if (vingers.size === 0) {
    const was = start;
    start = null; knijp = null; sleept = false;
    wereld.classList.remove('sleept');
    if (e.type === 'pointerup' && was && !was.bewogen) {
      if (was.pin) openBeeld(was.pin.dataset.continent);
      else if (!beeld.hidden) sluitBeeld();
    }
  }
}
wereld.addEventListener('pointerup', loslaten);
wereld.addEventListener('pointerleave', () => { muis = null; });
wereld.addEventListener('pointercancel', loslaten);

// scrollwiel (en knijpen op een trackpad)
wereld.addEventListener('wheel', e => {
  e.preventDefault();
  const stap = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  zoomRond(e.clientX, e.clientY, doel.k * Math.exp(-stap * ZOOM.wielGevoel * (e.ctrlKey ? 3 : 1)), true);
}, { passive: false });

// dubbelklikken = een stukje inzoomen
wereld.addEventListener('dblclick', e => {
  if (e.target.closest('.pin')) return;
  zoomRond(e.clientX, e.clientY, doel.k * 2, true);
});

herstelKnop.addEventListener('click', herstel);

// toetsenbord
pinnen.forEach(pin => pin.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openBeeld(pin.dataset.continent);
  }
}));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !beeld.hidden) sluitBeeld();
  else if (e.key === '+' || e.key === '=') zoomRond(schermB / 2, schermH / 2, doel.k * 1.5, true);
  else if (e.key === '-') zoomRond(schermB / 2, schermH / 2, doel.k / 1.5, true);
  else if (e.key === '0') herstel();
});

/* ---------- 7. Het zwevende venster met het satellietbeeld ---------- */

let openId = null;
let wisselTimer = 0, sluitTimer = 0;

function vulBeeld(id) {
  const c = CONTINENTEN[id];
  beeldNaam.textContent = c.naam;
  beeldFoto.replaceChildren();
  const leeg = () => {
    const d = document.createElement('div');
    d.className = 'beeld__leeg';
    d.textContent = 'Satellietbeeld volgt';
    beeldFoto.replaceChildren(d);
  };
  if (!c.foto) return leeg();
  const img = new Image();
  img.alt = `Satellietbeeld van ${c.naam}`;
  img.decoding = 'async';
  img.onerror = leeg;
  img.src = c.foto;
  beeldFoto.appendChild(img);
}

// het venster staat waar het in het ontwerp staat (rechtsonder in de oceaan),
// iets groter; op een smal scherm onderaan in het midden
function plaatsBeeld() {
  const s = Math.min(schermB / KAART_B, schermH / KAART_H);
  const ox = (schermB - KAART_B * s) / 2, oy = (schermH - KAART_H * s) / 2;
  const smal = schermB < 640 || schermB / schermH < 0.8;
  let u, links, boven;
  if (smal) {
    u = Math.min((schermB - 32) / 401.6, 1.4);
    links = (schermB - 401.6 * u) / 2;
    boven = schermH - 238 * u - 76;
  } else {
    u = Math.min(s * 1.25, (schermB - 48) / 401.6, (schermH - 48) / 238);
    const rechts = Math.min(ox + 1030 * s, schermB - 24);
    const onder = Math.min(oy + 1006 * s, schermH - 24);
    links = Math.max(24, rechts - 401.6 * u);
    boven = Math.max(24, onder - 238 * u);
  }
  beeld.style.setProperty('--u', `${u}px`);
  beeld.style.left = `${links}px`;
  beeld.style.top = `${boven}px`;
}

function markeerPin(id) {
  pinnen.forEach(p => p.classList.toggle('is-open', p.dataset.continent === id));
}

function openBeeld(id) {
  if (!CONTINENTEN[id] || id === openId) return;
  clearTimeout(sluitTimer);
  clearTimeout(wisselTimer);
  markeerPin(id);

  if (openId && !beeld.hidden) {
    // ander pinnetje terwijl het venster open is: zacht wisselen
    beeld.classList.add('wisselt');
    wisselTimer = setTimeout(() => {
      vulBeeld(id);
      beeld.classList.remove('wisselt');
    }, rustig ? 0 : 230);
  } else {
    vulBeeld(id);
    plaatsBeeld();
    beeld.hidden = false;
    beeld.classList.remove('wisselt');
    requestAnimationFrame(() => requestAnimationFrame(() => beeld.classList.add('is-zichtbaar')));
  }
  openId = id;
}

function sluitBeeld() {
  if (beeld.hidden) return;
  openId = null;
  markeerPin(null);
  beeld.classList.remove('is-zichtbaar');
  sluitTimer = setTimeout(() => { beeld.hidden = true; }, rustig ? 0 : 450);
}

beeldSluit.addEventListener('click', sluitBeeld);

/* ---------- 8. Start ---------- */

function bijFormaat() {
  meetBasis();
  begrens(doel); begrens(cam);
  vorigeZoom = 0;
  toonCamera();
  if (!beeld.hidden) plaatsBeeld();
}
addEventListener('resize', bijFormaat);
bijFormaat();
zetSatellieten(0);
requestAnimationFrame(lus);

// foto's alvast inladen zodat ze meteen verschijnen
addEventListener('load', () => {
  setTimeout(() => {
    for (const c of Object.values(CONTINENTEN)) if (c.foto) new Image().src = c.foto;
  }, 1200);
});
