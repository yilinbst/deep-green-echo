'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

// 位图主角是渐进增强：没有 DOM / 图片没加载时必须安静退回程序化剪影。
test('无 DOM 环境下位图主角不可用，绘制自动退回程序化剪影', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.heroArt.ready, false, 'Node 环境不该加载位图');
  assert.equal(api.heroArtOn, true, '开关默认打开，但没有素材时会走回退分支');
  assert.doesNotThrow(() => {
    api.update(STEP);
    api.drawPlayer();
  });
});

test('切换位图主角开关不会影响玩法状态', () => {
  const api = loadGame();
  api.resetGame();
  const hp = api.player.hp;
  api.heroArtOn = false;
  assert.equal(api.heroArtOn, false);
  assert.doesNotThrow(() => api.drawPlayer());
  api.heroArtOn = true;
  assert.equal(api.player.hp, hp, '只是画法开关，不该改数值');
});
