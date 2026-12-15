'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

function hold(api, keys, seconds) {
  for (const k of keys) api.keys[k] = true;
  settle(api, seconds);
  for (const k of keys) api.keys[k] = false;
}

test('第五关是俯视关：两轴世界、取消跳跃与姿态', () => {
  const api = loadGame();
  api.loadLevel(4);
  assert.equal(api.isTopdown(), true);
  assert.equal(api.level.mode, 'topdown');
  assert.equal(api.levelHeight(), 1600);
  assert.equal(api.player.h, 44, '俯视关用更小的碰撞盒');

  api.tryJump();
  settle(api, 0.1);
  assert.equal(api.player.onGround, true, '俯视关不应离地');
  assert.equal(api.player.vy, 0, '俯视关没有重力速度');

  api.cycleStance();
  assert.equal(api.player.stance, 'stand', '俯视关不切姿态');
});

test('俯视关八方向移动：A/D 走横轴，W/S 走纵轴', () => {
  const api = loadGame();
  api.loadLevel(4);
  const { x, y } = { x: api.player.x, y: api.player.y };

  hold(api, ['right'], 0.2);
  assert.ok(api.player.x > x + 30, '按 D 应向右移动');

  const mid = { x: api.player.x, y: api.player.y };
  hold(api, ['down'], 0.2);
  assert.ok(api.player.y > mid.y + 30, '按 S 应向下移动');

  hold(api, ['up'], 0.2);
  assert.ok(api.player.y < mid.y + 30, '按 W 应向上移动');

  const before = { x: api.player.x, y: api.player.y };
  hold(api, ['left', 'up'], 0.2);
  assert.ok(api.player.x < before.x && api.player.y < before.y, '斜向应同时改变两轴');
});

test('俯视关的墙体挡路，镜头两轴跟随', () => {
  const api = loadGame();
  api.loadLevel(4);
  const wall = api.blocks.find(b => b.x === 620 && b.y === 700);
  api.player.x = 540;
  api.player.y = 760;
  hold(api, ['right'], 0.6);
  assert.ok(api.player.x <= wall.x - api.player.w / 2 + 1, '应被墙挡住，实际 x = ' + api.player.x);

  api.player.x = 180;
  api.player.y = 1200;
  settle(api, 0.5);
  assert.ok(api.camera.y > 0, '镜头应跟随到纵轴中段');
});

test('环形孵化心：只有核心吃满伤害，外壳只掉 1 点', () => {
  const api = loadGame();
  api.loadLevel(4);
  const boss = setupBoss(api, { phase: 1, hp: 80 });
  assert.equal(boss.bossKind, 'hatchery');
  assert.equal(boss.x, api.bossArena.cx);

  const coreY = boss.y - boss.h / 2;
  api.bullets.push({
    x: boss.x, y: coreY, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 1, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  const coreLoss = 80 - boss.hp;
  assert.ok(coreLoss >= 2, '核心至少吃 2 点，实际 ' + coreLoss);

  const before = boss.hp;
  api.bullets.push({
    x: boss.x + 110, y: coreY, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  assert.equal(before - boss.hp, 1, '外壳只掉 1 点');
});

test('环形孵化心会环形射击并投放增援', () => {
  const api = loadGame();
  api.loadLevel(4);
  const boss = setupBoss(api, { phase: 1, hp: 120 });

  boss.attack = 'spray';
  boss.action = 'tele';
  boss.actionT = 0.005;
  api.bossUpdate(boss, STEP);
  const spray = api.bullets.filter(b => !b.friendly).length;
  assert.equal(spray, 12, '一阶段环形弹应为 12 发');

  api.bullets.length = 0;
  boss.attack = 'summon';
  boss.action = 'tele';
  boss.actionT = 0.005;
  api.bossUpdate(boss, STEP);
  const minions = api.enemies.filter(e => e.minion && !e.dead).length;
  assert.ok(minions > 0, '应召出增援');
  assert.ok(minions <= api.minionCap, '增援不超过上限');
});

test('俯视关的敌人会朝玩家靠近或射击', () => {
  const api = loadGame();
  api.loadLevel(4);
  const walker = api.enemies.find(e => e.type === 'walker');
  const spitter = api.enemies.find(e => e.type === 'spitter');
  api.player.x = walker.x;
  api.player.y = walker.y + 200;

  const x0 = walker.x, y0 = walker.y;
  settle(api, 0.3);
  assert.ok(walker.x !== x0 || walker.y !== y0, '近战敌人应在平面内靠近玩家');

  spitter.cd = 0;
  spitter.tele = 0;
  settle(api, 0.1);
  assert.ok(spitter.tele > 0, '远程敌人应进入预警');
});
