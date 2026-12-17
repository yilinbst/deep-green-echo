'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, STEP } = require('./harness.cjs');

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

test('主角动作帧按状态切换，受击与翻滚优先级最高', () => {
  const api = loadGame();
  api.resetGame();
  const p = api.player;
  Object.assign(p, { vx: 0, onGround: true, stance: 'stand', rollTime: 0, hurtT: 0 });
  assert.equal(api.heroFrameName(p), 'stand');

  p.vx = 200;
  assert.ok(['runA', 'runB'].includes(api.heroFrameName(p)), '跑动应切到两帧之一');
  p.vx = 0;

  p.onGround = false;
  assert.equal(api.heroFrameName(p), 'jump');
  p.onGround = true;

  p.stance = 'crouch';
  assert.equal(api.heroFrameName(p), 'crouch');
  p.stance = 'prone';
  assert.equal(api.heroFrameName(p), 'prone');

  p.rollTime = 0.3;
  assert.equal(api.heroFrameName(p), 'roll');
  p.hurtT = 0.2;
  assert.equal(api.heroFrameName(p), 'hurt', '受击应压过翻滚与姿态');
});

test('受击写入仰身计时并自动回落，无 DOM 时动作帧与受击帧注册表为空', () => {
  const api = loadGame();
  api.resetGame();
  const p = api.player;
  assert.equal(Object.keys(api.heroFrames).length, 0);
  assert.equal(Object.keys(api.heroHits).length, 0);
  assert.equal(Object.keys(api.enemyHitArt).length, 0);
  assert.equal(Object.keys(api.bossHitArt).length, 0);
  p.invuln = 0;
  api.hurtPlayer(1);
  assert.ok(p.hurtT > 0.2 && p.hurtT <= 0.24, `hurtT=${p.hurtT}`);
  for (let i = 0; i < 20; i += 1) api.update(STEP);
  assert.equal(p.hurtT, 0, '仰身计时应在 0.24 秒内回落');
});

test('Boss 动作帧阶段映射：受击 > 硬直 > 蓄力 > 出招 > 待机', () => {
  const api = loadGame();
  const boss = setupBoss(api);
  assert.equal(api.bossPose(boss), 'idle');
  boss.action = 'tele';
  assert.equal(api.bossPose(boss), 'windup');
  boss.action = 'recover';
  assert.equal(api.bossPose(boss), 'strike');
  boss.charging = 0.5;
  boss.action = 'idle';
  assert.equal(api.bossPose(boss), 'strike');
  boss.charging = 0;
  boss.stagger = 1;
  assert.equal(api.bossPose(boss), 'stagger');
  boss.flash = 0.1;
  assert.equal(api.bossPose(boss), 'hit');
  assert.ok(api.bossHitK(boss) > 0.8 && api.bossHitK(boss) <= 1);
  // 无素材时六个 Boss 仍能安全绘制
  assert.doesNotThrow(() => api.drawWorld());
});

test('无 DOM 时六个 Boss 的动作帧与受击帧绘制不报错', () => {
  const api = loadGame();
  for (let i = 0; i < 6; i += 1) {
    api.resetGame();
    api.loadLevel(i);
    api.bossArena.active = true;
    api.spawnBoss();
    api.boss.intro = 0;
    api.boss.action = 'tele';
    api.boss.flash = 0.08;
    assert.doesNotThrow(() => api.drawWorld(), '关卡 ' + (i + 1) + ' Boss 绘制不应依赖位图');
  }
});

test('射击帧按站 / 跑 / 跳 / 蹲 / 卧切换，优先级低于受击与翻滚', () => {
  const api = loadGame();
  api.resetGame();
  const p = api.player;
  Object.assign(p, { vx: 0, onGround: true, stance: 'stand', rollTime: 0, hurtT: 0, firePose: 0 });
  assert.equal(api.heroFrameName(p), 'stand');
  p.firePose = 0.1;
  assert.equal(api.heroFrameName(p), 'fireStand');
  p.vx = 200;
  assert.equal(api.heroFrameName(p), 'fireRun');
  p.vx = 0;
  p.onGround = false;
  assert.equal(api.heroFrameName(p), 'fireJump');
  p.onGround = true;
  p.stance = 'crouch';
  assert.equal(api.heroFrameName(p), 'fireCrouch', '开火时蹲姿切独立蹲射帧');
  p.firePose = 0;
  assert.equal(api.heroFrameName(p), 'crouch', '不开火时回到蹲姿帧');
  p.firePose = 0.1;
  p.stance = 'prone';
  assert.equal(api.heroFrameName(p), 'fireProne', '开火时卧姿切独立卧射帧');
  p.firePose = 0;
  assert.equal(api.heroFrameName(p), 'prone', '不开火时回到卧姿帧');
  p.stance = 'stand';
  p.firePose = 0.1;
  p.rollTime = 0.2;
  assert.equal(api.heroFrameName(p), 'roll');
  p.hurtT = 0.1;
  assert.equal(api.heroFrameName(p), 'hurt');
});

test('开火写入射击姿态计时并自动回落，子弹与射速不变', () => {
  const api = loadGame();
  api.resetGame();
  const p = api.player;
  assert.equal(p.firePose, 0);
  api.shoot();
  assert.ok(p.firePose > 0.1 && p.firePose <= 0.16, `firePose=${p.firePose}`);
  assert.equal(api.bullets.length, 1, '射击帧只是表现层，不额外发弹');
  for (let i = 0; i < 15; i += 1) api.update(STEP);
  assert.equal(p.firePose, 0, '射击姿态计时应在 0.16 秒内回落');
});

test('Boss 逐帧动作键：蓄力 / 出招 / 突进，硬直与待机回退拆件姿态', () => {
  const api = loadGame();
  const boss = setupBoss(api);
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), null);
  boss.action = 'tele';
  boss.actionT = 0.5;
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xWindup');
  boss.flash = 0.1;
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xWindup', '受击瞬间保留动作帧键，只换高亮受击帧');
  boss.flash = 0;
  boss.action = 'recover';
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xStrike');
  boss.charging = 0.4;
  boss.action = 'idle';
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xStrike', '突进中也播出招帧');
  boss.charging = 0;
  boss.stagger = 1;
  boss.action = 'tele';
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), null, '硬直回退拆件姿态');
});

test('无 DOM 时逐帧动作位图注册表为空，出招突进与受击绘制仍安全', () => {
  const api = loadGame();
  for (let i = 0; i < 6; i += 1) {
    api.resetGame();
    api.loadLevel(i);
    api.bossArena.active = true;
    api.spawnBoss();
    api.boss.intro = 0;
    api.boss.action = 'recover';
    api.boss.charging = 0.4;
    api.boss.flash = 0.06;
    assert.doesNotThrow(() => api.drawWorld(), '关卡 ' + (i + 1) + ' Boss 出招帧缺图时应自动回退');
  }
  assert.equal(Object.keys(api.bossArt).length, 0);
});
