/* =========================================================
   Editie 7 — Een lucht die verandert in een droom
   Overdag een gewone lucht; hoe later het wordt, hoe roziger
   de lucht en hoe vreemder (en talrijker) de vliegende voorwerpen.
   Test: voeg ?uur=23 (of ?uur=14.5) toe aan het adres.
   ========================================================= */

/* ---------- 1. De voorwerpen (hier voeg je er gemakkelijk een toe) ----------
   b:       breedte in eenheden van het ontwerp (1578 × 1024)
   vreemd:  0 = redelijk gewoon … 1 = heel absurd (verschijnt pas later op de dag)
   kijkt:   1 = kijkt naar rechts, -1 = naar links, 0 = maakt niet uit
            (zo vliegt een koe nooit achteruit)
   hover / klik: welke reactie het voorwerp krijgt (zie hoofdstuk 6)        */
const VOORWERPEN = [
  { naam: 'klok',            b: 120, vreemd: 0.05, kijkt: 0,  hover: 'tol',    klik: 'dubbeltol' },
  { naam: 'ventilator',      b: 160, vreemd: 0.10, kijkt: 0,  hover: 'tol',    klik: 'blaas' },
  { naam: 'flesje',          b: 190, vreemd: 0.10, kijkt: 0,  hover: 'wijk',   klik: 'kreuk' },
  { naam: 'kegel',           b: 125, vreemd: 0.15, kijkt: 0,  hover: 'wiebel', klik: 'stuiter' },
  { naam: 'appel',           b: 140, vreemd: 0.20, kijkt: 0,  hover: 'groei',  klik: 'val' },
  { naam: 'pizza',           b: 145, vreemd: 0.25, kijkt: 0,  hover: 'wijk',   klik: 'spat' },
  { naam: 'was',             b: 180, vreemd: 0.25, kijkt: 0,  hover: 'wiebel', klik: 'spat' },
  { naam: 'caution',         b: 115, vreemd: 0.30, kijkt: 0,  hover: 'wiebel', klik: 'omval' },
  { naam: 'brommer',         b: 210, vreemd: 0.35, kijkt: -1, hover: 'wijk',   klik: 'vroem' },
  { naam: 'vis',             b: 165, vreemd: 0.40, kijkt: 1,  hover: 'wijk',   klik: 'zwem' },
  { naam: 'koe',             b: 230, vreemd: 0.45, kijkt: 1,  hover: 'hup',    klik: 'sprong' },
  { naam: 'citroen',         b: 195, vreemd: 0.60, kijkt: 0,  hover: 'tol',    klik: 'baan' },
  { naam: 'varken',          b: 195, vreemd: 0.65, kijkt: 1,  hover: 'hup',    klik: 'fladder' },
  { naam: 'bloemkoolschaap', b: 215, vreemd: 0.70, kijkt: 1,  hover: 'wiebel', klik: 'kreuk' },
  { naam: 'banaan',          b: 200, vreemd: 0.75, kijkt: 1,  hover: 'hup',    klik: 'stuiter' },
  { naam: 'tijger',          b: 225, vreemd: 0.80, kijkt: 1,  hover: 'groei',  klik: 'schud' },
  { naam: 'haai',            b: 215, vreemd: 0.90, kijkt: 0,  hover: 'groei',  klik: 'hap' },
  { naam: 'eibaby',          b: 145, vreemd: 1.00, kijkt: 0,  hover: 'hup',    klik: 'spat' },
];

// Vaste elementen, op hun plek uit het ontwerp (eenheden van 1578 × 1024)
const ONTWERP = { b: 1577.85, h: 1024 };
const BED = { midX: 844, onder: 984, b: 537.2 };                       // img/bed.webp
const HARTWOLK = { midX: 1232, midY: 240, b: 427.6, draai: 21.18 };     // img/hartwolk.webp

/* ---------- 2. Basis ---------- */

const wereld = document.getElementById('wereld');
const laag = document.getElementById('voorwerpen');
const bedEl = document.getElementById('bed');
const hartEl = document.getElementById('hartwolk');
const droomLucht = document.getElementById('lucht-droom');
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;

const rnd = (a, b) => a + Math.random() * (b - a);
const kies = lijst => lijst[Math.floor(Math.random() * lijst.length)];
const klem = (v, a, b) => Math.min(b, Math.max(a, v));
const zacht = t => t * t * (3 - 2 * t);

let W = innerWidth, H = innerHeight, s = 1;
const bed = { x: 0, y: 0, b: 0, h: 0, masker: null, mb: 0, mh: 0 };

/* ---------- 3. Het lokale uur ---------- */

const testUur = parseFloat(new URLSearchParams(location.search).get('uur'));
function uur() {
  if (!Number.isNaN(testUur)) return ((testUur % 24) + 24) % 24;
  const nu = new Date();
  return nu.getHours() + nu.getMinutes() / 60;           // lokale tijd van de bezoeker
}

// hoeveel roze droomlucht (0 = blauw, 1 = helemaal roze)
function droomMix(h) {
  if (h >= 6 && h < 18) return 0;
  if (h >= 18 && h < 20) return zacht((h - 18) / 2);     // avond: geleidelijk roze
  if (h >= 5 && h < 6) return 1 - zacht(h - 5);          // ochtend: terug blauw
  return 1;                                               // nacht: droomwereld
}

// hoe vreemd en druk het wordt (0 … 1)
function vreemdheid(h) {
  if (h >= 6 && h < 12) return 0.1 + (h - 6) / 6 * 0.15;     // ochtend: weinig
  if (h >= 12 && h < 18) return 0.25 + (h - 12) / 6 * 0.25;  // namiddag: iets meer
  if (h >= 18 && h < 20) return 0.5 + (h - 18) / 2 * 0.35;   // avond: nog meer
  if (h >= 5 && h < 6) return 1 - (h - 5) * 0.9;
  return 1;                                                   // droom: de meeste
}

let vreemd = 0.1;
function zetTijd(eersteKeer) {
  const h = uur();
  const mix = droomMix(h);
  vreemd = vreemdheid(h);
  if (!eersteKeer) { droomLucht.classList.add('vloeiend'); hartEl.classList.add('vloeiend'); }  // later: traag mee veranderen
  droomLucht.style.opacity = mix.toFixed(3);
  hartEl.style.opacity = (1 - mix).toFixed(3);            // de hartjeswolk hoort bij de daglucht
  document.body.classList.toggle('droom', mix > 0.5);
  document.body.classList.toggle('dag', mix <= 0.5);
}

/* ---------- 4. Bed en hartjeswolk plaatsen ---------- */

function plaats() {
  W = wereld.clientWidth; H = wereld.clientHeight;
  const staand = W < H;
  s = Math.min(H / ONTWERP.h, W / (staand ? 720 : ONTWERP.b));

  // bed: vast, centraal (zoals in het ontwerp iets rechts van het midden op brede schermen)
  const bb = BED.b * s, bh = bb * (788 / 1100);
  const mid = W / 2 + (staand ? 0 : (BED.midX - ONTWERP.b / 2) * s);
  Object.assign(bed, { b: bb, h: bh, x: mid - bb / 2, rustY: H - (ONTWERP.h - BED.onder) * s - bh });
  bed.y = bed.rustY;
  Object.assign(bedEl.style, { width: `${bb}px`, height: `${bh}px` });
  zweefBed();

  // hartjeswolk: rechtsboven, altijd binnen beeld
  const hb = HARTWOLK.b * s, hh = hb * (879 / 1100);
  let hx = W / 2 + (HARTWOLK.midX - ONTWERP.b / 2) * s;
  hx = klem(hx, hb * 0.45, W - hb * 0.42);
  const hy = Math.max(HARTWOLK.midY * s, hh * 0.45);
  Object.assign(hartEl.style, {
    width: `${hb}px`, height: `${hh}px`,
    transform: `translate(${hx - hb / 2}px, ${hy - hh / 2}px) rotate(${HARTWOLK.draai}deg)`,
  });
}

// het bed zweeft heel zachtjes op en neer (blijft wel op zijn plek)
function zweefBed() {
  const a = rustig ? 0.3 : 1;
  const op = (Math.sin(tijd * 6.283 / 7) * 9 + Math.sin(tijd * 6.283 / 12.5) * 4) * s * a;
  const kantel = Math.sin(tijd * 6.283 / 9.5) * 0.9 * a;
  bed.y = bed.rustY + op;
  bedEl.style.transform = `translate(${bed.x.toFixed(1)}px, ${bed.y.toFixed(1)}px) rotate(${kantel.toFixed(2)}deg)`;
}

// de zichtbare vorm van het bed (uit de doorzichtigheid van de afbeelding)
function leesBedvorm() {
  const mb = 110, mh = Math.round(110 * 788 / 1100);
  const c = document.createElement('canvas');
  c.width = mb; c.height = mh;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bedEl, 0, 0, mb, mh);
  try {
    const d = ctx.getImageData(0, 0, mb, mh).data;
    const m = new Uint8Array(mb * mh);
    for (let i = 0; i < mb * mh; i++) m[i] = d[i * 4 + 3] > 110 ? 1 : 0;
    Object.assign(bed, { masker: m, mb, mh });
  } catch (_) {
    bed.masker = null;   // (lokaal geopend als bestand) → val terug op een rechthoek
  }
}

function raaktBed(px, py) {
  const u = (px - bed.x) / bed.b, v = (py - bed.y) / bed.h;
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
  if (!bed.masker) return v > 0.25 && u > 0.04 && u < 0.96;
  return bed.masker[Math.floor(v * bed.mh) * bed.mb + Math.floor(u * bed.mb)] === 1;
}

/* ---------- 5. Voorwerpen laten verschijnen, vliegen en botsen ---------- */

const actief = [];
let volgende = 1.2;     // seconden tot het volgende voorwerp
let tijd = 0;

function maxTegelijk() {
  // nooit alles tegelijk: hoogstens 1 … 6 van de 18
  if (vreemd < 0.2) return 1;
  if (vreemd < 0.4) return 2;
  if (vreemd < 0.6) return 3;
  if (vreemd < 0.85) return 4;
  return W < 700 ? 4 : 6;
}

function kiesVoorwerp() {
  const bezig = new Set(actief.map(a => a.def.naam));
  let kandidaten = VOORWERPEN.filter(v => v.vreemd <= vreemd + 0.22 && !bezig.has(v.naam));
  if (!kandidaten.length) kandidaten = VOORWERPEN.filter(v => !bezig.has(v.naam));
  // in de droom krijgen de vreemdste voorwerpen iets meer kans
  const gewicht = kandidaten.map(v => 1 + v.vreemd * vreemd * 2);
  let r = Math.random() * gewicht.reduce((a, b) => a + b, 0);
  for (let i = 0; i < kandidaten.length; i++) { r -= gewicht[i]; if (r <= 0) return kandidaten[i]; }
  return kandidaten[0];
}

function maak(def, opties = {}) {
  const el = document.createElement('div');
  el.className = 'voorwerp verschijnt';
  const spiegel = document.createElement('div'); spiegel.className = 'voorwerp__spiegel';
  const reactie = document.createElement('div'); reactie.className = 'voorwerp__reactie';
  const img = new Image();
  img.src = `img/voorwerpen/${def.naam}.webp`;
  img.alt = '';
  img.draggable = false;
  reactie.appendChild(img); spiegel.appendChild(reactie); el.appendChild(spiegel);

  const grootte = rnd(0.72, 1.28) * 1.3 * (W < 700 ? 0.9 : 1);
  const v = {
    def, el, spiegel, reactie, img,
    w: def.b * s * grootte, h: def.b * s * grootte, // hoogte volgt na het laden
    x: 0, y: 0, vx: 0, vy: 0, hoek: 0, draai: 0,
    snelheid: 0, golf: 0, golfT: rnd(3, 7), fase: rnd(0, 6.28), basisVy: 0,
    beweging: 'recht', botser: false, val: 0, zwaarte: 0, boost: 1, boostTijd: 0,
    leeftijd: 0, levensduur: Infinity, weg: false, sleep: null, worp: 0, geenKlik: false, wachtHover: 0, contactRust: 0, gespiegeld: false,
  };
  img.onload = () => { v.h = v.w * (img.naturalHeight / img.naturalWidth); };
  if (img.complete && img.naturalWidth) v.h = v.w * (img.naturalHeight / img.naturalWidth);

  // voor of achter het bed / de hartjeswolk
  el.style.zIndex = Math.random() < 0.3 ? 3 : 7;

  start(v, opties);
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover(v, e); });
  el.addEventListener('click', e => { if (v.geenKlik) { v.geenKlik = false; return; } klik(v, e); });
  sleepbaar(v);
  laag.appendChild(el);
  actief.push(v);
  zet(v);
  return v;
}

function start(v, opties) {
  const vanLinks = opties.vanLinks ?? Math.random() < 0.5;
  const dir = vanLinks ? 1 : -1;
  v.snelheid = rnd(45, 130) * s * (0.7 + vreemd * 0.6) * (rustig ? 0.5 : 1);
  v.beweging = kies(['recht', 'recht', 'diagonaal', 'boog', 'zweef', 'grillig']);
  v.draai = Math.random() < 0.4 ? rnd(-45, 45) : 0;
  v.hoek = v.def.kijkt ? 0 : rnd(-20, 20);
  const bedBoven = bed.y + bed.h * 0.12;

  // af en toe duikt een voorwerp op in het midden van de lucht
  if (opties.opduiken ?? Math.random() < 0.12) {
    v.x = rnd(W * 0.15, W * 0.85);
    v.y = rnd(v.h * 0.6, Math.max(v.h, bedBoven - v.h * 0.7));
    v.beweging = 'zweef';
    v.snelheid *= 0.5;
    v.levensduur = rnd(7, 14);
  } else {
    v.x = vanLinks ? -v.w * 0.7 : W + v.w * 0.7;
    v.y = rnd(v.h * 0.5, Math.max(v.h * 0.6, bedBoven - v.h * 0.55));
    if (Math.random() < 0.25) v.levensduur = rnd(6, 13);    // verdwijnt soms halverwege
  }
  v.vx = dir * v.snelheid;
  v.basisVy = 0;
  if (v.beweging === 'diagonaal') v.basisVy = rnd(20, 65) * s * (Math.random() < 0.5 ? -1 : 1);
  if (v.beweging === 'boog') {
    const T = (W + v.w) / v.snelheid;
    v.basisVy = -rnd(70, 150) * s;
    v.zwaarte = (2 * -v.basisVy) / T;
  }
  if (v.beweging === 'zweef') v.golf = rnd(20, 45) * s;
  if (v.beweging === 'recht') v.golf = rnd(4, 14) * s;
  v.vy = v.basisVy;

  // heel af en toe vliegt een voorwerp recht op het bed af
  if (!opties.opduiken && Math.random() < 0.16 + vreemd * 0.08) {
    v.botser = true;
    v.beweging = 'recht';
    v.golf = 0;
    v.draai = rnd(-30, 30);
    const doelX = vanLinks ? bed.x + bed.b * 0.1 : bed.x + bed.b * 0.88;
    const doelY = bed.y + bed.h * rnd(0.45, 0.7);
    v.y = rnd(Math.max(v.h * 0.6, bed.y - bed.h * 0.4), bed.y + bed.h * 0.5);
    const t = Math.abs(doelX - v.x) / v.snelheid;
    v.basisVy = v.vy = (doelY - v.y) / t;
  }
}

function zet(v) {
  // voorwerpen die naar een kant kijken, vliegen altijd vooruit
  if (v.def.kijkt) {
    const moet = Math.sign(v.vx || 1) !== v.def.kijkt;
    if (moet !== v.gespiegeld) {
      v.gespiegeld = moet;
      v.spiegel.style.transform = moet ? 'scaleX(-1)' : '';
    }
  }
  Object.assign(v.el.style, { width: `${v.w}px`, height: `${v.h}px` });
  v.el.style.transform = `translate(${(v.x - v.w / 2).toFixed(1)}px, ${(v.y - v.h / 2).toFixed(1)}px) rotate(${v.hoek.toFixed(2)}deg)`;
}

// punten rond het voorwerp die het bed kunnen raken
function contact(v, x = v.x, y = v.y) {
  let nx = 0, ny = 0, hits = 0;
  const rx = v.w * 0.36, ry = v.h * 0.36;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const px = x + Math.cos(a) * rx, py = y + Math.sin(a) * ry;
    if (raaktBed(px, py)) { nx -= Math.cos(a); ny -= Math.sin(a); hits++; }
  }
  if (raaktBed(x, y)) hits++;
  return hits ? { hits, nx, ny } : null;
}

function botst(v, c) {
  let n = Math.hypot(c.nx, c.ny);
  let nx = n ? c.nx / n : (v.x < bed.x + bed.b / 2 ? -1 : 1), ny = n ? c.ny / n : -0.4;
  // zachtjes uit het bed duwen
  for (let i = 0; i < 30 && contact(v); i++) { v.x += nx * 3; v.y += ny * 3; }
  // terugstuiteren, een beetje vallen en van richting veranderen
  const dot = v.vx * nx + v.vy * ny;
  v.vx = (v.vx - 2 * dot * nx) * 0.5 + nx * 50 * s;
  v.vy = (v.vy - 2 * dot * ny) * 0.4 + ny * 40 * s;
  v.draai += rnd(-160, 160);
  v.val = rnd(0.9, 1.5);
  v.botser = false;
  v.contactRust = 0.35;
  v.reactie.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(0.86, 1.1)' }, { transform: 'scale(1.06, 0.95)' }, { transform: 'scale(1)' }],
    { duration: 420, easing: 'ease-out' });
}

function vlieg(v, dt) {
  if (v.sleep && v.sleep.bewogen) {
    // vastgehouden: volgt de vinger/muis, maar nooit door het bed
    v.hoek += (0 - v.hoek) * Math.min(1, dt * 4) + v.draai * dt * 0.2;
    for (let i = 0; i < 30; i++) {
      const c = contact(v); if (!c) break;
      const n = Math.hypot(c.nx, c.ny) || 1;
      v.x += (c.nx / n || 0) * 3; v.y += (c.ny / n || -1) * 3;
    }
    zet(v);
    return;
  }
  v.leeftijd += dt;
  if (v.worp > 0) {
    // na het gooien remt het voorwerp af tot zijn gewone vliegsnelheid
    v.worp -= dt;
    const doel = Math.sign(v.vx || 1) * v.snelheid;
    v.vx += (doel - v.vx) * Math.min(1, dt * 1.6);
    v.basisVy += (0 - v.basisVy) * Math.min(1, dt * 1.2);
    v.draai *= 1 - Math.min(1, dt * 0.8);
  }
  if (v.boostTijd > 0) { v.boostTijd -= dt; if (v.boostTijd <= 0) v.boost = 1; }
  if (v.contactRust > 0) v.contactRust -= dt;

  if (v.val > 0) {
    // na een botsing: even vallen
    v.val -= dt;
    v.vy += 650 * s * dt;
    if (v.y > H - v.h * 0.5) { v.y = H - v.h * 0.5; v.vy = -Math.abs(v.vy) * 0.35; }
    if (v.val <= 0) {
      // weer opvliegen, weg van het bed
      v.basisVy = -rnd(25, 60) * s;
      v.vx = Math.sign(v.vx || (v.x < bed.x + bed.b / 2 ? -1 : 1)) * v.snelheid;
      v.beweging = 'recht'; v.golf = 6 * s; v.zwaarte = 0;
    }
  } else {
    if (v.beweging === 'boog') v.basisVy += v.zwaarte * dt;
    if (v.beweging === 'grillig' && Math.random() < dt * 0.6) {
      v.vx = Math.sign(v.vx) * v.snelheid * rnd(0.5, 1.8);
      v.basisVy = rnd(-60, 60) * s;
      v.draai += rnd(-60, 60);
    }
    const golf = v.golf ? Math.cos(v.leeftijd * 6.28 / v.golfT + v.fase) * v.golf * 6.28 / v.golfT : 0;
    v.vy += ((v.basisVy + golf) - v.vy) * Math.min(1, dt * 2.5);
    // gewone voorwerpen vliegen over het bed heen in plaats van erdoor
    if (!v.botser && contact(v, v.x + v.vx * 0.6, v.y + v.vy * 0.6)) {
      v.basisVy = Math.min(v.basisVy, -v.snelheid * 0.55);
      v.vy = Math.min(v.vy, -v.snelheid * 0.45);
    }
  }

  v.x += v.vx * v.boost * dt;
  v.y += v.vy * v.boost * dt;
  v.hoek += v.draai * dt;
  if (v.def.kijkt && !v.draai) v.hoek = klem(v.vy / (v.snelheid || 1) * 14, -20, 20) * Math.sign(v.vx || 1);

  // het bed is een echt obstakel
  if (v.contactRust <= 0) {
    const c = contact(v);
    if (c) botst(v, c);
  }

  // niet boven het scherm blijven hangen
  if (v.y < v.h * 0.4 && v.vy < 0) { v.basisVy = Math.abs(v.basisVy) * 0.5; v.vy *= -0.3; }

  // verdwijnen: buiten beeld, of soms gewoon halverwege
  const buiten = v.x < -v.w * 1.2 || v.x > W + v.w * 1.2 || v.y > H + v.h;
  if (!v.weg && (buiten || v.leeftijd > v.levensduur || v.leeftijd > 45)) verdwijn(v, buiten);
  zet(v);
}

function verdwijn(v, meteen) {
  v.weg = true;
  const klaar = () => {
    v.el.remove();
    const i = actief.indexOf(v);
    if (i >= 0) actief.splice(i, 1);
  };
  if (meteen) return klaar();
  v.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, easing: 'ease-in', fill: 'forwards' }).onfinish = klaar;
}

/* ---------- 6. Reacties op de muis en op klikken/tikken ---------- */

const HOVER = {
  tol:    v => v.reactie.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 650, easing: 'ease-in-out' }),
  hup:    v => v.reactie.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-22%)', offset: 0.4 }, { transform: 'translateY(0)' }], { duration: 520, easing: 'ease-out' }),
  groei:  v => v.reactie.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-in-out' }),
  wiebel: v => v.reactie.animate([0, 14, -12, 8, -4, 0].map(d => ({ transform: `rotate(${d}deg)` })), { duration: 750 }),
  wijk:   (v, e) => {
    // even uitwijken van de muis
    const dx = v.x - e.clientX, dy = v.y - e.clientY, d = Math.hypot(dx, dy) || 1;
    v.vx += (dx / d) * 120 * s; v.basisVy += (dy / d) * 90 * s; v.vy += (dy / d) * 140 * s;
    v.reactie.animate([{ transform: 'rotate(0)' }, { transform: `rotate(${dx > 0 ? 12 : -12}deg)` }, { transform: 'rotate(0)' }], { duration: 600 });
  },
};

function hover(v, e) {
  if (v.weg || tijd < v.wachtHover) return;
  v.wachtHover = tijd + 1;
  HOVER[v.def.hover]?.(v, e);
  if (Math.random() < 0.3) v.draai += rnd(-90, 90);   // soms onverwacht extra draaien
}

const KLIK = {
  sprong(v) {   // koe: sprongetje en plots omdraaien
    v.reactie.animate([
      { transform: 'translateY(0) rotate(0)' },
      { transform: 'translateY(-45%) rotate(-25deg)', offset: 0.45 },
      { transform: 'translateY(0) rotate(0)' }], { duration: 750, easing: 'ease-out' });
    setTimeout(() => { v.vx = -v.vx; }, 330);
  },
  zwem(v) {     // vis: korte zwembeweging door de lucht
    v.boost = 2.8; v.boostTijd = 1.3;
    v.reactie.animate([0, 16, -16, 14, -12, 8, 0].map(d => ({ transform: `rotate(${d}deg) scaleY(${1 - Math.abs(d) / 160})` })), { duration: 1100 });
  },
  spat(v) {     // uit elkaar spatten en later ergens anders terugkomen
    spatUiteen(v);
    const def = v.def;
    verdwijn(v, true);
    setTimeout(() => { if (actief.length < maxTegelijk() + 1) maak(def, { opduiken: true }); }, rnd(4000, 9000));
  },
  kreuk(v) {    // knijpen en terugveren
    v.reactie.animate([
      { transform: 'scale(1, 1)' }, { transform: 'scale(1.35, 0.6)', offset: 0.25 },
      { transform: 'scale(0.8, 1.25)', offset: 0.55 }, { transform: 'scale(1.08, 0.94)', offset: 0.8 }, { transform: 'scale(1, 1)' }],
      { duration: 900, easing: 'ease-out' });
  },
  stuiter(v) {
    v.reactie.animate([
      { transform: 'translateY(0)' }, { transform: 'translateY(-40%)', offset: 0.2 }, { transform: 'translateY(0)', offset: 0.4 },
      { transform: 'translateY(-20%)', offset: 0.55 }, { transform: 'translateY(0)', offset: 0.7 },
      { transform: 'translateY(-8%)', offset: 0.82 }, { transform: 'translateY(0)' }], { duration: 1200, easing: 'ease-out' });
  },
  val(v) {      // appel: valt even (zwaartekracht!) en zweeft dan verder
    v.val = 0.9;
    v.reactie.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(40deg)' }, { transform: 'rotate(0)' }], { duration: 1100 });
  },
  omval(v) {
    v.reactie.animate([
      { transform: 'rotate(0)' }, { transform: 'rotate(95deg)', offset: 0.3 }, { transform: 'rotate(80deg)', offset: 0.5 },
      { transform: 'rotate(95deg)', offset: 0.65 }, { transform: 'rotate(0)' }], { duration: 1500, easing: 'ease-in-out' });
  },
  vroem(v) {    // brommer: wheelie en gas geven
    v.boost = 2.6; v.boostTijd = 1.4;
    v.reactie.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-22deg)', offset: 0.25 }, { transform: 'rotate(-18deg)', offset: 0.7 }, { transform: 'rotate(0)' }], { duration: 1400 });
  },
  fladder(v) {  // varken: fladdert omhoog
    v.vy = -260 * s; v.basisVy = -40 * s;
    v.reactie.animate([0, -8, 6, -8, 6, -4, 0].map((d, i) => ({ transform: `rotate(${d}deg) scaleY(${i % 2 ? 0.92 : 1})` })), { duration: 900 });
  },
  baan(v) {     // citroen-planeet: maakt een klein rondje
    v.reactie.animate([0, 60, 120, 180, 240, 300, 360].map(a => {
      const r = 26, x = Math.cos(a * Math.PI / 180) * r - r, y = Math.sin(a * Math.PI / 180) * r;
      return { transform: `translate(${x}px, ${y}px) rotate(${a}deg)` };
    }), { duration: 1300, easing: 'ease-in-out' });
  },
  dubbeltol(v) { // wekker: tolt en rinkelt
    v.reactie.animate([
      { transform: 'rotate(0) scale(1)' }, { transform: 'rotate(720deg) scale(1.2)', offset: 0.6 },
      { transform: 'rotate(712deg) scale(1.15)', offset: 0.7 }, { transform: 'rotate(728deg) scale(1.1)', offset: 0.8 }, { transform: 'rotate(720deg) scale(1)' }],
      { duration: 1300, easing: 'ease-in-out' });
  },
  blaas(v) {    // ventilator: blaast de andere voorwerpen weg
    v.reactie.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-10deg) scale(1.1)' }, { transform: 'rotate(0)' }], { duration: 900 });
    for (const a of actief) {
      if (a === v || a.weg) continue;
      const dx = a.x - v.x, dy = a.y - v.y, d = Math.hypot(dx, dy);
      if (d < 520 * s) {
        a.vx += (dx / (d || 1)) * 260 * s * (1 - d / (520 * s));
        a.vy += (dy / (d || 1)) * 200 * s * (1 - d / (520 * s));
        a.draai += rnd(-200, 200);
      }
    }
  },
  schud(v) {
    v.reactie.animate([0, -8, 8, -7, 7, -4, 4, 0].map((x, i) => ({ transform: `translateX(${x}%) scale(${1 + (i < 6 ? 0.12 : 0)})` })), { duration: 700 });
  },
  hap(v) {      // haai: hapt naar je
    v.reactie.animate([
      { transform: 'scale(1)' }, { transform: 'scale(1.35) rotate(-6deg)', offset: 0.3 },
      { transform: 'scale(0.9) rotate(4deg)', offset: 0.5 }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'scale(1)' }],
      { duration: 800, easing: 'ease-out' });
  },
};

/* ---------- Voorwerpen verslepen en weggooien ---------- */

function sleepbaar(v) {
  const el = v.el;
  el.addEventListener('pointerdown', e => {
    if (v.weg || v.sleep) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    v.sleep = { id: e.pointerId, dx: v.x - e.clientX, dy: v.y - e.clientY, sx: e.clientX, sy: e.clientY,
                bewogen: false, spoor: [{ t: performance.now(), x: e.clientX, y: e.clientY }] };
  });
  el.addEventListener('pointermove', e => {
    const g = v.sleep;
    if (!g || e.pointerId !== g.id) return;
    if (!g.bewogen && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) > 6) {
      g.bewogen = true;
      el.classList.add('vast');
      g.z = el.style.zIndex; el.style.zIndex = 8;       // tijdens het slepen vooraan
    }
    if (!g.bewogen) return;
    g.spoor.push({ t: performance.now(), x: e.clientX, y: e.clientY });
    if (g.spoor.length > 8) g.spoor.shift();
    v.x = klem(e.clientX + g.dx, v.w * 0.2, W - v.w * 0.2);
    v.y = klem(e.clientY + g.dy, v.h * 0.2, H - v.h * 0.2);
  });
  const los = e => {
    const g = v.sleep;
    if (!g || e.pointerId !== g.id) return;
    v.sleep = null;
    if (!g.bewogen) return;                            // gewoon een klik/tik
    v.geenKlik = true;
    el.classList.remove('vast');
    el.style.zIndex = g.z;
    // gooien: snelheid van de laatste beweging
    const a = g.spoor[0], b = g.spoor[g.spoor.length - 1];
    const dt = Math.max(16, b.t - a.t) / 1000;
    let vx = (b.x - a.x) / dt, vy = (b.y - a.y) / dt;
    const max = 1400 * s, sp = Math.hypot(vx, vy);
    if (sp > max) { vx *= max / sp; vy *= max / sp; }
    if (Math.hypot(vx, vy) < 40 * s) vx = Math.sign(v.vx || 1) * v.snelheid;   // losgelaten zonder gooien: vliegt gewoon verder
    v.vx = vx; v.vy = vy; v.basisVy = vy * 0.3;
    v.worp = 1.6; v.beweging = 'recht'; v.golf = 6 * s; v.zwaarte = 0; v.val = 0; v.botser = false;
    v.leeftijd = 0; v.levensduur = Infinity;
    v.draai += vx / (s || 1) * 0.15;
    setTimeout(() => { v.geenKlik = false; }, 60);
  };
  el.addEventListener('pointerup', los);
  el.addEventListener('pointercancel', los);
}

function klik(v) {
  if (v.weg) return;
  KLIK[v.def.klik]?.(v);
}

// kleine stukjes van het voorwerp die wegvliegen en vervagen
function spatUiteen(v) {
  const n = 7;
  for (let i = 0; i < n; i++) {
    const st = document.createElement('div');
    st.className = 'spatje';
    const g = v.w * rnd(0.22, 0.38);
    const img = new Image();
    img.src = v.img.src;
    Object.assign(img.style, { width: `${v.w}px`, height: `${v.h}px`, display: 'block',
      transform: `translate(${-rnd(0, v.w - g)}px, ${-rnd(0, v.h - g)}px)` });
    Object.assign(st.style, { width: `${g}px`, height: `${g}px`, overflow: 'hidden', borderRadius: '40%' });
    st.appendChild(img);
    laag.appendChild(st);
    const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3), d = rnd(90, 190) * s;
    const x0 = v.x - g / 2, y0 = v.y - g / 2;
    st.animate([
      { transform: `translate(${x0}px, ${y0}px) rotate(0) scale(1)`, opacity: 1 },
      { transform: `translate(${x0 + Math.cos(a) * d}px, ${y0 + Math.sin(a) * d + 60 * s}px) rotate(${rnd(-300, 300)}deg) scale(0.4)`, opacity: 0 }],
      { duration: rnd(700, 1100), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => st.remove();
  }
}

/* ---------- 7. Eén animatielus ---------- */

let vorige = performance.now();
function lus(nu) {
  const dt = Math.min(0.05, (nu - vorige) / 1000);
  vorige = nu;
  tijd += dt;
  zweefBed();

  volgende -= dt;
  if (volgende <= 0) {
    if (actief.filter(a => !a.weg).length < maxTegelijk()) maak(kiesVoorwerp());
    // willekeurige pauzes: soms meteen nog een, soms lang niets
    volgende = rnd(2, 8) * (1.35 - vreemd * 0.7) * (Math.random() < 0.15 ? 0.25 : 1);
  }
  for (const v of [...actief]) vlieg(v, dt);
  requestAnimationFrame(lus);
}

/* ---------- 8. Start ---------- */

zetTijd(true);
plaats();
const bedKlaar = () => { leesBedvorm(); };
if (bedEl.complete && bedEl.naturalWidth) bedKlaar(); else bedEl.addEventListener('load', bedKlaar);
addEventListener('resize', plaats);
setInterval(() => zetTijd(false), 20000);   // blijft mee veranderen als de pagina open staat
requestAnimationFrame(lus);
