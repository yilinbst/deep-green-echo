'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

function fakeWalker(x, hp = 5) {
  return { type: 'walker', x, y: 650, w: 70, h: 50, hp, maxHp: hp, flash: 0, dead: false };
}

function killBoss(api, boss, damage = 5) {
  api.bullets.push({
    x: boss.x, y: boss.y - 130, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  if (api.bossReward) api.chooseBossReward(0);
}

// ---------- B1：Build 跨关保留 ----------

test('过关切关保留改件、遗物、武器解锁与 MK 等级', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('rollSurplus');
  api.build.relic = 'symbioticFilter';
  api.build.weaponMk.rifle = 2;
  api.player.maxHp = 4;
  api.player.hp = 4;
  api.grantWeapon('rail');
  api.weapon = 'rail';

  api.loadLevel(1);
  assert.deepEqual([...api.build.mods], ['rollSurplus'], '改件应带进下一关');
  assert.equal(api.build.relic, 'symbioticFilter', '遗物应带进下一关');
  assert.equal(api.build.weaponMk.rifle, 2, 'MK 等级应带进下一关');
  assert.ok(api.ownedWeapons.includes('rail'), '已解锁武器应保留');
  assert.equal(api.weapon, 'rail', '当前武器选择应保留');
  assert.ok(api.railAmmo > 0, '新一关应补上磁轨弹药');
  assert.equal(api.player.maxHp, 4, '遗物扣血要在新一关重新结算');
  assert.equal(api.player.hp, 4);
  assert.equal(api.state, 'play');
});

test('标题开局与 R 重开会清空 Build', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('recycleMag');
  api.grantWeapon('grenade');
  api.loadLevel(1);
  assert.ok(api.build.mods.length > 0);

  api.resetGame();
  assert.deepEqual([...api.build.mods], []);
  assert.equal(api.build.relic, null);
  assert.deepEqual(Object.keys(api.build.weaponMk), ['rifle', 'shotgun', 'rail', 'grenade']);
  assert.ok(!api.ownedWeapons.includes('grenade'), '重开应丢掉额外武器');
  assert.equal(api.ownedWeapons.length, 2);
});

test('advanceLevel 推进到下一关同样保留 Build', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.build.mods.push('dangerInstinct');
  killBoss(api, boss, 5);

  assert.equal(api.advanceLevel(), true);
  assert.equal(api.levelIndex, 1);
  assert.deepEqual([...api.build.mods], ['dangerInstinct'], '推进关卡不应清空改件');
});

// ---------- B2：磁轨与榴弹 ----------

test('第二关能捡到穿钉磁轨并解锁武器槽', () => {
  const api = loadGame();
  api.loadLevel(1);
  const rail = api.pickups.find(p => p.type === 'weapon');
  assert.ok(rail, '第二关应有武器拾取');
  assert.equal(rail.weapon, 'rail');
  assert.ok(!api.ownedWeapons.includes('rail'));

  api.player.x = rail.x;
  api.player.y = 650;
  settle(api, 0.1);

  assert.equal(rail.taken, true);
  assert.ok(api.ownedWeapons.includes('rail'));
  assert.equal(api.weapon, 'rail', '捡到武器应直接切过去');
  assert.equal(api.railAmmo, api.weapons.rail.startAmmo);
});

test('磁轨弹可以贯穿多个目标', () => {
  const api = loadGame();
  api.resetGame();
  const targets = [fakeWalker(500), fakeWalker(620), fakeWalker(740)];
  api.enemies.push(...targets);
  api.bullets.push({
    x: 450, y: 620, vx: 2100, vy: 0, r: 5, life: 1, friendly: true,
    damage: 3, grav: 0, color: '#9ad8ff', weapon: 'rail', pierce: 3,
  });
  for (let i = 0; i < 14; i += 1) api.updateBullets(STEP);

  assert.ok(targets.every(t => t.hp < t.maxHp), '三个目标都应被贯穿命中');
  assert.equal(api.bullets.length, 0, '贯穿次数用尽后子弹销毁');
});

test('榴弹落点爆炸只伤到范围内的敌人', () => {
  const api = loadGame();
  api.resetGame();
  const near = [fakeWalker(620), fakeWalker(680)];
  const far = fakeWalker(1100);
  api.enemies.push(...near, far);
  api.bullets.push({
    x: 640, y: 600, vx: 0, vy: 0, r: 7, life: 0.05, friendly: true,
    damage: 2, grav: 0, color: '#ffb066', weapon: 'grenade', explode: { radius: 130 },
  });
  for (let i = 0; i < 4; i += 1) api.updateBullets(STEP);

  assert.ok(near.every(e => e.hp === e.maxHp - 2), '范围内敌人应吃到爆炸伤害');
  assert.equal(far.hp, far.maxHp, '范围外的敌人不受影响');
  assert.equal(api.bullets.length, 0);
});

test('第三关能捡到榴弹发射器，引爆会扣孢子囊耐久', () => {
  const api = loadGame();
  api.loadLevel(2);
  const grenade = api.pickups.find(p => p.type === 'weapon');
  assert.equal(grenade.weapon, 'grenade');
  api.player.x = grenade.x;
  api.player.y = 650;
  settle(api, 0.1);
  assert.ok(api.ownedWeapons.includes('grenade'));
  assert.equal(api.grenadeAmmo, api.weapons.grenade.startAmmo);

  const spore = api.spores[0];
  api.explodeAt(spore.x, spore.y - 40, { radius: 120, damage: 2 });
  assert.equal(spore.hp, spore.maxHp - 2, '爆炸应伤到孢子囊');
});

test('K 只在已拥有且有弹药的武器之间循环', () => {
  const api = loadGame();
  api.resetGame();
  api.switchWeapon();
  assert.equal(api.weapon, 'shotgun');
  api.switchWeapon();
  assert.equal(api.weapon, 'rifle');

  api.grantWeapon('rail');
  api.weapon = 'rifle';
  api.switchWeapon();
  assert.equal(api.weapon, 'shotgun');
  api.switchWeapon();
  assert.equal(api.weapon, 'rail', '解锁后应进入循环');
  api.switchWeapon();
  assert.equal(api.weapon, 'rifle');

  api.railAmmo = 0;
  api.ammo = 0;
  api.weapon = 'rifle';
  api.switchWeapon();
  assert.equal(api.weapon, 'rifle', '所有特殊武器都没弹药时保持步枪');
  assert.ok(api.toastText.includes('弹药耗尽'), api.toastText);
});

test('射击消耗各自弹药，打空后退回步枪', () => {
  const api = loadGame();
  api.resetGame();
  api.grantWeapon('rail');
  const before = api.railAmmo;
  api.shoot();
  assert.equal(api.railAmmo, before - 1);
  assert.equal(api.bullets.length, 1);
  assert.equal(api.bullets[0].pierce, 3);

  api.bullets.length = 0;
  api.railAmmo = 1;
  api.weapon = 'rail';
  api.player.fireCd = 0;
  api.shoot();
  assert.equal(api.railAmmo, 0);
  assert.equal(api.weapon, 'rifle', '磁轨打空应退回步枪');
});

// ---------- B3：MK III 与改件等级 ----------

test('Boss 击杀把当前武器推到 MK III，再击杀不超过 III', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.build.weaponMk.rifle = 2;
  killBoss(api, boss, 5);
  assert.equal(api.build.weaponMk.rifle, 3);
  assert.ok(api.toastText.includes('MK III'), api.toastText);

  const dedup = loadGame();
  const again = setupBoss(dedup, { phase: 2, hp: 2 });
  dedup.build.weaponMk.rifle = 3;
  killBoss(dedup, again, 5);
  assert.equal(dedup.build.weaponMk.rifle, 3, 'MK 等级上限是 III');
});

test('MK 等级影响步枪伤害与散射弹丸数', () => {
  const api = loadGame();
  api.resetGame();
  api.build.weaponMk.rifle = 3;
  api.shoot();
  assert.equal(api.bullets[0].damage, 3);

  api.bullets.length = 0;
  api.weapon = 'shotgun';
  api.player.fireCd = 0;
  api.build.weaponMk.shotgun = 3;
  api.shoot();
  assert.equal(api.bullets.length, 11, 'MK III 散射应有 11 颗弹丸');
});

test('改件等级按关卡解锁，首关仍然只出三个 I 级', () => {
  const api = loadGame();
  api.loadLevel(0);
  assert.deepEqual([...api.dealRewardCards()].map(c => c.id), ['recycleMag', 'rollSurplus', 'dangerInstinct']);

  api.loadLevel(1);
  const second = api.dealRewardCards().map(c => c.id);
  assert.ok(second.some(id => id.endsWith('II')), second.join(','));

  api.loadLevel(2);
  const third = api.dealRewardCards().map(c => c.id);
  assert.ok(third.some(id => id.endsWith('III')), third.join(','));
});

test('回收弹仓 II 把返还阈值降到 8 杀', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('recycleMagII');
  api.build.kills = 7;
  const ammoBefore = api.ammo;
  const walker = api.enemies.find(e => e.type === 'walker' && !e.dead);
  api.bullets.push({
    x: walker.x, y: walker.y - 25, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 3, grav: 0, color: '#ffe0a8', weapon: 'shotgun',
  });
  api.updateBullets(STEP);

  assert.equal(walker.dead, true);
  assert.equal(api.build.kills, 0);
  assert.equal(api.ammo, ammoBefore + 1, '满 8 杀就应返还弹药');
  assert.equal(api.modTier('recycleMag'), 2);
});

test('险境直觉 II 减伤 2 且冷却 6 秒', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('dangerInstinctII');
  api.hurtPlayer(3);
  assert.equal(api.player.hp, 2);
  assert.equal(api.player.guardCd, 6);
  api.player.invuln = 0;
  api.hurtPlayer(5);
  assert.equal(api.player.hp, 0, '5 点伤害被减到 3 点，2 点生命归零');
});

test('翻滚余能 III 把射击间隔压到 ×0.78', () => {
  const api = loadGame();
  api.resetGame();
  api.build.mods.push('rollSurplusIII');
  api.player.onGround = true;
  api.roll();
  for (let i = 0; i < 40; i += 1) api.update(STEP);
  api.shoot();
  assert.ok(Math.abs(api.player.fireCd - 0.13 * 0.78) < 1e-6, String(api.player.fireCd));
});
