/* =========================================================
   Editie 4 — Maak je eigen lucht
   Sleep papieren elementen uit de balk naar de lucht,
   verplaats, vergroot, draai en stapel ze.
   Er verschijnt niets rond een element: geen kader, geen knopjes.
   Groter/kleiner: scrollwiel (of knijpen) · draaien: Shift + scrollwiel (of twee vingers)
   naar voren/achteren: [ en ] · weggooien: terugslepen naar de balk (of Delete)
   ========================================================= */

/* ---------- 1. De elementen (hier voeg je later gemakkelijk iets toe) ----------
   b, h:   grootte op het canvas, in eenheden van het ontwerp (1429 × 1024)
   gedrag: hoe het element leeft (zie hoofdstuk 5)                                  */

const WOLKEN = [
  ['img/wolk-1.webp', 333.4, 168.9], ['img/wolk-2.webp', 291.0, 147.0],
  ['img/wolk-3.webp', 294.7, 151.4], ['img/wolk-4.webp', 261.0, 133.8],
  ['img/wolk-5.webp', 233.3, 118.5], ['img/wolk-6.webp', 238.4, 120.7],
  ['img/wolk-7.webp', 219.4, 122.1], ['img/wolk-8.webp', 226.7, 127.2],
  ['img/wolk-9.webp', 266.2, 139.7], ['img/wolk-10.webp', 351.7, 184.3],
];

const SOORTEN = {
  wolk:      { naam: 'Witte wolk',   beelden: WOLKEN,  gedrag: 'wolk' },
  regen:     { naam: 'Regen',        b: REGEN.breedte, h: REGEN.hoogte,  gedrag: 'regen', draaien: false },
  maan:      { naam: 'Maan',         beeld: 'img/maan.webp',      b: 153.1, h: 191.2,  gedrag: 'nacht' },
  zon:       { naam: 'Zon',          beeld: 'img/zon.webp',       b: 252.5, h: 255.4,  gedrag: 'zon' },
  // tijdelijk: wordt vervangen door BruineWOLK.png uit het ontwerp
  donker:    { naam: 'Donkere wolk', beeld: 'img/wolk-donker.webp', b: 440, h: 222.9,  gedrag: 'donker' },
  regenboog: { naam: 'Regenboog',    beeld: 'img/regenboog.webp', b: 365.0, h: 207.9,  gedrag: 'regenboog' },
  bliksem:   { naam: 'Bliksem',      beeld: 'img/bliksem.webp',   b: 196.8, h: 235.1,  gedrag: 'bliksem' },
  ster:      { naam: 'Ster',         beeld: 'img/ster.webp',      b: 141.8, h: 131.6, gedrag: 'ster' },
};

const GROOTTE = { min: 0.3, max: 3 };              // hoeveel kleiner/groter je mag maken
const WIND = 0.16;                                 // schuinte van de regen (zijwaarts per eenheid val)

/* ---------- 2. Basis ---------- */

const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const doek = document.getElementById('doek');
const laag = document.getElementById('stukken');
const balk = document.getElementById('balk');
const flitsBliksem = document.getElementById('flits-bliksem');

const klem = (v, a, b) => Math.min(b, Math.max(a, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const NS = 'http://www.w3.org/2000/svg';

let W = innerWidth, H = innerHeight, u = 1;
const stukken = [];        // alle geplaatste elementen
let gekozen = null;        // het geselecteerde element
let zTeller = 10;
let wolkTeller = 0;
let tijd = 0;

function meet() {
  const oudW = W, oudH = H;
  W = doek.clientWidth; H = doek.clientHeight;
  // de balk past altijd op het scherm; op een gsm worden de elementen niet te klein
  u = Math.min(H / 1024, Math.max(W / 1429, 0.42));
  document.documentElement.style.setProperty('--u', `${u}px`);
  for (const s of stukken) { s.x *= W / oudW; s.y *= H / oudH; zet(s); }
}

function boventBalk(px, py) {
  const r = balk.getBoundingClientRect();
  return px > r.left - 8 && px < r.right + 8 && py > r.top - 8 && py < r.bottom + 8;
}

/* ---------- 3. De balk opbouwen ---------- */

function regenSvg(klasse) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${REGEN.breedte} ${REGEN.hoogte}`);
  if (klasse) svg.setAttribute('class', klasse);
  const druppels = REGEN.druppels.map(d => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d.d);
    p.setAttribute('fill', d.kleur);
    p.setAttribute('transform', `translate(${d.x - d.cx} ${d.y - d.cy})`);
    svg.appendChild(p);
    return p;
  });
  return { svg, druppels };
}

for (const [soort, def] of Object.entries(SOORTEN)) {
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.className = 'mini';
  knop.dataset.soort = soort;
  knop.setAttribute('aria-label', `${def.naam} toevoegen`);
  if (soort === 'regen') knop.appendChild(regenSvg().svg);
  else {
    const img = new Image();
    img.src = def.beelden ? def.beelden[0][0] : def.beeld;
    img.alt = '';
    knop.appendChild(img);
  }
  balk.appendChild(knop);
}

/* ---------- 4. Elementen maken, tonen en weghalen ---------- */

function maakStuk(soort, x, y, opties = {}) {
  const def = SOORTEN[soort];
  let beeld = def.beeld, b = def.b, h = def.h;
  if (def.beelden) {                       // elke witte wolk is een andere papieren wolk
    const w = def.beelden[(opties.variant ?? wolkTeller++) % def.beelden.length];
    [beeld, b, h] = w;
  }
  const el = document.createElement('div');
  el.className = 'stuk';
  el.dataset.soort = soort;
  const drijf = document.createElement('div'); drijf.className = 'stuk__drijf';
  const leef = document.createElement('div'); leef.className = 'stuk__leef';
  drijf.appendChild(leef); el.appendChild(drijf);

  const s = {
    soort, def, el, drijf, leef, x, y, b, h, schaal: 1, hoek: 0, z: ++zTeller,
    geplaatst: false, auto: !!opties.auto, zaad: Math.random() * 100,
    dx: 0, dy: 0, volgendeFlits: tijd + rnd(2, 5),
  };
  if (soort === 'regen') {
    const { svg, druppels } = regenSvg('stuk__regen');
    leef.appendChild(svg);
    s.druppels = druppels.map((p, i) => ({
      p, ...REGEN.druppels[i],
      snelheid: rnd(150, 230), wieg: rnd(0, Math.PI * 2),
    }));
    s.regenTijd = 0;
  } else {
    const img = new Image();
    img.src = beeld; img.alt = ''; img.draggable = false;
    leef.appendChild(img);
    s.img = img;
  }
  if (s.auto) el.classList.add('auto');
  laag.appendChild(el);
  stukken.push(s);
  zet(s);
  return s;
}

function zet(s) {
  const w = s.b * u, h = s.h * u;
  s.el.style.width = `${w}px`;
  s.el.style.height = `${h}px`;
  s.el.style.zIndex = s.z;
  s.el.style.transform = `translate(${s.x - w / 2}px, ${s.y - h / 2}px) rotate(${s.hoek}deg) scale(${s.schaal})`;
}

function verwijder(s) {
  const i = stukken.indexOf(s);
  if (i >= 0) stukken.splice(i, 1);
  if (gekozen === s) kies(null);
  s.el.classList.add('weg');
  s.el.style.transform += ' scale(.6)';
  setTimeout(() => s.el.remove(), 260);
  regels();
}

function kies(s) {
  gekozen = s;               // onthouden welk element je laatst aanraakte (voor wiel en toetsen), zonder iets te tonen
}

function naarVoren(s) { s.z = ++zTeller; zet(s); }
function naarAchteren(s) {
  const min = Math.min(...stukken.map(t => t.z));
  s.z = min - 1; zet(s);
}

function grenzen(s) {
  s.x = klem(s.x, 0, W);
  s.y = klem(s.y, 0, H);
}

/* ---------- 5. Hoe de elementen op elkaar reageren ---------- */

const zoek = soort => stukken.filter(s => s.soort === soort && s.geplaatst);
function overlapt(a, b, marge = 0.42) {
  return Math.abs(a.x - b.x) < (a.b * a.schaal + b.b * b.schaal) * u * marge &&
         Math.abs(a.y - b.y) < (a.h * a.schaal + b.h * b.schaal) * u * marge;
}

// regels die gelden na het loslaten van een element
function regels(s) {
  if (s && s.geplaatst) {
    // dag en nacht: de zon maakt het dag, de maan maakt het nacht
    if (s.soort === 'zon') document.body.classList.remove('is-nacht');
    if (s.soort === 'maan') document.body.classList.add('is-nacht');
    // een wolk die op de zon gelegd wordt, komt ervoor
    if (s.soort === 'wolk' || s.soort === 'donker') {
      for (const zon of zoek('zon')) if (overlapt(s, zon) && s.z < zon.z) naarVoren(s);
    }
    // regen onder een donkere wolk komt eruit, dus net achter de wolk
    if (s.soort === 'regen' || s.soort === 'donker') {
      for (const r of zoek('regen')) {
        const w = wolkBoven(r);
        if (w && r.z > w.z) { r.z = w.z - 1; zet(r); }
      }
    }
    // wie een vanzelf verschenen regenboog vastpakt, mag hem houden
    if (s.auto) { s.auto = false; s.el.classList.remove('auto', 'zichtbaar'); }
  }
  regenboogRegel();
}

// zon + regen = regenboog (als er nog geen eigen regenboog staat)
function regenboogRegel() {
  const zonnen = zoek('zon'), regens = zoek('regen');
  const eigen = stukken.some(s => s.soort === 'regenboog' && !s.auto);
  const auto = stukken.find(s => s.soort === 'regenboog' && s.auto);
  const nodig = zonnen.length && regens.length && !eigen;
  if (nodig && !auto) {
    const zon = zonnen[0];
    const regen = regens.reduce((a, b) => (Math.hypot(b.x - zon.x, b.y - zon.y) < Math.hypot(a.x - zon.x, a.y - zon.y) ? b : a));
    const x = klem((zon.x + regen.x) / 2, 0.15 * W, 0.85 * W);
    const y = klem(Math.max(zon.y, regen.y) + 60 * u, 0.25 * H, H - 100 * u);
    const rb = maakStuk('regenboog', x, y, { auto: true });
    rb.geplaatst = true;
    rb.z = Math.min(...stukken.map(t => t.z)) - 1;
    zet(rb);
    requestAnimationFrame(() => requestAnimationFrame(() => rb.el.classList.add('zichtbaar')));
  } else if (!nodig && auto) {
    auto.el.classList.remove('zichtbaar');
    const i = stukken.indexOf(auto); if (i >= 0) stukken.splice(i, 1);
    if (gekozen === auto) kies(null);
    setTimeout(() => auto.el.remove(), 2700);
  }
}

// staat er een donkere wolk boven deze regen?
function wolkBoven(r) {
  let beste = null;
  for (const w of zoek('donker')) {
    const halfB = w.b * w.schaal * u * 0.5;
    const regenTop = r.y - r.h * r.schaal * u * 0.5;
    if (Math.abs(w.x - r.x) < halfB && w.y < regenTop + r.h * r.schaal * u * 0.4) {
      if (!beste || w.y > beste.y) beste = w;
    }
  }
  return beste;
}

// zacht, onregelmatig zweven
function zweef(t, zaad) {
  return 0.6 * Math.sin(t * 0.13 + zaad) + 0.4 * Math.sin(t * 0.071 + zaad * 1.7);
}

function leef(dt) {
  tijd += dt;

  for (const s of stukken) {
    if (!s.geplaatst) continue;

    // witte wolken zweven, donkere wolken iets trager en minder
    if (!rustig && (s.soort === 'wolk' || s.soort === 'donker') && s !== sleep?.stuk) {
      const traag = s.soort === 'donker' ? 0.65 : 1;
      const a = (s.soort === 'donker' ? 6 : 9) * u;
      s.dx = a * zweef(tijd * traag, s.zaad);
      s.dy = a * 0.45 * zweef(tijd * traag * 1.3, s.zaad + 3);
      s.drijf.style.transform = `translate(${s.dx / s.schaal}px, ${s.dy / s.schaal}px)`;
    }

    if (s.soort === 'regen') regen(s, dt);

    // bliksem licht af en toe kort op (vaker bij een donkere wolk)
    if (s.soort === 'bliksem' && tijd > s.volgendeFlits) {
      const bijWolk = zoek('donker').some(w => Math.hypot(w.x - s.x, w.y - s.y) < (w.b * w.schaal + s.b * s.schaal) * u * 0.75);
      s.el.classList.add('licht-op');
      setTimeout(() => s.el.classList.remove('licht-op'), 140);
      if (bijWolk) setTimeout(() => { s.el.classList.add('licht-op'); setTimeout(() => s.el.classList.remove('licht-op'), 90); }, 230);
      if (bijWolk && !rustig) {
        flitsBliksem.classList.remove('aan'); void flitsBliksem.offsetWidth; flitsBliksem.classList.add('aan');
      }
      s.volgendeFlits = tijd + (bijWolk ? rnd(3.5, 7.5) : rnd(9, 16));
    }
  }

  // overlappende witte wolken vloeien in elkaar over; zon achter een wolk wordt iets zachter
  const wolken = zoek('wolk');
  for (const w of wolken) {
    const onder = wolken.some(o => o !== w && o.z < w.z && overlapt(w, o, 0.4));
    w.el.classList.toggle('vloeit', onder);
  }
  for (const zon of zoek('zon')) {
    const bedekt = stukken.some(w => (w.soort === 'wolk' || w.soort === 'donker') && w.geplaatst && w.z > zon.z && overlapt(w, zon, 0.38));
    zon.el.classList.toggle('bedekt', bedekt);
  }
}

// de druppels vallen voortdurend, met wind, en beginnen opnieuw bovenaan
function regen(s, dt) {
  s.regenTijd += dt;
  const sc = s.schaal * u;
  const top = s.y - (s.h * s.schaal * u) / 2;          // bovenkant van het regen-element
  const wolk = wolkBoven(s);
  const bron = wolk ? wolk.y + wolk.dy + wolk.h * wolk.schaal * u * 0.12 : top;
  const bronLokaal = (bron - top) / sc;                // in eenheden van het element
  const bodem = (H - top) / sc + 30;                   // tot net onder het canvas
  const lengte = Math.max(60, bodem - bronLokaal);
  for (const d of s.druppels) {
    const val = (((d.y - bronLokaal) + d.snelheid * s.regenTijd) % lengte + lengte) % lengte;
    const y = bronLokaal + val;
    const x = d.x + WIND * val + 2.5 * Math.sin(s.regenTijd * 1.1 + d.wieg);
    const zicht = Math.min(1, val / 24);
    d.nu = { x, y, zicht };
    d.p.setAttribute('transform', `translate(${(x - d.cx).toFixed(1)} ${(y - d.cy).toFixed(1)})`);
    d.p.setAttribute('opacity', zicht.toFixed(2));
  }
}

/* ---------- 6. Slepen, vergroten, draaien (muis en aanraking) ---------- */

let sleep = null;              // wat we nu aan het doen zijn
const vingers = new Map();

function begin(e, s, soort) {
  vingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { e.target.setPointerCapture(e.pointerId); } catch (_) {}
  if (vingers.size === 2 && sleep && sleep.stuk) {
    // tweede vinger: knijpen en draaien
    const [a, b] = [...vingers.values()];
    sleep.soort = 'knijp';
    sleep.knijp = { d: Math.hypot(a.x - b.x, a.y - b.y), hoek: Math.atan2(b.y - a.y, b.x - a.x), schaal: sleep.stuk.schaal, draai: sleep.stuk.hoek };
    return;
  }
  if (vingers.size > 1) return;
  sleep = { stuk: s, soort, ox: e.clientX - s.x, oy: e.clientY - s.y };
  if (soort === 'draai') {
    sleep.start = { d: Math.hypot(e.clientX - s.x, e.clientY - s.y), hoek: Math.atan2(e.clientY - s.y, e.clientX - s.x), schaal: s.schaal, draai: s.hoek };
  }
  s.el.classList.add('sleept');
  kies(s);
}

laag.addEventListener('pointerdown', e => {
  const el = e.target.closest('.stuk');
  if (!el) return;
  const s = stukken.find(t => t.el === el);
  if (!s) return;
  e.preventDefault();
  if (s.auto) { s.auto = false; el.classList.remove('auto'); }
  begin(e, s, 'verplaats');
});

balk.addEventListener('pointerdown', e => {
  const knop = e.target.closest('.mini');
  if (!knop) return;
  e.preventDefault();
  const s = maakStuk(knop.dataset.soort, e.clientX, e.clientY);
  s.el.classList.add('nieuw');
  setTimeout(() => s.el.classList.remove('nieuw'), 320);
  begin(e, s, 'verplaats');
  sleep.ox = 0; sleep.oy = 0;
  sleep.nieuw = true;
});


// klik op de lege lucht: niets meer gekozen
doek.addEventListener('pointerdown', e => {
  if (!e.target.closest('.stuk')) kies(null);
});

addEventListener('pointermove', e => {
  const v = vingers.get(e.pointerId);
  if (!v || !sleep) return;
  v.x = e.clientX; v.y = e.clientY;
  const s = sleep.stuk;

  if (sleep.soort === 'knijp' && vingers.size >= 2) {
    const [a, b] = [...vingers.values()];
    const k = sleep.knijp;
    s.schaal = klem(k.schaal * Math.hypot(a.x - b.x, a.y - b.y) / k.d, GROOTTE.min, GROOTTE.max);
    if (s.def.draaien !== false) s.hoek = k.draai + (Math.atan2(b.y - a.y, b.x - a.x) - k.hoek) * 180 / Math.PI;
  } else if (sleep.soort === 'draai') {
    const st = sleep.start;
    s.schaal = klem(st.schaal * Math.hypot(e.clientX - s.x, e.clientY - s.y) / st.d, GROOTTE.min, GROOTTE.max);
    if (s.def.draaien !== false) s.hoek = st.draai + (Math.atan2(e.clientY - s.y, e.clientX - s.x) - st.hoek) * 180 / Math.PI;
  } else if (sleep.soort === 'verplaats') {
    s.x = e.clientX - sleep.ox;
    s.y = e.clientY - sleep.oy;
    const weg = boventBalk(e.clientX, e.clientY);
    balk.classList.toggle('is-weg', weg);
    s.el.classList.toggle('boven-balk', weg);
    if (!weg) { s.x = klem(s.x, 0, W); s.y = klem(s.y, 0, H); }
  }
  zet(s);
});

function einde(e) {
  if (!vingers.has(e.pointerId)) return;
  vingers.delete(e.pointerId);
  if (!sleep) return;
  if (vingers.size === 1 && sleep.soort === 'knijp') {
    // terug naar slepen met de overgebleven vinger
    const [v] = vingers.values();
    sleep.soort = 'verplaats'; sleep.ox = v.x - sleep.stuk.x; sleep.oy = v.y - sleep.stuk.y;
    return;
  }
  if (vingers.size > 0) return;
  const s = sleep.stuk;
  s.el.classList.remove('sleept', 'boven-balk');
  balk.classList.remove('is-weg');
  const opBalk = sleep.soort === 'verplaats' && boventBalk(e.clientX, e.clientY);
  sleep = null;
  if (opBalk || e.type === 'pointercancel' && !s.geplaatst) { verwijder(s); return; }
  grenzen(s);
  zet(s);
  s.geplaatst = true;
  regels(s);
}
addEventListener('pointerup', einde);
addEventListener('pointercancel', einde);

// scrollwiel op een element: groter/kleiner (met Shift: draaien)
doek.addEventListener('wheel', e => {
  const el = e.target.closest('.stuk');
  const s = el ? stukken.find(t => t.el === el) : gekozen;
  if (!s) return;
  e.preventDefault();
  kies(s);
  if (e.shiftKey && s.def.draaien !== false) s.hoek += e.deltaY * 0.15;
  else s.schaal = klem(s.schaal * Math.exp(-e.deltaY * 0.0015), GROOTTE.min, GROOTTE.max);
  zet(s);
}, { passive: false });

// toetsenbord
addEventListener('keydown', e => {
  if (!gekozen) return;
  const stap = e.shiftKey ? 20 : 5;
  if (e.key === 'Delete' || e.key === 'Backspace') verwijder(gekozen);
  else if (e.key === 'Escape') kies(null);
  else if (e.key === ']') naarVoren(gekozen);
  else if (e.key === '[') naarAchteren(gekozen);
  else if (e.key.startsWith('Arrow')) {
    gekozen.x += e.key === 'ArrowLeft' ? -stap : e.key === 'ArrowRight' ? stap : 0;
    gekozen.y += e.key === 'ArrowUp' ? -stap : e.key === 'ArrowDown' ? stap : 0;
    grenzen(gekozen); zet(gekozen);
  } else return;
  e.preventDefault();
});

/* ---------- 7. Beelden alvast inladen ---------- */

const beeldCache = new Map();
function laad(src) {
  if (!beeldCache.has(src)) {
    beeldCache.set(src, new Promise((ok, fout) => {
      const i = new Image(); i.onload = () => ok(i); i.onerror = fout; i.src = src;
    }));
  }
  return beeldCache.get(src);
}

/* ---------- 8. Start ---------- */

let vorige = performance.now();
function lus(nu) {
  const dt = Math.min(0.05, (nu - vorige) / 1000);
  vorige = nu;
  leef(dt);
  requestAnimationFrame(lus);
}

addEventListener('resize', () => { meet(); regenboogRegel(); });
meet();
requestAnimationFrame(lus);

// beelden alvast inladen, zodat slepen meteen soepel is
addEventListener('load', () => {
  for (const def of Object.values(SOORTEN)) {
    if (def.beeld) laad(def.beeld);
    if (def.beelden) def.beelden.forEach(b => laad(b[0]));
  }
  laad('img/lucht-nacht.jpg');
});
