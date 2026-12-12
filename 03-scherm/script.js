/* =========================================================
   Editie 3 — Ander scherm
   Klik (of tik) op het scherm om het weerbericht met geluid
   te starten; nog eens klikken pauzeert.
   ========================================================= */

(() => {
  const scherm = document.getElementById('scherm');
  const video = document.getElementById('weerbericht');
  const knop = document.getElementById('speel');

  function wissel() {
    if (video.paused || video.ended) {
      video.muted = false;
      const p = video.play();
      if (p && p.catch) p.catch(() => {});      // bv. als het filmpje (nog) ontbreekt
    } else {
      video.pause();
    }
  }

  scherm.addEventListener('click', wissel);

  const toon = () => scherm.classList.toggle('speelt', !video.paused && !video.ended);
  video.addEventListener('play', toon);
  video.addEventListener('pause', toon);
  video.addEventListener('ended', () => { video.currentTime = 0; toon(); });

  // de knop zelf (ook met het toetsenbord bruikbaar)
  knop.addEventListener('click', e => { e.stopPropagation(); wissel(); });
})();
