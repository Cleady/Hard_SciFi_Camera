const { app, BrowserWindow, session, ipcMain, shell } = require('electron');
const path = require('path');

// Hardware acceleration & GPU WebGL optimization flags
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('ignore-gpu-blocklist');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#05080A',
    autoHideMenuBar: true, // Hide default menu bar for hard sci-fi immersion
    title: 'TAC-AVIONICS // BIOMETRIC HUD SCANNER',
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // Allows local file:// protocol to load wasm and models without CORS restrictions
      allowRunningInsecureContent: true,
      sandbox: false
    }
  });

  // Automatically grant camera and media permissions without prompt
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'media' || permission === 'camera') {
      return callback(true);
    }
    callback(true);
  });

  session.defaultSession.setPermissionCheckHandler((webContents, permission) => {
    if (permission === 'media' || permission === 'camera') {
      return true;
    }
    return true;
  });

  // Handle downloads (e.g. [CAPTURE FRAME] snapshot)
  session.defaultSession.on('will-download', (event, item) => {
    const filename = item.getFilename();
    const downloadPath = path.join(app.getPath('downloads'), filename);
    item.setSavePath(downloadPath);

    item.once('done', (event, state) => {
      if (state === 'completed') {
        console.log(`[SYS] Snapshot saved successfully to: ${downloadPath}`);
      } else {
        console.warn(`[WARN] Download failed: ${state}`);
      }
    });
  });

  // F11 fullscreen toggle & Escape key listener
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F11' && input.type === 'keyDown') {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    }
  });

  // Smooth appearance when ready
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Determine whether running in dev mode or production build
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  const devUrl = 'http://localhost:5173';

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else if (isDev && process.argv.includes('--dev')) {
    mainWindow.loadURL(devUrl);
  } else {
    // Production packaged build: load bundled index.html
    const indexPath = path.join(__dirname, '../dist/index.html');
    mainWindow.loadFile(indexPath);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Ensure single instance lock
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
      }
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
