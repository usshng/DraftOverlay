// Draft simulado para ver el overlay sin estar en una partida.
// En el navegador: index.html?demo=1   ·   En la app: menú > Ver demo.
(() => {
  // Skins: solo en el equipo azul, que hace de "tu equipo" (las del rival el cliente no las da).
  // 222050 es un croma de Jinx Guardiana Estelar: debe verse con el arte de esa skin.
  const BLUE = {
    names: ['Kairo', 'Lumen', 'Vex', 'Orbit', 'Sable'], picks: [266, 64, 103, 222, 412], bans: [268, 113, 58, 81, 497],
    skins: [266001, 64003, 103007, 222050, 412003],
  };
  const RED = {
    names: ['Nyx', 'Tundra', 'Halo', 'Ember', 'Quill'], picks: [897, 254, 61, 145, 111], bans: [498, 234, 134, 150, 89],
    skins: [0, 0, 0, 0, 0],
  };
  const ROLES = ['top', 'jungle', 'middle', 'bottom', 'utility'];
  const STEP_MS = 27000;

  // Orden de torneo: 6 baneos, 6 picks, 4 baneos, 4 picks.
  const order = [
    ['ban', 0], ['ban', 5], ['ban', 1], ['ban', 6], ['ban', 2], ['ban', 7],
    ['pick', 0], ['pick', 5], ['pick', 6], ['pick', 1], ['pick', 2], ['pick', 7],
    ['ban', 8], ['ban', 3], ['ban', 9], ['ban', 4],
    ['pick', 8], ['pick', 3], ['pick', 4], ['pick', 9],
  ];
  const steps = order.map(([type, cell]) => {
    const team = cell < 5 ? BLUE : RED;
    return { type, cell, champ: (type === 'ban' ? team.bans : team.picks)[cell % 5] };
  });

  function build(i, hovering, left, phase) {
    const champOf = cell => {
      const k = steps.findIndex(s => s.type === 'pick' && s.cell === cell);
      return k < i || (k === i && hovering) ? steps[k].champ : 0;
    };
    // La skin se elige después de confirmar el campeón, como en el cliente.
    const locked = cell => steps.findIndex(s => s.type === 'pick' && s.cell === cell) < i;
    const team = (t, offset, id) => t.names.map((gameName, n) => ({
      cellId: offset + n, team: id, gameName, assignedPosition: ROLES[n],
      championId: champOf(offset + n), championPickIntent: 0,
      selectedSkinId: locked(offset + n) ? t.skins[n] : 0, summonerId: 0,
    }));
    return {
      localPlayerCellId: 2,
      myTeam: team(BLUE, 0, 1),
      theirTeam: team(RED, 5, 2),
      actions: steps.map((s, k) => [{
        id: k, actorCellId: s.cell, type: s.type,
        championId: k < i || (k === i && hovering) ? s.champ : 0,
        completed: k < i, isInProgress: k === i,
      }]),
      timer: { phase, adjustedTimeLeftInPhase: left, totalTimeInPhase: phase === 'BAN_PICK' ? STEP_MS : 8000, internalNowInEpochMs: Date.now() },
    };
  }

  let run = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function start(loop) {
    const me = ++run;
    do {
      window.DraftOverlay.reset();
      for (let i = 0; i < steps.length; i++) {
        window.DraftOverlay.update(build(i, false, STEP_MS, 'BAN_PICK'));
        await wait(700); if (me !== run) return;
        window.DraftOverlay.update(build(i, true, STEP_MS - 700, 'BAN_PICK'));
        await wait(1100); if (me !== run) return;
      }
      window.DraftOverlay.update(build(steps.length, false, 8000, 'FINALIZATION'));
      await wait(8000); if (me !== run) return;
    } while (loop);
    window.DraftOverlay.reset();
    // Mac: puente de WKWebView · Windows: puente del preload de Electron.
    const h = (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.overlay) || window.overlayHost;
    if (h) h.postMessage('demoEnded');
  }

  window.DraftDemo = { start, stop() { run++; }, build, steps };
  if (new URLSearchParams(location.search).has('demo')) start(true);
})();
