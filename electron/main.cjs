const { app, BrowserWindow, session, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const QRMA_VID = 0x5608;
const QRMA_PID = 0x0808;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
};

let localServer = null;
let mainWindow = null;

// Windows 7 32-bit compatibility flags for Chromium 108
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-experimental-web-platform-features');

function getDistDir() {
  return path.join(__dirname, '..', 'dist');
}

function getIconPath() {
  const candidates = [
    path.join(__dirname, '..', 'public', 'icons', 'icon-512.png'),
    path.join(__dirname, '..', 'dist', 'icons', 'icon-512.png'),
  ];
  return candidates.find((p) => fs.existsSync(p));
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
        let relPath = decodeURIComponent(reqUrl.pathname);
        if (relPath === '/') relPath = '/index.html';

        const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
        let filePath = path.join(rootDir, safePath);

        if (!filePath.startsWith(rootDir)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }

        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(rootDir, 'index.html');
        }

        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {
          'Content-Type': contentType,
          'Cache-Control': 'no-cache',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch (err) {
        res.writeHead(500);
        res.end(String(err));
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function configurePermissions(ses) {
  ses.setPermissionCheckHandler((_webContents, permission) => {
    return ['hid', 'usb', 'bluetooth', 'bluetoothScanning', 'fullscreen', 'media'].includes(permission);
  });

  ses.setDevicePermissionHandler((details) => {
    if (details.deviceType === 'hid') {
      const d = details.device;
      if (d && d.vendorId === QRMA_VID && d.productId === QRMA_PID) return true;
      return true;
    }
    if (details.deviceType === 'usb' || details.deviceType === 'serial') {
      return true;
    }
    return false;
  });

  ses.on('select-hid-device', (event, details, callback) => {
    event.preventDefault();
    const list = details.deviceList || [];
    const qrma = list.find((d) => d.vendorId === QRMA_VID && d.productId === QRMA_PID);
    if (qrma) {
      callback(qrma.deviceId);
    } else if (list.length > 0) {
      callback(list[0].deviceId);
    } else {
      callback();
    }
  });
}

async function createWindow() {
  const distDir = getDistDir();
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error(`dist/index.html not found at ${distDir}`);
  }

  const started = await startStaticServer(distDir);
  localServer = started.server;
  const appUrl = `http://127.0.0.1:${started.port}/`;

  configurePermissions(session.defaultSession);

  mainWindow = new BrowserWindow({
    title: 'QUANTUM ANALYZER',
    width: 1280,
    height: 780,
    minWidth: 1024,
    minHeight: 624,
    backgroundColor: '#121e2e',
    autoHideMenuBar: true,
    show: false,
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow) mainWindow.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http://127.0.0.1:')) {
      return { action: 'allow' };
    }
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(appUrl);
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow().catch((err) => {
      console.error('Failed to launch Quantum Analyzer:', err);
      app.quit();
    });
  });

  app.on('window-all-closed', () => {
    if (localServer) {
      try { localServer.close(); } catch {}
      localServer = null;
    }
    app.quit();
  });

  app.on('before-quit', () => {
    if (localServer) {
      try { localServer.close(); } catch {}
      localServer = null;
    }
  });
}
