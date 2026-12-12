/* =========================================================
   EDITIE 6 — Wolken Archief

   ▸ FOTO'S, DATUMS EN COÖRDINATEN AANPASSEN: alleen in ARCHIEF hieronder.
     - een foto toevoegen: zet het bestand in img/fotos/ en voeg een regel toe
     - datum:  'JJJJ-MM-DD'
     - lat/lon: de GPS-coördinaten (kommagetal, met een punt), bv. 51.0546 en 3.7215
       → de link naar Google Maps wordt hier automatisch van gemaakt
     - een nieuwe maand: voeg een blok toe (er zijn 4 gekleurde mapjes in het ontwerp)
   ========================================================= */

const ARCHIEF = [
  {
    maand: 'September',
    fotos: [
      { bestand: 'PlattelandOudenaardeMATER.jpg', datum: '2026-09-26', plaats: 'Mater, Oudenaarde',           lat: 50.8335, lon: 3.6620 },
      { bestand: 'IMG_7232_2.jpg',                datum: '2026-09-28', plaats: 'Citadelpark, Gent',           lat: 51.0379, lon: 3.7224 },
      { bestand: 'bdd3c10c.jpg',                   datum: '2026-09-30', plaats: 'Scheldemeersen, Gavere',      lat: 50.9290, lon: 3.6620 },
    ],
  },
  {
    maand: 'Oktober',
    fotos: [
      { bestand: 'Eedverbondkaai.jpg',            datum: '2026-10-02', plaats: 'Eedverbondkaai, Gent',        lat: 51.0381, lon: 3.7339 },
      { bestand: '2d5cc84b.jpg',                   datum: '2026-10-04', plaats: 'Bos \'t Ename, Oudenaarde',   lat: 50.8578, lon: 3.6480 },
      { bestand: '7e9a7a6d.jpg',                   datum: '2026-10-07', plaats: 'Zingem, Kruisem',             lat: 50.9050, lon: 3.6520 },
      { bestand: 'DampoortGent.jpg',            datum: '2026-10-09', plaats: 'Dampoort, Gent',              lat: 51.0622, lon: 3.7385 },
      { bestand: 'IMG_7252_2.jpg',                datum: '2026-10-11', plaats: 'Markt, Brugge',               lat: 51.2089, lon: 3.2242 },
      { bestand: '78e2a81c.jpg',                   datum: '2026-10-14', plaats: 'Mullem, Oudenaarde',          lat: 50.8850, lon: 3.5970 },
      { bestand: 'GentCentrumErgens.jpg',         datum: '2026-10-16', plaats: 'Kouter, Gent',                lat: 51.0505, lon: 3.7243 },
      { bestand: 'VeldWelden.jpg',              datum: '2026-10-18', plaats: 'Welden, Oudenaarde',          lat: 50.8731, lon: 3.6598 },
      { bestand: 'ThuisMeerhemOudeenarde.jpg',    datum: '2026-10-21', plaats: 'Oudenaarde',                  lat: 50.8450, lon: 3.6040 },
      { bestand: 'IMG_7239_2.jpg',                datum: '2026-10-23', plaats: 'Scheldekaai, Oudenaarde',     lat: 50.8478, lon: 3.6086 },
      { bestand: 'ZeeOostende.jpg',             datum: '2026-10-25', plaats: 'Strand, Oostende',            lat: 51.2318, lon: 2.9175 },
      { bestand: '85f92a90.jpg',                   datum: '2026-10-28', plaats: 'Etikhove, Maarkedal',         lat: 50.8100, lon: 3.6920 },
      { bestand: 'GentBijHetWaterKorenmarkt.jpg', datum: '2026-10-30', plaats: 'Korenmarkt, Gent',            lat: 51.0546, lon: 3.7214 },
    ],
  },
  {
    maand: 'November',
    fotos: [
      { bestand: '642b2636.jpg',                   datum: '2026-11-01', plaats: 'Brakel',                      lat: 50.7970, lon: 3.7620 },
      { bestand: '9b6fac25.jpg',                   datum: '2026-11-03', plaats: 'Munkzwalm, Zwalm',            lat: 50.8760, lon: 3.7330 },
      { bestand: 'IMG_7257_2.jpg',                datum: '2026-11-06', plaats: 'Kluisbos, Kluisbergen',       lat: 50.7745, lon: 3.5047 },
      { bestand: '55551f38.jpg',                   datum: '2026-11-10', plaats: 'De Gavers, Geraardsbergen',   lat: 50.7905, lon: 3.9205 },
      { bestand: 'IMG_8416.jpg',                  datum: '2026-11-13', plaats: 'Kortrijksesteenweg, Gent',    lat: 51.0390, lon: 3.7065 },
      { bestand: '434ac2a3.jpg',                   datum: '2026-11-15', plaats: 'Kruishoutem, Kruisem',        lat: 50.9020, lon: 3.5260 },
      { bestand: '92a5273b.jpg',                   datum: '2026-11-17', plaats: 'Sint-Martens-Latem',          lat: 51.0170, lon: 3.6380 },
      { bestand: 'EedverbondkaaiGENT.jpg',        datum: '2026-11-20', plaats: 'Eedverbondkaai, Gent',        lat: 51.0372, lon: 3.7356 },
      { bestand: 'IMG_7235_2.jpg',                datum: '2026-11-22', plaats: 'Blaarmeersen, Gent',          lat: 51.0471, lon: 3.6829 },
      { bestand: 'IMG_8089.jpg',                  datum: '2026-11-24', plaats: 'Leupegem, Oudenaarde',        lat: 50.8310, lon: 3.6170 },
      { bestand: '39c13904.jpg',                   datum: '2026-11-27', plaats: 'Wortegem, Wortegem-Petegem',  lat: 50.8530, lon: 3.5130 },
      { bestand: '27d309c9.jpg',                   datum: '2026-11-29', plaats: 'Horebeke',                    lat: 50.8366, lon: 3.6912 },
    ],
  },
  {
    maand: 'December',
    fotos: [
      { bestand: 'ThuisMeerhemWelden.jpg',        datum: '2026-12-01', plaats: 'Welden, Oudenaarde',          lat: 50.8758, lon: 3.6546 },
      { bestand: 'IMG_7241_2.jpg',                datum: '2026-12-03', plaats: 'Ename, Oudenaarde',           lat: 50.8562, lon: 3.6331 },
      { bestand: '3b316fd2.jpg',                   datum: '2026-12-05', plaats: 'Destelbergen',                lat: 51.0570, lon: 3.7990 },
      { bestand: 'BrusselGroteMarkt.jpg',         datum: '2026-12-06', plaats: 'Grote Markt, Brussel',        lat: 50.8467, lon: 4.3525 },
      { bestand: 'IMG_8720_2.jpg',                datum: '2026-12-08', plaats: 'Campus De Sterre, Gent',      lat: 51.0255, lon: 3.7110 },
      { bestand: '8a333e6c.jpg',                   datum: '2026-12-10', plaats: 'De Pinte',                    lat: 50.9970, lon: 3.6480 },
    ],
  },
];

/* ---------- Het ontwerp (coördinaten uit de artboards, 1280 × 1024) ---------- */
// de mapjes van achter naar voor: lichaam [links, rechts, boven] en tabje [links, rechts, boven]
const MAPPEN = [
  { kleur: '#e6ff61', tekst: '#000bf8', lichaam: [91.47, 1188.87, 454.06], tab: [781.81, 1063.83, 411.29] },
  { kleur: '#f4b2ff', tekst: '#000bf8', lichaam: [74.44, 1207.44, 554.67], tab: [810.71, 1010.40, 509.38] },
  { kleur: '#0041e2', tekst: '#e6ff61', lichaam: [60.51, 1221.37, 644.44], tab: [360.53, 654.81, 599.55] },
  { kleur: '#61ff85', tekst: '#000bf8', lichaam: [45.03, 1236.85, 738.86], tab: [793.49, 1099.42, 696.90] },
];
const VOORKANT = { kleur: '#91fffd', lichaam: [23.55, 1256.45, 837.98], titel: [604, 893, 626, 76] };
const KAART = { x: 41.22, y: 29.63, b: 1189.62, h: 958.8, r: 45.38 };   // artboard 1
const FOTO_STAAND = { x: 178.55, y: 56.29, b: 685.44, h: 913.92 };     // de grote foto in artboard 1
const PIJL_LINKS = { x: 113, y: 437 }, PIJL_MAAT = 58;                  // (de rechterpijl volgt de foto)
const INFO = { x: 885, onder: 945 };   // in het ontwerp op x 865, net naast de foto

/* ---------- Basis ---------- */
const $ = id => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const archief = $('archief'), stapel = $('stapel'), kaart = $('kaart'), vlak = $('vlak'), tab = $('tab'),
  fotosEl = $('fotos'), vorigeKnop = $('vorige'), volgendeKnop = $('volgende'),
  info = $('info'), datumEl = $('datum'), coordEl = $('coord');
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const maanden = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const mooieDatum = d => { const [j, m, dag] = d.split('-').map(Number); return `${dag} ${maanden[m - 1]} ${j}`; };
const graden = (v, pos, neg) => `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`;
const mapsLink = f => `https://www.google.com/maps?q=${f.lat},${f.lon}`;
const el = (naam, attr = {}) => { const e = document.createElementNS(NS, naam); for (const k in attr) e.setAttribute(k, attr[k]); return e; };

// de foto's al laden zodra je over een mapje gaat
const geladen = new Set();
function laadMap(i) { ARCHIEF[i]?.fotos.forEach(f => { if (!geladen.has(f.bestand)) { geladen.add(f.bestand); new Image().src = `img/fotos/${f.bestand}`; } }); }

/* ---------- Schaal: van ontwerp naar scherm ---------- */
let W, H, staand, s, X, Y;
function meet() {
  W = innerWidth; H = innerHeight;
  staand = W / H < 0.9;
  if (!staand) {
    // computer: het ontwerp in zijn geheel, onderaan tegen de rand (zoals artboard 2)
    s = Math.min(W / 1280, H / 1024);
    const ox = (W - 1280 * s) / 2, oy = H - 1024 * s;
    X = x => ox + x * s; Y = y => oy + y * s;
  } else {
    // gsm: zelfde opbouw, over de volle breedte en hoogte
    const sx = (W - 16) / (1256.45 - 23.55), sy = H / 1024;
    s = Math.min(sx * 1.6, sy);
    X = x => 8 + (x - 23.55) * sx; Y = y => (y - 1024) * sy + H;
  }
}

/* ---------- 1. De stapel tekenen ---------- */
// een mapje = lichaam + schuin tabje, als één vorm (zoals in het ontwerp)
function mapVorm(l, r, boven, tab, straal) {
  const onder = H + 40;
  let d = `M${l},${onder} V${boven + straal} Q${l},${boven} ${l + straal},${boven}`;
  if (tab) {
    const [tl, tr, tb] = tab;
    const schuin = (boven - tb) * 0.9, rt = Math.min(straal * 0.8, (boven - tb) * 0.45);
    d += ` H${tl} L${tl + schuin - rt * 0.7},${tb + rt * 0.75} Q${tl + schuin},${tb} ${tl + schuin + rt},${tb}`
       + ` H${tr - schuin - rt} Q${tr - schuin},${tb} ${tr - schuin + rt * 0.7},${tb + rt * 0.75} L${tr},${boven}`;
  }
  d += ` H${r - straal} Q${r},${boven} ${r},${boven + straal} V${onder} Z`;
  return d;
}

let mapEls = [], hoverMap = -1;
function tekenStapel() {
  if (typeof stopGlippers === 'function') stopGlippers();
  stapel.innerHTML = '';
  const defs = el('defs');
  const flt = el('filter', { id: 'glip-schaduw', x: '-20%', y: '-20%', width: '140%', height: '140%' });
  flt.appendChild(el('feDropShadow', { dx: 0, dy: 2, stdDeviation: 4, 'flood-color': '#000bf8', 'flood-opacity': 0.22 }));
  defs.appendChild(flt); stapel.appendChild(defs);
  stapel.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const straal = Math.max(8, 17.9 * s);

  // de vier mapjes (achter → voor)
  mapEls = MAPPEN.map((m, i) => {
    const g = el('g', { class: 'map', tabindex: 0, role: 'button', 'aria-label': `${ARCHIEF[i]?.maand || ''} openen` });
    g.style.animationDelay = `${0.08 * i}s`;
    const [l, r, b] = m.lichaam, [tl, tr, tb] = m.tab;
    let txl = X(tl), txr = X(tr);
    const minBreed = (Y(b) - Y(tb)) * 2.2 + 78;               // op smalle schermen: tabje breed genoeg voor de maand
    if (txr - txl < minBreed) { const mid = (txl + txr) / 2; txl = mid - minBreed / 2; txr = mid + minBreed / 2; }
    g.appendChild(el('path', { d: mapVorm(X(l), X(r), Y(b), [txl, txr, Y(tb)], straal), fill: m.kleur }));
    const label = el('text', { class: 'map__label', x: (txl + txr) / 2, y: (Y(tb) + Y(b)) / 2 + 1, fill: m.tekst,
      'font-size': Math.max(11, 18 * s) });
    label.textContent = (ARCHIEF[i]?.maand || '').toUpperCase();
    g.appendChild(label);
    if (ARCHIEF[i]) {
      g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') zweef(i); });
      g.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && hoverMap === i) zweef(-1); });
      g.addEventListener('focus', () => zweef(i));
      g.addEventListener('click', () => openMap(i));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openMap(i); } });
    }
    stapel.appendChild(g);
    return g;
  });

  // het voorste mapje met 'Wolken Archief'
  const v = el('g', { class: 'voorkant' });
  v.style.animationDelay = `${0.08 * MAPPEN.length}s`;
  const [l, r, b] = VOORKANT.lichaam;
  v.appendChild(el('path', { d: mapVorm(X(l), X(r), Y(b), null, straal), fill: VOORKANT.kleur }));
  const [tx, ty, tb2, th] = VOORKANT.titel;
  const breed = staand ? Math.min(X(tx + tb2) - X(tx), W * 0.62) : X(tx + tb2) - X(tx);
  const hoog = breed * th / tb2;
  v.appendChild(el('image', { href: 'img/wolken-archief.svg', x: X(tx + tb2) - breed, y: (Y(ty) + Y(ty + th)) / 2 - hoog / 2 + (staand ? 0 : 0), width: breed, height: hoog }));
  stapel.appendChild(v);
  stapel.addEventListener('pointerleave', () => zweef(-1));
  zweef(hoverMap, true);
}

// muis over een mapje: dat mapje komt naar boven en naar voren, de rest schuift een beetje mee
function zweef(i, direct) {
  hoverMap = i;
  const op = (staand ? 16 : 24 * s), mee = (staand ? 5 : 7 * s);
  mapEls.forEach((g, j) => {
    let dy = 0, sc = 1;
    if (i >= 0) {
      if (j === i) { dy = -op; sc = 1.012; }
      else if (j < i) dy = -mee * (1 - (i - j) * 0.25);     // mapjes erachter gaan iets mee omhoog
      else dy = mee * (1 - (j - i - 1) * 0.3);             // mapjes ervoor zakken iets
    }
    if (direct) g.style.transition = 'none';
    g.style.transform = `translateY(${dy.toFixed(1)}px) scale(${sc})`;
    g.style.transformOrigin = `${W / 2}px ${H}px`;
    if (direct) requestAnimationFrame(() => { g.style.transition = ''; });
  });
  if (i >= 0) laadMap(i);
  if (!direct && typeof glipHover === 'function') glipHover(i);
}


/* ---------- 1b. Foto's die uit de mapjes glippen ----------
   Af en toe schuift er vanzelf één foto uit een mapje omhoog en weer terug.
   Bij hover piept er sneller een foto uit dát mapje.
   De foto zit ín het mapje: ze komt van achter het mapje ervoor (of de voorkant) tevoorschijn. */
const GLIP = {
  eerste: [2600, 4200],      // eerste keer na het openen van de pagina (ms)
  pauze: [4500, 10000],      // tijd tussen twee foto's (onregelmatig)
  zichtbaar: [1900, 3000],   // hoe lang een foto blijft staan
  rust: 4000,                // na hover of klikken: zo lang geen automatische foto's
};
const foto = { laden: new Map() };
// een foto pas tonen als ze geladen is (anders zou ze leeg verschijnen)
function laadFoto(f) {
  if (!foto.laden.has(f.bestand)) foto.laden.set(f.bestand, new Promise(ok => {
    const im = new Image();
    im.onload = () => { f.w = im.naturalWidth; f.h = im.naturalHeight; ok(f); };
    im.onerror = () => ok(null);
    im.src = `img/fotos/${f.bestand}`;
  }));
  return foto.laden.get(f.bestand);
}
const rnd = (a, b) => a + Math.random() * (b - a);
const uitStap = t => 1 - Math.pow(1 - t, 3);                                   // zacht uitlopen
const terugStap = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const veerStap = t => { const c = 1.3; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };   // klein beetje doorschieten

let glippers = [], autoFoto = null, hoverFoto = null, autoTimer = 0, rustTot = 0, vorigeMap = -1, vorigeFoto = '';
const voorRand = i => (i + 1 < MAPPEN.length ? Y(MAPPEN[i + 1].lichaam[2]) : Y(VOORKANT.lichaam[2]));

function maakGlipper(i, f, hover) {
  const g = mapEls[i];
  if (!g) return null;
  const staandFoto = f.h >= f.w;
  let b = staand ? W * 0.34 : 250 * s;
  if (!staandFoto) b *= 1.3;
  const rand = Math.max(4, 7 * s);
  // plaats: ergens in het mapje, maar niet voor het tabje (zodat de maand leesbaar blijft)
  const [l, r] = MAPPEN[i].lichaam, [tl, tr] = MAPPEN[i].tab;
  const links = Math.max(X(l) + 24 * s + rand, 12 + rand), rechts = Math.min(X(r) - 24 * s - rand, W - 12 - rand) - b;
  // niet voor het eigen tabje en liefst ook niet achter het tabje van het mapje ervoor
  const eigen = [X(tl) - 14, X(tr) + 14];
  const ervoor = MAPPEN[i + 1] ? [X(MAPPEN[i + 1].tab[0]) - 14, X(MAPPEN[i + 1].tab[1]) + 14] : null;
  const L = links, R = rechts + b;                                 // ruimte waarin de hele foto moet passen
  const gaten = blok => {                                          // vrije stukken tussen de tabjes
    let vrij = [[L, R]];
    for (const [a, z] of blok) vrij = vrij.flatMap(([p, q]) => [[p, Math.min(q, a)], [Math.max(p, z), q]]).filter(([p, q]) => q - p > 1);
    return vrij;
  };
  let kans = gaten(ervoor ? [eigen, ervoor] : [eigen]).filter(([p, q]) => q - p >= b);
  if (!kans.length) kans = gaten([eigen]).filter(([p, q]) => q - p >= b * 0.75);
  let x;
  if (kans.length) {
    const [p, q] = kans[Math.floor(Math.random() * kans.length)];
    if (q - p < b) { const k = (q - p) / b; b *= k; }               // net te krap: foto iets kleiner
    x = rnd(p, q - b);
  } else x = rnd(links, rechts);
  const h = b * f.h / f.w;
  const voor = voorRand(i);
  const weg = voor + 14 + b * 0.15;                               // helemaal achter het mapje ervoor
  const deel = hover ? 0.84 : 0.78;                                // hoeveel er boven de rand uitkomt (genoeg om de wolken te zien)
  const op = Math.max(14 + rand, voor - h * deel);
  const kant = Math.random() < 0.5 ? -1 : 1;
  const r0 = rnd(-2.5, 2.5), r1 = r0 + kant * rnd(3.5, 7.5);

  const el2 = el('g', { class: 'glip', 'pointer-events': 'none' });
  el2.appendChild(el('rect', { x: -rand, y: -rand, width: b + 2 * rand, height: h + 2 * rand, rx: 2, fill: '#fff', filter: 'url(#glip-schaduw)' }));
  el2.appendChild(el('image', { href: `img/fotos/${f.bestand}`, width: b, height: h, preserveAspectRatio: 'xMidYMid slice' }));
  g.insertBefore(el2, g.querySelector('.map__label'));             // ín het mapje, achter het mapje ervoor
  const o = { el: el2, i, b, h, p: { x, y: weg, r: r0 }, weg: { x, y: weg, r: r0 }, uit: { x: x + kant * rnd(6, 16) * s, y: op, r: r1 }, tw: null };
  zetGlip(o);
  glippers.push(o);
  return o;
}
function zetGlip(o) {
  const { x, y, r } = o.p;
  o.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(2)} ${o.b / 2} ${o.h})`);
}
function beweeg(o, naar, duur, stap) {
  return new Promise(ok => { o.tw = { van: { ...o.p }, naar, t0: performance.now(), duur, stap, ok }; glipLus(); });
}
let glipRaf = 0;
function glipLus() {
  if (glipRaf) return;
  const stapje = nu => {
    glipRaf = 0;
    let bezigNog = false;
    for (const o of glippers) {
      if (!o.tw) continue;
      const t = Math.min(1, (nu - o.tw.t0) / o.tw.duur), k = o.tw.stap(t);
      for (const n of ['x', 'y', 'r']) o.p[n] = o.tw.van[n] + (o.tw.naar[n] - o.tw.van[n]) * k;
      zetGlip(o);
      if (t >= 1) { const ok = o.tw.ok; o.tw = null; ok(); } else bezigNog = true;
    }
    if (bezigNog) glipRaf = requestAnimationFrame(stapje);
  };
  glipRaf = requestAnimationFrame(stapje);
}
function weg(o, duur = 900) {
  if (!o || o.terug) return Promise.resolve();
  o.terug = true;
  return beweeg(o, o.weg, duur, terugStap).then(() => {
    o.el.remove();
    glippers = glippers.filter(x => x !== o);
  });
}
function kiesFoto(i) {
  const lijst = ARCHIEF[i].fotos.filter(f => f.bestand !== vorigeFoto);
  const f = lijst[Math.floor(Math.random() * lijst.length)] || ARCHIEF[i].fotos[0];
  vorigeFoto = f.bestand;
  return f;
}

// automatisch: af en toe, telkens maar één foto
function planAuto(ms) {
  clearTimeout(autoTimer);
  autoTimer = setTimeout(autoGlip, ms ?? rnd(...GLIP.pauze));
}
async function autoGlip() {
  const stil = rustig || open >= 0 || bezig || document.hidden || hoverMap >= 0 || hoverFoto || autoFoto || Date.now() < rustTot;
  if (stil) { planAuto(rustig ? 1e9 : 2500); return; }
  let i;
  do i = Math.floor(Math.random() * ARCHIEF.length); while (ARCHIEF.length > 1 && i === vorigeMap);
  vorigeMap = i;
  const f = await laadFoto(kiesFoto(i));
  if (!f || open >= 0 || hoverMap >= 0 || hoverFoto) { planAuto(2500); return; }
  const o = maakGlipper(i, f, false);
  if (!o) { planAuto(); return; }
  autoFoto = o;
  await beweeg(o, o.uit, 1250, uitStap);
  await new Promise(ok => { o.wacht = setTimeout(ok, rnd(...GLIP.zichtbaar)); });
  if (autoFoto === o) { await weg(o, 1050); autoFoto = null; }
  planAuto();
}
function stopAuto(snel) {
  if (autoFoto) { clearTimeout(autoFoto.wacht); const o = autoFoto; autoFoto = null; weg(o, snel ? 380 : 600).then(() => planAuto()); }
}

// hover: sneller en duidelijker een foto uit dát mapje
let hoverVolg = 0;
async function glipHover(i) {
  rustTot = Date.now() + GLIP.rust;
  const nr = ++hoverVolg;
  if (hoverFoto && hoverFoto.i !== i) { weg(hoverFoto, 420); hoverFoto = null; }
  if (i < 0 || rustig) { if (hoverFoto) { weg(hoverFoto, 520); hoverFoto = null; } return; }
  if (hoverFoto) return;                                           // dit mapje heeft er al een
  stopAuto(true);
  const f = await laadFoto(kiesFoto(i));
  if (!f || nr !== hoverVolg || hoverMap !== i || open >= 0) return;
  const o = maakGlipper(i, f, true);
  if (!o) return;
  hoverFoto = o;
  beweeg(o, o.uit, 520, veerStap);
}
function stopGlippers() {
  clearTimeout(autoTimer);
  if (autoFoto) clearTimeout(autoFoto.wacht);
  glippers.forEach(o => o.el.remove());
  glippers = []; autoFoto = hoverFoto = null; hoverVolg++;
}

/* ---------- 2. Een mapje openen ---------- */
let open = -1, volgorde = [], fotoEls = [], bezig = false, kaartRect = null;

function kaartMaat() {
  if (!staand) {
    const s1 = Math.min(W / 1280, H / 1024), ox = (W - 1280 * s1) / 2, oy = (H - 1024 * s1) / 2;
    return { s1, ox, oy, x: ox + KAART.x * s1, y: oy + KAART.y * s1, b: KAART.b * s1, h: KAART.h * s1, r: KAART.r * s1 };
  }
  const y = 76, rand = 22;                                    // rand: plek om naast de kaart te tikken
  return { s1: 0, x: rand, y, b: W - 2 * rand, h: H - y - rand, r: 26 };
}

// waar de foto komt (staand of liggend), in schermpixels
function fotoBox(f) {
  const k = kaartRect, liggend = f.w > f.h;
  if (!staand) {
    const { s1, ox, oy } = k;
    if (!liggend) return { x: ox + FOTO_STAAND.x * s1, y: oy + FOTO_STAAND.y * s1, b: FOTO_STAAND.b * s1, h: FOTO_STAAND.h * s1 };
    const h = 640 * s1, b = h * f.w / f.h;
    return { x: ox + FOTO_STAAND.x * s1, y: oy + (FOTO_STAAND.y + FOTO_STAAND.h / 2) * s1 - h / 2, b, h };
  }
  const boven = k.y + 22, onder = k.y + k.h - 92;            // ruimte tussen de bovenrand en de tekst
  const maxB = k.b - 32, maxH = onder - boven - 70;            // 70: de pijlen onder de foto
  let b = maxB, h = b * f.h / f.w;
  if (h > maxH) { h = maxH; b = h * f.w / f.h; }
  const y = boven + (onder - boven - 70 - h) / 2;
  return { x: k.x + (k.b - b) / 2, y, b, h };
}

function openMap(i) {
  if (bezig || open >= 0) return;
  open = i; bezig = true;
  stopAuto(true); if (hoverFoto) { weg(hoverFoto, 300); hoverFoto = null; }
  const m = MAPPEN[i], map = ARCHIEF[i];
  archief.style.setProperty('--kleur-tekst', m.tekst);
  kaart.setAttribute('aria-hidden', 'false');

  // de foto's van dit mapje, als een stapeltje
  fotosEl.innerHTML = '';
  fotoEls = map.fotos.map((f, j) => {
    const fig = document.createElement('figure');
    fig.className = 'foto';
    const img = new Image();
    img.src = `img/fotos/${f.bestand}`; img.alt = `Wolken boven ${f.plaats}, ${mooieDatum(f.datum)}`; img.draggable = false;
    img.decoding = 'async';
    fig.appendChild(img);
    // nog niet geladen: ga uit van staand; zodra de maat bekend is, wordt de foto op de juiste plek gezet
    f.w = f.w || 3; f.h = f.h || 4;
    img.addEventListener('load', () => { f.w = img.naturalWidth; f.h = img.naturalHeight; plaatsFotos(true); });
    fig.scheef = j === 0 ? 0 : ((j * 37) % 7 - 3) * 0.6;        // elk fotootje ligt een beetje anders
    fig.dx = ((j * 53) % 9 - 4) * 0.8; fig.dy = ((j * 29) % 7 - 3) * 1;
    fotosEl.appendChild(fig);
    return fig;
  });
  volgorde = fotoEls.map((_, j) => j);
  zetSleep();

  layoutKaart();
  plaatsFotos(true);
  toonInfo(true);

  // het mapje gaat open: de kaart groeit vanuit het mapje
  const [l, r, b] = m.lichaam;
  const van = { x: X(l), y: Y(b), b: X(r) - X(l), h: H - Y(b) };
  vlak.style.background = m.kleur;
  const k = kaartRect;
  archief.classList.add('is-open');
  try { history.pushState({ map: i }, ''); } catch (_) {}      // zo sluit 'terug' van je browser of gsm het mapje
  const duur = rustig ? 1 : 520;
  vlak.animate([
    { transform: `translate(${van.x - k.x}px, ${van.y - k.y}px) scale(${van.b / k.b}, ${van.h / k.h})`, borderRadius: `${k.r * 0.4}px` },
    { transform: 'none', borderRadius: `${k.r}px` },
  ], { duration: duur, easing: 'cubic-bezier(.2,.85,.25,1)' }).finished.then(() => {
    archief.classList.add('is-klaar');
    bezig = false;
    volgendeKnop.focus({ preventScroll: true });
  });
}

// dichtdoen: naast de kaart klikken, het tabje, Esc of 'terug' van de browser/gsm: gaat via de browsergeschiedenis
function sluitMap() {
  if (open < 0 || bezig) return;
  if (history.state && history.state.map != null) { history.back(); return; }   // → popstate → sluitNu()
  sluitNu();
}
addEventListener('popstate', () => { if (open >= 0) sluitNu(); });

function sluitNu() {
  if (open < 0) return;
  if (bezig) { setTimeout(sluitNu, 200); return; }
  bezig = true;
  const m = MAPPEN[open], k = kaartRect;
  const [l, r, b] = m.lichaam;
  const naar = { x: X(l), y: Y(b), b: X(r) - X(l), h: H - Y(b) };
  archief.classList.remove('is-klaar');
  const duur = rustig ? 1 : 460;
  setTimeout(() => {
    archief.classList.remove('is-open');
    vlak.animate([
      { transform: 'none', borderRadius: `${k.r}px` },
      { transform: `translate(${naar.x - k.x}px, ${naar.y - k.y}px) scale(${naar.b / k.b}, ${naar.h / k.h})`, borderRadius: `${k.r * 0.4}px`, opacity: 0.6 },
    ], { duration: duur, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.then(() => {
      kaart.setAttribute('aria-hidden', 'true');
      fotosEl.innerHTML = ''; fotoEls = [];
      const terugNaar = open;
      open = -1; bezig = false;
      rustTot = Date.now() + 1500; planAuto();
      mapEls[terugNaar]?.focus({ preventScroll: true });
    });
  }, rustig ? 0 : 140);
}

/* de kaart, het tabje, de pijlen en de tekst op hun plaats zetten */
function layoutKaart() {
  kaartRect = kaartMaat();
  const k = kaartRect, m = MAPPEN[open];
  Object.assign(vlak.style, { left: `${k.x}px`, top: `${k.y}px`, width: `${k.b}px`, height: `${k.h}px`, borderRadius: `${k.r}px`, background: m.kleur });

  // het tabje bovenop de kaart (zelfde kleur en plaats als op het mapje): klik = mapje dicht
  const th = staand ? 30 : Math.max(22, (KAART.y - 4) * k.s1);
  let tl, tr;
  if (!staand) { tl = k.ox + m.tab[0] * k.s1; tr = k.ox + m.tab[1] * k.s1; }
  else { tl = k.x + 18; tr = tl + Math.min(170, k.b * 0.45); }
  Object.assign(tab.style, { left: `${tl - 2}px`, top: `${k.y - th}px`, width: `${tr - tl + 4}px`, height: `${th + 3}px` });
  tab.setAttribute('viewBox', `${tl - 2} ${k.y - th} ${tr - tl + 4} ${th + 3}`);
  const schuin = th * 0.9, rt = th * 0.45;
  tab.innerHTML = '';
  tab.appendChild(el('path', { fill: m.kleur, d: `M${tl},${k.y + 2} L${tl},${k.y} L${tl + schuin - rt * 0.7},${k.y - th + rt * 0.75} Q${tl + schuin},${k.y - th} ${tl + schuin + rt},${k.y - th} H${tr - schuin - rt} Q${tr - schuin},${k.y - th} ${tr - schuin + rt * 0.7},${k.y - th + rt * 0.75} L${tr},${k.y} L${tr},${k.y + 2}` }));
  tab.appendChild(el('rect', { x: tl - 1, y: k.y - 0.5, width: tr - tl + 2, height: 3, fill: m.kleur }));
  const t = el('text', { x: (tl + tr) / 2, y: k.y - th / 2 + 1, fill: m.tekst, 'font-size': staand ? 13 : Math.max(11, 16 * k.s1) });
  t.textContent = ARCHIEF[open].maand.toUpperCase();
  tab.appendChild(t);
  tab.setAttribute('tabindex', '0');

  // tekstgroottes en plaatsen
  const fs = staand ? 15 : Math.max(12, 24 * k.s1);
  info.style.fontSize = `${fs}px`;
  const p = staand ? 40 : PIJL_MAAT * k.s1;
  for (const knop of [vorigeKnop, volgendeKnop]) Object.assign(knop.style, { width: `${p}px`, height: `${p}px` });
  if (!staand) {
    Object.assign(vorigeKnop.style, { left: `${k.ox + PIJL_LINKS.x * k.s1}px`, top: `${k.oy + PIJL_LINKS.y * k.s1}px` });
    volgendeKnop.style.top = vorigeKnop.style.top;
    Object.assign(info.style, { left: `${k.ox + INFO.x * k.s1}px`, right: `${W - (k.x + k.b) + 30 * k.s1}px`, top: 'auto', bottom: `${H - (k.oy + INFO.onder * k.s1)}px` });
  } else {
    Object.assign(info.style, { left: `${k.x + 20}px`, right: `${W - (k.x + k.b) + 20}px`, top: 'auto', bottom: `${H - (k.y + k.h) + 18}px` });
  }
}

function plaatsFotos(direct) {
  if (open < 0) return;
  const map = ARCHIEF[open];
  volgorde.forEach((j, plek) => {
    const fig = fotoEls[j], f = map.fotos[plek === 0 || fig.weg ? j : volgorde[0]], box = fotoBox(f);
    Object.assign(fig.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.b}px`, height: `${box.h}px`, zIndex: 100 - plek });
    if (!fig.weg) zetPose(fig, plek, direct);
    fig.classList.toggle('is-boven', plek === 0);
  });
  // de rechterpijl staat net naast de foto (zoals in het ontwerp); op gsm onder de foto
  const boven = fotoBox(map.fotos[volgorde[0]]), k = kaartRect;
  if (!staand) {
    volgendeKnop.style.left = `${boven.x + boven.b + 8 * k.s1}px`;
  } else {
    const p = 40, y = boven.y + boven.h + 22;
    Object.assign(vorigeKnop.style, { left: `${k.x + 18}px`, top: `${y}px` });
    Object.assign(volgendeKnop.style, { left: `${k.x + k.b - 18 - p}px`, top: `${y}px` });
  }
}

function zetPose(fig, plek, direct) {
  const t = plek === 0 ? 'none'
    : `translate(${fig.dx * Math.min(plek, 3)}px, ${fig.dy * Math.min(plek, 3) + plek * 3}px) rotate(${fig.scheef}deg) scale(${1 - Math.min(plek, 3) * 0.012})`;
  if (direct) { fig.style.transition = 'none'; fig.style.transform = t; fig.offsetWidth; fig.style.transition = ''; }
  else fig.style.transform = t;
}

function toonInfo(direct) {
  const map = ARCHIEF[open], j = volgorde[0], f = map.fotos[j];
  const zet = () => {
    datumEl.textContent = mooieDatum(f.datum);
    coordEl.textContent = `${graden(f.lat, 'N', 'Z')}, ${graden(f.lon, 'O', 'W')}`;
    coordEl.href = mapsLink(f);
    coordEl.setAttribute('aria-label', `Coördinaten ${coordEl.textContent}: openen in Google Maps`);
  };
  if (direct) return zet();
  info.classList.add('is-wissel');
  setTimeout(() => { zet(); info.classList.remove('is-wissel'); }, 130);
}

/* ---------- 3. Bladeren ---------- */
// alle eigenschappen van een foto samen laten bewegen (positie, maat en draaiing)
const beweging = (duur, curve) => ['transform', 'left', 'top', 'width', 'height'].map(e => `${e} ${duur}ms ${curve}`).join(', ');
const OPZIJ = (box) => `translate(${-(staand ? Math.min(box.b * 0.42, box.x - 8 + box.b * 0.25) : box.b * 0.62 + 30)}px, -10px) rotate(-7deg)`;   // op gsm minder ver, zodat ze in beeld blijft

// volgende: de bovenste foto schuift rustig opzij en glijdt dan onderaan het stapeltje; de volgende ligt klaar
function volgende() {
  if (bezig || open < 0 || volgorde.length < 2) return;
  bezig = true;
  const fig = fotoEls[volgorde[0]], box = fotoBox(ARCHIEF[open].fotos[volgorde[0]]);
  const t1 = rustig ? 0 : 460, t2 = rustig ? 0 : 720;
  fig.weg = true;
  fig.style.zIndex = 102;                                       // blijft bovenop tot ze opzij is
  fig.style.transition = beweging(t1, 'cubic-bezier(.25,.7,.35,1)');
  fig.style.transform = OPZIJ(box);
  volgorde.push(volgorde.shift());
  // de nieuwe bovenste foto komt meteen recht te liggen, de rest schuift een plaatsje op
  volgorde.forEach((j, plek) => {
    const e = fotoEls[j];
    if (e === fig) return;
    e.style.transition = '';
    e.style.zIndex = 100 - plek; zetPose(e, plek);
    e.classList.toggle('is-boven', plek === 0);
  });
  toonInfo();
  zetPijlRechts();
  setTimeout(() => {
    // nu onder alle andere foto's schuiven en rustig onderaan gaan liggen
    fig.weg = false;
    fig.style.zIndex = 1;
    fig.style.transition = beweging(t2, 'cubic-bezier(.45,0,.25,1)');
    plaatsFotos();
    setTimeout(() => { fig.style.transition = ''; bezig = false; }, t2);
  }, t1);
}

// vorige: de onderste foto schuift van onder het stapeltje opzij en komt dan bovenop
function vorige() {
  if (bezig || open < 0 || volgorde.length < 2) return;
  bezig = true;
  const j = volgorde[volgorde.length - 1];
  const fig = fotoEls[j], box = fotoBox(ARCHIEF[open].fotos[j]);
  const t1 = rustig ? 0 : 400, t2 = rustig ? 0 : 620;
  fig.weg = true;
  Object.assign(fig.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.b}px`, height: `${box.h}px` });
  fig.style.transition = beweging(t1, 'cubic-bezier(.3,.6,.35,1)');
  fig.style.transform = OPZIJ(box);
  setTimeout(() => {
    volgorde.pop(); volgorde.unshift(j);
    fig.weg = false;
    fig.style.zIndex = 101;
    fig.style.transition = beweging(t2, 'cubic-bezier(.2,.8,.3,1)');
    plaatsFotos();
    toonInfo();
    setTimeout(() => { fig.style.transition = ''; bezig = false; }, t2);
  }, t1);
}

function zetPijlRechts() {
  if (staand) return;
  const boven = fotoBox(ARCHIEF[open].fotos[volgorde[0]]), k = kaartRect;
  volgendeKnop.style.left = `${boven.x + boven.b + 8 * k.s1}px`;
}

volgendeKnop.addEventListener('click', () => volgende());
vorigeKnop.addEventListener('click', () => vorige());
tab.addEventListener('click', sluitMap);
tab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sluitMap(); } });
// klikken naast de kaart = mapje dicht
kaart.addEventListener('pointerdown', e => {
  if (open < 0 || bezig) return;
  const k = kaartRect;
  if (e.clientX < k.x || e.clientX > k.x + k.b || e.clientY < k.y - 34 || e.clientY > k.y + k.h) sluitMap();
});
addEventListener('keydown', e => {
  if (open < 0) return;
  if (e.key === 'ArrowRight') volgende();
  else if (e.key === 'ArrowLeft') vorige();
  else if (e.key === 'Escape') sluitMap();
});

/* swipen (gsm) of slepen (muis): de bovenste foto volgt je vinger */
function zetSleep() {
  let start = null, dx = 0;
  fotosEl.onpointerdown = e => {
    const fig = e.target.closest('.foto.is-boven');
    if (!fig || bezig) return;
    start = { x: e.clientX, y: e.clientY, fig }; dx = 0;
    fig.setPointerCapture(e.pointerId);
    fig.style.transition = 'none';
  };
  fotosEl.onpointermove = e => {
    if (!start) return;
    dx = e.clientX - start.x;
    start.fig.style.transform = `translate(${dx}px, ${Math.abs(dx) * -0.03}px) rotate(${dx * 0.025}deg)`;
  };
  fotosEl.onpointerup = fotosEl.onpointercancel = () => {
    if (!start) return;
    const fig = start.fig; start = null;
    fig.style.transition = '';
    if (dx < -60) volgende();
    else if (dx > 60) { fig.style.transform = 'none'; vorige(); }
    else fig.style.transform = 'none';
  };
}

/* ---------- Start ---------- */
function alles() {
  meet();
  tekenStapel();
  if (open < 0) planAuto(3000);
  if (open >= 0) { layoutKaart(); plaatsFotos(true); }
}
let maatTimer;
addEventListener('resize', () => { clearTimeout(maatTimer); maatTimer = setTimeout(alles, 80); });
alles();
planAuto(rnd(...GLIP.eerste));
document.addEventListener('visibilitychange', () => { if (!document.hidden) planAuto(3000); });
laadMap(1);

// rechtstreeks een mapje openen, bv. ?map=oktober (handig om te testen of te tonen)
const vraag = new URLSearchParams(location.search).get('map');
if (vraag) {
  const i = ARCHIEF.findIndex(m => m.maand.toLowerCase() === vraag.toLowerCase());
  if (i >= 0) setTimeout(() => openMap(i), 400);
}
