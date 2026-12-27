// Preload script kept minimal for secure contextIsolation in Electron 22 (Windows 7 32-bit)
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('__desktopPlatform', {
  os: 'win7-ia32',
  isElectron: true,
});
