'use strict';

// v0.34 内容广度：第五关改件节点 / 三个新改件家族 / 遗物池扩充与替换。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, STEP } = require('./harness.cjs');

function openEliteReward(api) {
  const elite = api.enemies.find(e => e.elite);
  api.bullets.push({
    x: elite.x, y: elite.y - 40, vx: 0, vy: 0,
    r: 6, life: 1, friendly: true, damage: elite.maxHp, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  api.player.x = elite.x;
  api.player.y = 650;
  assert.equal(api.openReward(), true, '靠近容器应能开卡');
}

test('第五关预设改件容器，俯视靠近可开启并刷三张改件', () => {
  const api = loadGame();
  api.resetGame();
  api.loadLevel(4);
  assert.ok(api.rewardNode, '第五关应自带改件容器');
  assert.equal(api.rewardNode.opened, false);
  const lv = api.levels[4];
  assert.deepEqual(Array.from(api.validateLevel(lv)), [], '关卡自检应通过');
  api.player.x = api.rewardNode.x;
  api.player.y = api.rewardNode.y;
  assert.equal(api.nearReward(), true, '俯视按平面距离判定靠近');
  assert.equal(api.openReward(), true);
  assert.equal(api.state, 'reward');
  assert.equal(api.rewardPanel.cards.length, 3);
  assert.equal(api.chooseReward(0), true);
  assert.equal(api.rewardNode.opened, true, '选完改件后容器关闭');
});

test('俯视关补给可以正常拾取（此前俯视拾取不生效）', () => {
  const api = loadGame();
  api.resetGame();
  api.loadLevel(4);
  const ammo = api.pickups.find(p => p.type === 'ammo');
  assert.ok(ammo);
  api.player.hp = 1;
  api.player.x = ammo.x;
  api.player.y = ammo.y;
  const before = api.ammo;
  api.updateTopdown(STEP);
  assert.equal(ammo.taken, true, '俯视靠近弹药应拾取');
  const health = api.pickups.find(p => p.type === 'health');
  api.player.x = health.x;
  api.player.y = health.y;
  api.updateTopdown(STEP);
  assert.equal(health.taken, true, '俯视靠近急救喷雾应拾取');
  assert.ok(api.player.hp > 1 || api.player.hp === api.player.maxHp);
  assert.ok(api.ammo >= before);
});

test('改件池扩到 6 个家族，第二关起新家族会出现在候选里', () => {
  const api = loadGame();
  api.resetGame();
  api.loadLevel(0);
  assert.deepEqual([...api.dealRewardCards()].map(c => c.id), ['recycleMag', 'rollSurplus', 'dangerInstinct']);
  api.loadLevel(1);
  const second = api.dealRewardCards().map(c => c.id);
  assert.ok(second.some(id => id.endsWith('II')), '第二关应出现 II 级：' + second.join(','));
  assert.ok(second.some(id => ['quickDraw', 'weakOverload', 'supplyAffinity'].includes(id)), '第二关应出现新家族：' + second.join(','));
  const families = new Set(api.modPool.map(m => m.family));
  assert.ok(families.size >= 6, '改件家族应不少于 6 个');
  for (const fam of ['quickDraw', 'weakOverload', 'supplyAffinity']) {
    assert.equal(api.modPool.filter(m => m.family === fam).length, 3, fam + ' 应有 I–III 三级');
  }
});

test('双枪节奏：切枪后前 3 发增伤 15%，之后恢复正常', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('quickDraw');
  api.switchWeapon();
  assert.equal(api.weapon, 'shotgun');
  assert.equal(api.player.qdLeft, 3);
  api.player.fireCd = 0;
  api.shoot();
  const dmg1 = api.bullets[0].damage;
  assert.ok(Math.abs(dmg1 - 1.15) < 1e-9, '首颗弹丸应 +15%：' + dmg1);
  assert.equal(api.player.qdLeft, 2);
  // 打空剩余两次倍率后回到 1 倍
  api.weapon = 'rifle';
  api.player.qdLeft = 0;
  api.player.fireCd = 0;
  api.bullets.length = 0;
  api.shoot();
  assert.equal(api.bullets[0].damage, 1, '次数用完后恢复基础伤害');
});

test('弱点过载 III：同一目标第 4 次命中追加 4 点伤害，换目标重新计数', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('weakOverloadIII');
  const target = api.enemies.find(e => e.type === 'walker' && !e.dead);
  target.hp = 50;
  target.maxHp = 50;
  const other = api.enemies.filter(e => e.type === 'walker' && !e.dead)[1];
  const hit = e => {
    api.bullets.push({
      x: e.x, y: e.y - 25, vx: 0, vy: 0,
      r: 4, life: 1, friendly: true, damage: 1, grav: 0, color: '#fff', weapon: 'rifle',
    });
    api.updateBullets(STEP);
  };
  hit(target);
  hit(target);
  hit(target);
  assert.equal(target.hp, 47, '前 3 次各 1 点');
  hit(other);
  hit(target);
  assert.equal(target.hp, 46, '中间打别的目标会重置连击');
  // 上一次 hit(target) 已是新 streak 的第 1 次；再打 2 次到第 3 次，第 4 次触发过载
  hit(target); // 第 2 次
  hit(target); // 第 3 次
  assert.equal(target.hp, 44);
  hit(target); // 第 4 次触发过载
  assert.equal(target.hp, 39, '第 4 次应额外扣 4 点');
});

test('补给亲和：恢复量 +25% / +50%，III 级拾取补给清除附近敌弹', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('supplyAffinity');
  api.player.hp = 1;
  assert.equal(api.healPlayer(2), 3, '2 格恢复 ×1.25 向上取整为 3');

  const api2 = loadGame();
  api2.resetGame();
  api2.build.mods.push('supplyAffinityIII');
  api2.player.hp = 1;
  api2.player.x = 500;
  api2.player.y = 650;
  api2.bullets.push({ x: 520, y: 620, vx: 0, vy: 0, r: 4, life: 2, friendly: false, damage: 1, grav: 0, color: '#f88' });
  api2.bullets.push({ x: 900, y: 620, vx: 0, vy: 0, r: 4, life: 2, friendly: false, damage: 1, grav: 0, color: '#f88' });
  api2.collectPickup({ x: 500, y: 650, type: 'health' });
  assert.equal(api2.bullets[0].dead, true, '近处敌弹应被脉冲清除');
  assert.ok(!api2.bullets[1].dead, '远处敌弹不受影响');
  assert.equal(api2.player.hp, 4, '恢复 2 格 ×1.5 = 3');
});

test('遗物池扩到 4 件：首件仍为共生滤芯，之后按 4 可替换并撤销旧遗物代价', () => {
  const api = loadGame();
  api.resetGame();
  assert.ok(api.relics.length >= 4, '遗物池至少 4 件');
  openEliteReward(api);
  assert.equal(api.rewardPanel.relic.id, 'symbioticFilter', '首次开卡固定给共生滤芯');
  api.chooseReward(0);
  assert.equal(api.build.relic, 'symbioticFilter');
  assert.equal(api.player.maxHp, 4);

  // 下一关：已有遗物时仅按 1/2/3 不替换，按 4 才会替换
  api.loadLevel(1);
  openEliteReward(api);
  const offer = api.rewardPanel.relic;
  assert.notEqual(offer.id, 'symbioticFilter', '替换候选不应与当前遗物相同');
  api.takeRelic();
  assert.equal(api.build.relic, offer.id, '按 4 应把遗物替换为候选');
  assert.equal(api.player.maxHp, 5, '卸下共生滤芯后最大生命恢复');
  assert.equal(api.rewardPanel.relicTaken, true);
  api.chooseReward(0);
  assert.equal(api.build.relic, offer.id, '随后选改件不会再次改遗物');
  assert.equal(api.state, 'play');
});

test('回声弹仓：切枪后下一发追加一枚不耗弹回声弹，6 秒冷却', () => {
  const api = loadGame();
  api.resetGame();
  api.build.relic = 'echoMag';
  api.switchWeapon();
  assert.equal(api.weapon, 'shotgun');
  assert.equal(api.player.echoReady, true);
  const ammoBefore = api.ammo;
  api.player.fireCd = 0;
  api.shoot();
  assert.equal(api.ammo, ammoBefore - 1, '只消耗主武器 1 发弹药');
  const echoes = api.bullets.filter(b => b.echo);
  assert.equal(echoes.length, 1, '应多出一枚回声弹');
  assert.ok(echoes[0].friendly);
  assert.equal(api.player.echoCd, 6);
  // 冷却内再次切枪不会立刻装填回声弹
  api.switchWeapon();
  assert.equal(api.player.echoReady, false, '冷却内不触发');
});

test('未寄出的信：每缺 1 格生命射击间隔 -7%，最多 -30%', () => {
  const api = loadGame();
  api.resetGame();
  api.build.relic = 'unsentLetter';
  api.player.hp = api.player.maxHp;
  api.shoot();
  assert.ok(Math.abs(api.player.fireCd - 0.13) < 1e-9, '满血不减射速');
  api.player.fireCd = 0;
  api.player.hp = 1; // 缺 4 格 → 0.13 * 0.72
  api.shoot();
  assert.ok(Math.abs(api.player.fireCd - 0.13 * 0.72) < 1e-9, String(api.player.fireCd));
  api.player.fireCd = 0;
  api.player.maxHp = 9;
  api.player.hp = 1; // 缺 8 格 → 下限 0.70
  api.shoot();
  assert.ok(Math.abs(api.player.fireCd - 0.13 * 0.70) < 1e-9, '应封顶在 -30%');
});

test('空白身份牌：每关一次致命伤害原地复起 2 格，硬核难度不生效', () => {
  const api = loadGame();
  api.resetGame();
  api.build.relic = 'blankTag';
  api.player.invuln = 0;
  api.hurtPlayer(5);
  assert.equal(api.state, 'play', '致命伤害被挡下');
  assert.equal(api.player.hp, 2);
  api.player.invuln = 0;
  api.hurtPlayer(5);
  assert.equal(api.state, 'dead', '同一关第二次致命伤害正常倒地');
  // 硬核难度：一击倒地，身份牌不生效
  const hard = loadGame();
  hard.resetGame();
  hard.settings.difficulty = 'hardcore';
  hard.build.relic = 'blankTag';
  hard.player.invuln = 0;
  hard.hurtPlayer(1);
  assert.equal(hard.state, 'dead', '硬核难度下不应触发复起');
});
