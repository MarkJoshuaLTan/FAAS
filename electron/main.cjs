'use strict';

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow, Menu, dialog, protocol } = require('electron');

const APP_SCHEME = 'app';
const APP_HOST = 'faas-editor';
const DIST_DIR = path.join(__dirname, '..', 'dist');
const WINDOW_STATE_FILE = 'window-state.json';

// Register a standard, secure custom scheme before app is ready.
// Using a fixed origin (app://faas-editor) ensures localStorage persists across
// restarts even when launched from a single-file Portable .exe extracted to %TEMP%.
protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true
    }
  }
]);

// Enforce single instance so double-clicking the .exe focuses the open window.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

/** @type {BrowserWindow | null} */
let mainWindow = null;

function loadWindowState() {
  const defaults = { width: 1360, height: 900, isMaximized: false };
  try {
    const file = path.join(app.getPath('userData'), WINDOW_STATE_FILE);
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return {
      width: Number(parsed.width) >= 640 ? Number(parsed.width) : defaults.width,
      height: Number(parsed.height) >= 480 ? Number(parsed.height) : defaults.height,
      isMaximized: Boolean(parsed.isMaximized)
    };
  } catch {
    return defaults;
  }
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  try {
    const isMaximized = win.isMaximized();
    const bounds = isMaximized ? win.getNormalBounds() : win.getBounds();
    const file = path.join(app.getPath('userData'), WINDOW_STATE_FILE);
    fs.writeFileSync(
      file,
      JSON.stringify({ width: bounds.width, height: bounds.height, isMaximized }),
      'utf8'
    );
  } catch {
    // Ignore write failures on restricted disks.
  }
}

function resolveDistFile(requestUrl) {
  const parsed = new URL(requestUrl);
  let relPath = decodeURIComponent(parsed.pathname || '/');
  if (relPath === '/' || relPath === '') {
    relPath = '/index.html';
  }
  const normalized = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '').replace(/^[/\\]+/, '');
  const fullPath = path.join(DIST_DIR, normalized);
  if (!fullPath.startsWith(DIST_DIR)) {
    return path.join(DIST_DIR, 'index.html');
  }
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return fullPath;
  }
  return path.join(DIST_DIR, 'index.html');
}

async function exportExactPdf(win) {
  if (!win || win.isDestroyed()) return;
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Export FAAS Sheet as Exact US Letter PDF',
    defaultPath: 'FAAS-Sheet.pdf',
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
  });
  if (canceled || !filePath) return;

  try {
    const pdfBuffer = await win.webContents.printToPDF({
      printBackground: true,
      preferCSSPageSize: true,
      pageSize: 'Letter',
      marginsType: 1 // No margins — CSS handles exact mm calibration
    });
    fs.writeFileSync(filePath, pdfBuffer);
  } catch (err) {
    dialog.showErrorBox('PDF Export Failed', String(err && err.message ? err.message : err));
  }
}

function buildAppMenu(win) {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Print...',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            if (win && !win.isDestroyed()) {
              win.webContents.print({ printBackground: true });
            }
          }
        },
        {
          label: 'Export Exact US Letter PDF...',
          accelerator: 'CmdOrCtrl+Shift+P',
          click: () => exportExactPdf(win)
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'delete' },
        { type: 'separator' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  const state = loadWindowState();
  const iconPath = path.join(__dirname, '..', 'build', 'icon.ico');

  mainWindow = new BrowserWindow({
    width: state.width,
    height: state.height,
    minWidth: 760,
    minHeight: 540,
    title: 'FAAS Form Editor — Building & Land',
    backgroundColor: '#f0f0f0',
    autoHideMenuBar: true,
    show: false,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  if (state.isMaximized) {
    mainWindow.maximize();
  }

  buildAppMenu(mainWindow);

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  // Stay 100% offline: deny arbitrary external popups or navigations.
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!targetUrl.startsWith(`${APP_SCHEME}://${APP_HOST}`)) {
      event.preventDefault();
    }
  });

  mainWindow.on('close', () => saveWindowState(mainWindow));
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadURL(`${APP_SCHEME}://${APP_HOST}/index.html`);
  }
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  protocol.registerFileProtocol(APP_SCHEME, (request, callback) => {
    try {
      callback({ path: resolveDistFile(request.url) });
    } catch {
      callback({ error: -6 });
    }
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
