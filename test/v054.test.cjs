'use strict';

// v0.54 工程收尾：atlas-story 剧情图集、Service Worker 版本化清理、package.json 零依赖脚本、CI Node 20/22 矩阵。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { loadGame } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');

function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tag = b.toString('ascii', 12, 16);
  if (tag === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
  if (tag === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (tag === 'VP8L') { const bits = b.readUInt32LE(21); return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }; }
  throw new Error('未知 WebP 块：' + tag);
}

test('剧情图集 atlas-story：三张 1280×720 插画拼成 1280×2160，映射与单图回退齐全', () => {
  const api = loadGame();
  const map = api.atlasMap;
  const expected = {
    'assets/story-entry.webp': [0, 0],
    'assets/story-truth.webp': [0, 720],
    'assets/story-farewell.webp': [0, 1440],
  };
  for (const [src, [x, y]] of Object.entries(expected)) {
    const region = map[src];
    assert.ok(region, src + ' 应映射到剧情图集');
    assert.deepEqual([...region], ['assets/atlas-story.webp', x, y, 1280, 720]);
    const single = path.join(PROTO, src);
    assert.ok(fs.existsSync(single), '单图回退应保留：' + src);
    const dim = webpSize(single);
    assert.equal(dim.width, 1280);
    assert.equal(dim.height, 720);
  }
  const atlasFile = path.join(PROTO, 'assets/atlas-story.webp');
  assert.ok(fs.existsSync(atlasFile), '应存在 atlas-story.webp');
  const dim = webpSize(atlasFile);
  assert.equal(dim.width, 1280);
  assert.equal(dim.height, 2160);
  const size = fs.statSync(atlasFile).size;
  assert.ok(size > 200 * 1024 && size < 520 * 1024, '剧情图集体积应受控：' + Math.round(size / 1024) + ' KB');
  // 三张插画整行拼接，横向占满宽度、纵向三行各 720 不重叠。
  const rects = Object.keys(expected).map(k => map[k]);
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const a = rects[i];
      const b = rects[j];
      const overlap = a[1] < b[1] + b[3] && a[1] + a[3] > b[1] && a[2] < b[2] + b[4] && a[2] + a[4] > b[2];
      assert.ok(!overlap, '剧情图集行之间不应重叠');
    }
  }
  // 三张剧情插画仍由 STORY_ART 引用，结局与标题共用同一套加载入口。
  const src = fs.readFileSync(path.join(PROTO, 'game.js'), 'utf8');
  for (const name of ['story-entry.webp', 'story-truth.webp', 'story-farewell.webp']) {
    assert.ok(src.includes('assets/' + name), '应保留单图回退引用：' + name);
  }
});

test('Service Worker：缓存名随版本号，激活时清理旧壳缓存并接管页面', async () => {
  const sw = fs.readFileSync(path.join(PROTO, 'sw.js'), 'utf8');
  const src = fs.readFileSync(path.join(PROTO, 'game.js'), 'utf8');
  const ver = (src.match(/const GAME_VERSION = '(v[\d.]+)';/) || [])[1];
  assert.ok(ver, '应读取到 GAME_VERSION');
  assert.ok(sw.includes("const CACHE = 'dge-shell-" + ver + "';"), '缓存名应绑定版本号');
  assert.ok(sw.includes("caches.keys()"), 'activate 应枚举旧缓存');
  assert.ok(sw.includes('k !== CACHE') && sw.includes('caches.delete(k)'), 'activate 应删除旧版本壳缓存');
  assert.ok(sw.includes('self.skipWaiting()'), 'install 应跳过等待立即生效');
  assert.ok(sw.includes('self.clients.claim()'), 'activate 后应接管已打开页面');
  // install / activate / fetch 三个生命周期监听齐全
  assert.ok(sw.includes("addEventListener('install'") && sw.includes("addEventListener('activate'") && sw.includes("addEventListener('fetch'"));

  // 用假 self / caches 真跑一遍 install → activate，确认旧版本壳缓存被删除且当前壳预缓存。
  const listeners = {};
  const opened = [];
  const deleted = [];
  const current = 'dge-shell-' + ver;
  const fakeCaches = {
    open: async name => { opened.push(name); return { addAll: async list => { opened.push(list); }, put: async () => {} }; },
    keys: async () => [current, 'dge-shell-v0.43', 'dge-shell-v0.53'],
    delete: async k => { deleted.push(k); return true; },
    match: async () => null,
  };
  let claimed = false;
  let skipped = false;
  const fakeSelf = {
    addEventListener: (type, fn) => { listeners[type] = fn; },
    skipWaiting: async () => { skipped = true; },
    clients: { claim: async () => { claimed = true; } },
    location: { origin: 'https://example.test' },
  };
  vm.runInNewContext(sw, {
    self: fakeSelf, caches: fakeCaches, URL, Response,
    fetch: async () => ({ status: 200, clone() { return this; } }),
  });
  assert.ok(listeners.install && listeners.activate && listeners.fetch, '三个生命周期监听都应注册');
  let work;
  listeners.install({ waitUntil: p => { work = p; } });
  await work;
  assert.ok(skipped, 'install 应调用 skipWaiting');
  assert.ok(opened.some(x => x === current), 'install 应打开当前版本缓存');
  assert.ok(opened.some(x => Array.isArray(x) && x.includes('./game.js') && x.includes('./manifest.webmanifest')), 'install 应预缓存页面壳资源');
  work = null;
  listeners.activate({ waitUntil: p => { work = p; } });
  await work;
  assert.ok(claimed, 'activate 应调用 clients.claim');
  assert.ok(!deleted.includes(current), '不应删除当前版本缓存');
  assert.ok(deleted.includes('dge-shell-v0.43') && deleted.includes('dge-shell-v0.53'), '旧版本壳缓存应全部删除');
});

test('package.json：零依赖脚本 check / test / snapshots:update 可直接执行', () => {
  const pkgPath = path.join(ROOT, 'package.json');
  assert.ok(fs.existsSync(pkgPath), '应存在 package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  assert.equal(pkg.private, true);
  assert.equal(pkg.scripts.check, 'node --check prototype/game.js');
  assert.equal(pkg.scripts.test, 'node --test test/');
  assert.equal(pkg.scripts['snapshots:update'], 'node scripts/update-render-snapshots.cjs');
  assert.ok(!pkg.dependencies && !pkg.devDependencies, '脚本应零外部依赖');
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'update-render-snapshots.cjs')), '快照更新脚本文件应存在');
  assert.ok(fs.existsSync(path.join(ROOT, 'test', 'golden', 'render-snapshots.json')), '视觉快照 golden 应存在');
  for (const name of Object.keys(pkg.scripts)) {
    assert.ok(typeof pkg.scripts[name] === 'string' && pkg.scripts[name].includes('node '), name + ' 脚本应直接调用 node');
  }
});

test('CI：Node 20 / 22 矩阵，走 npm run check 与 npm test', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  assert.ok(ci.includes('matrix:'), 'CI 应使用矩阵');
  assert.ok(ci.includes('node-version: [20.x, 22.x]'), 'CI 应覆盖 Node 20 与 22');
  assert.ok(ci.includes('matrix.node-version'), 'setup-node 应读取矩阵版本');
  assert.ok(ci.includes('actions/checkout@v4') && ci.includes('actions/setup-node@v4'));
  assert.ok(ci.includes('npm run check'), 'CI 应执行 npm run check');
  assert.ok(ci.includes('npm test'), 'CI 应执行 npm test');
  assert.ok(ci.includes('branches: [main]') && ci.includes('pull_request:'), 'CI 应在 main 推送与 PR 时触发');
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.check, 'node --check prototype/game.js');
  assert.equal(pkg.scripts.test, 'node --test test/');
});
