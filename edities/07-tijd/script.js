/* =========================================================
   EDITIE 7 — De lucht van nu
   De pagina haalt het echte weer op jouw plek op (Open-Meteo)
   en toont de luchtfoto die daarbij hoort, met temperatuur,
   omschrijving en max/min erop.

   Testen (haalt niets op, bewaart niets):
     ?weer=zon | lichtbewolkt | bewolkt | regen | zware-regen | onweer | sneeuw | mist
     ?testweer=1   klein testpaneel om tussen alle weertypes te wisselen
     ?debug=1      toont welke plaats, coördinaten en gegevens de pagina gebruikt
   ========================================================= */

/* ---------- 1. Instellingen ---------- */
const GENT = { lat: 51.0543, lon: 3.7174, naam: 'Gent', bron: 'standaard' };   // Gent, België
const VERNIEUW = 15 * 60 * 1000;          // weer opnieuw ophalen: om de 15 minuten
const OVERGANG = 6;                       // hoe traag de lucht verandert bij een weerwissel

// de luchtfoto's (img/lucht-….jpg) en welk stuk van de foto zeker in beeld moet blijven
const LUCHTEN = {
  zon:     { pos: '78% 0%' },             // de zon rechtsboven
  licht:   { pos: '50% 70%' },
  bewolkt: { pos: '50% 50%' },
  regen:   { pos: '40% 30%' },
  onweer:  { pos: '45% 40%' },
};

// hoe elke weertoestand eruitziet: welke foto + hoeveel regen / sneeuw / onweer / mist (0–1)
//   sneeuw en mist gebruiken voorlopig de bewolkte foto (onbewerkt) met sneeuwval of mistbanken erover
const TOESTANDEN = {
  'zon':          { lucht: 'zon',     regen: 0,    sneeuw: 0,    onweer: 0, mist: 0 },
  'lichtbewolkt': { lucht: 'licht',   regen: 0,    sneeuw: 0,    onweer: 0, mist: 0 },
  'bewolkt':      { lucht: 'bewolkt', regen: 0,    sneeuw: 0,    onweer: 0, mist: 0 },
  'regen':        { lucht: 'regen',   regen: 0.55, sneeuw: 0,    onweer: 0, mist: 0.12 },
  'zware-regen':  { lucht: 'regen',   regen: 0.95, sneeuw: 0,    onweer: 0, mist: 0.2 },
  'onweer':       { lucht: 'onweer',  regen: 0.7,  sneeuw: 0,    onweer: 1, mist: 0 },
  'sneeuw':       { lucht: 'bewolkt', regen: 0,    sneeuw: 0.55, onweer: 0, mist: 0.28 },
  'mist':         { lucht: 'bewolkt', regen: 0,    sneeuw: 0,    onweer: 0, mist: 0.9 },
};
TOESTANDEN.zonnig = TOESTANDEN.zon;

// WMO-weercode → Nederlandse omschrijving (zoals de iPhone)
function omschrijf(code, dag) {
  if (code === 0) return dag ? 'Zonnig' : 'Helder';
  if (code === 1) return dag ? 'Overwegend zonnig' : 'Overwegend helder';
  if (code === 2) return 'Lichtbewolkt';
  if (code === 3) return 'Bewolkt';
  if (code === 45 || code === 48) return 'Mist';
  if ([51, 53, 55].includes(code)) return 'Motregen';
  if (code === 56 || code === 57) return 'Aanvriezende motregen';
  if (code === 61) return 'Lichte regen';
  if (code === 63) return 'Regen';
  if (code === 65) return 'Zware regen';
  if (code === 66 || code === 67) return 'IJzel';
  if (code === 71) return 'Lichte sneeuw';
  if (code === 73) return 'Sneeuw';
  if (code === 75) return 'Zware sneeuw';
  if (code === 77) return 'Sneeuwkorrels';
  if (code === 80) return 'Lichte buien';
  if (code === 81) return 'Regenbuien';
  if (code === 82) return 'Zware buien';
  if (code === 85 || code === 86) return 'Sneeuwbuien';
  if (code === 95) return 'Onweer';
  if (code === 96 || code === 99) return 'Onweer met hagel';
  return '';
}

// weercode → welke lucht (de code van Open-Meteo is leidend, de neerslag vult aan)
function bepaal(c) {
  const code = c.weather_code;
  const nat = (c.rain || 0) + (c.showers || 0);
  if ([95, 96, 99].includes(code)) return 'onweer';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'sneeuw';
  if ([65, 67, 82].includes(code)) return 'zware-regen';
  if ((code >= 51 && code <= 67) || [80, 81].includes(code)) return 'regen';
  if (code === 45 || code === 48) return 'mist';
  if ((c.snowfall || 0) > 0) return 'sneeuw';            // code zegt 'wolken', maar er valt sneeuw
  if (nat >= 0.2) return 'regen';                        // code zegt 'wolken', maar er valt regen
  if (code === 3) return 'bewolkt';
  if (code === 2) return 'lichtbewolkt';
  return 'zon';                                          // 0 en 1
}

/* ---------- 2. Basis ---------- */
const $ = id => document.getElementById(id);
const luchtenEl = $('luchten'), mistEl = $('mist'), flitsEl = $('flits');
const bankVer = mistEl.querySelector('.mist__bank--ver'), bankDicht = mistEl.querySelector('.mist__bank--dicht');
const doek = $('neerslag'), ctx = doek.getContext('2d');
const weerEl = $('weer'), soortEl = $('soort'), plekKnop = $('plek'), gradenEl = $('graden'),
  omschrEl = $('omschrijving'), minmaxEl = $('minmax'), meldingEl = $('melding');
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const klem = (v, a, b) => Math.min(b, Math.max(a, v));
let W = innerWidth, H = innerHeight, dpr = 1, staand = W < H;

const opslag = {
  lees(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
  zet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
};
const zoekParams = new URLSearchParams(location.search);
const DEBUG = zoekParams.get('debug') === '1';
const info = { modus: 'echt', url: '', fout: '', opgehaald: null, cache: false };   // voor ?debug=1

/* ---------- 3. De toestand van de lucht (alles schuift zacht naar het doel) ---------- */
const nu = { regen: 0, sneeuw: 0, onweer: 0, mist: 0, wind: 18, lucht: {} };
const doel = { ...nu, lucht: {} };
Object.keys(LUCHTEN).forEach(n => { nu.lucht[n] = 0; doel.lucht[n] = 0; });   // tot het weer er is: nog geen foto (geen gok)
let eersteKeer = true, toestandNu = null, weerNu = null;

function zetLucht(toestand, c) {
  const t = TOESTANDEN[toestand];
  Object.assign(doel, { onweer: t.onweer, mist: t.mist });
  Object.keys(LUCHTEN).forEach(n => { doel.lucht[n] = n === t.lucht ? 1 : 0; });
  const nat = (c.rain || 0) + (c.showers || 0) || (c.precipitation || 0);   // mm per uur
  doel.regen = t.regen ? klem(t.regen + nat * 0.05, t.regen * 0.8, 1) : 0;
  doel.sneeuw = t.sneeuw ? klem(0.4 + (c.snowfall || 0) * 0.3, 0.35, 1) : 0;
  // wind: richting (waar hij vandaan komt) en snelheid in km/u → regen en sneeuw waaien mee
  const r = ((c.wind_direction_10m ?? 250) * Math.PI) / 180;
  const zij = -Math.sin(r) || 0.6;
  doel.wind = Math.sign(zij || 1) * (10 + (c.wind_speed_10m ?? 12) * 1.7) * (0.5 + Math.abs(zij) * 0.5);
  if (eersteKeer) { Object.assign(nu, { ...doel, lucht: { ...doel.lucht } }); eersteKeer = false; }
  toestandNu = toestand;
  document.body.dataset.weer = toestand;
}

/* ---------- 4. De tekst: plaats, temperatuur, omschrijving, max/min ---------- */
const graad = v => `${Math.round(v)}°`.replace('-0°', '0°');
function toonTekst(w, soort) {
  // w = { temp, max, min, code, dag }
  // lukte de plaatsnaam niet, dan staat 'Mijn locatie' groot (en niet nog eens klein erboven)
  soortEl.textContent = plek && plek.naam === 'Mijn locatie' && soort === 'Mijn locatie' ? '' : soort;
  plekKnop.textContent = plek ? plek.naam : ' ';
  if (!w) { weerEl.classList.add('is-leeg'); return; }
  gradenEl.textContent = String(Math.round(w.temp)).replace('-0', '0');
  omschrEl.textContent = omschrijf(w.code, w.dag);
  minmaxEl.textContent = w.max != null ? `Max: ${graad(w.max)}  Min: ${graad(w.min)}` : '';
  weerEl.classList.remove('is-leeg');
}
function soortVan(p) {
  if (!p) return '';
  if (p.bron === 'gps') return 'Mijn locatie';
  if (p.bron === 'gekozen') return 'Gekozen locatie';
  return 'Standaardlocatie';
}
function zetMelding(tekst) {
  meldingEl.textContent = tekst;
  meldingEl.hidden = !tekst;
}

/* ---------- 5. Plaats: toestemming één keer vragen, daarna onthouden ---------- */
let plek = (() => {
  const p = opslag.lees('cs-plek');
  return p && typeof p.lat === 'number' && typeof p.lon === 'number' && p.naam ? p : null;
})();

function rond(v) { return Math.round(v * 100) / 100; }        // ± 1 km: genoeg voor het weer, beter voor je privacy

// plaatsnaam bij coördinaten (los van het weer: lukt dit niet, dan gewoon 'Mijn locatie')
async function plaatsnaam(lat, lon) {
  try {
    const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=nl`);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    info.plaatsnaamBron = d;
    return d.city || d.locality || 'Mijn locatie';
  } catch (fout) {
    info.plaatsnaamFout = String(fout);
    return 'Mijn locatie';
  }
}

function vraagLocatie(stil) {
  return new Promise(ok => {
    if (!navigator.geolocation) return ok(null);
    navigator.geolocation.getCurrentPosition(
      async p => {
        const lat = rond(p.coords.latitude), lon = rond(p.coords.longitude);
        const oud = plek && plek.bron === 'gps' && plek.lat === lat && plek.lon === lon && plek.naam !== 'Mijn locatie' ? plek.naam : null;
        ok({ lat, lon, naam: oud || await plaatsnaam(lat, lon), bron: 'gps' });
      },
      () => ok(stil ? null : { ...GENT }),
      { timeout: 9000, maximumAge: 30 * 60 * 1000 },
    );
  });
}

async function kiesPlek() {
  if (plek && plek.bron === 'gekozen') return plek;                 // zelf gekozen: blijft
  let toestemming = null;
  try { toestemming = (await navigator.permissions?.query({ name: 'geolocation' }))?.state; } catch (_) {}
  if (toestemming === 'denied') return { ...GENT };                 // nee gezegd: Gent, en niet blijven vragen
  if (toestemming === 'granted') return (await vraagLocatie(true)) || plek || { ...GENT };
  if (plek && plek.bron === 'standaard') return plek;              // al eens gevraagd en geen ja gekregen
  return (await vraagLocatie(false)) || { ...GENT };
}

/* ---------- 6. Het weer ophalen (zuinig: hoogstens om de 15 minuten) ---------- */
let laatste = 0, fouten = 0, volgendePoging = 0, bezig = false, testWeer = null;
const HUIDIG = 'temperature_2m,weather_code,cloud_cover,precipitation,rain,showers,snowfall,is_day,wind_speed_10m,wind_direction_10m';
const DAGELIJKS = 'temperature_2m_max,temperature_2m_min';

function gebruik(d) {
  // d = antwoord van Open-Meteo
  const c = d.current;
  weerNu = {
    temp: c.temperature_2m, code: c.weather_code, dag: c.is_day !== 0,
    max: d.daily?.temperature_2m_max?.[0], min: d.daily?.temperature_2m_min?.[0],
  };
  // max/min van vandaag mogen de huidige temperatuur niet tegenspreken
  if (weerNu.max != null) { weerNu.max = Math.max(weerNu.max, weerNu.temp); weerNu.min = Math.min(weerNu.min, weerNu.temp); }
  zetLucht(bepaal(c), c);
  toonTekst(weerNu, soortVan(plek));
  toonDebug();
}

function geldig(d) {
  return d && d.current && typeof d.current.temperature_2m === 'number' && typeof d.current.weather_code === 'number';
}

async function haalWeer(dwing) {
  if (bezig || !plek || testWeer) return;
  const bewaard = opslag.lees('cs-weer2');
  const zelfdePlek = bewaard && bewaard.lat === plek.lat && bewaard.lon === plek.lon;
  // nog vers genoeg? dan het onthouden weer gebruiken (geen nieuwe aanvraag bij herladen)
  if (!dwing && zelfdePlek && Date.now() - bewaard.t < VERNIEUW && geldig(bewaard.d)) {
    laatste = bewaard.t; info.cache = true; info.opgehaald = bewaard.t; gebruik(bewaard.d); return;
  }
  bezig = true;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${plek.lat}&longitude=${plek.lon}`
      + `&current=${HUIDIG}&daily=${DAGELIJKS}&timezone=auto&forecast_days=1`;
    info.url = url;
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    if (!geldig(d)) throw new Error('onvolledig antwoord');
    laatste = Date.now(); fouten = 0; info.fout = ''; info.cache = false; info.opgehaald = laatste;
    zetMelding('');
    opslag.zet('cs-weer2', { lat: plek.lat, lon: plek.lon, t: laatste, d });
    gebruik(d);
  } catch (fout) {
    // echt een probleem: laatst bekende weer laten staan (als dat er is) en straks opnieuw proberen (1, 5, 15 min)
    fouten++;
    volgendePoging = Date.now() + [60, 300, 900][Math.min(fouten - 1, 2)] * 1000;
    info.fout = String(fout.message || fout);
    console.warn('Weer ophalen mislukt:', fout);
    if (zelfdePlek && geldig(bewaard.d)) {
      gebruik(bewaard.d);
      zetMelding('Laatst bekende weer — vernieuwen lukt even niet');
    } else {
      toonTekst(null, soortVan(plek));
      zetMelding('Het weer kan nu niet geladen worden');
    }
    toonDebug();
  } finally { bezig = false; }
}

setInterval(() => {
  if (document.hidden || testWeer) return;
  if (fouten && Date.now() >= volgendePoging) haalWeer(true);
  else if (!fouten && laatste && Date.now() - laatste >= VERNIEUW) haalWeer(true);
}, 60 * 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !testWeer && laatste && Date.now() - laatste >= VERNIEUW) haalWeer(true);
});

async function zetPlek(p) {
  plek = p; opslag.zet('cs-plek', p);
  toonTekst(null, soortVan(p)); zetMelding('');
  await haalWeer(true);
}

/* ---------- 7. Testmodus (voorbeeldgegevens, niets wordt opgehaald of bewaard) ---------- */
const VOORBEELD = {
  'zon':          { temp: 22, max: 24, min: 13, code: 0 },
  'lichtbewolkt': { temp: 14, max: 16, min: 9,  code: 2 },
  'bewolkt':      { temp: 9,  max: 10, min: 6,  code: 3 },
  'regen':        { temp: 8,  max: 9,  min: 5,  code: 63, rain: 1.5 },
  'zware-regen':  { temp: 7,  max: 8,  min: 5,  code: 65, rain: 6 },
  'onweer':       { temp: 18, max: 23, min: 14, code: 95, rain: 4 },
  'sneeuw':       { temp: -1, max: 0,  min: -4, code: 73, snowfall: 0.8 },
  'mist':         { temp: 4,  max: 7,  min: 2,  code: 45 },
};
VOORBEELD.zonnig = VOORBEELD.zon;
testWeer = VOORBEELD[zoekParams.get('weer')] ? zoekParams.get('weer') : null;

function toonTest(toestand) {
  const v = VOORBEELD[toestand];
  info.modus = `test (${toestand})`;
  zetLucht(toestand, {
    rain: v.rain || 0, snowfall: v.snowfall || 0,
    wind_speed_10m: toestand === 'onweer' || toestand === 'zware-regen' ? 32 : 14, wind_direction_10m: 250,
  });
  weerNu = { ...v, dag: true };
  toonTekst(weerNu, 'Testmodus');
  zetMelding('');
  document.querySelectorAll('.test button').forEach(b => b.classList.toggle('aan', b.dataset.weer === toestand));
  toonDebug();
}
if (zoekParams.get('testweer') === '1') {
  const paneel = document.createElement('div');
  paneel.className = 'test';
  ['zon', 'lichtbewolkt', 'bewolkt', 'regen', 'zware-regen', 'onweer', 'sneeuw', 'mist', 'echt'].forEach(n => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.weer = n; b.textContent = n === 'echt' ? 'echt weer' : n;
    b.addEventListener('click', async () => {
      if (n === 'echt') {
        testWeer = null; info.modus = 'echt';
        document.querySelectorAll('.test button').forEach(x => x.classList.toggle('aan', x === b));
        if (!plek) plek = await kiesPlek();
        toonTekst(null, soortVan(plek)); haalWeer();
        return;
      }
      testWeer = n; toonTest(n);
    });
    paneel.appendChild(b);
  });
  document.body.appendChild(paneel);
}

/* ---------- 8. Controle (?debug=1, niet zichtbaar voor gewone bezoekers) ---------- */
let debugEl = null;
if (DEBUG) { debugEl = document.createElement('pre'); debugEl.className = 'debug'; document.body.appendChild(debugEl); }
function toonDebug() {
  if (!debugEl) return;
  const b = opslag.lees('cs-weer2');
  const d = b && b.d;
  const regels = [
    `modus:        ${testWeer ? `test (${testWeer})` : 'echt weer'}`,
    `plaats:       ${plek ? plek.naam : '–'}  (${plek ? plek.bron : '–'})`,
    `coördinaten:  ${plek ? `${plek.lat}, ${plek.lon}` : '–'}`,
    `toestand:     ${toestandNu || '–'}`,
  ];
  if (!testWeer && d) {
    regels.push(
      `temperatuur:  ${d.current.temperature_2m} ${d.current_units?.temperature_2m || '°C'}`,
      `weercode:     ${d.current.weather_code} → ${omschrijf(d.current.weather_code, d.current.is_day !== 0)}`,
      `max / min:    ${d.daily?.temperature_2m_max?.[0]} / ${d.daily?.temperature_2m_min?.[0]}`,
      `bewolking:    ${d.current.cloud_cover} %   neerslag: ${d.current.precipitation} mm`,
      `meettijd:     ${d.current.time} (${d.timezone}, ${d.timezone_abbreviation})`,
      `API-punt:     ${d.latitude}, ${d.longitude}`,
      `opgehaald:    ${new Date(b.t).toLocaleTimeString('nl-BE')}${info.cache ? ' (uit geheugen, < 15 min oud)' : ''}`,
    );
  } else if (testWeer && weerNu) {
    regels.push(`temperatuur:  ${weerNu.temp} °C (voorbeeld)`, `weercode:     ${weerNu.code} (voorbeeld)`);
  }
  if (info.plaatsnaamFout) regels.push(`plaatsnaam:   mislukt (${info.plaatsnaamFout}) → 'Mijn locatie'`);
  if (info.fout) regels.push(`fout weer:    ${info.fout}`);
  if (info.url && !testWeer) regels.push(`aanvraag:     ${info.url}`);
  debugEl.textContent = regels.join('\n');
}

/* ---------- 9. Zelf een plaats kiezen (klik op de plaatsnaam) ---------- */
const kies = $('kies'), zoek = $('zoek'), resultaten = $('resultaten');
plekKnop.addEventListener('click', () => { kies.hidden = !kies.hidden; if (!kies.hidden) zoek.focus(); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('#kies, #plek')) kies.hidden = true; });
let zoekTimer;
zoek.addEventListener('input', () => {
  clearTimeout(zoekTimer);
  const q = zoek.value.trim();
  if (q.length < 2) { resultaten.innerHTML = ''; return; }
  zoekTimer = setTimeout(async () => {
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=nl&format=json`);
      const d = await r.json();
      resultaten.innerHTML = '';
      (d.results || []).forEach(p => {
        const li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button';
        b.textContent = [p.name, p.admin1, p.country].filter(Boolean).join(', ');
        b.addEventListener('click', () => {
          kies.hidden = true; zoek.value = ''; resultaten.innerHTML = '';
          testWeer = null;
          zetPlek({ lat: rond(p.latitude), lon: rond(p.longitude), naam: p.name, bron: 'gekozen' });
        });
        li.appendChild(b); resultaten.appendChild(li);
      });
    } catch (_) { resultaten.innerHTML = '<li><button type="button" disabled>Zoeken lukt nu niet</button></li>'; }
  }, 350);
});
kies.addEventListener('submit', e => { e.preventDefault(); resultaten.querySelector('button')?.click(); });
$('hier').addEventListener('click', async () => {
  kies.hidden = true;
  const p = await vraagLocatie(false);
  if (p) { testWeer = null; zetPlek(p); }
});

/* ---------- 10. De luchtfoto's ---------- */
const luchtEls = {};
Object.entries(LUCHTEN).forEach(([n, l]) => {
  const el = document.createElement('div');
  el.className = 'lucht';
  el.style.backgroundImage = `url(img/lucht-${n}.jpg)`;
  el.style.backgroundPosition = l.pos;
  luchtenEl.appendChild(el);
  luchtEls[n] = el;
});

/* ---------- 11. Neerslag: regen, sneeuw en bliksem op één canvas ---------- */
function maatCanvas() {
  W = innerWidth; H = innerHeight; staand = W < H;
  dpr = Math.min(2, devicePixelRatio || 1);
  doek.width = W * dpr; doek.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
maatCanvas();
addEventListener('resize', maatCanvas);

const MAX_REGEN = () => (staand ? 800 : 1700), MAX_SNEEUW = () => (staand ? 420 : 900);
const druppels = [], vlokken = [], ruitdruppels = [];
function nieuweDruppel(boven) {
  const d = rnd(0.25, 1);                                 // diepte: dichtbij = langer, sneller, helderder
  return { x: rnd(-0.3, 1.3) * W, y: boven ? rnd(-H, 0) : rnd(0, H), d, l: 18 + d * 58, v: 750 + d * 1100, a: 0.22 + d * 0.5 };
}
function nieuweVlok(boven) {
  const d = rnd(0.2, 1);
  return { x: rnd(-0.1, 1.1) * W, y: boven ? rnd(-H * 0.3, 0) : rnd(0, H), d, r: 1.2 + d * 3.6, v: 35 + d * 85, f: rnd(0, 6.28), a: 0.6 + d * 0.4 };
}
// zachte sneeuwvlok als voorgetekend beeldje
const vlokBeeld = document.createElement('canvas');
vlokBeeld.width = vlokBeeld.height = 32;
{
  const g = vlokBeeld.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.45, 'rgba(255,255,255,.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
}
// regendruppel als voorgetekend streepje: vaag aan de staart, helderder aan de kop (zoals op een foto)
const straalBeeld = document.createElement('canvas');
straalBeeld.width = 8; straalBeeld.height = 96;
{
  const g = straalBeeld.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 96);
  v.addColorStop(0, 'rgba(220,228,240,0)'); v.addColorStop(0.7, 'rgba(225,232,242,.55)'); v.addColorStop(1, 'rgba(240,244,250,.95)');
  const h = g.createLinearGradient(0, 0, 8, 0);
  h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(0.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v; g.fillRect(0, 0, 8, 96);
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = h; g.fillRect(0, 0, 8, 96);
}

// bliksem: een vertakte schicht (willekeurig, zoals echte bliksem)
let schicht = null, flitsT = 0, flitsVolgende = rnd(2, 5), wolkLicht = 0;
function lijn(x1, y1, x2, y2, ruw, diepte, uit) {
  if (diepte === 0) { uit.push([x1, y1, x2, y2]); return; }
  const mx = (x1 + x2) / 2 + rnd(-ruw, ruw), my = (y1 + y2) / 2 + rnd(-ruw, ruw) * 0.3;
  lijn(x1, y1, mx, my, ruw / 2, diepte - 1, uit);
  lijn(mx, my, x2, y2, ruw / 2, diepte - 1, uit);
}
function maakSchicht() {
  // links of rechts van de tekst, zodat de temperatuur leesbaar blijft
  const kant = Math.random() < 0.5 ? rnd(0.08, 0.3) : rnd(0.7, 0.92);
  const x0 = kant * W, y1 = rnd(0.6, 0.95) * H, x1 = x0 + rnd(-0.1, 0.1) * W;
  const punten = [], takken = [];
  lijn(x0, -10, x1, y1, W * 0.1, 7, punten);
  for (let i = 0; i < 4; i++) {
    const [sx, sy] = punten[Math.floor(rnd(0.1, 0.7) * punten.length)];
    lijn(sx, sy, sx + rnd(-0.15, 0.15) * W, sy + rnd(0.08, 0.25) * H, W * 0.04, 5, takken);
  }
  return { punten, takken, t: 0 };
}

let vorigeT = performance.now(), tijd = 0;
function teken(dt) {
  ctx.clearRect(0, 0, W, H);
  const wind = nu.wind;
  // regen
  const nr = Math.round(MAX_REGEN() * nu.regen);
  while (druppels.length < nr) druppels.push(nieuweDruppel(false));
  if (druppels.length > nr) druppels.length = nr;
  if (nr) {
    const schuin = klem(wind / 900, -0.35, 0.35);
    ctx.setTransform(dpr, 0, -schuin * dpr, dpr, 0, 0);    // de hele regen helt mee met de wind
    for (const d of druppels) {
      d.y += d.v * dt; d.x += d.v * schuin * dt;
      if (d.y > H + 60) Object.assign(d, nieuweDruppel(true));
      ctx.globalAlpha = d.a;
      const b = 1 + d.d * 2.2;
      ctx.drawImage(straalBeeld, d.x + d.y * schuin - b / 2, d.y - d.l, b, d.l);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
  }
  // druppels op het 'raam' (bij regen, subtiel)
  const nRuit = Math.round(nu.regen > 0.3 ? (nu.regen - 0.3) * 70 : 0);
  while (ruitdruppels.length < nRuit) ruitdruppels.push({ x: rnd(0, W), y: rnd(0, H), r: rnd(2, 6), v: 0, glijdt: Math.random() < 0.3, a: 0 });
  if (ruitdruppels.length > nRuit) ruitdruppels.length = nRuit;
  for (const g of ruitdruppels) {
    g.a = Math.min(1, g.a + dt * 0.8);
    if (g.glijdt) { g.v = Math.min(160, g.v + dt * 60); g.y += g.v * dt; if (g.y > H + 10) { g.y = rnd(-20, H * 0.5); g.x = rnd(0, W); g.v = 0; } }
    const r = ctx.createRadialGradient(g.x - g.r * 0.3, g.y - g.r * 0.4, 0, g.x, g.y, g.r);
    r.addColorStop(0, `rgba(255,255,255,${0.45 * g.a})`);
    r.addColorStop(0.6, `rgba(200,210,220,${0.12 * g.a})`);
    r.addColorStop(1, `rgba(40,50,60,${0.22 * g.a})`);
    ctx.fillStyle = r; ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.283); ctx.fill();
  }
  // sneeuw
  const ns = Math.round(MAX_SNEEUW() * nu.sneeuw);
  while (vlokken.length < ns) vlokken.push(nieuweVlok(tijd > 4 && vlokken.length > 20));
  if (vlokken.length > ns) vlokken.length = ns;
  for (const v of vlokken) {
    v.y += v.v * dt; v.f += dt * (0.6 + v.d);
    v.x += (Math.sin(v.f) * 18 + wind * 0.5 * v.d) * dt;
    if (v.y > H + 10) Object.assign(v, nieuweVlok(true));
    if (v.x > W + 20) v.x = -20; else if (v.x < -20) v.x = W + 20;
    const s = v.r * 2.6;
    ctx.globalAlpha = v.a; ctx.drawImage(vlokBeeld, v.x - s / 2, v.y - s / 2, s, s);
  }
  ctx.globalAlpha = 1;
  // bliksem
  if (schicht) {
    schicht.t += dt;
    const a = schicht.t < 0.06 ? 1 : schicht.t < 0.12 ? 0.3 : schicht.t < 0.2 ? 0.9 : Math.max(0, 1 - (schicht.t - 0.2) * 4);
    if (a <= 0) schicht = null;
    else {
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const pad = (lijst) => { ctx.beginPath(); for (const [x1, y1, x2, y2] of lijst) { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); } ctx.stroke(); };
      ctx.shadowColor = 'rgba(170,190,255,1)'; ctx.shadowBlur = 30;
      ctx.strokeStyle = `rgba(190,205,255,${0.35 * a})`; ctx.lineWidth = 7; pad(schicht.punten);
      ctx.shadowBlur = 12;
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 2.2; pad(schicht.punten);
      ctx.strokeStyle = `rgba(235,240,255,${0.7 * a})`; ctx.lineWidth = 1; pad(schicht.takken);
      ctx.restore();
    }
  }
}

/* ---------- 12. Eén animatielus ---------- */
function lus(t) {
  const dt = Math.min(0.05, (t - vorigeT) / 1000);
  vorigeT = t; tijd += dt;
  const a = 1 - Math.exp(-dt / OVERGANG * 3);
  for (const k of ['regen', 'sneeuw', 'onweer', 'mist', 'wind']) nu[k] += (doel[k] - nu[k]) * a;
  for (const n in LUCHTEN) {
    nu.lucht[n] += (doel.lucht[n] - nu.lucht[n]) * a;
    luchtEls[n].style.opacity = nu.lucht[n].toFixed(3);
  }
  const beweeg = rustig ? 0 : 1;
  // de foto ademt heel traag (de wolken lijken te bewegen)
  luchtenEl.style.transform = `translate3d(${(Math.sin(tijd / 50) * 1.3) * beweeg}%, ${(Math.cos(tijd / 70) * 0.6) * beweeg}%, 0) scale(${1 + Math.sin(tijd / 90) * 0.012 * beweeg})`;

  // mistbanken drijven traag mee met de wind
  mistEl.style.opacity = nu.mist.toFixed(3);
  if (nu.mist > 0.01) {
    const v = (Math.abs(nu.wind) * 0.25 + 6) * Math.sign(nu.wind || 1) * beweeg;
    bankVer.style.backgroundPositionX = `${(tijd * v * 0.6).toFixed(1)}px`;
    bankDicht.style.backgroundPositionX = `${(tijd * v).toFixed(1)}px`;
  }

  // onweer: af en toe een flits (en soms een zichtbare schicht)
  if (nu.onweer > 0.3 && !rustig) {
    flitsVolgende -= dt;
    if (flitsVolgende <= 0) {
      flitsT = 0.0001; wolkLicht = 1;
      if (Math.random() < 0.6) schicht = maakSchicht();
      flitsVolgende = rnd(3, 10) / nu.onweer;
    }
  }
  if (flitsT) {
    flitsT += dt;
    const f = flitsT < 0.07 ? 0.6 : flitsT < 0.14 ? 0.1 : flitsT < 0.24 ? 0.45 : Math.max(0, 0.45 - (flitsT - 0.24) * 2);
    flitsEl.style.opacity = (f * nu.onweer).toFixed(3);
    if (f <= 0) flitsT = 0;
  }
  wolkLicht = Math.max(0, wolkLicht - dt * 2.2);
  luchtenEl.style.filter = wolkLicht > 0.01 ? `brightness(${(1 + wolkLicht * 0.7 * nu.onweer).toFixed(2)})` : '';

  teken(rustig ? 0 : dt);
  requestAnimationFrame(lus);
}

/* ---------- 13. Start ---------- */
(async () => {
  weerEl.classList.add('is-leeg');
  requestAnimationFrame(lus);
  if (testWeer) {
    if (!plek) plek = { ...GENT };
    toonTest(testWeer);
    return;
  }
  if (plek) { toonTekst(null, soortVan(plek)); haalWeer(); }     // meteen de bekende plek tonen
  else toonTekst(null, '');
  const p = await kiesPlek();
  if (testWeer) return;                                            // intussen naar testmodus gewisseld
  if (!plek || p.lat !== plek.lat || p.lon !== plek.lon || p.naam !== plek.naam || p.bron !== plek.bron) await zetPlek(p);
  else toonDebug();
})();
