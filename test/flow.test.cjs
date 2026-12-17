'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

test('检查点激活时补满生命与弹药', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = 1650;
  api.player.y = 650;
  api.player.hp = 2;

  settle(api, 0.2);

  assert.equal(api.checkpoints[0].active, true);
  assert.equal(api.player.hp, api.player.maxHp);
});

test('击杀 Boss 会清理残留危险、标记通关并进入结算', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.hazards.push({ kind: 'wave', x: 3700, speed: 0, life: 1, max: 1, hit: false });

  api.bullets.push({
    x: boss.x, y: boss.y - 130,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 1, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  assert.ok(api.bossReward, '击破 Boss 应先弹出三选一强化');
  api.chooseBossReward(0);

  assert.equal(boss.dead, true);
  assert.equal(api.bossArena.cleared, true);
  assert.equal(api.hazards.length, 0, 'Boss 死亡应清空 hazard');
  assert.ok(api.winTimer > 0, '选完奖励后应开始通关计时');

  for (let i = 0; i < 120; i += 1) api.update(STEP);
  assert.equal(api.state, 'win');
});

test('重开会清空 Boss、危险与战场状态', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });
  api.executeBossAttack(Object.assign(boss, { attack: 'quakeRain', rainTargets: [3470, 3650, 3830] }));
  assert.ok(api.hazards.length > 0);

  api.resetGame();

  assert.equal(api.state, 'play');
  assert.equal(api.boss, null);
  assert.equal(api.bossArena.active, false);
  assert.equal(api.bossArena.cleared, false);
  assert.equal(api.hazards.length, 0);
  assert.equal(api.beams.length, 0);
  assert.equal(api.winTimer, 0);
  assert.equal(api.player.hp, api.player.maxHp);
});
