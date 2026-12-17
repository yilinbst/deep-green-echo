'use strict';

// v0.56 真实浏览器 E2E 与移动端性能基准：零依赖 CDP 驱动、脚本接线、场景表与 CI 产物约定。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { loadGame } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');
const driver = require('../scripts/browser-driver.cjs');
const e2e = require('../scripts/e2e.cjs');
const perf = require('../scripts/perf-bench.cjs');

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
  });
}

test('浏览器驱动：CHROME_PATH 识别、静态服务与路径穿越防护、零外部依赖', async () => {
  assert.equal(driver.findBrowser({ CHROME_PATH: '/definitely/not/exist/chrome' }), null, '无效 CHROME_PATH 应返回 null');
  assert.equal(driver.findBrowser({ CHROME_PATH: process.execPath }), process.execPath, '有效 CHROME_PATH 应原样返回');
  const found = driver.findBrowser({});
  assert.ok(found === null || typeof found === 'string', '默认探测应返回路径或 null（无浏览器环境不强制失败）');

  const server = await driver.startStaticServer(PROTO);
  try {
    const index = await httpGet(server.url + 'index.html');
    assert.equal(index.status, 200);
    assert.match(index.headers['content-type'], /text\/html/);
    assert.ok(index.body.toString('utf8').includes('game.js'), '静态服务应返回真实页面');
    const atlas = await httpGet(server.url + 'assets/atlas-hero.webp');
    assert.equal(atlas.status, 200);
    assert.equal(atlas.headers['content-type'], 'image/webp');
    const missing = await httpGet(server.url + 'assets/not-exist.webp');
    assert.equal(missing.status, 404);
    const escaped = await httpGet(server.url + '..%2fpackage.json');
    assert.ok(escaped.status === 403 || escaped.status === 404, '不应越出根目录读取外部文件：' + escaped.status);
  } finally {
    await server.close();
  }
});

test('脚本接线：package.json 新增 e2e / perf 零依赖脚本，三个脚本语法有效', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.e2e, 'node scripts/e2e.cjs');
  assert.equal(pkg.scripts.perf, 'node scripts/perf-bench.cjs');
  assert.ok(!pkg.dependencies && !pkg.devDependencies, 'E2E 与性能基准应继续保持零外部依赖');
  for (const name of ['scripts/browser-driver.cjs', 'scripts/e2e.cjs', 'scripts/perf-bench.cjs']) {
    const file = path.join(ROOT, name);
    assert.ok(fs.existsSync(file), '缺少脚本：' + name);
    assert.doesNotThrow(() => execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' }), name + ' 语法应有效');
  }
});

test('E2E 场景表与游戏数据一致：六台 Boss 22 招全覆盖，场景名与报告契约齐全', () => {
  const api = loadGame();
  assert.equal(e2e.BOSS_KINDS.length, 6, '应覆盖六台 Boss');
  let moves = 0;
  for (const kind of e2e.BOSS_KINDS) {
    const gameMoves = Object.keys(api.bossMoveArt[kind]).sort();
    const e2eMoves = [...e2e.BOSS_MOVES[kind]].sort();
    assert.deepEqual(e2eMoves, gameMoves, kind + ' 的 E2E 招式表应与 BOSS_MOVE_ART 一致');
    moves += e2eMoves.length;
  }
  assert.equal(moves, 22, 'E2E 应覆盖六台 Boss 共 22 种招式');

  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'e2e.cjs'), 'utf8');
  for (const name of ['title-load', 'title-enter', 'keyboard-controls', 'weapon-switch-lazy', 'six-levels-boss-frames', 'pause-resume', 'battle-canvas-nonblank']) {
    assert.ok(src.includes(`name: '${name}'`), '缺少 E2E 场景：' + name);
  }
  assert.ok(src.includes('--require-browser'), 'E2E 应支持 CI 强制要求浏览器');
  assert.ok(src.includes('e2e-report.json'), 'E2E 应输出 JSON 报告');
  assert.ok(src.includes('launchBrowser') && src.includes('startStaticServer'), 'E2E 应复用浏览器驱动与静态服务');
});

test('移动端性能基准：横屏档位、CPU 降速、Long Task 采样与门槛配置', () => {
  assert.equal(driver.MOBILE_VIEWPORT.width, 844);
  assert.equal(driver.MOBILE_VIEWPORT.height, 390);
  assert.equal(driver.MOBILE_VIEWPORT.deviceScaleFactor, 2);
  assert.equal(driver.MOBILE_VIEWPORT.mobile, true);
  assert.equal(perf.CPU_THROTTLE, 4, '应使用 4 倍 CPU 降速模拟中端手机');
  assert.ok(perf.EXPLORE_MS >= 2000 && perf.BOSS_MS >= 3000, '采样时长应足够稳定');

  const src = fs.readFileSync(path.join(ROOT, 'scripts', 'perf-bench.cjs'), 'utf8');
  for (const needle of ['MOBILE_VIEWPORT', 'setCpuThrottle', 'longtask', 'PerformanceObserver', 'perf-report.json', 'PERF_MIN_FPS', 'PERF_MAX_P95', '--require-browser']) {
    assert.ok(src.includes(needle), '性能基准脚本应包含：' + needle);
  }
  assert.ok(src.includes('title-requests') && src.includes('boss-fps'), '应包含首屏与 Boss 战门槛');
});

test('CI 与产物：新增真实浏览器 E2E job，上传截图 / 报告，产物目录不入库', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
  assert.ok(ci.includes('e2e:'), 'CI 应新增 e2e job');
  assert.ok(ci.includes('npm run e2e -- --require-browser'), 'CI 应强制要求浏览器并跑 E2E');
  assert.ok(ci.includes('npm run perf -- --require-browser'), 'CI 应跑移动端性能基准');
  assert.ok(ci.includes('actions/upload-artifact@v4'), 'CI 应上传 E2E 产物');
  assert.ok(ci.includes('test/e2e/artifacts/'), 'CI 上传路径应为 E2E 产物目录');
  assert.ok(ci.includes('matrix:') && ci.includes('node-version: [20.x, 22.x]'), '原有 Node 20 / 22 矩阵 job 应保留');

  const ignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.ok(ignore.split(/\r?\n/).includes('test/e2e/artifacts/'), '.gitignore 应忽略 E2E 运行产物');
});
