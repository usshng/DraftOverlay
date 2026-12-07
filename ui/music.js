// Música durante la selección de campeones.
// La app nativa llama a window.DraftMusic.start(urls, volumen) al mostrarse el
// overlay y a stop() al ocultarse. Reproduce en orden aleatorio, en bucle, con
// fundidos de entrada y salida.
(() => {
  const audio = new Audio();
  let list = [], i = 0, vol = 0.5, fadeTimer = null, failures = 0;

  const shuffle = a => {
    for (let k = a.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [a[k], a[j]] = [a[j], a[k]];
    }
    return a;
  };

  function fade(to, ms, done) {
    clearInterval(fadeTimer);
    const from = audio.volume, t0 = performance.now();
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms);
      audio.volume = from + (to - from) * k;
      if (k >= 1) { clearInterval(fadeTimer); fadeTimer = null; if (done) done(); }
    }, 30);
  }

  function playCurrent() {
    if (!list.length) return;
    audio.src = list[i % list.length];
    audio.play().catch(() => {});
  }

  audio.addEventListener('playing', () => { failures = 0; });
  audio.addEventListener('ended', () => { i++; playCurrent(); });
  audio.addEventListener('error', () => {
    // Archivo que no se puede leer: saltamos al siguiente, sin bucle infinito.
    if (++failures < list.length) { i++; playCurrent(); }
  });

  window.DraftMusic = {
    start(urls, volume) {
      list = shuffle((urls || []).slice());
      i = 0;
      failures = 0;
      vol = typeof volume === 'number' ? volume : vol;
      if (!list.length) return;
      audio.volume = 0;
      playCurrent();
      fade(vol, 1500);
    },
    stop() {
      if (audio.paused) return;
      fade(0, 1200, () => { audio.pause(); audio.removeAttribute('src'); audio.load(); });
    },
    next() {
      if (!list.length || audio.paused) return;
      i++;
      playCurrent();
    },
    setVolume(v) {
      vol = v;
      if (!audio.paused) fade(vol, 300);
    },
    // Para depurar: qué está sonando ahora mismo.
    state: () => ({ src: decodeURIComponent(audio.currentSrc), paused: audio.paused, volume: audio.volume, time: audio.currentTime, tracks: list.length }),
  };
})();
