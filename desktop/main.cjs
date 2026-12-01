const { app, BrowserWindow, net, protocol, shell, ipcMain } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs');

// El contenido empaquetado se ejecuta en un protocolo seguro propio.
protocol.registerSchemesAsPrivileged([{
  scheme: 'taskflow',
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
}]);

let mainWindow;

function registerRendererProtocol() {
  const root = path.resolve(__dirname, 'renderer');
  protocol.handle('taskflow', async request => {
    const url = new URL(request.url);
    if (url.hostname !== 'app') return new Response('No encontrado', { status: 404 });
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); }
    catch { return new Response('Ruta inválida', { status: 400 }); }
    const resolved = path.resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (resolved !== root && !resolved.startsWith(root + path.sep)) {
      return new Response('Acceso denegado', { status: 403 });
    }
    const file = fs.existsSync(resolved) && fs.statSync(resolved).isFile()
      ? resolved : path.join(root, 'index.html');
    return net.fetch(pathToFileURL(file).toString());
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 840,
    minHeight: 610,
    show: false,
    autoHideMenuBar: true,
    title: 'TaskFlow — Gestión Académica',
    backgroundColor: '#f7f8fc',
    icon: path.join(__dirname, 'assets', 'taskflow.ico'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'preload.cjs'),
      webSecurity: true
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, details) => {
    const destination = details?.url || '';
    if (!destination.startsWith(app.isPackaged ? 'taskflow://app/' : 'http://localhost:5173/')) {
      event.preventDefault();
    }
  });

  if (!app.isPackaged) {
    mainWindow.loadURL(process.env.TASKFLOW_DEV_URL || 'http://localhost:5173');
  } else {
    mainWindow.loadURL('taskflow://app/index.html');
  }
}

ipcMain.handle('taskflow:request', async (event, data) => {
  if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error('Acceso no autorizado.');
  if (!data || typeof data.url !== 'string') throw new Error('Solicitud inválida.');
  const url = new URL(data.url);
  const local = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (!(url.protocol === 'https:' || (url.protocol === 'http:' && local)) || !url.pathname.startsWith('/api/')) {
    throw new Error('Dirección de API no permitida.');
  }
  const method = data.method || 'GET';
  if (!['GET', 'POST', 'PUT', 'DELETE'].includes(method)) throw new Error('Método no permitido.');
  const headers = {};
  if (typeof data.token === 'string' && data.token.length < 4096) headers.Authorization = `Bearer ${data.token}`;
  if (data.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await net.fetch(url.toString(), {
    method,
    headers,
    ...(data.body !== undefined ? { body: JSON.stringify(data.body) } : {})
  });
  return { status: response.status, ok: response.ok, body: await response.text() };
});

app.whenReady().then(() => {
  if (app.isPackaged) registerRendererProtocol();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
