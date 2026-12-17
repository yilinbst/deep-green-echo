'use strict';

// 版本文档一致性：GAME_VERSION、头部注释、标题页、README 状态行、Service Worker 缓存名五处同步。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');

test('版本号五处一致：GAME_VERSION / 头部 / 标题 / README / sw 缓存名', () => {
  const src = fs.readFileSync(path.join(ROOT, 'prototype/game.js'), 'utf8');
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const sw = fs.readFileSync(path.join(ROOT, 'prototype/sw.js'), 'utf8');
  const m = src.match(/const GAME_VERSION = '(v[\d.]+)';/);
  assert.ok(m, 'game.js 应定义 GAME_VERSION');
  const version = m[1];
  assert.match(version, /^v\d+\.\d+$/, '版本号格式应为 vX.Y');
  assert.ok(src.split('\n')[0].includes(version), '头部注释首行应包含当前版本号');
  assert.ok(readme.includes('**' + version + '**'), 'README 当前状态行应包含当前版本号');
  assert.ok(sw.includes("dge-shell-" + version), 'Service Worker 缓存名应与版本号绑定');
  assert.ok(readme.includes('回归测试') && readme.includes('条'), 'README 应写明回归测试数量');

  const api = loadGame();
  assert.equal(api.version, version);
  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('灰盒可玩原型 ' + version)), '标题页应显示当前版本号');
});
