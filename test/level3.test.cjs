'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, STEP } = require('./harness.cjs');

function enterLab(api, { keepEnemy = -1 } = {}) {
  api.loadLevel(2);
  for (const e of api.enemies) e.dead = true;
  if (keepEnemy >= 0) api.enemies[keepEnemy].dead = false;
  assert.equal(api.level.id, 'level-3');
}

test('第三关数据通过自检，带激光栅栏、悬浮警戒球与出口', () => {
  const api = loadGame();
  api.loadLevel(2);
  assert.equal(api.level.id, 'level-3');
  assert.equal(api.level.name, '第三关 · 无声研究所');
  assert.deepEqual(Array.from(api.validateLevel(api.level)), []);
  assert.ok(api.level.lasers.length >= 2);
  assert.ok(api.level.enemies.some(e => e.type === 'drone'));
  assert.ok(api.level.exitX > api.level.spawn.x);
});

test('激光栅栏按周期切换，开启时碰到扣血、关闭时安全', () => {
  const api = loadGame();
  enterLab(api);

  const laser = api.level.lasers[0];
  assert.equal(api.laserPhase(laser, 0.1), 'on');
  assert.equal(api.laserPhase(laser, laser.onTime + 0.2), 'off');
  assert.equal(api.laserPhase(laser, laser.period - 0.1), 'warn');

  // 开局第一根激光处于开启状态：站上去会掉血。
  api.player.x = laser.x;
  api.player.y = 650;
  api.player.invuln = 0;
  settle(api, 0.3);
  assert.ok(api.player.hp < api.player.maxHp, '开启的激光应扣血');

  // 第二根在开局处于关闭状态：站在同一位置不会掉血。
  const api2 = loadGame();
  enterLab(api2);
  const offLaser = api2.level.lasers[1];
  api2.player.x = offLaser.x;
  api2.player.y = 650;
  api2.player.invuln = 0;
  settle(api2, 0.3);
  assert.equal(api2.player.hp, api2.player.maxHp, '关闭的激光不应伤人');
});

test('悬浮警戒球会贴向玩家并发射可躲的子弹', () => {
  const api = loadGame();
  enterLab(api, { keepEnemy: 0 });

  const drone = api.enemies[0];
  assert.equal(drone.type, 'drone');
  api.player.x = drone.x - 220;
  api.player.y = 650;
  const startX = drone.x;
  const startY = drone.y;

  settle(api, 1);
  assert.ok(drone.x < startX - 10, '应朝玩家方向水平移动');
  assert.notEqual(drone.y, startY, '应缓慢调整高度');

  // 第一发在 1.8 秒冷却 + 0.45 秒预警后射出，此时子弹还没飞到玩家身上。
  settle(api, 1.4);
  const shots = api.bullets.filter(b => !b.friendly && b.color === '#a9eee3');
  assert.ok(shots.length >= 1, '警戒球应开火');
  assert.ok(shots.every(b => b.vx < 0), '子弹应朝玩家方向飞');
});

test('第三关走到出口即完成，不会触发 Boss 战', () => {
  const api = loadGame();
  enterLab(api);

  api.player.x = api.level.arena.left + 30;
  api.player.y = 650;
  settle(api, 0.3);
  assert.equal(api.bossArena.active, false, '没有配 Boss 的关卡不应触发战场');
  assert.equal(api.boss, null);

  api.player.x = api.level.exitX + 10;
  settle(api, 1.6);
  assert.equal(api.state, 'win');
});

test('激光与出口配置错误会被自检报出来', () => {
  const api = loadGame();
  const bad = JSON.parse(JSON.stringify(api.level1));

  bad.lasers = [{ x: -10, y1: 650, y2: 500, period: 0, onTime: 5 }];
  bad.exitX = 0;

  const errors = api.validateLevel(bad);
  assert.ok(errors.some(e => e.includes('激光 0 高度颠倒')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('激光 0 超出关卡宽度')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('激光 0 周期非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('激光 0 开启时长非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('出口位置非法')), errors.join(' / '));
});

test('激光照亮测试不影响关卡推进：第三关从入口跑到出口全程可结算', () => {
  const api = loadGame();
  enterLab(api);
  for (const c of api.checkpoints) c.active = true;

  api.player.x = api.level.exitX + 4;
  api.player.y = 650;
  api.update(STEP);
  assert.ok(api.winTimer > 0);

  settle(api, 1.4);
  assert.equal(api.state, 'win');
  const raw = JSON.parse(api.storage.getItem('dge.save.v1'));
  assert.ok(raw.progress.byLevel['level-3'] >= api.level.exitX);
});
