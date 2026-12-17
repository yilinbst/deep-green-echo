'use strict';

// v0.48 击破 Boss 武器升级三选一：弹出面板、冻结计时、三种强化与上限兜底。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

function killBoss(api, boss) {
  api.bullets.push({
    x: boss.x, y: boss.y - 130, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 5, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
}

test('击破 Boss 弹出三选一：不再直接升级，面板期间冻结玩法与通关倒计时', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  killBoss(api, boss);
  assert.equal(boss.dead, true);
  assert.ok(api.bossReward, '应弹出三选一候选');
  assert.equal(api.bossReward.length, 3, '应固定给出三张候选');
  assert.equal(api.bossReward[0].kind, 'upgrade');
  assert.equal(api.bossReward[0].weapon, 'rifle');
  assert.equal(api.build.weaponMk.rifle, 1, '选择前不直接升级');
  assert.equal(api.winTimer, 0, '选择前不开始通关倒计时');

  const px = api.player.x;
  api.player.vx = 160;
  settle(api, 0.6);
  assert.equal(api.state, 'play');
  assert.equal(api.winTimer, 0, '面板期间通关倒计时冻结');
  assert.ok(Math.abs(api.player.x - px) < 1, '面板期间玩家不移动');
  assert.ok(api.bossReward, '面板保持打开');
  assert.ok(api.bossDeath !== undefined);
});

test('选择其他已解锁武器升级：只提升所选武器并开始通关倒计时', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  killBoss(api, boss);
  const shotIdx = api.bossReward.findIndex(o => o.weapon === 'shotgun');
  assert.ok(shotIdx >= 0, '默认已解锁霰弹枪应出现在候选中');
  assert.equal(api.chooseBossReward(shotIdx), true);
  assert.equal(api.bossReward, null, '选择后面板关闭');
  assert.equal(api.build.weaponMk.shotgun, 2);
  assert.equal(api.build.weaponMk.rifle, 1);
  assert.ok(api.winTimer > 0, '选择后开始通关倒计时');
  assert.ok(api.toastText.includes('MK II'), api.toastText);
  settle(api, 2.1);
  assert.equal(api.state, 'win');
});

test('满级与兜底：已满 MK III 自动转为补给，护盾选项上限 3 层', () => {
  const api = loadGame();
  const opts = api.buildBossRewardOptions();
  assert.equal(opts.length, 3);
  api.build.weaponMk.rifle = 3;
  const maxed = api.buildBossRewardOptions();
  assert.equal(maxed[0].kind, 'supply', '当前武器满级时首项转为补给');

  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.build.weaponMk.rifle = 1;
  api.build.weaponMk.shotgun = 1;
  api.grantWeapon('rail');
  killBoss(api, boss);
  assert.equal(api.bossReward.length, 3);
  assert.ok(api.bossReward.every(o => o.kind === 'upgrade'), '三把已解锁武器可占满三张升级候选');

  // 只解锁步枪时，三张候选为：步枪升级 / 战术补给 / 护盾涂层 ×2
  const solo = loadGame();
  const soloBoss = setupBoss(solo, { phase: 2, hp: 2 });
  solo.build.ownedWeapons = ['rifle'];
  killBoss(solo, soloBoss);
  assert.equal(solo.bossReward.length, 3);
  assert.equal(solo.bossReward[1].kind, 'supply');
  assert.equal(solo.bossReward[2].kind, 'shield');
  solo.player.hp = 1;
  solo.player.shield = 2;
  solo.chooseBossReward(2);
  assert.equal(solo.player.shield, 3, '护盾上限 3 层');
  assert.ok(solo.winTimer > 0);
});

test('面板绘制含三张卡片与标题，重置清空候选', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  killBoss(api, boss);
  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('击破奖励 · 三选一')));
  assert.ok(texts.includes('选项 1') && texts.includes('选项 2') && texts.includes('选项 3'));
  const r0 = api.bossRewardCardRect(0);
  const r2 = api.bossRewardCardRect(2);
  assert.equal(r0.w, 270);
  assert.ok(r2.x > r0.x);
  api.resetGame();
  assert.equal(api.bossReward, null);
});
