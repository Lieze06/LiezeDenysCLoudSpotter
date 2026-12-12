/* =========================================================
   EDITIE 2 — Wat zie jij in de wolken?
   Eén levende wolkenlucht. De muis (of je vinger) is wind.
   Sommige wolken verbergen iets. Je ziet niet welke: ze zien eruit en
   drijven net als alle andere. Bij sommige volstaat erover gaan, bij
   andere moet je klikken (op gsm: tikken). Dan verandert de wolk in wat
   ik erin herken — en daarna weer terug.

   Hoe de vervorming werkt
   Per vormwolk zijn er drie beelden (gemaakt uit jouw foto):
     …-kleur.jpg         de wolk in haar herkende vorm
     …-kleur-gewoon.jpg  dezelfde wolk als gewone wolk
     …-vorm.png          rood = gewone vorm, groen = herkende vorm,
                         blauw = de zachte rand van de echte foto
   De browser (WebGL) laat de rand van de wolk vloeiend van de ene
   vorm naar de andere groeien, met wat kolkende ruis erbij.
   ========================================================= */

/* ---------- 1. De wolken die van vorm veranderen ---------- */
// naam = de bestanden in img/vormwolken/ ; grootte: 1 = gewoon
const VORMWOLKEN = [
  { naam: 'konijn',    grootte: 1.3 },
  { naam: 'kangoeroe', grootte: 1.2 },
  { naam: 'geit',      grootte: 0.9 },
  { naam: 'raket',     grootte: 0.8 },
  { naam: 'varken',    grootte: 1.1 },
  { naam: 'flamingo',  grootte: 1.1 },
  { naam: 'kat',       grootte: 1.15 },
  { naam: 'fles',      grootte: 0.9 },
  { naam: 'olifant',   grootte: 1.2 },
  { naam: 'noot',      grootte: 0.9 },
  { naam: 'paard',     grootte: 1.15 },
  { naam: 'potvis',    grootte: 1.3 },
  { naam: 'hond',      grootte: 1.1 },
  { naam: 'vlinder',   grootte: 1.15 },
  { naam: 'giraf',     grootte: 1.1 },
];
const ACTIEF = () => (staand ? 4 : 7);    // zoveel verborgen vormwolken tegelijk in de lucht
const KLIK_KANS = 0;                      // 0 = elke vormwolk verandert al als je erover gaat (klikken werkt ook)

/* ---------- 2. De losse wolken (dezelfde cutouts als op de voorpagina) ---------- */
const MAP = '../../home/img/wolken/';
const EXTRA = [['img/adobe-wolk-1.webp', 546 / 1100]];   // jouw eigen uitgeknipte wolken: [bestand, hoogte/breedte]
const LOS = {
  'e5-a': 900 / 263, 'e5-b': 620 / 710, 'e5-c': 460 / 490, 'e5-d': 690 / 500, 'e5-e': 810 / 340, 'e5-g': 1100 / 543,
  'vel-1': 746 / 485, 'vel-2': 875 / 481, 'vel-3': 817 / 411, 'vel-4': 900 / 385, 'vel-5': 900 / 411,
  'vel-6': 566 / 324, 'vel-7': 789 / 424, 'vel-8': 835 / 429, 'vel-9': 844 / 357,
};

/* ---------- 3. Instellingen ---------- */
const SNELHEID = { min: 18, max: 55 };   // losse wolken, pixels per seconde (elk een eigen tempo)
const VORM_SNELHEID = { min: 18, max: 42 };   // vormwolken drijven mee zoals de andere wolken
const VERANDEREN = { heen: 1.3, terug: 1.6 };   // seconden
const WINDKRACHT = 0.55;                    // hoe sterk de muis de wolken wegduwt

/* ---------- 4. Basis ---------- */
const hemel = document.getElementById('hemel');
const luchtEl = document.getElementById('lucht');
const verEl = document.getElementById('ver');
const vormEl = document.getElementById('vormwolken');
const dichtEl = document.getElementById('dichtbij');
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const klem = (v, a, b) => Math.min(b, Math.max(a, v));
let W = innerWidth, H = innerHeight, staand = W < H;
const WIND = 1;

/* ---------- 5. De wind van de muis / vinger ---------- */
const wind = { x: -9999, y: -9999, vx: 0, vy: 0, actief: false, t: 0, vinger: false };
function windNaar(e) {
  const nu = performance.now(), dt = Math.max(8, nu - wind.t) / 1000;
  if (wind.t && wind.actief) {
    wind.vx += ((e.clientX - wind.x) / dt - wind.vx) * 0.3;
    wind.vy += ((e.clientY - wind.y) / dt - wind.vy) * 0.3;
  }
  wind.x = e.clientX; wind.y = e.clientY; wind.t = nu;
}
hemel.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' && !wind.vinger) return;
  windNaar(e); wind.actief = true;
});
hemel.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return;
  wind.vinger = true; wind.t = 0; windNaar(e); wind.actief = true;
});
const windWeg = e => {
  if (e.type !== 'pointerleave' && e.pointerType === 'mouse') return;
  wind.actief = false; wind.vinger = false;
};
hemel.addEventListener('pointerup', windWeg);
hemel.addEventListener('pointercancel', windWeg);
hemel.addEventListener('pointerleave', windWeg);

// de kracht van de wind op een wolk (dichtbij = sterker)
function windKracht(cx, cy, straal, gevoelig) {
  if (!wind.actief || rustig) return [0, 0, 0];
  const dx = cx - wind.x, dy = cy - wind.y, d = Math.hypot(dx, dy) || 1;
  const R = 170 + straal;
  if (d > R) return [0, 0, 0];
  const sp = Math.min(1, Math.hypot(wind.vx, wind.vy) / 900);   // enkel waaien als de muis beweegt
  const f = (1 - d / R) ** 2 * gevoelig * WINDKRACHT * (0.05 + 0.95 * sp);
  return [
    (dx / d) * f * 950 + wind.vx * f * 0.45,
    (dy / d) * f * 650 + wind.vy * f * 0.3,
    f,
  ];
}

/* ---------- 6. Losse wolken op verschillende dieptes ---------- */
const losse = [];
function maakLos(diepte, ouder) {
  const namen = Object.keys(LOS);
  const keuze = Math.floor(Math.random() * (namen.length + EXTRA.length * 3));
  const extra = keuze >= namen.length ? EXTRA[(keuze - namen.length) % EXTRA.length] : null;
  const el = new Image();
  el.src = extra ? extra[0] : `${MAP}${namen[keuze]}.webp`;
  el.alt = ''; el.className = 'wolk'; el.draggable = false;
  ouder.appendChild(el);
  losse.push({
    el, diepte, verh: extra ? extra[1] : 1 / LOS[namen[keuze]],
    fx: Math.random(), fy: rnd(0.04, 0.96),
    breed: rnd(0.6, 1.1) * (0.35 + diepte * 0.65),
    snel: rnd(SNELHEID.min, SNELHEID.max) * (0.45 + diepte * 0.75),
    spiegel: Math.random() < 0.5 ? -1 : 1,
    dekking: ouder === dichtEl ? rnd(0.6, 0.85) : rnd(0.6, 0.95) * (0.65 + diepte * 0.35),
    fase: rnd(0, 6.28), golf: rnd(6, 16),
    D: { x: 0, y: 0 }, V: { x: 0, y: 0 }, rek: 0, vrij: 1,
  });
  if (diepte < 0.45) el.style.filter = 'blur(1.5px)';
}

/* ---------- 7. WebGL: de vervormende wolk ---------- */
const VERTEX = `
attribute vec2 p;
varying vec2 vUv;
void main() { vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uKleur, uKleurGewoon, uVorm;
uniform float uT, uTijd;
uniform vec2 uGain;   // maakt elke wolk even helder (sommige foto's zijn grijzer)
uniform vec2 uRes;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruis(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * ruis(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}
void main() {
  vec2 px = vUv * uRes;
  float t = uT * uT * (3.0 - 2.0 * uT);
  float midden = sin(3.14159 * t);                       // het meest 'kolkend' halverwege

  // de wolk kolkt: het beeld wordt zacht vervormd
  vec2 q = vec2(fbm(px * 0.011 + vec2(uTijd * 0.05, 0.0)), fbm(px * 0.011 + vec2(5.2, 1.3 - uTijd * 0.04))) - 0.5;
  vec2 uv = vUv + q * (5.0 + 26.0 * midden) / uRes;

  vec3 v = texture2D(uVorm, uv).rgb;
  float dA = (v.r - 0.5) * 128.0;                         // afstand tot de rand van de gewone wolk (px)
  float dB = (v.g - 0.5) * 128.0;                         // … en tot de rand van de herkende vorm

  // niet alles verandert tegelijk: elk stukje heeft zijn eigen tempo
  float n = fbm(px * 0.018 + uTijd * 0.02);
  float tl = clamp(t * 1.45 - n * 0.45, 0.0, 1.0);
  float d = mix(dA, dB, tl);

  // pluizige, levende rand
  d += (fbm(px * 0.055 + vec2(0.0, uTijd * 0.07)) - 0.5) * (12.0 + 16.0 * midden);
  float gewoon = 1.0 - tl;
  d += (fbm(px * 0.016 + vec2(uTijd * 0.01, 3.7)) - 0.5) * 40.0 * gewoon;   // grote bollen in de gewone vorm
  d += (fbm(px * 0.034 + vec2(7.1, uTijd * 0.015)) - 0.5) * 30.0 * gewoon;  // kleinere bolletjes: een echte stapelwolk

  vec3 kleur = mix(texture2D(uKleurGewoon, uv).rgb * uGain.x, texture2D(uKleur, uv).rgb * uGain.y, smoothstep(0.15, 0.85, tl));
  kleur = mix(kleur, vec3(dot(kleur, vec3(0.3, 0.5, 0.2))), 0.5);   // overal dezelfde neutrale wolkkleur
  float foto = v.b;                                       // de echte zachte rand van de foto
  float vul = smoothstep(-3.0, 18.0, d) * (0.86 + 0.14 * fbm(px * 0.03));
  float a = max(foto * tl * tl, vul) * smoothstep(-8.0, 6.0, d + 4.0);   // geen doorzichtige rand rond de wolk
  kleur *= 0.94 + 0.08 * fbm(px * 0.02 - uTijd * 0.01);  // wat schaduw in de pluizen
  // licht van boven, grijzer onderaan, en bloemkoolstructuur (zoals de andere wolken in de lucht)
  float bol = fbm(px * 0.03 + vec2(2.3, 9.1));
  kleur *= mix(1.0, mix(1.12, 0.85, smoothstep(0.2, 1.0, vUv.y)) * (0.86 + 0.22 * bol), gewoon * 0.85);
  kleur = min(kleur, vec3(1.0));
  float licht = dot(kleur, vec3(0.333));
  kleur *= mix(vec3(0.88, 0.93, 1.02), vec3(1.0), smoothstep(0.3, 0.72, licht));   // blauwige schaduw, zoals echte wolken
  a = smoothstep(0.0, 0.9, a);   // binnenin helemaal dicht, zoals de andere wolken
  gl_FragColor = vec4(kleur * a, a);
}`;

function maakShader(gl, soort, bron) {
  const s = gl.createShader(soort);
  gl.shaderSource(s, bron); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function laad(src) {
  return new Promise((ok, fout) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fout; i.src = src; });
}

const vormwolken = [];

const inGebruik = new Set();
let volgendeDef = 0;
const defVolgorde = VORMWOLKEN.map((_, i) => i).sort(() => Math.random() - 0.5);
function kiesDef() {
  for (let k = 0; k < defVolgorde.length; k++) {
    const i = defVolgorde[(volgendeDef + k) % defVolgorde.length];
    if (!inGebruik.has(i)) { volgendeDef = (volgendeDef + k + 1) % defVolgorde.length; return i; }
  }
  return 0;
}

async function maakVormwolk(i) {
  const canvas = document.createElement('canvas');
  canvas.className = 'vormwolk';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Een wolk');
  // tussen de andere wolken in steken (sommige wolken drijven ervoor, andere erachter)
  const kids = verEl.children;
  verEl.insertBefore(canvas, kids.length ? kids[Math.floor(Math.random() * (kids.length + 1))] || null : null);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return;

  const prog = gl.createProgram();
  gl.attachShader(prog, maakShader(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(prog, maakShader(gl, gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(prog); gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const texturen = [0, 1, 2].map(eenheid => {
    const tx = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + eenheid);
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tx;
  });
  gl.uniform1i(gl.getUniformLocation(prog, 'uKleur'), 0);
  gl.uniform1i(gl.getUniformLocation(prog, 'uVorm'), 1);
  gl.uniform1i(gl.getUniformLocation(prog, 'uKleurGewoon'), 2);

  const w = {
    canvas, gl, i, texturen, uRes: gl.getUniformLocation(prog, 'uRes'), uGain: gl.getUniformLocation(prog, 'uGain'),
    uT: gl.getUniformLocation(prog, 'uT'), uTijd: gl.getUniformLocation(prog, 'uTijd'),
    t: 0, doel: 0, b: 0, h: 0, fase: rnd(0, 6.28), zicht: 0, klaar: false,
    x: -9999, y: 0, vx: 0, vy: 0, snel: 0, D: { x: 0, y: 0 }, golf: rnd(6, 14),
  };
  canvas.style.opacity = 0;

  vormwolken.push(w);
  await wissel(w, true);
  return w;
}

// een (andere) herkenbare vorm in deze wolk steken
async function wissel(w, eerste) {
  w.klaar = false;
  if (w.defI !== undefined) inGebruik.delete(w.defI);
  const defI = kiesDef(); inGebruik.add(defI);
  const def = VORMWOLKEN[defI];
  const [kleur, gewoon, vorm] = await Promise.all([
    laad(`img/vormwolken/${def.naam}-kleur.jpg`),
    laad(`img/vormwolken/${def.naam}-kleur-gewoon.jpg`),
    laad(`img/vormwolken/${def.naam}-vorm.png`),
  ]);
  const gl = w.gl;
  [[kleur, 0], [vorm, 1], [gewoon, 2]].forEach(([beeld, eenheid]) => {
    gl.activeTexture(gl.TEXTURE0 + eenheid);
    gl.bindTexture(gl.TEXTURE_2D, w.texturen[eenheid]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, beeld);
  });
  gl.uniform2f(w.uRes, vorm.naturalWidth, vorm.naturalHeight);
  // hoe helder is deze foto? (dan maken we ze allemaal even wit)
  const helder = beeld => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(vorm, 0, 0, 64, 64); const m = g.getImageData(0, 0, 64, 64).data;
    g.drawImage(beeld, 0, 0, 64, 64); const k = g.getImageData(0, 0, 64, 64).data;
    const l = [];
    for (let i = 0; i < m.length; i += 4) if (m[i + 2] > 170) l.push((k[i] * 0.3 + k[i + 1] * 0.5 + k[i + 2] * 0.2) / 255);
    if (!l.length) return 1;
    l.sort((a, b) => a - b);
    return klem(0.9 / l[Math.floor(l.length * 0.7)], 0.85, 1.35);   // de lichte delen ongeveer even wit
  };
  try { gl.uniform2f(w.uGain, helder(gewoon), helder(kleur)); } catch (_) { gl.uniform2f(w.uGain, 1, 1); }
  // een kopie van de vormen om te weten of de muis op de wolk staat
  const c2 = document.createElement('canvas');
  c2.width = vorm.naturalWidth; c2.height = vorm.naturalHeight;
  const x2 = c2.getContext('2d', { willReadFrequently: true });
  x2.drawImage(vorm, 0, 0);
  try { w.vormData = x2.getImageData(0, 0, c2.width, c2.height).data; } catch (_) { w.vormData = null; }
  Object.assign(w, { def, defI, bw: vorm.naturalWidth, bh: vorm.naturalHeight, t: 0, doel: 0,
    vx: 0, vy: 0, modus: Math.random() < KLIK_KANS ? 'klik' : 'erover', snel: rnd(VORM_SNELHEID.min, VORM_SNELHEID.max) });
  plaatsVormwolk(w, eerste ? 'overal' : 'links');
  w.klaar = true;
}

// staat de muis op de wolk (of vlak ernaast)?
function opWolk(w, e) {
  const r = w.canvas.getBoundingClientRect();
  const u = (e.clientX - r.left) / r.width, v = (e.clientY - r.top) / r.height;
  if (u < 0 || u > 1 || v < 0 || v > 1) return false;
  if (!w.vormData) return true;
  const i = (Math.floor(v * (w.bh - 1)) * w.bw + Math.floor(u * (w.bw - 1))) * 4;
  const dA = (w.vormData[i] / 255 - 0.5) * 128, dB = (w.vormData[i + 1] / 255 - 0.5) * 128;
  const d = w.t > 0.3 ? Math.max(dA, dB) : dA;
  return d > -14 || w.vormData[i + 2] > 150;   // ook waar de foto zelf zichtbaar wolk is
}
// welke vormwolk ligt (zichtbaar, met zijn echte vorm) bovenaan onder de muis of vinger?
function wolkOnder(e) {
  const volgorde = [...verEl.children];
  let beste = null, besteI = -1;
  for (const w of vormwolken) {
    if (!w.klaar || !opWolk(w, e)) continue;
    const i = volgorde.indexOf(w.canvas);
    if (i > besteI) { besteI = i; beste = w; }
  }
  return beste;
}
// muis: 'erover'-wolken veranderen als je erover gaat, 'klik'-wolken pas als je klikt
hemel.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const w0 = wolkOnder(e);
  for (const w of vormwolken) {
    if (w !== w0) w.doel = 0;
    else if (w.modus === 'erover') w.doel = 1;   // erover gaan = veranderen
  }
});
hemel.addEventListener('click', e => {
  const w = wolkOnder(e);
  if (performance.now() - laatsteTik < 800) return;   // op gsm regelt het tikken alles al
  if (w && w.modus === 'klik') w.doel = w.doel ? 0 : 1;
});
hemel.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') vormwolken.forEach(w => { w.doel = 0; }); });
// gsm: tikken = veranderen, nog eens tikken (of ernaast) = terug; vegen = wind
let tikStart = null, laatsteTik = -1e9;
const aanraak = e => e.pointerType && e.pointerType !== 'mouse';
hemel.addEventListener('pointerdown', e => { tikStart = [e.clientX, e.clientY]; });
hemel.addEventListener('pointerup', e => {
  if (!aanraak(e) || !tikStart) return;
  laatsteTik = performance.now();
  if (Math.hypot(e.clientX - tikStart[0], e.clientY - tikStart[1]) > 12) return;
  const w0 = wolkOnder(e), aan = w0 && !w0.doel;
  vormwolken.forEach(w => { w.doel = 0; });
  if (w0) w0.doel = aan ? 1 : 0;
});

/* ---------- Wolken vastpakken en verslepen (alle wolken, zodat niets verraadt welke iets verbergt) ---------- */
let sleep = null;
function grijpWolk(e) {
  const px = e.clientX, py = e.clientY;
  const raakLos = w => w.sx !== undefined && Math.abs(px - w.sx) < w.sb * 0.36 && Math.abs(py - w.sy) < w.sh * 0.33;
  // van voor naar achter: eerst de wolken vlakbij, dan de rest (in de volgorde waarin ze over elkaar liggen)
  for (const w of losse) if (w.el.parentNode === dichtEl && raakLos(w)) return w;
  const kids = [...verEl.children];
  for (let i = kids.length - 1; i >= 0; i--) {
    const v = vormwolken.find(o => o.canvas === kids[i]);
    if (v) { if (v.klaar && opWolk(v, e)) return v; continue; }
    const l = losse.find(o => o.el === kids[i]);
    if (l && raakLos(l)) return l;
  }
  return null;
}
hemel.addEventListener('pointerdown', e => {
  const w = grijpWolk(e);
  if (!w) return;
  sleep = { w, id: e.pointerId, px: e.clientX, py: e.clientY, dx: w.sx - e.clientX, dy: w.sy - e.clientY };
  wind.actief = false; wind.vinger = false;              // een wolk vastpakken is geen wind
  try { hemel.setPointerCapture(e.pointerId); } catch (_) {}
  hemel.style.cursor = 'grabbing';
});
hemel.addEventListener('pointermove', e => {
  if (sleep && e.pointerId === sleep.id) { sleep.px = e.clientX; sleep.py = e.clientY; wind.actief = false; return; }
  if (e.pointerType === 'mouse') hemel.style.cursor = grijpWolk(e) ? 'grab' : '';
});
const loslaten = e => {
  if (!sleep || e.pointerId !== sleep.id) return;
  sleep = null; hemel.style.cursor = '';
};
hemel.addEventListener('pointerup', loslaten);
hemel.addEventListener('pointercancel', loslaten);

function plaatsVormwolk(w, waar) {
  // even grote oppervlakte voor elke wolk, zodat hoge en brede wolken in evenwicht zijn
  const zijde = staand ? W * 0.46 : Math.min(W * 0.23, H * 0.35);
  w.b = zijde * Math.sqrt(w.bw / w.bh) * (w.def.grootte || 1);
  w.h = w.b * (w.bh / w.bw);
  const dpr = Math.min(2, devicePixelRatio || 1);
  w.canvas.width = Math.round(Math.min(w.bw * 1.5, w.b * dpr));
  w.canvas.height = Math.round(w.canvas.width * (w.bh / w.bw));
  w.canvas.style.width = `${w.b}px`;
  w.canvas.style.height = `${w.h}px`;
  w.gl.viewport(0, 0, w.canvas.width, w.canvas.height);
  if (waar) {
    // een plek waar nog geen andere vormwolk zit
    let beste = null, besteAfstand = -1;
    for (let p = 0; p < 24; p++) {
      const x = waar === 'overal' ? rnd(0.08, 0.92) * W : -w.b * 0.55 - rnd(10, 80);
      const y = rnd(w.h * 0.5 + 10, H - w.h * 0.5 - 10);
      let d = 1e9;
      for (const o of vormwolken) if (o !== w && o.b) d = Math.min(d, Math.hypot((o.x - x) / (o.b + w.b), (o.y - y) / (o.h + w.h)));
      if (d > besteAfstand) { besteAfstand = d; beste = { x, y }; }
    }
    w.x = beste.x; w.y = beste.y; w.D.x = w.D.y = 0;
  }
  w.y = klem(w.y, w.h * 0.5, Math.max(w.h * 0.5, H - w.h * 0.5));
}

/* ---------- 8. Een beetje diepte (parallax) ---------- */
const muis = { px: 0, py: 0 }, par = { x: 0, y: 0 };
addEventListener('pointermove', e => { muis.px = e.clientX / W - 0.5; muis.py = e.clientY / H - 0.5; });

/* ---------- 9. Eén animatielus ---------- */
let vorige = performance.now(), tijd = 0;
function lus(nu) {
  const dt = Math.min(0.05, (nu - vorige) / 1000);
  vorige = nu; tijd += dt;
  par.x += (muis.px - par.x) * Math.min(1, dt * 1.2);
  par.y += (muis.py - par.y) * Math.min(1, dt * 1.2);
  const beweeg = rustig ? 0 : 1;
  if (wind.actief) { wind.vx *= Math.exp(-dt * 3); wind.vy *= Math.exp(-dt * 3); }

  // de luchtfoto schuift traag mee
  luchtEl.style.transform = `translate3d(${(Math.sin(tijd / 25) * 1.5 - par.x * 1.4) * beweeg}%, ${(Math.cos(tijd / 33) * 0.7 - par.y * 0.9) * beweeg}%, 0)`;

  // losse wolken: drijven met de wind, wijken uit voor de muis
  const basis = staand ? W * 0.9 : Math.min(W * 0.42, H * 0.7);
  for (const w of losse) {
    w.fx += (WIND * w.snel * dt * beweeg) / W;
    const b = basis * w.breed, h = b * w.verh;
    const marge = (b / 2) / W;
    const vast = sleep && sleep.w === w;
    if (vast) {   // vastgepakt: de wolk volgt de muis of vinger
      w.V.x = w.V.y = 0;
      w.fx = (sleep.px + sleep.dx - w.D.x + par.x * 40 * w.diepte) / W;
      w.fy = (sleep.py + sleep.dy - w.D.y + par.y * 24 * w.diepte - Math.sin(tijd / 7 + w.fase) * w.golf * w.diepte) / H;
    }
    if (!vast && w.fx > 1 + marge + 0.02) { w.fx = -marge - 0.02; w.fy = rnd(0.04, 0.96); w.D.x = w.D.y = 0; }
    let x = w.fx * W, y = w.fy * H + Math.sin(tijd / 7 + w.fase) * w.golf * w.diepte;

    const [fx, fy, f] = vast ? [w.D.x / 2.2, w.D.y / 2.2, 0] : windKracht(x + w.D.x, y + w.D.y, Math.min(b, h * 1.6) * 0.45, 0.5 + w.diepte * 0.7);
    const doelX = fx - w.D.x / 2.2, doelY = fy - w.D.y / 2.2;          // zonder wind: rustig terug
    const a = 1 - Math.exp(-dt / (0.35 + (1 - w.diepte) * 0.5));
    w.V.x += (doelX - w.V.x) * a; w.V.y += (doelY - w.V.y) * a;
    w.D.x += w.V.x * dt; w.D.y += w.V.y * dt;
    w.rek += (Math.min(1, Math.hypot(w.V.x, w.V.y) / 500) - w.rek) * Math.min(1, dt * 3);

    if (vast) w.V.x = w.V.y = 0;
    x += w.D.x - par.x * 40 * w.diepte;
    y += w.D.y - par.y * 24 * w.diepte;
    w.sx = x; w.sy = y; w.sb = b; w.sh = h;
    // over een vormwolk wordt een losse wolk iets doorzichtiger, zodat de vorm leesbaar blijft
    let vrij = 1;
    for (const v of vormwolken) {
      if (v.t < 0.05) continue;   // enkel als hij echt verandert (anders verraadt het welke wolk iets verbergt)
      const dx = Math.abs(x - v.x) / (v.b * 0.5 + b * 0.35), dy = Math.abs(y - v.y) / (v.h * 0.5 + h * 0.35);
      vrij = Math.min(vrij, 1 - (1 - klem(Math.max(dx, dy) * 2.2 - 1.4, 0.55, 1)) * v.t);
    }
    w.vrij += (vrij - w.vrij) * Math.min(1, dt * 1.5);
    w.el.style.width = `${b}px`;
    w.el.style.opacity = (w.dekking * w.vrij * klem(tijd / 2, 0, 1)).toFixed(3);
    const sx = 1 + w.rek * 0.05, sy = 1 - w.rek * 0.03;          // een tikje uitgerekt door de wind
    w.el.style.transform = `translate3d(${(x - b / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px, 0) scale(${(sx * w.spiegel).toFixed(3)}, ${sy.toFixed(3)})`;
  }

  // vormwolken: zwerven vrij rond, maar blijven altijd in beeld
  for (const w of vormwolken) {
    const snel = w.doel > w.t ? 1 / VERANDEREN.heen : 1 / VERANDEREN.terug;
    w.t = klem(w.t + Math.sign(w.doel - w.t) * snel * dt, 0, 1);
    if (Math.abs(w.doel - w.t) < snel * dt) w.t = w.doel;
    w.zicht = klem(w.zicht + dt / 2, 0, 1);

    if (!w.def) continue;
    // drijven met de wind, net als de andere wolken (een wolk waar je naar kijkt staat bijna stil)
    const kijk = w.doel || w.t > 0.02 ? 0.04 : 1;
    let dvx = w.snel * WIND, dvy = Math.cos(tijd / 7 + w.fase) * w.golf / 7;
    // niet op elkaar kruipen (zacht, enkel in de hoogte)
    for (const o of vormwolken) {
      if (o === w || !o.b) continue;
      const dx = w.x - o.x, dy = w.y - o.y;
      if (Math.abs(dx) < (w.b + o.b) * 0.42 && Math.abs(dy) < (w.h + o.h) * 0.42) dvy += Math.sign(dy || 1) * 18;
    }
    if (w.y < w.h * 0.5) dvy += (w.h * 0.5 - w.y) * 1.2;
    if (w.y > H - w.h * 0.5) dvy -= (w.y - (H - w.h * 0.5)) * 1.2;
    w.vx += (dvx * kijk - w.vx) * Math.min(1, dt * 1.5); w.vy += (dvy * kijk - w.vy) * Math.min(1, dt * 1.5);
    w.x += w.vx * dt * beweeg; w.y += w.vy * dt * beweeg;
    const vast = sleep && sleep.w === w;
    if (vast) {   // vastgepakt: de wolk volgt de muis of vinger
      w.x = sleep.px + sleep.dx - w.D.x + par.x * 28; w.y = sleep.py + sleep.dy - w.D.y + par.y * 17;
      w.vx = w.vy = 0;
    }
    // de wind van de muis duwt hem opzij (zoals de andere wolken), behalve als je naar hem kijkt
    const [fx, fy] = w.doel || vast ? [0, 0, 0] : windKracht(w.x + w.D.x, w.y + w.D.y, Math.min(w.b, w.h) * 0.45, 0.9);
    const aW = 1 - Math.exp(-dt / 0.6);
    w.vD = w.vD || { x: 0, y: 0 };
    w.vD.x += (fx - w.D.x / 2.2 - w.vD.x) * aW; w.vD.y += (fy - w.D.y / 2.2 - w.vD.y) * aW;
    w.D.x += w.vD.x * dt; w.D.y += w.vD.y * dt;
    // rechts uit beeld: links komt een nieuwe wolk binnen, met een andere verborgen vorm
    if (w.klaar && w.x - w.b * 0.5 > W + 30 && w.t === 0) wissel(w, false);

    const x = w.x + w.D.x - par.x * 28, y = w.y + w.D.y - par.y * 17;
    w.sx = x; w.sy = y;
    w.canvas.style.opacity = (w.zicht * 0.9 * (w.klaar ? 1 : 0)).toFixed(3);
    w.canvas.style.transform = `translate3d(${(x - w.b / 2).toFixed(1)}px, ${(y - w.h / 2).toFixed(1)}px, 0)`;

    const gl = w.gl;
    gl.uniform1f(w.uT, w.t);
    gl.uniform1f(w.uTijd, rustig ? 0 : tijd * 1.6 + w.fase * 10);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  requestAnimationFrame(lus);
}

/* ---------- 10. Start ---------- */
const n = staand ? { ver: 6, dicht: 1 } : { ver: 10, dicht: 2 };
for (let i = 0; i < n.ver; i++) maakLos(rnd(0.25, 0.85), verEl);
for (let i = 0; i < n.dicht; i++) maakLos(1, dichtEl);
for (let i = 0; i < ACTIEF(); i++) maakVormwolk(i).catch(() => null);
addEventListener('resize', () => {
  W = innerWidth; H = innerHeight; staand = W < H;
  vormwolken.forEach(w => { if (w.def) plaatsVormwolk(w); });
});
requestAnimationFrame(lus);
