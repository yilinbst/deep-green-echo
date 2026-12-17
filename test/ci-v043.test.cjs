'use strict';

// v0.43 工程收尾：素材加载失败重试、Service Worker 离线缓存与 CI 配置。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');

function makeFakeImage(failTimes, failMatch) {
  const attempts = [];
  class FakeImage {
    constructor() {
      this._src = '';
      this.tries = 0;
      this.onload = null;
      this.onerror = null;
    }
    set src(v) {
      this._src = v;
      attempts.push(v);
      this.tries += 1;
      const shouldFail = (!failMatch || failMatch(v)) && this.tries <= failTimes;
      if (shouldFail) {
        if (this.onerror) this.onerror();
      } else if (this.onload) {
        this.onload();
      }
    }
    get src() { return this._src; }
  }
  FakeImage.attempts = attempts;
  return FakeImage;
}

test('素材加载失败自动重试：两次失败后第三次成功，进度只记一次', () => {
  const Fake = makeFakeImage(2, v => v.indexOf('bg-level1') >= 0);
  const api = loadGame({ Image: Fake });
  const totalBefore = api.assetProgress.total;
  const doneBefore = api.assetProgress.done;
  api.ensureSceneArt('level-1');
  const mine = Fake.attempts.filter(u => u.indexOf('bg-level1') >= 0);
  assert.equal(mine.length, 3, '初始请求 + 2 次重试');
  assert.equal(mine[0], 'assets/bg-level1.webp');
  assert.ok(mine[1].includes('retry=1'));
  assert.ok(mine[2].includes('retry=2'));
  assert.equal(api.assetProgress.total, totalBefore + 1);
  assert.equal(api.assetProgress.done, doneBefore + 1);
  assert.equal(api.imageRetries, 2);
  assert.ok(api.sceneArt['level-1'], '重试成功后图片应正常写入场景缓存');
});

test('素材持续失败：重试 2 次后放弃并标记完成，不抛错', () => {
  const Fake = makeFakeImage(99, v => v.indexOf('bg-level1') >= 0);
  const api = loadGame({ Image: Fake });
  const totalBefore = api.assetProgress.total;
  const doneBefore = api.assetProgress.done;
  api.ensureSceneArt('level-1');
  const mine = Fake.attempts.filter(u => u.indexOf('bg-level1') >= 0);
  assert.equal(mine.length, 3);
  assert.equal(api.assetProgress.total, totalBefore + 1);
  assert.equal(api.assetProgress.done, doneBefore + 1, '失败也计入完成，避免进度条卡住');
  assert.equal(api.imageRetries, 2);
  assert.equal(api.sceneArt['level-1'], undefined, '缺图时保持回退程序化分支');
});

test('CI 与离线缓存配置：workflow 跑语法检查与全量测试，Service Worker 注册与缓存策略存在', () => {
  const ci = fs.readFileSync(path.join(ROOT, '.github/workflows/ci.yml'), 'utf8');
  assert.ok(ci.includes('npm run check') || ci.includes('node --check prototype/game.js'), 'CI 应做语法检查');
  assert.ok(ci.includes('npm test') || ci.includes('node --test test/'), 'CI 应跑全量回归测试');
  assert.ok(ci.includes('actions/checkout@v4') && ci.includes('actions/setup-node@v4'));

  const swPath = path.join(ROOT, 'prototype/sw.js');
  assert.ok(fs.existsSync(swPath), '应存在离线缓存 Service Worker');
  const sw = fs.readFileSync(swPath, 'utf8');
  for (const key of ["addEventListener('install'", "addEventListener('activate'", "addEventListener('fetch'", 'caches.match', 'skipWaiting']) {
    assert.ok(sw.includes(key), 'sw.js 应包含 ' + key);
  }
  const src = fs.readFileSync(path.join(ROOT, 'prototype/game.js'), 'utf8');
  assert.ok(src.includes("register('./sw.js')"), '游戏应在 http(s) 下注册 Service Worker');
  assert.ok(src.includes('IMAGE_RETRIES'), '应保留重试次数配置');
});
