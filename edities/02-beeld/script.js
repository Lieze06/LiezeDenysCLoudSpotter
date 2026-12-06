/* =========================================================
   EDITIE 2 — Wat zie jij in de wolken?
   Hover (of tik) op een foto: de lijntekening tekent zichzelf, alsof iemand
   ze op dat moment met een potlood trekt. Weg met de muis = de lijn verdwijnt.

   Hoe het werkt: je lijnen zijn in Illustrator omgezet naar vlakken.
   Daarom tekenen we ze niet opnieuw, maar laten we een onzichtbare "potloodlijn"
   (een SVG-masker met stroke-dasharray/-dashoffset) over elk origineel vlak lopen.
   Waar het potlood passeert, wordt jouw tekening zichtbaar: stap voor stap.
   ========================================================= */

(() => {
  'use strict';

  const INSTELLINGEN = {
    tekenDuur: 1.8,        // seconden voor de volledige tekening
    wisDuur: 0.55,         // seconden om de tekening weer weg te halen
    potlood: 7,            // dikte van het onzichtbare potlood (moet dikker zijn dan je lijnen)
    ritme: 'cubic-bezier(.45, .05, .55, .95)',   // elk lijnstuk: rustig vertrekken, rustig eindigen
  };

  // De drie uitsnedes voor gsm (in de coördinaten van je ontwerp): x, y, breedte, hoogte
  const UITSNEDES = {
    voet: [18, 36, 650, 520],
    peper: [38, 568, 568, 362],
    gezichten: [758, 378, 482, 482],
  };

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const zaal = document.getElementById('zaal');
  const origineel = document.getElementById('muur');
  const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let maskerTeller = 0;

  /* ---------- Eén tekening klaarmaken ---------- */
  function maakTekening(svg, naam) {
    const groep = svg.querySelector(`.tekening[data-tekening="${naam}"]`);
    const kader = svg.querySelector(`.kader[data-tekening="${naam}"]`);
    if (!groep || !kader) return null;

    // het masker: hierin "tekent" het potlood
    const masker = document.createElementNS(SVG_NS, 'mask');
    const id = `potlood-${naam}-${++maskerTeller}`;
    masker.setAttribute('id', id);
    masker.setAttribute('maskUnits', 'userSpaceOnUse');
    masker.setAttribute('x', '-50');
    masker.setAttribute('y', '-50');
    masker.setAttribute('width', '1400');
    masker.setAttribute('height', '1150');

    const lijnen = [...groep.querySelectorAll('path, circle')].map((vorm) => {
      const lengte = vorm.getTotalLength();
      const pen = vorm.cloneNode(false);
      pen.removeAttribute('class');
      pen.removeAttribute('id');
      pen.setAttribute('fill', 'none');
      pen.setAttribute('stroke', '#fff');
      pen.setAttribute('stroke-width', INSTELLINGEN.potlood);
      pen.setAttribute('stroke-linecap', 'round');
      pen.setAttribute('stroke-linejoin', 'round');
      pen.style.strokeDasharray = `${lengte} ${lengte + 10}`;
      pen.style.strokeDashoffset = lengte;
      masker.appendChild(pen);

      // Een omgezette lijn is een smal vlak: het potlood loopt heen langs de ene rand
      // en terug langs de andere. De lijn is dus al zichtbaar na ongeveer de helft.
      const isEchteLijn = vorm.tagName === 'circle' && vorm.classList.contains('cls-2');
      return { pen, lengte, zichtbaarNa: isEchteLijn ? 1 : 0.52 };
    });

    svg.querySelector('defs').appendChild(masker);
    groep.setAttribute('mask', `url(#${id})`);

    // Tijdlijn: lijnen na elkaar, langere lijnen krijgen meer tijd
    let start = 0;
    const ruw = lijnen.map((l) => {
      const duur = Math.pow(Math.max(l.lengte, 8), 0.65);
      const stuk = { ...l, start, duur };
      start += duur * l.zichtbaarNa;
      return stuk;
    });
    const einde = ruw.length ? ruw[ruw.length - 1].start + ruw[ruw.length - 1].duur * ruw[ruw.length - 1].zichtbaarNa : 1;
    const schaal = INSTELLINGEN.tekenDuur / einde;
    ruw.forEach((l) => { l.start *= schaal; l.duur *= schaal; });
    const totaal = Math.max(...ruw.map((l) => l.start + l.duur));

    const tekening = { naam, kader, lijnen: ruw, totaal, aan: false };
    koppel(tekening);
    return tekening;
  }

  /* ---------- Tekenen en wissen ---------- */
  function teken(t) {
    t.aan = true;
    // altijd van voor af aan beginnen
    t.lijnen.forEach((l) => {
      l.pen.style.transition = 'none';
      l.pen.style.strokeDashoffset = l.lengte;
    });
    void t.kader.getBoundingClientRect();   // de browser laten "zien" dat we terug op nul staan
    t.lijnen.forEach((l) => {
      l.pen.style.transition = minderBeweging
        ? 'none'
        : `stroke-dashoffset ${l.duur.toFixed(3)}s ${INSTELLINGEN.ritme} ${l.start.toFixed(3)}s`;
      l.pen.style.strokeDashoffset = 0;
    });
  }

  function wis(t) {
    t.aan = false;
    const f = INSTELLINGEN.wisDuur / t.totaal;
    t.lijnen.forEach((l) => {
      // in omgekeerde volgorde, en sneller: de laatste lijn verdwijnt eerst
      const vertraging = (t.totaal - (l.start + l.duur)) * f;
      l.pen.style.transition = minderBeweging
        ? 'none'
        : `stroke-dashoffset ${(l.duur * f).toFixed(3)}s ease-in ${Math.max(0, vertraging).toFixed(3)}s`;
      l.pen.style.strokeDashoffset = l.lengte;
    });
  }

  /* ---------- Hover, tikken en toetsenbord ---------- */
  let luisteraars = new AbortController();   // bij heropbouwen worden oude koppelingen opgeruimd

  function koppel(t) {
    const k = t.kader;
    let soort = 'mouse';
    const opties = { signal: luisteraars.signal };

    k.addEventListener('pointerdown', (e) => { soort = e.pointerType; }, opties);
    k.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') teken(t);
    }, opties);
    k.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'mouse' || e.pointerType === 'pen') wis(t);
    }, opties);

    // gsm: tikken = tekening tonen, nog eens tikken = weer weg
    k.addEventListener('click', () => {
      if (soort !== 'touch') return;
      if (t.aan) wis(t); else teken(t);
    }, opties);

    // toetsenbord: focus = hover, Enter of spatie = aan/uit
    k.addEventListener('focus', () => { if (soort !== 'touch' && !t.aan) teken(t); }, opties);
    k.addEventListener('blur', () => { if (t.aan) wis(t); }, opties);
    k.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (t.aan) wis(t); else teken(t);
      }
    }, opties);
  }

  /* ---------- Computer: één muur. Gsm: drie uitsnedes onder elkaar ---------- */
  let opGsm = null;
  let muren = [];

  function bouw() {
    const gsm = window.innerWidth / window.innerHeight < 0.9;
    if (gsm === opGsm) return;
    opGsm = gsm;
    luisteraars.abort();
    luisteraars = new AbortController();

    // opruimen: enkel het origineel blijft over
    muren.forEach((m) => { if (m !== origineel) m.remove(); });
    muren = [origineel];
    origineel.setAttribute('viewBox', '0 0 1280 1024');
    origineel.removeAttribute('style');
    // oude maskers weg, zodat alles opnieuw en onafhankelijk opgebouwd wordt
    origineel.querySelectorAll('mask').forEach((m) => m.remove());
    origineel.querySelectorAll('.tekening').forEach((g) => g.removeAttribute('mask'));

    if (!gsm) {
      ['voet', 'peper', 'gezichten'].forEach((n) => maakTekening(origineel, n));
      return;
    }

    // Gsm: het origineel toont de voet, twee kopieën tonen de peper en de gezichten
    const namen = ['voet', 'peper', 'gezichten'];
    namen.forEach((naam, i) => {
      let svg = origineel;
      if (i > 0) {
        svg = kopieer(origineel, i);
        zaal.appendChild(svg);
        muren.push(svg);
      }
      const [x, y, b, h] = UITSNEDES[naam];
      svg.setAttribute('viewBox', `${x} ${y} ${b} ${h}`);
      svg.style.aspectRatio = `${b} / ${h}`;
      maakTekening(svg, naam);
    });
  }

  // Een kopie van de muur met eigen id's, zodat maskers en uitsnedes elkaar niet storen
  function kopieer(svg, nr) {
    let tekst = svg.outerHTML;
    const ids = [...tekst.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    ids.forEach((id) => {
      const nieuw = `${id}-k${nr}`;
      tekst = tekst
        .split(`id="${id}"`).join(`id="${nieuw}"`)
        .split(`url(#${id})`).join(`url(#${nieuw})`)
        .split(`href="#${id}"`).join(`href="#${nieuw}"`);
    });
    const houder = document.createElement('div');
    houder.innerHTML = tekst;
    const kopie = houder.firstElementChild;
    kopie.querySelectorAll('.terug-svg').forEach((a) => a.remove());
    return kopie;
  }

  /* ---------- Behang en plint laten doorlopen op brede schermen ---------- */
  function behang() {
    const W = window.innerWidth, H = window.innerHeight;
    if (opGsm) {
      // gsm: het behang op een vaste, rustige grootte
      const s = Math.max(0.55, W / 900);
      document.body.style.backgroundImage = 'url("img/behang-tegel.jpg")';
      document.body.style.backgroundRepeat = 'repeat';
      document.body.style.backgroundSize = `${572 * s}px ${940 * s}px`;
      document.body.style.backgroundPosition = 'center top';
      return;
    }
    const s = Math.min(W / 1280, H / 1024);
    const links = (W - 1280 * s) / 2;
    const boven = (H - 1024 * s) / 2;
    document.body.style.backgroundImage = 'url("img/plint-tegel.png"), url("img/behang-tegel.jpg")';
    document.body.style.backgroundRepeat = 'repeat-x, repeat';
    document.body.style.backgroundSize = `${122 * s}px ${76.4 * s}px, ${572 * s}px ${940 * s}px`;
    document.body.style.backgroundPosition =
      `${links + 59.38 * s}px ${boven + 948.11 * s}px, ${links + 100 * s}px ${boven + 6 * s}px`;
  }

  bouw();
  behang();
  window.addEventListener('resize', () => { bouw(); behang(); });
})();
