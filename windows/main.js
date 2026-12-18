// DraftOverlay para Windows (Electron).
//
// App de bandeja del sistema: espera al cliente de LoL y, al entrar en
// selección de campeones, muestra una ventana transparente, siempre encima y
// que no intercepta clics, con el draft en directo. Solo lee la API local del
// cliente (LCU); no modifica nada. Usa la misma interfaz (ui/) que la app de Mac.

const { app, BrowserWindow, Tray, Menu, nativeImage, screen, ipcMain, dialog, shell } = require('electron');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const lcuSocket = require('./lcu-socket');
const i18n = require('./ui/i18n.js'); // idiomas del overlay (el mismo archivo que usa la página)
const uiStrings = require('./ui-strings'); // textos del menú y de las opciones
// Menú y ventana de opciones en el idioma de Windows (se fija al arrancar).
let T = uiStrings.make('es');
const { execFile } = require('child_process');

const DESIGN = { w: 1400, h: 320 };
const THEMES = [
  ['worlds26', 'Worlds'], ['lck', 'LCK'],
  ['lpl', 'LPL'], ['lec', 'LEC'], ['lcp', 'LCP'], ['lcs', 'LCS'], ['cblol', 'CBLOL'], ['clasico', 'Clásico'],
];
// Las etiquetas de THEMES son también los nombres de las carpetas de paquetes:
// no se traducen (salvo "Clásico" en el menú), para no perder las carpetas.
const themeTitle = (id, label) => (id === 'clasico' ? T('classic') : label);
const SIZES = [[0.55, 'small'], [0.75, 'medium'], [1, 'full']];
const NAME_KEYS = ['blueName', 'blueCoach', 'redName', 'redCoach'];
const WIN = process.platform === 'win32';

if (!app.requestSingleInstanceLock()) app.quit();
// Si se vuelve a abrir con --demo estando ya en marcha, lanzamos la demo en esta instancia.
app.on('second-instance', (_e, argv) => {
  if (argv.includes('--demo') && !demo && pageReady) toggleDemo();
});

// ---------- Preferencias ----------
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const settings = {
  theme: 'worlds26', atTop: false, scale: 0.75, blueName: '', redName: '', blueCoach: '', redCoach: '',
  blueLogo: '', redLogo: '', // logos de equipo: ninguno por defecto
  music: true, musicVolume: 0.5, musicDir: '', lang: 'es_ES',
  musicMode: 'pack', musicList: '', musicSong: '',
};
function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(settingsFile(), 'utf8')) || {}; } catch {}
  Object.assign(settings, saved);
  // Primera vez: el overlay sale en el idioma de Windows (luego se cambia en el menú).
  if (!saved.lang) settings.lang = uiStrings.overlayLangFor(app.getLocale());
  // Temas que ya no existen (p. ej. el antiguo Worlds 2025) pasan a Worlds.
  if (!THEMES.some(([id]) => id === settings.theme)) settings.theme = 'worlds26';
  clampTeamTags(); // nombres guardados antes del límite
}
// Las siglas de equipo van como en las retransmisiones: máximo 3 letras, en mayúsculas.
function clampTeamTags() {
  for (const k of ['blueName', 'redName']) settings[k] = String(settings[k] || '').trim().slice(0, 3).toUpperCase();
}
function saveSettings() {
  try { fs.writeFileSync(settingsFile(), JSON.stringify(settings, null, 2)); } catch {}
}

// ---------- API local del cliente de LoL ----------
let creds = null;
// Lockfiles que resultaron obsoletos (el cliente no respondía con sus datos).
const badLockfiles = new Set();

// Devuelve la salida aunque el comando falle o se corte por tiempo: lo que haya
// llegado a escribir puede servirnos igual.
const run = (cmd, args, timeout = 6000) => new Promise(resolve =>
  execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 16 << 20 },
    (_err, out) => resolve(String(out || ''))));

function parseArgs(text) {
  const token = /--remoting-auth-token=([^\s"]+)/.exec(text);
  const port = /--app-port=(\d+)/.exec(text);
  return token && port ? { port: Number(port[1]), token: token[1] } : null;
}
function parseLockfile(file) {
  if (badLockfiles.has(file.toLowerCase())) return null;
  try {
    const p = fs.readFileSync(file, 'utf8').trim().split(':');
    if (p.length >= 4 && Number(p[2])) return { port: Number(p[2]), token: p[3], lockfile: file };
  } catch {}
  return null;
}

// Carpetas de instalación habituales: la de Riot y las del cliente de Tencent (China),
// que guarda el lockfile en ...\英雄联盟\LeagueClient.
const INSTALL_DIRS = [
  'Riot Games\\League of Legends',
  'WeGameApps\\英雄联盟\\LeagueClient',
  '腾讯游戏\\英雄联盟\\LeagueClient',
  '英雄联盟\\LeagueClient',
  'Program Files\\腾讯游戏\\英雄联盟\\LeagueClient',
  'Program Files (x86)\\腾讯游戏\\英雄联盟\\LeagueClient',
];

async function findCredentials() {
  if (!WIN) { // macOS/Linux: solo para desarrollo
    const out = await run('/bin/ps', ['-axww', '-o', 'args=']);
    for (const line of out.split('\n')) if (line.includes('LeagueClientUx')) { const c = parseArgs(line); if (c) return c; }
    return null;
  }
  const tasks = await run('tasklist.exe', ['/FI', 'IMAGENAME eq LeagueClientUx.exe', '/NH']);
  if (!/LeagueClientUx/i.test(tasks)) { badLockfiles.clear(); clientNoAccess = false; return null; }
  for (const drive of 'CDEFGH') {
    for (const dir of INSTALL_DIRS) {
      const c = parseLockfile(`${drive}:\\${dir}\\lockfile`);
      if (c) { clientNoAccess = false; return c; }
    }
  }
  // Instalación en otra ruta: leemos puerto y token de los argumentos del proceso. Si el
  // cliente corre como administrador (el de Tencent lo hace) Windows no nos deja leerlos;
  // pero la ruta del ejecutable sí se puede consultar, y el lockfile está en esa carpeta.
  const out = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', FIND_CLIENT_PS], 20000);
  const c = parseArgs(out);
  if (c) { clientNoAccess = false; return c; }
  const tried = [];
  for (const line of out.split(/\r?\n/)) {
    if (!line.startsWith('PATH64:')) continue;
    // La ruta viene en base64 (UTF-16) para que los caracteres chinos lleguen intactos.
    const exe = Buffer.from(line.slice(7).trim(), 'base64').toString('utf16le');
    const file = path.join(path.dirname(exe), 'lockfile');
    tried.push(file);
    const lf = parseLockfile(file);
    if (lf) { clientNoAccess = false; return lf; }
  }
  clientNoAccess = !isAdmin; // el cliente está abierto pero no podemos leer sus datos
  logSearchFailure(out, tried);
  badLockfiles.clear(); // a la próxima vuelta se reintenta todo
  return null;
}

// Deja en la carpeta de datos de la app un pequeño informe de por qué no se pudo conectar
// (sin el token), para poder diagnosticar instalaciones que no tenemos a mano.
let lastSearchLog = '';
function logSearchFailure(psOut, tried) {
  const text = [
    `admin: ${isAdmin}`,
    `powershell: ${psOut.replace(/(auth-token=)[^\s"]+/g, '$1***').trim().slice(0, 4000) || '(sin salida)'}`,
    ...tried.map(f => `lockfile: ${f} -> ${fs.existsSync(f) ? (badLockfiles.has(f.toLowerCase()) ? 'no responde' : 'ilegible') : 'no existe'}`),
  ].join('\r\n');
  if (text === lastSearchLog) return;
  lastSearchLog = text;
  try { fs.writeFileSync(path.join(app.getPath('userData'), 'client-search.log'), `${new Date().toISOString()}\r\n${text}\r\n`); } catch {}
}
const FIND_CLIENT_PS = [
  "Get-CimInstance Win32_Process -Filter \"Name='LeagueClientUx.exe'\" -ErrorAction SilentlyContinue | ForEach-Object { $_.CommandLine }",
  "Add-Type -Namespace DO -Name K -MemberDefinition '[DllImport(\"kernel32.dll\")] public static extern IntPtr OpenProcess(int a, bool b, int p); [DllImport(\"kernel32.dll\", CharSet = CharSet.Unicode)] public static extern bool QueryFullProcessImageName(IntPtr h, int f, System.Text.StringBuilder s, ref int n); [DllImport(\"kernel32.dll\")] public static extern bool CloseHandle(IntPtr h);'",
  'Get-Process LeagueClientUx, LeagueClient -ErrorAction SilentlyContinue | ForEach-Object {',
  '  $h = [DO.K]::OpenProcess(0x1000, $false, $_.Id)', // PROCESS_QUERY_LIMITED_INFORMATION
  '  if ($h -ne [IntPtr]::Zero) { $sb = New-Object Text.StringBuilder 1024; $n = 1024',
  '    if ([DO.K]::QueryFullProcessImageName($h, 0, $sb, [ref]$n)) { "PATH64:" + [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($sb.ToString())) }',
  '    [void][DO.K]::CloseHandle($h) } }',
].join('\n');

// ¿Corremos como administrador? (`net session` solo funciona elevado)
let isAdmin = false;
let clientNoAccess = false;
if (WIN) execFile('net.exe', ['session'], { windowsHide: true }, err => { isAdmin = !err; });

// Reabre la app como administrador (UAC). Soltamos el bloqueo de instancia única para que
// la nueva pueda arrancar; si el usuario cancela, lo recuperamos y seguimos como antes.
function relaunchAsAdmin() {
  app.releaseSingleInstanceLock();
  const args = process.argv.slice(1).filter(a => a !== '--demo');
  const argList = args.length ? ` -ArgumentList '${args.map(a => a.replace(/'/g, "''")).join("','")}'` : '';
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command',
    `Start-Process -FilePath '${process.execPath.replace(/'/g, "''")}'${argList} -Verb RunAs`],
    { windowsHide: true }, err => { if (err) app.requestSingleInstanceLock(); else app.quit(); });
}

function lcuGet(urlPath) {
  return new Promise(resolve => {
    if (!creds) return resolve(null);
    const req = https.request({
      host: '127.0.0.1', port: creds.port, path: urlPath, method: 'GET',
      rejectUnauthorized: false, // certificado autofirmado del cliente; solo localhost
      timeout: 2000,
      headers: { Authorization: 'Basic ' + Buffer.from('riot:' + creds.token).toString('base64'), Accept: 'application/json' },
    }, res => {
      const chunks = [];
      res.on('data', d => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(null));
    req.end();
  });
}

// ---------- Estado ----------
let overlay = null, tray = null, namesWin = null;
let pageReady = false, visible = false, demo = false;
let status = { key: 'searching', polling: false }; // se traduce al pintar el menú
const statusLabel = () => T(status.key) + (status.polling ? T('polling') : '');
let names = {};
let lastSession = null;
const pause = ms => new Promise(r => setTimeout(r, ms));

// ---------- Eventos en directo ----------
// Con el WebSocket del cliente cada cambio llega al instante. El sondeo sigue
// como respaldo (cada 1 s en vez de 250 ms) por si el socket se cae.
const SESSION_EVENT = 'OnJsonApiEvent_lol-champ-select_v1_session';
const PHASE_EVENT = 'OnJsonApiEvent_lol-gameflow_v1_gameflow-phase';
let socket = null;
let inChampSelect = false;
let eventSeq = 0; // sube con cada evento de sesión: descarta respuestas de sondeo más viejas

// Parche de la versión instalada del cliente (p. ej. "16.23"). Vacío si no se sabe:
// entonces el overlay usa el de Data Dragon.
let gamePatch = '';
async function readGamePatch() {
  const r = await lcuGet('/lol-patch/v1/game-version');
  if (!r || r.status !== 200) return;
  let v = '';
  try { v = JSON.parse(r.body); } catch { return; }
  const m = /^(\d+)\.(\d+)/.exec(String(v)); // "16.23.8418428+branch..." -> "16.23"
  if (m && m[0] !== gamePatch) { gamePatch = m[0]; pushConfig(); }
}

const normalize = body => { try { return JSON.stringify(JSON.parse(body)); } catch { return body; } };

function openSocket() {
  if (socket || !creds) return;
  socket = lcuSocket.connect(creds, [SESSION_EVENT, PHASE_EVENT], (name, ev) => {
    if (demo) return;
    if (name === PHASE_EVENT) {
      inChampSelect = ev.data === 'ChampSelect';
      if (!inChampSelect) hideOverlay();
    } else if (name === SESSION_EVENT && inChampSelect && ev.eventType !== 'Delete' && ev.data) {
      eventSeq++;
      handleSession(JSON.stringify(ev.data));
    }
  }, () => { socket = null; });
}
function closeSocket() {
  if (socket) { socket.close(); socket = null; }
}
const socketLive = () => !!(socket && socket.open);

async function handleSession(body) {
  if (demo) return;
  if (body !== lastSession) { lastSession = body; pushSession(body); }
  showOverlay();
  // Los nombres llegan después: el draft no espera por ellos.
  if (await resolveNames(body) && lastSession) pushSession(lastSession);
}

async function pollLoop() {
  for (;;) {
    if (demo) { await pause(500); continue; }
    // Tras cada espera la demo puede haberse activado (menú o --demo al arrancar):
    // en ese caso no tocamos la ventana, o la ocultaríamos en plena demo.
    if (!creds) {
      creds = await findCredentials();
      if (demo) continue;
      if (!creds) { setStatus(clientNoAccess ? 'noAccess' : 'searching'); hideOverlay(); await pause(3000); continue; }
    }
    const phase = await lcuGet('/lol-gameflow/v1/gameflow-phase');
    if (demo) continue;
    if (!phase) {
      if (creds.lockfile) badLockfiles.add(creds.lockfile.toLowerCase()); // lockfile obsoleto: probar otra vía
      creds = null;
      closeSocket();
      gamePatch = ''; // el cliente se cerró: puede volver actualizado
      await pause(2000);
      continue;
    }
    if (phase.status === 200) {
      openSocket();
      if (!gamePatch) await readGamePatch();
    }
    if (phase.status === 200 && phase.body.replace(/["\s]/g, '') === 'ChampSelect') {
      inChampSelect = true;
      setStatus('champSelect', !socketLive());
      const seq = eventSeq;
      const s = await lcuGet('/lol-champ-select/v1/session');
      // Si mientras tanto llegó un evento, esta respuesta ya es vieja.
      if (s && s.status === 200 && !demo && seq === eventSeq) await handleSession(normalize(s.body));
      await pause(socketLive() ? 1000 : 250);
    } else {
      inChampSelect = false;
      setStatus(phase.status === 200 ? 'waiting' : 'booting');
      hideOverlay();
      await pause(1000);
    }
  }
}

// Nombres de invocador que el cliente permita ver (en soloQ van ocultos).
// Devuelve true si ha encontrado alguno nuevo.
async function resolveNames(body) {
  let obj, found = false;
  try { obj = JSON.parse(body); } catch { return false; }
  for (const m of [...(obj.myTeam || []), ...(obj.theirTeam || [])]) {
    const id = m.summonerId;
    if (!id || names[id] !== undefined) continue;
    names[id] = '';
    const r = await lcuGet('/lol-summoner/v1/summoners/' + id);
    if (r && r.status === 200) {
      try {
        const s = JSON.parse(r.body);
        names[id] = s.gameName || s.displayName || '';
        if (names[id]) found = true;
      } catch {}
    }
  }
  return found;
}

// ---------- Puente con la página ----------
function js(code) {
  if (pageReady && overlay && !overlay.isDestroyed()) overlay.webContents.executeJavaScript(code).catch(() => {});
}
function pushSession(body) {
  const known = {};
  for (const [k, v] of Object.entries(names)) if (v) known[k] = v;
  js(`window.DraftOverlay.update(${body}, ${JSON.stringify(known)})`);
}
function pushConfig() {
  const c = { theme: settings.theme, lang: settings.lang, logo: packLogo(), patch: gamePatch };
  for (const k of NAME_KEYS) c[k] = settings[k];
  c.blueLogo = fileUrl(settings.blueLogo);
  c.redLogo = fileUrl(settings.redLogo);
  js(`window.DraftOverlay.setConfig(${JSON.stringify(c)})`);
}
// URL de una imagen local, con ?v= para que se recargue si cambia. Vacía si no existe.
function fileUrl(p) {
  try { if (p && fs.existsSync(p)) return pathToFileURL(p).href + '?v=' + Math.round(fs.statSync(p).mtimeMs); } catch {}
  return '';
}

// ---------- Logos de equipo ----------
// Se copian a la carpeta de datos de la app: siguen funcionando aunque el original
// se mueva o se borre.
const LOGO_EXT = ['png', 'webp', 'svg', 'jpg', 'jpeg', 'gif'];
const teamLogoDir = () => mkdir(path.join(app.getPath('userData'), 'team-logos'));
function setTeamLogo(side, src) {
  const key = side + 'Logo';
  const cur = settings[key];
  if (src === cur) return;               // sin cambios
  if (cur && path.dirname(cur) === teamLogoDir()) { try { fs.unlinkSync(cur); } catch {} }
  settings[key] = '';
  if (!src) return;                      // quitado
  const ext = path.extname(src).toLowerCase();
  if (!LOGO_EXT.includes(ext.slice(1))) return;
  const dest = path.join(teamLogoDir(), `${side}-${Date.now()}${ext}`);
  try { fs.copyFileSync(src, dest); settings[key] = dest; } catch {}
}

// ---------- Paquetes por tema ----------
// Carpeta base (Música\DraftOverlay) con una subcarpeta por tema, p. ej.
// "Worlds\": sus canciones y un logo.png para el centro del overlay.
// Las canciones sueltas en la carpeta base suenan en los temas sin música propia.
const AUDIO_EXT = new Set(['.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.opus', '.webm']);
const LOGO_FILES = ['logo.png', 'logo.webp', 'logo.svg', 'logo.jpg', 'logo.jpeg'];
const VOLUMES = [[0.25, '25 %'], [0.5, '50 %'], [0.75, '75 %'], [1, '100 %']];

const mkdir = dir => { try { fs.mkdirSync(dir, { recursive: true }); } catch {} return dir; };
const themeLabel = id => (THEMES.find(([t]) => t === id) || [id, id])[1];

function musicDir() {
  return mkdir(settings.musicDir || path.join(app.getPath('music'), 'DraftOverlay'));
}
function packDir(theme = settings.theme) {
  return mkdir(path.join(musicDir(), themeLabel(theme)));
}
function ensurePacks() {
  // El paquete "Worlds 2026" de versiones anteriores pasa a llamarse "Worlds".
  const old = path.join(musicDir(), 'Worlds 2026'), now = path.join(musicDir(), 'Worlds');
  if (fs.existsSync(old) && !fs.existsSync(now)) { try { fs.renameSync(old, now); } catch {} }
  for (const [id] of THEMES) packDir(id);
  // Instrucciones en el idioma de Windows (LEEME.txt en español, README.txt en el resto).
  const hasReadme = ['LEEME.txt', 'README.txt'].some(f => fs.existsSync(path.join(musicDir(), f)));
  if (!hasReadme) {
    try { fs.writeFileSync(path.join(musicDir(), T('readmeName')), T('readme')); } catch {}
  }
}
// Las canciones pueden ir en subcarpetas (listas), p. ej. Worlds\Orquesta\.
// Orden: lo que lleva año, del más nuevo al más viejo; luego el resto por nombre.
const yearOf = s => { const m = String(s).match(/20\d\d/); return m ? +m[0] : 0; };
const byYear = (a, b) => (yearOf(b) - yearOf(a)) || a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
function readDir(dir) {
  try { return fs.readdirSync(dir, { withFileTypes: true }).filter(d => !d.name.startsWith('.')); } catch { return []; }
}
function audioFiles(dir) {
  return readDir(dir).filter(d => d.isFile() && AUDIO_EXT.has(path.extname(d.name).toLowerCase()))
    .map(d => d.name).sort(byYear).map(n => path.join(dir, n));
}
function subDirs(dir) {
  return readDir(dir).filter(d => d.isDirectory()).map(d => d.name).sort(byYear).map(n => path.join(dir, n));
}
function audioDeep(dir, depth = 2) {
  return [...audioFiles(dir), ...(depth > 0 ? subDirs(dir).flatMap(d => audioDeep(d, depth - 1)) : [])];
}
// Carpetas con canciones propias (los paquetes y sus listas), en orden de menú.
function musicLists() {
  const out = [];
  const walk = (dir, depth) => {
    for (const d of subDirs(dir)) {
      if (audioFiles(d).length) out.push(d);
      if (depth > 0) walk(d, depth - 1);
    }
  };
  walk(musicDir(), 1);
  return out;
}
const listLabel = dir => path.relative(musicDir(), dir).split(path.sep).join(' › ');
// Nombre de canción sin el relleno típico de los títulos de YouTube.
const songLabel = f => path.basename(f, path.extname(f))
  .replace(/\s*\((Official Music Video|Official Audio)\)|\s*\[Official Audio\]/gi, '')
  .replace(/\s*[-–|｜]\s*League of Legends( Music)?\s*$/i, '')
  .replace(/\s+/g, ' ').trim();
const menuText = s => s.replace(/&/g, '&&'); // & es atajo de teclado en los menús de Windows

// Qué suena, según settings.musicMode:
//   pack (por defecto): el paquete del tema con sus listas; si está vacío, las sueltas
//   all: toda la música, aleatoria · list: una carpeta · song: una canción en bucle
function musicSources() {
  const { musicMode: mode, musicList, musicSong } = settings;
  if (mode === 'song' && musicSong && fs.existsSync(musicSong)) return [musicSong];
  if (mode === 'list' && musicList && fs.existsSync(musicList)) return audioDeep(musicList, 1);
  if (mode === 'all') return audioDeep(musicDir(), 3);
  const own = audioDeep(packDir(), 1);
  return own.length ? own : audioFiles(musicDir());
}
const musicFiles = () => musicSources().map(f => pathToFileURL(f).href);
function setMusicMode(mode, value) {
  settings.musicMode = mode;
  if (mode === 'list') settings.musicList = value;
  if (mode === 'song') settings.musicSong = value;
  saveSettings();
  if (visible) settings.music ? startMusic() : stopMusic();
  rebuildMenu();
}
function packLogo() {
  const dir = packDir();
  for (const f of LOGO_FILES) {
    const p = path.join(dir, f);
    try {
      // ?v= para que se recargue si cambias la imagen por otra con el mismo nombre
      if (fs.existsSync(p)) return pathToFileURL(p).href + '?v=' + Math.round(fs.statSync(p).mtimeMs);
    } catch {}
  }
  return '';
}
function setTheme(id) {
  settings.theme = id;
  saveSettings();
  pushConfig();
  if (visible) startMusic(); // la música del paquete nuevo
  rebuildMenu();
}
function startMusic() {
  if (settings.music) js(`window.DraftMusic.start(${JSON.stringify(musicFiles())}, ${settings.musicVolume})`);
}
function stopMusic() { js('window.DraftMusic.stop()'); }

async function chooseMusicDir() {
  const r = await dialog.showOpenDialog({ title: T('packsDialog'), defaultPath: musicDir(), properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return;
  settings.musicDir = r.filePaths[0];
  saveSettings();
  ensurePacks();
  pushConfig();
  if (visible) startMusic();
  rebuildMenu();
}

// ---------- Ventana ----------
function layout() {
  const area = screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea;
  const width = Math.round(area.width * settings.scale);
  const height = Math.round(width * DESIGN.h / DESIGN.w);
  const x = area.x + Math.round((area.width - width) / 2);
  const y = settings.atTop ? area.y : area.y + area.height - height;
  overlay.setBounds({ x, y, width, height });
}
function showOverlay() {
  if (visible) return;
  visible = true;
  layout();
  overlay.showInactive();
  overlay.setAlwaysOnTop(true, 'screen-saver');
  pushConfig(); // recoge un logo.png añadido mientras estaba oculto
  startMusic();
  rebuildMenu(); // habilita "Siguiente canción"
}
function hideOverlay() {
  if (!visible) return;
  visible = false;
  lastSession = null;
  names = {};
  stopMusic();
  rebuildMenu();
  js('window.DraftDemo.stop(); window.DraftOverlay.reset()');
  setTimeout(() => { if (!visible && !overlay.isDestroyed()) overlay.hide(); }, 450);
}

// ---------- Bandeja ----------
function trayIcon() {
  // Tres franjas (azul, blanca, roja) dibujadas a mano: no hace falta archivo de icono.
  const n = 32, buf = Buffer.alloc(n * n * 4);
  const bars = [[3, 10, [255, 140, 47]], [12, 19, [255, 255, 255]], [21, 28, [79, 64, 232]]]; // BGR
  for (let y = 5; y < 27; y++) for (const [x0, x1, [b, g, r]] of bars) for (let x = x0; x <= x1; x++) {
    const i = (y * n + x) * 4;
    buf[i] = b; buf[i + 1] = g; buf[i + 2] = r; buf[i + 3] = 255;
  }
  return nativeImage.createFromBitmap(buf, { width: n, height: n, scaleFactor: WIN ? 1 : 2 });
}
function setStatus(key, polling = false) {
  if (key === status.key && polling === status.polling) return;
  status = { key, polling };
  rebuildMenu();
}
function rebuildMenu() {
  if (!tray) return;
  const set = (key, value, relayout) => () => {
    settings[key] = value;
    saveSettings();
    if (relayout) { if (visible) layout(); } else pushConfig();
    rebuildMenu();
  };
  const template = [
    { label: demo ? T('demoRunning') : statusLabel(), enabled: false },
    ...(!demo && status.key === 'noAccess' ? [{ label: T('runAsAdmin'), click: relaunchAsAdmin }] : []),
    { type: 'separator' },
    { label: demo ? T('stopDemo') : T('viewDemo'), click: toggleDemo },
    { type: 'separator' },
    { label: T('theme'), submenu: [
      ...THEMES.map(([id, label]) => ({ label: themeTitle(id, label), type: 'radio', checked: settings.theme === id, click: () => setTheme(id) })),
      { type: 'separator' },
      { label: T('openPackFull', { theme: themeTitle(settings.theme, themeLabel(settings.theme)) }), click: () => shell.openPath(packDir()) },
    ] },
    { label: T('overlayLang'), submenu: i18n.LANGS.map(l => ({
      label: l.name, type: 'radio', checked: settings.lang === l.code, click: set('lang', l.code),
    })) },
    { label: T('teams'), click: editNames },
    { label: T('music'), submenu: musicMenu() },
    { type: 'separator' },
    { label: T('position'), submenu: [
      { label: T('bottom'), type: 'radio', checked: !settings.atTop, click: set('atTop', false, true) },
      { label: T('top'), type: 'radio', checked: settings.atTop, click: set('atTop', true, true) },
    ] },
    { label: T('size'), submenu: SIZES.map(([scale, key]) => ({ label: T(key), type: 'radio', checked: Math.abs(settings.scale - scale) < 0.01, click: set('scale', scale, true) })) },
  ];
  if (app.isPackaged) {
    template.push({ type: 'separator' }, {
      label: T('openAtLogin'), type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin,
      click: item => app.setLoginItemSettings({ openAtLogin: item.checked }),
    });
  }
  template.push({ type: 'separator' }, { label: T('quit'), click: () => app.quit() });
  tray.setToolTip('Draft Overlay · ' + (demo ? T('demoRunning') : statusLabel()));
  tray.setContextMenu(Menu.buildFromTemplate(template));
  notifyMusicWin();
}

// Estado efectivo de la música (si la lista o la canción elegidas ya no existen,
// suena el paquete del tema).
function musicNow() {
  const sources = musicSources();
  let mode = settings.musicMode;
  if (mode === 'song' && !(sources.length === 1 && sources[0] === settings.musicSong)) mode = 'pack';
  if (mode === 'list' && !(settings.musicList && fs.existsSync(settings.musicList))) mode = 'pack';
  if (!['pack', 'all', 'list', 'song'].includes(mode)) mode = 'pack';
  return { sources, mode };
}
function musicInfo() {
  const theme = themeTitle(settings.theme, themeLabel(settings.theme));
  const { sources, mode } = musicNow();
  const n = sources.length;
  if (!n) return T('noSongs');
  if (mode === 'song') return '♪ ' + songLabel(sources[0]);
  if (mode === 'list') return T('songsList', { n, list: listLabel(settings.musicList) });
  if (mode === 'all') return T('songsAll', { n });
  return audioDeep(packDir(), 1).length ? T('songsPack', { n, theme }) : T('songsGeneral', { n, theme });
}
function setMusicOn(on) {
  settings.music = !!on;
  saveSettings();
  if (visible) settings.music ? startMusic() : stopMusic();
  rebuildMenu();
}
function setMusicVolume(v) {
  settings.musicVolume = Math.max(0, Math.min(1, Number(v) || 0));
  saveSettings();
  js(`window.DraftMusic.setVolume(${settings.musicVolume})`);
  rebuildMenu();
}

function musicMenu() {
  const theme = themeTitle(settings.theme, themeLabel(settings.theme));
  const count = musicNow().sources.length;
  return [
    { label: T('chooseMusic'), click: openMusicWin },
    { type: 'separator' },
    { label: T('musicOn'), type: 'checkbox', checked: settings.music, click: item => setMusicOn(item.checked) },
    { label: T('next'), enabled: visible && settings.music && count > 1, click: () => js('window.DraftMusic.next()') },
    {
      label: T('volume'), submenu: VOLUMES.map(([v, label]) => ({
        label, type: 'radio', checked: Math.abs(settings.musicVolume - v) < 0.01, click: () => setMusicVolume(v),
      })),
    },
    { type: 'separator' },
    { label: menuText(musicInfo()), enabled: false },
    { label: T('openPack', { theme }), click: () => shell.openPath(packDir()) },
    { label: T('openPacks'), click: () => shell.openPath(musicDir()) },
    { label: T('choosePacks'), click: chooseMusicDir },
  ];
}

// ---------- Ventana de música ----------
// Elegir qué suena (paquete del tema, todo aleatorio, una lista o una canción),
// con buscador y escucha previa.
let musicWin = null;
function openMusicWin() {
  if (musicWin && !musicWin.isDestroyed()) return musicWin.focus();
  musicWin = new BrowserWindow({
    width: 560, height: 680, minWidth: 460, minHeight: 480, minimizable: false, maximizable: false,
    title: T('musicWinTitle'), autoHideMenuBar: true, backgroundColor: '#14161f',
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  musicWin.setMenu(null);
  musicWin.loadFile(path.join(__dirname, 'music.html'));
}
function notifyMusicWin() {
  if (musicWin && !musicWin.isDestroyed()) musicWin.webContents.send('music-changed');
}
function musicState() {
  const { sources, mode } = musicNow();
  const songs = d => audioFiles(d).map(f => ({ path: f, label: songLabel(f), url: pathToFileURL(f).href }));
  return {
    on: settings.music, volume: settings.musicVolume, visible, mode, count: sources.length,
    theme: themeTitle(settings.theme, themeLabel(settings.theme)),
    packCount: audioDeep(packDir(), 1).length,
    allCount: audioDeep(musicDir(), 3).length,
    list: mode === 'list' ? settings.musicList : '',
    song: mode === 'song' ? settings.musicSong : '',
    info: musicInfo(),
    lists: musicLists().map(d => ({ path: d, label: listLabel(d), songs: songs(d) })),
    general: songs(musicDir()),
  };
}
ipcMain.handle('music-state', () => musicState());
ipcMain.handle('music-playing', async () => {
  if (!visible || !pageReady || !settings.music || !overlay || overlay.isDestroyed()) return '';
  try {
    const src = await overlay.webContents.executeJavaScript('window.DraftMusic.state().paused ? "" : window.DraftMusic.state().src');
    return src ? songLabel(src.replace(/^file:\/+/, '')) : '';
  } catch { return ''; }
});
ipcMain.on('music-set', (_e, mode, value) => {
  if (!['pack', 'all', 'list', 'song'].includes(mode)) return;
  if ((mode === 'list' || mode === 'song') && !(typeof value === 'string' && fs.existsSync(value))) return;
  setMusicMode(mode, value);
});
ipcMain.on('music-on', (_e, on) => setMusicOn(on));
ipcMain.on('music-volume', (_e, v) => setMusicVolume(v));
ipcMain.on('music-next', () => js('window.DraftMusic.next()'));
ipcMain.on('music-folder', () => shell.openPath(musicDir()));
function toggleDemo() {
  if (demo) {
    demo = false;
    hideOverlay();
  } else {
    demo = true;
    lastSession = null;
    showOverlay();
    js('window.DraftDemo.start(false)');
  }
  rebuildMenu();
}

function editNames() {
  if (namesWin && !namesWin.isDestroyed()) return namesWin.focus();
  namesWin = new BrowserWindow({
    width: 400, height: 440, resizable: false, minimizable: false, maximizable: false,
    title: T('winTitle'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
  });
  namesWin.setMenu(null);
  namesWin.loadFile(path.join(__dirname, 'settings.html'));
}

ipcMain.handle('get-settings', () => settings);
ipcMain.handle('get-strings', () => Object.assign(T.all(), { lang: T.lang }));
ipcMain.on('save-names', (_e, values) => {
  for (const k of NAME_KEYS) settings[k] = String((values && values[k]) || '').trim().slice(0, 40);
  clampTeamTags();
  for (const side of ['blue', 'red']) {
    const v = values && values[side + 'Logo'];
    if (typeof v === 'string') setTeamLogo(side, v);
  }
  saveSettings();
  pushConfig();
  if (namesWin && !namesWin.isDestroyed()) namesWin.close();
});
// Elegir imagen para el logo de un equipo: devuelve { path, url } o null si se cancela.
ipcMain.handle('pick-team-logo', async () => {
  const r = await dialog.showOpenDialog(namesWin, {
    properties: ['openFile'],
    filters: [{ name: T('images'), extensions: LOGO_EXT }],
  });
  if (r.canceled || !r.filePaths[0]) return null;
  return { path: r.filePaths[0], url: fileUrl(r.filePaths[0]) };
});
ipcMain.handle('logo-url', (_e, p) => fileUrl(p));
ipcMain.on('close-names',() => { if (namesWin && !namesWin.isDestroyed()) namesWin.close(); });
ipcMain.on('overlay-message', (_e, msg) => {
  if (msg === 'demoEnded') { demo = false; hideOverlay(); rebuildMenu(); }
});

// ---------- Arranque ----------
app.on('window-all-closed', () => {}); // seguimos vivos en la bandeja
app.whenReady().then(() => {
  T = uiStrings.make(app.getLocale()); // idioma de Windows para menú y opciones
  loadSettings();
  ensurePacks();
  if (app.dock) app.dock.hide();

  overlay = new BrowserWindow({
    width: DESIGN.w, height: DESIGN.h, show: false,
    frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
    resizable: false, movable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false,
      autoplayPolicy: 'no-user-gesture-required', // nadie hace clic en el overlay
    },
  });
  overlay.setIgnoreMouseEvents(true);
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.webContents.on('did-finish-load', () => {
    pageReady = true;
    pushConfig();
    if (visible) startMusic(); // se mostró antes de que cargara la página
    if (process.argv.includes('--demo')) toggleDemo();
  });
  overlay.loadFile(path.join(__dirname, 'ui', 'index.html'));

  tray = new Tray(trayIcon());
  tray.on('click', () => tray.popUpContextMenu());
  rebuildMenu();
  pollLoop();
});
