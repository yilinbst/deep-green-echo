'use strict';

// v0.56 零依赖真实浏览器驱动：通过 Chrome DevTools Protocol 的 --remote-debugging-pipe 直接控制本机
// Chrome / Chromium / Edge，不引入 playwright / puppeteer 等外部包。
// 供 scripts/e2e.cjs（真实浏览器 E2E）与 scripts/perf-bench.cjs（移动端性能基准）复用。

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Playwright 缓存的 Chrome for Testing / Chromium：本机装过 playwright 或 CI 预装缓存时可直接复用。
function playwrightCacheCandidates() {
  const out = [];
  const roots = process.platform === 'darwin'
    ? [path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright')]
    : process.platform === 'linux'
      ? [path.join(os.homedir(), '.cache', 'ms-playwright')]
      : [];
  for (const root of roots) {
    let entries = [];
    try { entries = fs.readdirSync(root).filter(n => n.startsWith('chromium-')); } catch (err) { continue; }
    for (const dir of entries) {
      if (process.platform === 'darwin') {
        for (const sub of ['chrome-mac-arm64', 'chrome-mac']) {
          out.push(path.join(root, dir, sub, 'Google Chrome for Testing.app', 'Contents', 'MacOS', 'Google Chrome for Testing'));
          out.push(path.join(root, dir, sub, 'Chromium.app', 'Contents', 'MacOS', 'Chromium'));
        }
      } else if (process.platform === 'linux') {
        out.push(path.join(root, dir, 'chrome-linux', 'chrome'));
      }
    }
  }
  return out;
}

function browserCandidates() {
  const list = [];
  if (process.platform === 'darwin') {
    list.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    );
  } else if (process.platform === 'linux') {
    list.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/opt/google/chrome/chrome',
      '/usr/bin/microsoft-edge',
      '/usr/bin/microsoft-edge-stable',
    );
  } else if (process.platform === 'win32') {
    list.push(
      'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
      'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    );
  }
  list.push(...playwrightCacheCandidates());
  return list;
}

// 查找可用浏览器：优先环境变量 CHROME_PATH（指定了但不存在时返回 null，便于测试与 CI 显式失败）。
function findBrowser(env = process.env) {
  if (env.CHROME_PATH) return fs.existsSync(env.CHROME_PATH) ? env.CHROME_PATH : null;
  for (const p of browserCandidates()) {
    try { if (fs.existsSync(p)) return p; } catch (err) { /* 忽略无权限目录 */ }
  }
  return null;
}

// 极简静态文件服务：给浏览器提供 prototype/ 下的页面与素材，端口随机，仅监听 127.0.0.1。
function startStaticServer(rootDir) {
  const root = path.resolve(rootDir);
  const server = http.createServer((req, res) => {
    try {
      let pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = path.resolve(root, '.' + pathname);
      if (file !== root && !file.startsWith(root + path.sep)) {
        res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('forbidden');
        return;
      }
      let stat = null;
      try { stat = fs.statSync(file); } catch (err) { stat = null; }
      if (!stat || !stat.isFile()) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
        res.end('not found');
        return;
      }
      res.writeHead(200, {
        'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'content-length': stat.size,
        'cache-control': 'no-store',
      });
      if (req.method === 'HEAD') { res.end(); return; }
      fs.createReadStream(file).pipe(res);
    } catch (err) {
      res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('server error');
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      resolve({
        port,
        url: `http://127.0.0.1:${port}/`,
        server,
        close: () => new Promise(done => server.close(() => done())),
      });
    });
  });
}

// CDP over pipe：Chrome 从 fd 3 读命令、向 fd 4 写响应，消息以 \0 分隔（见 --remote-debugging-pipe）。
class PipeConnection {
  constructor(child) {
    this.child = child;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.buffer = '';
    this.closed = false;
    child.stdio[4].on('data', chunk => this._onData(chunk));
    child.on('exit', (code, signal) => {
      this.closed = true;
      for (const { reject } of this.pending.values()) {
        reject(new Error(`浏览器进程已退出（code=${code} signal=${signal}）`));
      }
      this.pending.clear();
    });
  }

  _onData(chunk) {
    this.buffer += chunk.toString('utf8');
    let idx;
    while ((idx = this.buffer.indexOf('\0')) >= 0) {
      const raw = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + 1);
      if (!raw) continue;
      let msg;
      try { msg = JSON.parse(raw); } catch (err) { continue; }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result || {});
        continue;
      }
      if (msg.method) {
        const list = this.listeners.get(msg.method);
        if (list) {
          for (const fn of list.slice()) {
            try { fn(msg.params || {}, msg.sessionId, msg); } catch (err) { /* 单个监听器异常不影响管道 */ }
          }
        }
      }
    }
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
    return () => {
      const list = this.listeners.get(method) || [];
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    };
  }

  send(method, params = {}, sessionId) {
    if (this.closed) return Promise.reject(new Error('浏览器连接已关闭'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.child.stdio[3].write(JSON.stringify(payload) + '\0');
    });
  }
}

const KEY_DEFS = (() => {
  const defs = {
    Enter: { key: 'Enter', code: 'Enter', vk: 13, text: '\r' },
    NumpadEnter: { key: 'Enter', code: 'NumpadEnter', vk: 13, text: '\r' },
    Escape: { key: 'Escape', code: 'Escape', vk: 27 },
    Backspace: { key: 'Backspace', code: 'Backspace', vk: 8 },
    Tab: { key: 'Tab', code: 'Tab', vk: 9 },
    Space: { key: ' ', code: 'Space', vk: 32, text: ' ' },
    ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', vk: 37 },
    ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', vk: 38 },
    ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', vk: 39 },
    ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', vk: 40 },
    ShiftLeft: { key: 'Shift', code: 'ShiftLeft', vk: 16, modifiers: 8, location: 1 },
    ShiftRight: { key: 'Shift', code: 'ShiftRight', vk: 16, modifiers: 8, location: 2 },
  };
  for (let i = 0; i < 26; i += 1) {
    const letter = String.fromCharCode(65 + i);
    defs['Key' + letter] = { key: letter.toLowerCase(), code: 'Key' + letter, vk: 65 + i, text: letter.toLowerCase() };
  }
  for (let i = 1; i <= 9; i += 1) {
    defs['Digit' + i] = { key: String(i), code: 'Digit' + i, vk: 48 + i, text: String(i) };
  }
  return defs;
})();

// 请求表按「路径 + 查询」索引，报告里只保留站内路径，便于断言具体素材是否被请求。
function urlKey(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.pathname + u.search;
  } catch (err) {
    return null;
  }
}

function describeException(details) {
  if (!details) return 'unknown error';
  const ex = details.exception;
  const base = (ex && (ex.description || ex.value)) || details.text || 'unknown error';
  const where = details.stackTrace && details.stackTrace.callFrames && details.stackTrace.callFrames[0];
  return where ? `${base} @ ${where.url || ''}:${where.lineNumber}` : String(base);
}

class Page {
  constructor(browser, sessionId, targetId, options = {}) {
    this.browser = browser;
    this.conn = browser.conn;
    this.sessionId = sessionId;
    this.targetId = targetId;
    this.options = options;
    this.errors = [];            // { kind, text }
    this.requests = new Map();   // url -> { url, status, mimeType, type, bytes }
    this._requestIds = new Map(); // requestId -> url
  }

  _pushError(kind, text) {
    const t = String(text);
    if (this.errors.some(e => e.kind === kind && e.text === t)) return;
    this.errors.push({ kind, text: t });
  }

  async _init() {
    const mine = sid => sid === this.sessionId;
    this.conn.on('Runtime.exceptionThrown', (p, sid) => {
      if (!mine(sid)) return;
      this._pushError('exception', describeException(p.exceptionDetails));
    });
    this.conn.on('Runtime.consoleAPICalled', (p, sid) => {
      if (!mine(sid)) return;
      if (p.type !== 'error' && p.type !== 'assert') return;
      const text = (p.args || []).map(a => {
        if (a.value !== undefined) return typeof a.value === 'string' ? a.value : JSON.stringify(a.value);
        return a.description || a.type || '';
      }).join(' ');
      this._pushError('console', text);
    });
    this.conn.on('Log.entryAdded', (p, sid) => {
      if (!mine(sid)) return;
      const entry = p.entry || {};
      if (entry.level !== 'error') return;
      this._pushError('log', entry.url ? `${entry.text} (${entry.url})` : entry.text);
    });
    this.conn.on('Network.requestWillBeSent', (p, sid) => {
      if (!mine(sid)) return;
      this._requestIds.set(p.requestId, p.request.url);
    });
    this.conn.on('Network.responseReceived', (p, sid) => {
      if (!mine(sid)) return;
      const url = p.response && p.response.url;
      const key = url && urlKey(url);
      if (!key) return;
      const prev = this.requests.get(key) || { url, bytes: 0 };
      prev.status = p.response.status;
      prev.mimeType = p.response.mimeType || prev.mimeType || '';
      prev.type = p.type || prev.type || '';
      this.requests.set(key, prev);
      if (p.response.status >= 400) this._pushError('http', `HTTP ${p.response.status} ${key}`);
    });
    this.conn.on('Network.loadingFinished', (p, sid) => {
      if (!mine(sid)) return;
      const url = this._requestIds.get(p.requestId);
      const key = url && urlKey(url);
      if (!key) return;
      const prev = this.requests.get(key) || { url, status: 200, bytes: 0 };
      prev.bytes = Math.max(prev.bytes || 0, p.encodedDataLength || 0);
      this.requests.set(key, prev);
    });
    this.conn.on('Network.loadingFailed', (p, sid) => {
      if (!mine(sid)) return;
      if (p.canceled) return;
      const url = this._requestIds.get(p.requestId) || '?';
      this._pushError('network', `加载失败 ${urlKey(url) || url} (${p.errorText || 'unknown'})`);
    });
    for (const domain of ['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable', 'Performance.enable']) {
      await this.conn.send(domain, {}, this.sessionId);
    }
    // 无头模式下派发 Shift 等修饰键可能触发一次 window blur / visibilitychange(hidden)，导致 rAF 冻结；
    // 开启焦点模拟让页面始终处于前台，避免把浏览器环境差异误判成游戏问题（老版本不支持时忽略）。
    try { await this.conn.send('Emulation.setFocusEmulationEnabled', { enabled: true }, this.sessionId); } catch (err) { /* 忽略 */ }
    if (this.options.viewport) await this.setViewport(this.options.viewport);
    if (this.options.cpuThrottle) await this.setCpuThrottle(this.options.cpuThrottle);
  }

  async setViewport({ width, height, deviceScaleFactor = 1, mobile = false }) {
    await this.conn.send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor, mobile, screenWidth: width, screenHeight: height,
    }, this.sessionId);
  }

  async setCpuThrottle(rate) {
    await this.conn.send('Emulation.setCPUThrottlingRate', { rate }, this.sessionId);
  }

  async setTouchEnabled(enabled) {
    await this.conn.send('Emulation.setTouchEmulationEnabled', { enabled, maxTouchPoints: enabled ? 5 : 1 }, this.sessionId);
  }

  async evaluate(fnOrExpr, ...args) {
    const expression = typeof fnOrExpr === 'function'
      ? `(${fnOrExpr.toString()})(${args.map(a => (a === undefined ? 'undefined' : JSON.stringify(a))).join(',')})`
      : String(fnOrExpr);
    const res = await this.conn.send('Runtime.evaluate', {
      expression, returnByValue: true, awaitPromise: true, userGesture: true,
    }, this.sessionId);
    if (res.exceptionDetails) throw new Error('页面内求值失败：' + describeException(res.exceptionDetails));
    return res.result ? res.result.value : undefined;
  }

  // 轮询直到表达式 / 函数返回真值；返回该真值（用于等待加载与状态切换）。
  async waitFor(fnOrExpr, { timeout = 10000, interval = 50, args = [] } = {}) {
    const t0 = Date.now();
    let lastErr = null;
    for (;;) {
      try {
        const value = await this.evaluate(fnOrExpr, ...args);
        if (value) return value;
        lastErr = null;
      } catch (err) {
        lastErr = err; // 导航中执行上下文切换等瞬时错误，继续重试
      }
      if (Date.now() - t0 > timeout) {
        const label = typeof fnOrExpr === 'function' ? (fnOrExpr.name || 'condition') : fnOrExpr;
        throw new Error(`等待超时（${timeout}ms）：${String(label).slice(0, 120)}` + (lastErr ? `；最后错误：${lastErr.message}` : ''));
      }
      await sleep(interval);
    }
  }

  async goto(url, { timeout = 20000 } = {}) {
    await this.conn.send('Page.navigate', { url }, this.sessionId);
    await this.waitFor(() => document.readyState === 'complete', { timeout, interval: 40 });
  }

  async _dispatchKey(type, code) {
    const def = KEY_DEFS[code];
    if (!def) throw new Error('未定义按键：' + code);
    const params = {
      type,
      modifiers: def.modifiers || 0,
      key: def.key,
      code: def.code,
      windowsVirtualKeyCode: def.vk,
      nativeVirtualKeyCode: def.vk,
      location: def.location || 0,
    };
    if (type === 'keyDown' && def.text) {
      params.text = def.text;
      params.unmodifiedText = def.text;
    }
    await this.conn.send('Input.dispatchKeyEvent', params, this.sessionId);
  }

  async keyDown(code) { await this._dispatchKey('keyDown', code); }
  async keyUp(code) { await this._dispatchKey('keyUp', code); }

  async press(code, holdMs = 40) {
    await this.keyDown(code);
    await sleep(holdMs);
    await this.keyUp(code);
  }

  async screenshot(filePath) {
    const { data } = await this.conn.send('Page.captureScreenshot', { format: 'png' }, this.sessionId);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
    return filePath;
  }

  async metrics() {
    const res = await this.conn.send('Performance.getMetrics', {}, this.sessionId);
    const out = {};
    for (const m of res.metrics || []) out[m.name] = m.value;
    return out;
  }

  requestList() {
    return [...this.requests.values()];
  }

  async close() {
    try { await this.conn.send('Target.closeTarget', { targetId: this.targetId }); } catch (err) { /* 忽略 */ }
  }
}

class Browser {
  constructor(opts) {
    this.conn = opts.conn;
    this.child = opts.child;
    this.userDataDir = opts.userDataDir;
    this.version = opts.version;
    this.executable = opts.executable;
    this.stderr = opts.stderr;
  }

  get product() {
    return (this.version && this.version.product) || 'Unknown';
  }

  async newPage(options = {}) {
    const { targetId } = await this.conn.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.conn.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, sessionId, targetId, options);
    await page._init();
    return page;
  }

  async close() {
    try {
      await Promise.race([
        this.conn.send('Browser.close').catch(() => {}),
        sleep(1200),
      ]);
    } catch (err) { /* 忽略关闭异常 */ }
    try { this.child.kill('SIGKILL'); } catch (err) { /* 忽略 */ }
    try { fs.rmSync(this.userDataDir, { recursive: true, force: true }); } catch (err) { /* 忽略 */ }
  }
}

async function launchBrowser(options = {}) {
  const executable = options.executablePath || findBrowser();
  if (!executable) {
    const err = new Error('未找到可用的 Chrome / Chromium / Edge，可通过环境变量 CHROME_PATH 指定可执行文件');
    err.code = 'NO_BROWSER';
    throw err;
  }
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dge-browser-'));
  const args = [
    '--headless=new',
    '--remote-debugging-pipe',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--disable-extensions',
    '--disable-default-apps',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    '--disable-domain-reliability',
    '--disable-client-side-phishing-detection',
    '--metrics-recording-only',
    '--no-service-autorun',
    '--password-store=basic',
    '--use-mock-keychain',
    '--hide-scrollbars',
    '--mute-audio',
    '--window-size=1280,720',
    `--user-data-dir=${userDataDir}`,
    ...(options.args || []),
    'about:blank',
  ];
  if (process.platform === 'linux') args.unshift('--no-sandbox');
  const child = spawn(executable, args, { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-6000); });
  child.on('error', err => { stderr += '\nspawn error: ' + err.message; });
  const conn = new PipeConnection(child);
  let version;
  try {
    version = await Promise.race([
      conn.send('Browser.getVersion'),
      sleep(15000).then(() => { throw new Error('浏览器启动超时'); }),
    ]);
  } catch (err) {
    try { child.kill('SIGKILL'); } catch (e) { /* 忽略 */ }
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (e) { /* 忽略 */ }
    throw new Error(err.message + (stderr ? '\n' + stderr.slice(-1500) : ''));
  }
  return new Browser({ conn, child, userDataDir, version, executable, stderr: () => stderr });
}

module.exports = {
  findBrowser,
  browserCandidates,
  startStaticServer,
  launchBrowser,
  sleep,
  MOBILE_VIEWPORT: { width: 844, height: 390, deviceScaleFactor: 2, mobile: true },
  DESKTOP_VIEWPORT: { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false },
};
