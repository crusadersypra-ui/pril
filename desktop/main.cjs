const { app, BrowserWindow, dialog } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const HOST = '127.0.0.1';
const PORT = 41737; // Keep stable: IndexedDB is scoped to the origin and port.
let server;

function startLocalServer() {
  const htmlPath = path.join(__dirname, '..', 'www', 'index.html');
  if (!fs.existsSync(htmlPath)) throw new Error('Не найден файл www/index.html');
  server = http.createServer((req, res) => {
    if (req.url === '/' || req.url === '/index.html') {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      fs.createReadStream(htmlPath).pipe(res);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(PORT, HOST, resolve);
  });
}

async function createWindow() {
  try {
    await startLocalServer();
  } catch (error) {
    await dialog.showMessageBox({
      type: 'error',
      title: 'ProductionOrders',
      message: `Не удалось запустить локальный сервер (${HOST}:${PORT}).`,
      detail: error.message
    });
    app.quit();
    return;
  }

  const win = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: '#ead9c3',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });
  await win.loadURL(`http://${HOST}:${PORT}/`);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { if (server) server.close(); });
