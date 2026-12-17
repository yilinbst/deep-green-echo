'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

// 第二关战场：玩家放在左侧，Boss 在右侧，避免开场就重叠。
function setupIronchew(api, opts) {
  api.loadLevel(1);
  const boss = setupBoss(api, opts);
  api.player.x = api.bossArena.left + 80;
  api.player.y = 650;
  api.player.invuln = 0;
  return boss;
}

test('第二关生成铁啮，第一关仍是回响救援机', () => {
  const api = loadGame();

  const iron = setupIronchew(api);
  assert.equal(iron.bossKind, 'ironchew');
  assert.equal(api.level.bossName, '隧道掘进机「铁啮」');
  assert.equal(iron.maxHp, 90);
  assert.equal(iron.w, 190);
  assert.equal(iron.h, 150);

  api.loadLevel(0);
  const resonator = setupBoss(api);
  assert.equal(resonator.bossKind, 'resonator');
  assert.equal(api.level.bossName, '回响救援机');
  assert.equal(resonator.maxHp, 100);
});

test('铁啮起手第一招是钻头突进，方向锁定玩家一侧', () => {
  const api = loadGame();
  const boss = setupIronchew(api);

  boss.action = 'idle';
  boss.actionT = 0;
  api.bossUpdate(boss, STEP);

  assert.equal(boss.attack, 'drill');
  assert.equal(boss.action, 'tele');
  assert.ok(boss.actionT > 0, '应有预警时间');
  assert.equal(boss.chargeDir, -1, '玩家在左侧，钻头应朝左');

  const beforeX = boss.x;
  boss.actionT = 0;
  api.bossUpdate(boss, STEP);
  assert.ok(boss.charging > 0, '预警结束应进入突进');

  api.bossUpdate(boss, STEP);
  assert.ok(boss.x < beforeX, '突进时应朝锁定方向移动');
});

test('钻头撞到战场边界后进入过热，不再继续移动', () => {
  const api = loadGame();
  const boss = setupIronchew(api);

  boss.x = api.bossArena.left + 130;
  boss.chargeDir = -1;
  boss.charging = 0.5;
  boss.action = 'recover';
  boss.actionT = 0.6;
  api.player.x = api.bossArena.right - 60;
  api.player.y = 650;

  for (let i = 0; i < 60 && boss.charging > 0; i += 1) api.bossUpdate(boss, STEP);

  assert.equal(boss.charging, 0);
  assert.equal(boss.x, api.bossArena.left + 110, '应被夹在战场边界内');
  assert.equal(boss.action, 'recover');
  assert.ok(boss.vulnerable > 0, '撞墙后应给反击窗口');
  assert.ok(api.toastText.includes('钻头卡入边界'), api.toastText);
});

test('钻头是低位判定：跳起可越过，蹲伏仍会被撞到', () => {
  // 跳起：脚底高于钻头盒顶部，正面穿过也不会掉血。
  const api = loadGame();
  const boss = setupIronchew(api);
  api.player.x = boss.x - 130;
  api.player.y = boss.y - 120;
  api.player.invuln = 0;
  boss.chargeDir = -1;
  boss.charging = 0.6;

  const hp0 = api.player.hp;
  for (let i = 0; i < 90 && boss.charging > 0; i += 1) api.bossUpdate(boss, STEP);
  assert.equal(api.player.hp, hp0, '跳起应完全避开钻头');
  assert.equal(boss.charging, 0, '突进仍应在边界结束');

  // 蹲伏高度仍在钻头判定带内。
  const api2 = loadGame();
  const boss2 = setupIronchew(api2);
  api2.player.x = boss2.x - 130;
  api2.player.y = 650;
  api2.player.invuln = 0;
  api2.applyStance('crouch');
  boss2.chargeDir = -1;
  boss2.charging = 0.6;

  const crouchHp = api2.player.hp;
  for (let i = 0; i < 30 && boss2.charging > 0; i += 1) api2.bossUpdate(boss2, STEP);
  assert.ok(api2.player.hp <= crouchHp - 2, '蹲伏应被钻头撞中');
});

test('被钻头正面撞到扣 2 格', () => {
  const api = loadGame();
  const boss = setupIronchew(api);

  api.player.x = boss.x - 130;
  api.player.y = 650;
  api.player.invuln = 0;
  boss.chargeDir = -1;
  boss.charging = 0.6;

  const hp0 = api.player.hp;
  for (let i = 0; i < 30; i += 1) api.bossUpdate(boss, STEP);

  assert.ok(api.player.hp <= hp0 - 2, '钻头命中应扣 2 格，实际剩 ' + api.player.hp);
  assert.equal(boss.charging, 0, '命中后应停止突进');
});

test('落石：一阶段三块、二阶段五块，砸地会伤人', () => {
  const api = loadGame();
  const boss = setupIronchew(api);

  boss.patternIndex = 1;
  boss.action = 'idle';
  boss.actionT = 0;
  api.bossUpdate(boss, STEP);
  assert.equal(boss.attack, 'rockfall');
  assert.equal(boss.action, 'tele');

  boss.actionT = 0;
  api.bossUpdate(boss, STEP);
  const rocks = api.hazards.filter(h => h.kind === 'rock');
  assert.equal(rocks.length, 3, '一阶段应掉三块落石');
  assert.equal(boss.action, 'recover');
  assert.ok(boss.vulnerable > 0, '落石后应给反击窗口');

  api.player.x = rocks[0].x;
  api.player.y = 650;
  api.player.invuln = 0;
  const hp0 = api.player.hp;
  for (let i = 0; i < 80; i += 1) api.updateHazards(STEP);
  assert.ok(api.player.hp < hp0, '落石砸中应扣血');
  assert.equal(api.hazards.filter(h => h.kind === 'rock').length, 0, '落石落地后应清掉');

  // 二阶段同招更密。
  api.loadLevel(1);
  const phase2 = setupBoss(api, { phase: 2 });
  phase2.patternIndex = 1;
  phase2.action = 'idle';
  phase2.actionT = 0;
  api.bossUpdate(phase2, STEP);
  assert.equal(phase2.attack, 'rockfall');
  phase2.actionT = 0;
  api.bossUpdate(phase2, STEP);
  assert.equal(api.hazards.filter(h => h.kind === 'rock').length, 5, '二阶段应掉五块落石');
});

test('铁啮半血进入二阶段并取消突进', () => {
  const api = loadGame();
  const boss = setupIronchew(api);

  boss.hp = boss.maxHp * 0.4;
  boss.charging = 0.6;
  api.bossUpdate(boss, STEP);

  assert.equal(boss.phase, 2);
  assert.equal(boss.charging, 0, '阶段转换应打断突进');
  assert.equal(boss.action, 'idle');
  assert.ok(boss.vulnerable > 0);
  assert.ok(api.toastText.includes('钻头过热'), api.toastText);
});

test('击杀铁啮进入结算，通关后推进到第三关', () => {
  const api = loadGame();
  const boss = setupIronchew(api, { hp: 2 });

  api.bullets.push({
    x: boss.x, y: boss.y - 96,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  api.chooseBossReward(0);

  assert.equal(boss.dead, true);
  assert.equal(api.bossArena.cleared, true);
  assert.ok(api.winTimer > 0);

  settle(api, 2.1);
  assert.equal(api.state, 'win');

  assert.equal(api.advanceLevel(), true);
  assert.equal(api.levelIndex, 2);
  assert.equal(api.level.id, 'level-3');
  assert.equal(api.state, 'play');
});
