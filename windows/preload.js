const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('overlayHost', {
  postMessage: msg => ipcRenderer.send('overlay-message', msg),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  getStrings: () => ipcRenderer.invoke('get-strings'),
  pickTeamLogo: () => ipcRenderer.invoke('pick-team-logo'),
  logoUrl: p => ipcRenderer.invoke('logo-url', p),
  // Ventana de música
  musicState: () => ipcRenderer.invoke('music-state'),
  musicPlaying: () => ipcRenderer.invoke('music-playing'),
  setMusic: (mode, value) => ipcRenderer.send('music-set', mode, value),
  setMusicOn: on => ipcRenderer.send('music-on', on),
  setMusicVolume: v => ipcRenderer.send('music-volume', v),
  musicNext: () => ipcRenderer.send('music-next'),
  openMusicFolder: () => ipcRenderer.send('music-folder'),
  onMusicChanged: fn => ipcRenderer.on('music-changed', () => fn()),
  saveNames: values => ipcRenderer.send('save-names', values),
  closeNames: () => ipcRenderer.send('close-names'),
});
