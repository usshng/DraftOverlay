// Overlay de selección de campeones.
// La app nativa llama a window.DraftOverlay.update(session, names) con el JSON
// de /lol-champ-select/v1/session cada vez que cambia algo.
(() => {
  const W = 1400;
  const DD = 'https://ddragon.leagueoflegends.com';
  const ROLE_ICON = r =>
    'https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-clash/global/default/assets/images/position-selector/positions/icon-position-' + r + '.png';
  // Datos por campeón de CommunityDragon: dicen a qué skin pertenece cada croma.
  const CD_CHAMP = id =>
    'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/champions/' + id + '.json';
  const ROLES = ['top', 'jungle', 'middle', 'bottom', 'utility']; // mismo orden que roles en i18n.js
  const THEMES = ['worlds26', 'lck', 'lpl', 'lec', 'lcp', 'lcs', 'cblol', 'clasico'];

  const cfg = { theme: 'worlds26', lang: 'es_ES', blueName: '', redName: '', blueCoach: '', redCoach: '', logo: '', blueLogo: '', redLogo: '', patch: '' };
  const T = () => window.DraftI18n.get(cfg.lang);  // textos del idioma elegido
  const roleName = r => T().roles[ROLES.indexOf(r)];
  const stage = document.getElementById('stage');
  let version = null;
  const champs = {};            // key numérico -> { id, name }
  let last = null;              // último session + names recibidos
  let deadline = 0, total = 0, lastAdjusted = null;

  // ---------- DOM ----------
  const el = (tag, cls, parent) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  };
  const ui = { blue: {}, red: {} };
  const top = el('div', 'top', stage);
  const main = el('div', 'main', stage);
  for (const side of ['blue', 'red']) {
    const head = el('div', 'head ' + side, top);
    ui[side].head = head;
    ui[side].coach = el('div', 'coach', head);
    ui[side].bans = el('div', 'bans', head);
  }
  const makeTeam = side => {
    const team = el('div', 'team ' + side, main);
    ui[side].slots = [];
    for (let i = 0; i < 5; i++) {
      const slot = el('div', 'slot ' + side, team);
      el('img', '', el('div', 'art', slot));
      el('div', 'shade', slot);
      el('div', 'cname', slot);
      el('div', 'player', slot);
      el('img', 'role', slot);
      ui[side].slots.push(slot);
    }
  };
  makeTeam('blue');
  const center = el('div', 'center', main);
  const bar = el('i', '', el('div', 'bar', center));
  const phaseEl = el('div', 'phase', center);
  const clock = el('div', 'clock', center);
  const teams = el('div', 'teams', center);
  // Cada equipo: su logo (solo si se ha elegido uno) encima de las siglas.
  const teamSide = side => {
    const box = el('div', 'tside ' + side, teams);
    const i = el('img', 'tlogo', box); i.onerror = () => i.removeAttribute('src');
    ui[side].logo = i;
    ui[side].name = el('div', 'tname ' + side, box);
  };
  teamSide('blue');
  el('div', 'arrow to-blue', teams);        // señala al equipo al que le toca
  const logo = el('img', 'logo', teams);   // logo.png del paquete del tema
  logo.onerror = () => logo.removeAttribute('src');
  el('div', 'arrow to-red', teams);
  teamSide('red');
  const patchEl = el('div', 'patch', center);
  makeTeam('red');

  const fit = () => document.documentElement.style.setProperty('--s', innerWidth / W);
  addEventListener('resize', fit);
  fit();

  // ---------- Datos estáticos ----------
  // Nombres de campeones en el idioma elegido (Data Dragon los tiene en todos).
  let champLang = null, loadingLang = null;
  async function loadStatic() {
    const lang = T().code;
    if (champLang === lang || loadingLang === lang) return;
    loadingLang = lang;
    try {
      if (!version) version = (await (await fetch(DD + '/api/versions.json')).json())[0];
      const data = await (await fetch(`${DD}/cdn/${version}/data/${lang}/champion.json`)).json();
      if (T().code !== lang) return; // cambiaron de idioma mientras cargaba
      for (const c of Object.values(data.data)) champs[c.key] = { id: c.id, name: c.name };
      champLang = lang;
      showPatch();
      if (last) render(last.session, last.names, true);
    } catch (e) {
      setTimeout(loadStatic, 5000);
    } finally {
      if (loadingLang === lang) loadingLang = null;
    }
  }

  // ---------- Skins y cromas ----------
  // Los cromas no tienen arte propio de pantalla de carga: usamos el de su skin.
  // En cuanto un aliado elige o mira un campeón, pedimos su lista de skins y
  // precargamos todo su arte, para que cambiar de skin sea instantáneo.
  const chromaParent = {};      // id de croma -> id de su skin
  const skinData = {};          // key de campeón -> 'loading' | 'ok'
  const preloaded = new Map();  // url -> Image (se guardan para que no se descarten)
  const loadingUrl = (champ, skin) => {
    const c = champs[champ];
    if (!c) return '';
    const num = skin ? skin % 1000 : 0;
    return `${DD}/cdn/img/champion/loading/${c.id}_${num}.jpg`;
  };
  function preload(url) {
    if (!url || preloaded.has(url)) return preloaded.get(url);
    const im = new Image();
    im.decoding = 'async';
    im.src = url;
    preloaded.set(url, im);
    return im;
  }
  function loadChampSkins(champ, preloadArt) {
    if (!champ || skinData[champ]) return;
    skinData[champ] = 'loading';
    fetch(CD_CHAMP(champ))
      .then(r => r.json())
      .then(d => {
        for (const s of d.skins || []) {
          for (const c of s.chromas || []) chromaParent[c.id] = s.id;
          if (preloadArt && champs[champ]) preload(loadingUrl(champ, s.id));
        }
        skinData[champ] = 'ok';
        if (last) render(last.session, last.names, false); // repinta solo lo que cambie
      })
      .catch(() => setTimeout(() => { delete skinData[champ]; }, 10000));
  }
  function resolveSkin(champ, skin) {
    if (!champ || !skin || skin % 1000 === 0) return skin;
    if (chromaParent[skin]) return chromaParent[skin];
    loadChampSkins(champ, false);
    return skin;
  }

  // Parche: el del cliente instalado si la app lo sabe (cfg.patch); si no, el de
  // Data Dragon, que el día del parche puede ir unas horas por detrás.
  // Desde 2025 Riot nombra los parches por el año: la versión interna 16.23 es el
  // parche "26.23" que se ve en el cliente y en las notas (15.x -> 25.x, 16.x -> 26.x).
  const publicPatch = v => {
    const m = /^(\d+)\.(\d+)/.exec(v || '');
    if (!m) return '';
    const major = Number(m[1]);
    return (major >= 15 ? major + 10 : major) + '.' + m[2];
  };
  function showPatch() {
    const p = publicPatch(cfg.patch || version);
    patchEl.textContent = p ? T().patch + ' ' + p : '';
  }

  // ---------- Config / tema / idioma ----------
  function applyConfig() {
    const t = T();
    // lang en <html>: mayúsculas correctas (turco, griego) y la fuente de cada escritura.
    document.documentElement.lang = t.code.replace('_', '-');
    showPatch();
    stage.dataset.theme = THEMES.includes(cfg.theme) ? cfg.theme : 'clasico';
    ui.blue.name.textContent = cfg.blueName || t.blue;
    ui.red.name.textContent = cfg.redName || t.red;
    ui.blue.coach.textContent = cfg.blueCoach ? t.coach + ': ' + cfg.blueCoach : '';
    ui.red.coach.textContent = cfg.redCoach ? t.coach + ': ' + cfg.redCoach : '';
    if (champLang !== t.code) loadStatic(); // nombres de campeones en el idioma nuevo
    if (last) render(last.session, last.names, false);   // fase y jugadores ocultos
    const setImg = (img, url) => {
      if (url) { if (img.getAttribute('src') !== url) img.src = url; }
      else img.removeAttribute('src');
    };
    setImg(logo, cfg.logo);
    setImg(ui.blue.logo, cfg.blueLogo);
    setImg(ui.red.logo, cfg.redLogo);
  }

  // ---------- Sesión -> modelo ----------
  function model(s, names) {
    const members = [...(s.myTeam || []), ...(s.theirTeam || [])];
    const actions = (s.actions || []).flat();
    const picks = actions.filter(a => a.type === 'pick');
    const sideOf = {};
    for (const m of members) sideOf[m.cellId] = (m.team ? m.team === 1 : m.cellId < 5) ? 'blue' : 'red';
    const cellSide = id => sideOf[id] || (id < 5 ? 'blue' : 'red');
    const open = actions.filter(a => a.isInProgress && !a.completed);

    const out = { blue: { slots: [], bans: [] }, red: { slots: [], bans: [] }, turn: null, banning: false };
    for (const m of members.sort((a, b) => a.cellId - b.cellId)) {
      const mine = picks.filter(a => a.actorCellId === m.cellId);
      const hover = mine.find(a => !a.completed && a.championId);
      const side = cellSide(m.cellId);
      const n = out[side].slots.length + 1;
      const role = (m.assignedPosition || '').toLowerCase();
      out[side].slots.push({
        champ: m.championId || (hover && hover.championId) || m.championPickIntent || 0,
        skin: m.selectedSkinId || 0,
        locked: picks.length ? mine.some(a => a.completed && a.championId) : !!m.championId,
        active: open.some(a => a.type === 'pick' && a.actorCellId === m.cellId),
        you: m.cellId === s.localPlayerCellId,
        ally: (s.myTeam || []).includes(m), // de los aliados el cliente sí da la skin
        role,
        name: m.gameName || (names && names[m.summonerId]) || roleName(role) || T().player + ' ' + n,
      });
    }
    for (const a of actions.filter(a => a.type === 'ban')) {
      out[cellSide(a.actorCellId)].bans.push({
        champ: a.championId || 0,
        done: !!a.completed,
        active: !!a.isInProgress && !a.completed,
      });
    }
    if (open.length) {
      const ss = new Set(open.map(a => cellSide(a.actorCellId)));
      if (ss.size === 1) out.turn = [...ss][0];
      out.banning = open.every(a => a.type === 'ban');
    }
    return out;
  }

  // ---------- Pintado ----------
  function paintSlot(slot, d, force) {
    if (d.ally && champs[d.champ]) loadChampSkins(d.champ, true);
    const skin = resolveSkin(d.champ, d.skin);
    const key = d.champ + '|' + skin;
    if (force || slot.dataset.key !== key) {
      slot.dataset.key = key;
      const img = slot.querySelector('.art img');
      const c = champs[d.champ];
      if (c) {
        // La imagen nueva se descarga y decodifica aparte; la anterior sigue
        // visible hasta que la nueva está lista (sin parpadeos ni huecos).
        const base = loadingUrl(d.champ, 0);
        const url = loadingUrl(d.champ, skin);
        const show = src => { if (slot.dataset.key === key && img.getAttribute('src') !== src) img.src = src; };
        const next = preload(url);
        next.decode().then(() => show(url), () => show(base));
        slot.querySelector('.cname').textContent = c.name;
      } else if (!d.champ) {
        img.removeAttribute('src');
        slot.querySelector('.cname').textContent = '';
      }
      slot.classList.toggle('has', !!c);
    }
    if (d.locked && !slot.classList.contains('locked') && slot.dataset.seen) {
      slot.classList.add('flash');
      setTimeout(() => slot.classList.remove('flash'), 750);
    }
    slot.dataset.seen = '1';
    slot.classList.toggle('locked', d.locked);
    slot.classList.toggle('active', d.active);
    slot.classList.toggle('you', d.you);
    slot.querySelector('.player').textContent = d.name;
    const role = slot.querySelector('.role');
    if (ROLES.includes(d.role)) {
      if (role.dataset.role !== d.role) { role.dataset.role = d.role; role.src = ROLE_ICON(d.role); }
    } else {
      role.removeAttribute('src');
      delete role.dataset.role;
    }
  }

  function paintBans(side, bans) {
    const box = ui[side].bans;
    while (box.children.length < bans.length) el('img', '', el('div', 'ban ' + side, box));
    while (box.children.length > bans.length) box.lastChild.remove();
    ui[side].head.classList.toggle('nobans', !bans.length);
    bans.forEach((b, i) => {
      const node = box.children[i];
      const c = champs[b.champ];
      const src = c && version ? `${DD}/cdn/${version}/img/champion/${c.id}.png` : '';
      const img = node.firstChild;
      if (src && img.getAttribute('src') !== src) img.src = src;
      // Golpe al confirmar el baneo (no al pintar baneos que ya estaban hechos).
      if (b.done && !node.classList.contains('done') && node.dataset.seen) {
        node.classList.remove('slam');
        void node.offsetWidth; // reinicia la animación
        node.classList.add('slam');
        setTimeout(() => node.classList.remove('slam'), 700);
      }
      node.dataset.seen = '1';
      node.classList.toggle('has', !!src);
      node.classList.toggle('done', b.done);
      node.classList.toggle('active', b.active);
    });
  }

  const EMPTY = { champ: 0, skin: 0, locked: false, active: false, you: false, role: '', name: '' };
  function render(s, names, force) {
    const m = model(s, names);
    for (const side of ['blue', 'red']) {
      ui[side].slots.forEach((slot, i) => paintSlot(slot, m[side].slots[i] || EMPTY, force));
      paintBans(side, m[side].bans);
    }
    center.classList.toggle('turn-blue', m.turn === 'blue');
    center.classList.toggle('turn-red', m.turn === 'red');

    const t = s.timer || {};
    const ph = t.phase || '';
    phaseEl.textContent =
      ph === 'PLANNING' ? T().planning :
      ph === 'FINALIZATION' ? T().finalization :
      ph === 'GAME_STARTING' ? T().starting :
      m.banning ? T().bans : T().picks;
    if (typeof t.adjustedTimeLeftInPhase === 'number') {
      if (t.internalNowInEpochMs) deadline = t.internalNowInEpochMs + t.adjustedTimeLeftInPhase;
      else if (t.adjustedTimeLeftInPhase !== lastAdjusted) deadline = Date.now() + t.adjustedTimeLeftInPhase;
      lastAdjusted = t.adjustedTimeLeftInPhase;
      total = t.totalTimeInPhase || t.adjustedTimeLeftInPhase;
    }
  }

  function tick() {
    if (deadline) {
      const left = Math.max(0, deadline - Date.now());
      // Hacia abajo, como el cliente: con 25,7 s restantes el cliente muestra 25.
      const secs = Math.floor(left / 1000);
      if (clock.textContent !== String(secs)) clock.textContent = secs;
      clock.classList.toggle('low', secs <= 5 && secs > 0);
      bar.style.width = (total ? Math.min(100, (left / total) * 100) : 0) + '%';
    }
    requestAnimationFrame(tick);
  }

  // ---------- API pública ----------
  window.DraftOverlay = {
    themes: THEMES,
    update(session, names) {
      if (!session || !session.timer) return;
      last = { session, names: names || {} };
      render(session, last.names, false);
      stage.classList.add('on');
    },
    reset() {
      last = null;
      // Liberamos memoria; la caché del navegador conserva las imágenes y en la
      // próxima selección se vuelven a precargar al instante.
      preloaded.clear();
      for (const k of Object.keys(skinData)) if (skinData[k] === 'ok') delete skinData[k];
      deadline = 0;
      lastAdjusted = null;
      clock.textContent = '';
      stage.classList.remove('on');
      for (const side of ['blue', 'red'])
        for (const node of [...ui[side].slots, ...ui[side].bans.children]) { delete node.dataset.seen; delete node.dataset.key; }
    },
    setConfig(c) {
      Object.assign(cfg, c || {});
      applyConfig();
    },
  };

  const q = new URLSearchParams(location.search);
  const fromUrl = {};
  for (const k of Object.keys(cfg)) if (q.has(k)) fromUrl[k] = q.get(k);
  Object.assign(cfg, fromUrl);
  applyConfig();
  loadStatic();
  tick();
})();
