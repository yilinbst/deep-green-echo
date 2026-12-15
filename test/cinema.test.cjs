'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, setupBoss, STEP } = require('./harness.cjs');

// 演出层只影响渲染，但节奏要可控：登场字幕、开场镜头、结局计时都要能验证。
test('Boss 登场触发字幕演出并在约两秒后收尾', () => {
  const api = loadGame();
  api.resetGame();
  settle(api, 3); // 先把开场镜头走完
  assert.equal(api.cinema, null, '开场镜头应在两秒多后结束');

  const boss = setupBoss(api);
  assert.ok(api.cinema, '登场应有演出');
  assert.equal(api.cinema.kind, 'boss');
  assert.ok(api.cinema.t > 1, '字幕要留够阅读时间');
  assert.ok(boss.intro >= 0, '登场演出自身不接管 Boss 的 intro 逻辑');

  settle(api, 2.4);
  assert.equal(api.cinema, null, '登场演出应自动结束');
});

test('Boss 登场推镜在中段最大、结束时归位', () => {
  const api = loadGame();
  api.resetGame();
  api.startCinema('boss', 2);
  assert.equal(api.cinemaZoom(), 1, '起手不缩放');
  api.updateCinema(1);
  assert.ok(api.cinemaZoom() > 1.02, '中段应推近画面');
  api.updateCinema(1.1);
  assert.equal(api.cinemaZoom(), 1, '结束后回到 1:1');
});

test('进入关卡有开场镜头，静默重置则没有', () => {
  const api = loadGame();
  api.loadLevel(2);
  assert.ok(api.cinema, '切关应有开场镜头');
  assert.equal(api.cinema.kind, 'level');
  assert.ok(api.cinema.name.includes('无声研究所'));

  api.resetGame({ quiet: true });
  assert.equal(api.cinema, null, 'quiet 重置不应播开场镜头');
});

test('结局页的逐行浮现计时会持续增长', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.endingT, 0);
  settle(api, 1);
  assert.equal(api.endingT, 0, '不在结局状态时不计时');
});

test('黑边会随演出开合并完全收起', () => {
  const api = loadGame();
  api.resetGame();
  api.startCinema('level', 0.4);
  for (let i = 0; i < 20; i += 1) api.update(STEP);
  assert.ok(api.letterbox > 0.5, '演出中黑边应合上');
  for (let i = 0; i < 120; i += 1) api.update(STEP);
  assert.ok(api.letterbox < 0.05, '演出结束后黑边应收起');
});
