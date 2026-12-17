'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, STEP } = require('./harness.cjs');

// 用一颗高伤友方弹清掉精英哨戒炮，拿到改件容器。
function killElite(api) {
  const elite = api.enemies.find(e => e.elite);
  api.bullets.push({
    x: elite.x, y: elite.y - 40, vx: 0, vy: 0,
    r: 6, life: 1, friendly: true, damage: elite.maxHp, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  api.player.x = elite.x;
  api.player.y = 650;
  return elite;
}

function openEliteReward(api) {
  killElite(api);
  assert.equal(api.openReward(), true, '靠近容器应能开卡');
  assert.equal(api.state, 'reward');
}

test('首关三候选固定为三个 I 级改件', () => {
  const api = loadGame();
  api.resetGame();

  const cards = api.dealRewardCards();
  assert.deepEqual([...cards.map(c => c.id)], ['recycleMag', 'rollSurplus', 'dangerInstinct']);
  assert.ok(cards.every(c => c.tier === 1 && c.duplicate === false));
});

test('精英哨戒炮 8 HP，清空后掉出可交互的改件容器', () => {
  const api = loadGame();
  api.resetGame();

  const elite = api.enemies.find(e => e.elite);
  assert.equal(elite.maxHp, 8);
  assert.equal(api.rewardNode, null);

  killElite(api);
  assert.equal(elite.dead, true);
  assert.ok(api.rewardNode, '应生成改件容器');
  assert.equal(api.rewardNode.opened, false);
  assert.equal(api.nearReward(), true);

  api.player.x = 2200;
  assert.equal(api.openReward(), false, '离得远时不能开卡');
});

test('选取改件后进入 Build，并同时获得共生滤芯', () => {
  const api = loadGame();
  api.resetGame();
  openEliteReward(api);

  assert.equal(api.chooseReward(0), true);
  assert.deepEqual([...api.build.mods], ['recycleMag']);
  assert.equal(api.build.relic, 'symbioticFilter');
  assert.equal(api.player.maxHp, 4, '滤芯应扣掉一格最大生命');
  assert.equal(api.player.hp, 4);
  assert.equal(api.state, 'play');
  assert.equal(api.rewardNode.opened, true);
  assert.equal(api.rewardPanel, null);
});

test('Esc 暂离不消耗容器，可以再次开卡', () => {
  const api = loadGame();
  api.resetGame();
  openEliteReward(api);

  assert.equal(api.closeReward(), true);
  assert.equal(api.state, 'play');
  assert.equal(api.rewardNode.opened, false);
  assert.equal(api.openReward(), true);
  assert.equal(api.state, 'reward');
});

test('重复改件转化为回收格，满 3 格给一次重掷', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('recycleMag', 'rollSurplus', 'dangerInstinct');

  openEliteReward(api);
  assert.ok(api.rewardPanel.cards.every(c => c.duplicate), '槽位已满时三张都应是重复卡');

  api.chooseReward(1);
  assert.equal(api.build.mods.length, 3, '重复卡不应占新槽');
  assert.equal(api.build.recycle, 1);

  const again = loadGame();
  again.resetGame();
  again.build.mods.push('recycleMag', 'rollSurplus', 'dangerInstinct');
  again.build.recycle = 3;
  openEliteReward(again);

  assert.equal(again.rewardPanel.canReroll, true);
  assert.equal(again.rerollReward(), true);
  assert.equal(again.build.recycle, 0, '重掷后清空回收格');
  assert.equal(again.build.rerollUsed, true);
  assert.equal(again.rerollReward(), false, '同一面板只能重掷一次');
  assert.equal(again.rewardPanel.cards.length, 3);
});

test('未拥有改件优先占位，重复卡被挤到后面', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('recycleMag', 'rollSurplus');

  const cards = api.dealRewardCards();
  assert.equal(cards[0].id, 'dangerInstinct');
  assert.equal(cards[0].duplicate, false);
  assert.equal(cards.filter(c => c.duplicate).length, 2);
});

test('回收弹仓：特殊武器累计击杀 12 个返还 1 发', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('recycleMag');
  api.build.kills = 11;

  const walker = api.enemies.find(e => e.type === 'walker' && !e.dead);
  const ammoBefore = api.ammo;
  api.bullets.push({
    x: walker.x, y: walker.y - 25, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 3, grav: 0, color: '#ffe0a8', weapon: 'shotgun',
  });
  api.updateBullets(STEP);

  assert.equal(walker.dead, true);
  assert.equal(api.build.kills, 0, '满 12 杀后计数归零');
  assert.equal(api.ammo, ammoBefore + 1);

  const rifle = api.enemies.find(e => e.type === 'walker' && !e.dead);
  api.bullets.push({
    x: rifle.x, y: rifle.y - 25, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 3, grav: 0, color: '#d8fff7', weapon: 'rifle',
  });
  api.updateBullets(STEP);
  assert.equal(api.build.kills, 0, '步枪击杀不计入回收弹仓');
});

test('翻滚余能：翻滚结束后 1.5 秒内射击间隔 ×0.92', () => {
  const plain = loadGame();
  plain.resetGame();
  plain.player.onGround = true;
  plain.roll();
  for (let i = 0; i < 40; i += 1) plain.update(STEP);
  plain.shoot();
  assert.ok(Math.abs(plain.player.fireCd - 0.13) < 1e-6, '无改件时射击间隔不变');

  const api = loadGame();
  api.resetGame();
  api.build.mods.push('rollSurplus');
  api.player.onGround = true;
  api.roll();
  for (let i = 0; i < 40; i += 1) api.update(STEP);

  assert.ok(api.player.surplus > 0, '翻滚结束应开出余能窗口');
  api.shoot();
  assert.ok(Math.abs(api.player.fireCd - 0.13 * 0.92) < 1e-6, '余能窗口内射击间隔缩短');
});

test('险境直觉：受击后下一次伤害减 1，冷却内不再触发', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('dangerInstinct');

  api.hurtPlayer(2);
  assert.equal(api.player.hp, 3);
  assert.equal(api.player.guardWindow, 2);
  assert.equal(api.player.guardCd, 8);

  api.player.invuln = 0;
  api.hurtPlayer(2);
  assert.equal(api.player.hp, 2, '窗口内的下一次伤害应减 1');

  api.player.invuln = 0;
  api.hurtPlayer(1);
  assert.equal(api.player.hp, 1, '窗口已消耗，冷却内不再减伤');

  api.player.guardCd = 0;
  api.player.hp = 5;
  api.player.invuln = 0;
  api.hurtPlayer(1);
  assert.equal(api.player.guardWindow, 2, '冷却结束后重新开出窗口');
});

test('共生滤芯：恢复效果 +50%，向上取整', () => {
  const api = loadGame();
  api.resetGame();
  api.player.hp = 1;
  assert.equal(api.healPlayer(2), 2, '无遗物时按原值恢复');

  api.build.relic = 'symbioticFilter';
  api.player.maxHp = 4;
  api.player.hp = 1;
  assert.equal(api.healPlayer(2), 3, '有遗物时 2 格恢复变为 3 格');
  assert.equal(api.player.hp, 4, '恢复不应超过最大生命');
});

test('精英哨戒炮：预警结束后打一轮三连发', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = 3300;
  api.player.y = 650;
  api.player.onGround = true;

  const elite = api.enemies.find(e => e.elite);
  elite.cd = 0;
  elite.tele = 0.1;

  for (let i = 0; i < 26; i += 1) api.update(STEP);

  const shots = api.bullets.filter(b => !b.friendly);
  assert.equal(shots.length, 3, '精英炮应打出三发');
});

test('击破 Boss 会把当前武器升到 MK II', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.switchWeapon();
  assert.equal(api.weapon, 'shotgun');

  api.bullets.push({
    x: boss.x, y: boss.y - 130, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 5, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  assert.ok(api.bossReward && api.bossReward.length === 3, '击破 Boss 应弹出三选一强化');
  api.chooseBossReward(0);

  assert.equal(boss.dead, true);
  assert.equal(api.build.weaponMk.shotgun, 2);
  assert.equal(api.build.weaponMk.rifle, 1, '只升级当前武器');
});

test('改件面板有可读的标题、卡片与遗物代价', () => {
  const api = loadGame();
  api.resetGame();
  openEliteReward(api);

  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));

  assert.ok(texts.some(t => t.includes('改件三选一')), '缺少面板标题');
  assert.ok(texts.some(t => t.includes('回收弹仓 I')), '缺少候选名');
  assert.ok(texts.some(t => t.includes('共生滤芯')), '缺少遗物说明');
  assert.ok(texts.some(t => t.includes('最大生命 -1')), '遗物代价必须可见');
});
