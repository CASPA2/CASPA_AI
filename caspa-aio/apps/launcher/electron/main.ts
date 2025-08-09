import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { execa } from 'execa';

let mainWindow: BrowserWindow | null = null;
const root = app.isPackaged ? process.resourcesPath : path.resolve(process.cwd(), '../../');
const upstreamDir = path.join(root, 'third_party', 'agenticSeek');
const envPath = path.join(upstreamDir, '.env');
const iniPath = path.join(upstreamDir, 'config.ini');

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 740,
    title: 'CASPA',
    backgroundColor: '#0b1220',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false
    }
  });
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

ipcMain.handle('choose-workdir', async () => {
  const r = await dialog.showOpenDialog({ properties: ['openDirectory', 'createDirectory'] });
  return r.canceled ? null : r.filePaths[0];
});

ipcMain.handle('save-config', async (_evt, payload) => {
  const { workDir, model, ports } = payload;

  const env = [
    `SEARXNG_BASE_URL="http://127.0.0.1:${ports.searx}"`,
    `REDIS_BASE_URL="redis://redis:6379/0"`,
    `WORK_DIR="${workDir}"`,
    `OLLAMA_PORT="${ports.ollama}"`
  ].join('\n');
  fs.writeFileSync(envPath, env, 'utf-8');

  const ini = [
    `[MAIN]`,
    `is_local = True`,
    `provider_name = ollama`,
    `provider_model = ${model}`,
    `provider_server_address = 127.0.0.1:${ports.ollama}`,
    `agent_name = CASPA`,
    `recover_last_session = True`,
    `save_session = True`,
    `speak = False`,
    `listen = False`,
    `languages = en`,
    ``,
    `[BROWSER]`,
    `headless_browser = True`,
    `stealth_mode = True`
  ].join('\n');
  fs.writeFileSync(iniPath, ini, 'utf-8');

  return true;
});

ipcMain.handle('start', async () => {
  try { await execa('ollama', ['--version']); }
  catch {
    mainWindow?.webContents.send('log', 'Ollama not found. Please install it from https://ollama.com first.');
    return false;
  }

  const modelLine = fs.readFileSync(iniPath, 'utf-8').split('\n').find(l => l.startsWith('provider_model')) || '';
  const model = modelLine.split('=')[1]?.trim() || 'llama3.1:8b';
  const pull = execa('ollama', ['pull', model], { stdio: 'pipe' });
  pull.stdout?.on('data', d => mainWindow?.webContents.send('log', d.toString()));
  pull.stderr?.on('data', d => mainWindow?.webContents.send('log', d.toString()));
  await pull;

  const script = process.platform === 'win32' ? 'start_services.cmd' : 'start_services.sh';
  const child = execa(path.join(upstreamDir, script), ['full'], { cwd: upstreamDir, stdio: 'pipe' });
  child.stdout?.on('data', (d) => mainWindow?.webContents.send('log', d.toString()));
  child.stderr?.on('data', (d) => mainWindow?.webContents.send('log', d.toString()));
  await child;

  return true;
});

ipcMain.handle('open-ui', async () => { await shell.openExternal('http://localhost:3000'); return true; });