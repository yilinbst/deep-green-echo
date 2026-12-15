'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

function clearOthers(api, keep) {
  for (const e of api.enemies) if (e !== keep) e.dead = true;
}

test('第四关是白塔中枢，Boss 是双机护卫「门神」', () => {
  const api = loadGame();
  api.loadLevel(3);
  const lv = api.level;
  assert.equal(lv.id, 'level-4');
  assert.equal(lv.bossKind, 'gatekeeper');
  assert.ok(lv.bossName.includes('门神'), lv.bossName);
  const types = api.enemies.map(e => e.type);
  assert.ok(types.includes('shieldTrooper'), '应有盾牌兵');
  assert.ok(types.includes('sniperDrone'), '应有狙击无人机');
  assert.ok((lv.lasers || []).length > 0, '应有扫描警报');
});

test('盾牌兵：正面来弹只掉 1 点，背后射击吃满伤害', () => {
  const api = loadGame();
  api.loadLevel(3);
  const trooper = api.enemies.find(e => e.type === 'shieldTrooper');
  api.player.x = trooper.x + 300;
  api.player.y = 650;
  settle(api, 0.1);
  assert.equal(trooper.shieldFace, 1, '盾牌应朝向玩家');

  const before = trooper.hp;
  api.bullets.push({
    x: trooper.x + 20, y: trooper.y - 30, vx: -600, vy: 0,
    r: 4, life: 1, friendly: true, damage: 3, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  assert.equal(before - trooper.hp, 1, '正面只掉 1 点');

  const mid = trooper.hp;
  api.bullets.push({
    x: trooper.x - 20, y: trooper.y - 30, vx: 600, vy: 0,
    r: 4, life: 1, friendly: true, damage: 3, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  assert.equal(mid - trooper.hp, 3, '背后射击吃满伤害');
});

test('狙击无人机：预警结束后打出高速重弹', () => {
  const api = loadGame();
  api.loadLevel(3);
  const sniper = api.enemies.find(e => e.type === 'sniperDrone');
  clearOthers(api, sniper);
  api.player.x = sniper.x + 400;
  api.player.y = 650;
  sniper.cd = 0;
  settle(api, 0.05);
  assert.ok(sniper.tele > 0, '应进入预警');

  let shot = null;
  for (let i = 0; i < 120 && !shot; i += 1) {
    api.update(STEP);
    shot = api.bullets.find(b => !b.friendly);
  }
  assert.ok(shot, '预警结束应开火');
  assert.equal(shot.damage, 2);
  assert.ok(Math.hypot(shot.vx, shot.vy) > 1500, '狙击弹应高速');
});

test('门神：只有收起护盾的一侧吃满伤害，出招会换边', () => {
  const api = loadGame();
  api.loadLevel(3);
  const boss = setupBoss(api);
  assert.equal(boss.bossKind, 'gatekeeper');
  assert.equal(boss.exposedSide, -1);
  boss.hp = 60;

  api.bullets.push({
    x: boss.x - 60, y: boss.y - 150, vx: -600, vy: 0,
    r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  const exposedLoss = 60 - boss.hp;

  const mid = boss.hp;
  api.bullets.push({
    x: boss.x + 60, y: boss.y - 150, vx: 600, vy: 0,
    r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  const shieldedLoss = mid - boss.hp;

  assert.ok(exposedLoss >= 2, '暴露侧应吃满伤害，实际 ' + exposedLoss);
  assert.equal(shieldedLoss, 1, '护盾侧只掉 1 点');

  api.startBossAttack(boss);
  assert.equal(boss.exposedSide, 1, '出招后护盾应换到另一侧');
});

test('扫描射线会在落点生成竖直伤害柱', () => {
  const api = loadGame();
  api.loadLevel(3);
  const boss = setupBoss(api);
  boss.attack = 'scan';
  boss.action = 'tele';
  boss.actionT = 0.005;
  boss.scanX = 4000;

  api.bossUpdate(boss, STEP);
  const scan = api.hazards.find(h => h.kind === 'scanColumn');
  assert.ok(scan, '应生成扫描柱');
  assert.equal(scan.x, 4000);

  api.player.x = scan.x;
  api.player.y = 650;
  api.player.hp = 5;
  api.player.invuln = 0;
  api.updateHazards(STEP);
  assert.equal(api.player.hp, 3, '站在扫描柱里扣 2 格');
});
