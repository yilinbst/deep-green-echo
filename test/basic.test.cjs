'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, STEP } = require('./harness.cjs');

test('跳跃峰值上升量落在 240-285 px', () => {
  const api = loadGame();
  api.resetGame();
  settle(api, 0.1);
  assert.equal(api.player.onGround, true);

  const startY = api.player.y;
  let peak = startY;
  api.tryJump();
  for (let i = 0; i < 90; i += 1) {
    api.update(STEP);
    peak = Math.min(peak, api.player.y);
  }
  const rise = startY - peak;
  assert.ok(rise > 240 && rise < 285, `跳跃高度 ${rise.toFixed(1)} px 超出预期`);
});

test('翻滚位移约 260 px，结束后回到站立', () => {
  const api = loadGame();
  api.resetGame();
  settle(api, 0.1);

  const x0 = api.player.x;
  api.roll();
  settle(api, 0.6);
  const dx = api.player.x - x0;

  assert.ok(dx > 230 && dx < 290, `翻滚位移 ${dx.toFixed(1)} px 超出预期`);
  assert.equal(api.player.stance, 'stand');
  assert.equal(api.player.h, 144);
});

test('翻滚中段有无敌帧', () => {
  const api = loadGame();
  api.resetGame();
  settle(api, 0.05);
  api.roll();

  // 0.5 秒翻滚推进到剩余 0.43 秒，正好进入 0.20-0.44 的无敌窗口
  for (let i = 0; i < 4; i += 1) api.update(STEP);
  const rt = api.player.rollTime;
  assert.ok(rt > 0.2 && rt < 0.44, `rollTime=${rt}`);

  const hp = api.player.hp;
  api.hurtPlayer(1);
  assert.equal(api.player.hp, hp, '无敌窗口内不应扣血');
});

test('站 / 蹲 / 卧高度为 144 / 95 / 49', () => {
  const api = loadGame();
  api.resetGame();

  api.applyStance('stand');
  assert.equal(api.player.h, 144);
  api.applyStance('crouch');
  assert.equal(api.player.h, 95);
  api.applyStance('prone');
  assert.equal(api.player.h, 49);
});

test('低矮通道里站不起来', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = 1000;
  api.player.y = 650;
  api.applyStance('stand');

  assert.equal(api.canFit(144), false, '900-1150 的低矮通道应拒绝站立');
  assert.equal(api.canFit(95), true, '蹲伏应能通过');
});

test('辅助锁定只锁前方目标', () => {
  const api = loadGame();
  api.resetGame();
  for (const e of api.enemies) e.dead = true;

  api.player.x = 600;
  api.player.facing = 1;
  api.enemies.push({ type: 'walker', x: 520, y: 650, w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false });
  api.enemies.push({ type: 'walker', x: 760, y: 650, w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false });

  api.updateAimTarget();
  assert.ok(api.aimTarget, '应该锁定前方目标');
  assert.equal(api.aimTarget.e.x, 760, '不应锁定身后的目标');
});

test('已锁定目标不会被更近的敌人抢走', () => {
  const api = loadGame();
  api.resetGame();
  for (const e of api.enemies) e.dead = true;

  api.player.x = 600;
  api.player.facing = 1;
  api.enemies.push({ type: 'walker', x: 760, y: 650, w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false });
  api.updateAimTarget();
  assert.equal(api.aimTarget.e.x, 760);

  api.enemies.push({ type: 'walker', x: 680, y: 650, w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false });
  api.updateAimTarget();
  assert.equal(api.aimTarget.e.x, 760, '保持锁定，不因更近目标换锁');
});

test('受击后有 1.1 秒无敌，不会连续掉血', () => {
  const api = loadGame();
  api.resetGame();
  settle(api, 0.05);

  api.hurtPlayer(1);
  assert.equal(api.player.hp, 4);
  api.hurtPlayer(1);
  assert.equal(api.player.hp, 4, '无敌期间第二次伤害应被忽略');

  settle(api, 1.2);
  api.hurtPlayer(1);
  assert.equal(api.player.hp, 3, '无敌结束后应重新受伤');
});
