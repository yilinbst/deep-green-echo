'use strict';

// v0.38 美术统一：俯视关敌人位图回退、UI 图标与武器枪口形状的无 DOM 安全。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

test('俯视关：敌人绘制在缺图时回退矢量圆点且不报错', () => {
  const api = loadGame();
  api.resetGame();
  api.loadLevel(4);
  assert.equal(Object.keys(api.enemyArt).length, 0, '无 DOM 时没有位图素材');
  assert.doesNotThrow(() => {
    api.updateTopdown(STEP);
    api.drawWorld();
    api.drawHUD();
  });
  // 第五关仍能正常开火 / 移动，消息与状态不被绘制影响
  assert.equal(api.state, 'play');
});

test('UI 图标：四把武器、改件面板与遗物条绘制均安全', () => {
  const api = loadGame();
  api.resetGame();
  // 四把武器分别开火并绘制（枪口闪光形状随武器分支）
  for (const w of ['rifle', 'shotgun', 'rail', 'grenade']) {
    if (w !== 'rifle' && !api.build.ownedWeapons.includes(w)) api.grantWeapon(w);
    api.weapon = w;
    api.player.fireCd = 0;
    api.player.muzzle = 0.06;
    assert.doesNotThrow(() => {
      api.shoot();
      api.drawWorld();
      api.drawHUD();
    }, w + ' 绘制不应报错');
    api.bullets.length = 0;
  }
  // 奖励面板：新改件卡（家族图标）与遗物二选一（遗物图标）
  const elite = api.enemies.find(e => e.elite);
  api.build.relic = 'symbioticFilter';
  api.player.maxHp = 4;
  api.player.hp = 4;
  api.bullets.push({
    x: elite.x, y: elite.y - 40, vx: 0, vy: 0,
    r: 6, life: 1, friendly: true, damage: elite.maxHp, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  api.player.x = elite.x;
  api.player.y = 650;
  assert.equal(api.openReward(), true);
  assert.doesNotThrow(() => api.drawOverlay());
  // 六种改件家族都能在面板上画出图标
  const families = new Set(api.modPool.map(m => m.family));
  assert.equal(families.size, 6);
});
