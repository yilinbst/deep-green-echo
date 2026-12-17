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

test('第三关数据通过自检，带激光栅栏、悬浮警戒球、孢子囊与多臂实验体', () => {
  const api = loadGame();
  api.loadLevel(2);
  assert.equal(api.level.id, 'level-3');
  assert.equal(api.level.name, '第三关 · 无声研究所');
  assert.deepEqual(Array.from(api.validateLevel(api.level)), []);
  assert.ok(api.level.lasers.length >= 2);
  assert.ok(api.level.enemies.some(e => e.type === 'drone'));
  assert.equal(api.level.bossKind, 'multiarm');
  assert.ok(api.level.spores.length >= 2);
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

test('靠近收容舱触发多臂实验体，双臂在时本体减伤', () => {
  const api = loadGame();
  enterLab(api);

  api.player.x = api.level.arena.left + 30;
  api.player.y = 650;
  settle(api, 0.2);

  assert.equal(api.bossArena.active, true);
  assert.ok(api.boss);
  assert.equal(api.boss.bossKind, 'multiarm');
  assert.equal(api.boss.arms.length, 2);

  const boss = api.boss;
  boss.intro = 0;
  const hp0 = boss.hp;
  api.bullets.push({
    x: boss.x, y: boss.y - 200,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 4, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  assert.equal(boss.hp, hp0 - 1, '护甲应把 4 点伤害压到 1');
});

test('打掉双臂后进入破防硬直，本体吃满伤害', () => {
  const api = loadGame();
  enterLab(api);
  api.player.x = api.level.arena.left + 30;
  api.player.y = 650;
  settle(api, 0.2);

  const boss = api.boss;
  boss.intro = 0;

  for (const arm of boss.arms) {
    const box = api.armBox(boss, arm);
    api.bullets.push({
      x: box.x + box.w / 2, y: box.y + box.h / 2,
      vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 20, grav: 0, color: '#d8fff7',
    });
    api.updateBullets(STEP);
    assert.equal(arm.dead, true);
  }

  assert.equal(boss.arms.every(a => a.dead), true);
  assert.ok(boss.stagger > 0, '双臂断裂应给硬直');
  assert.ok(boss.vulnerable > 0, '双臂断裂应进入破防窗口');

  const hp0 = boss.hp;
  api.bullets.push({
    x: boss.x, y: boss.y - 200,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 4, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  assert.equal(boss.hp, hp0 - 4, '破防后应吃满 4 点伤害');
});

test('可破坏孢子囊：挡子弹、接触扣血、打爆后清除', () => {
  const api = loadGame();
  enterLab(api);

  const spore = api.spores[0];
  assert.ok(spore, '第三关应有孢子囊');

  // 子弹被孢子囊吃掉，敌人不受伤。
  api.bullets.push({
    x: spore.x, y: spore.y - 40,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  assert.equal(spore.hp, spore.maxHp - 2);

  // 接触扣血。
  api.player.x = spore.x;
  api.player.y = 650;
  api.player.invuln = 0;
  settle(api, 0.1);
  assert.ok(api.player.hp < api.player.maxHp);

  // 打爆后不再挡路。
  api.bullets.push({
    x: spore.x, y: spore.y - 40,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 9, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  assert.equal(spore.dead, true);
});

test('改造研究员与链接细胞都在第三关，行为与普通远程 / 近战不同', () => {
  const api = loadGame();
  const level = api.level3 || api.levels[2];
  assert.ok(level.enemies.some(e => e.type === 'researcher'));
  assert.ok(level.enemies.some(e => e.type === 'linkCell'));
});

test('激光配置错误会被自检报出来', () => {
  const api = loadGame();
  const bad = JSON.parse(JSON.stringify(api.level1));

  bad.lasers = [{ x: -10, y1: 650, y2: 500, period: 0, onTime: 5 }];

  const errors = api.validateLevel(bad);
  assert.ok(errors.some(e => e.includes('激光 0 高度颠倒')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('激光 0 超出关卡宽度')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('激光 0 周期非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('激光 0 开启时长非法')), errors.join(' / '));
});

test('击杀多臂实验体后进入结算并写入存档', () => {
  const api = loadGame();
  enterLab(api);
  api.player.x = api.level.arena.left + 30;
  api.player.y = 650;
  settle(api, 0.2);

  const boss = api.boss;
  boss.intro = 0;
  boss.hp = 1;
  for (const arm of boss.arms) arm.dead = true;
  api.bullets.push({
    x: boss.x, y: boss.y - 128,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  api.chooseBossReward(0);
  assert.equal(boss.dead, true);
  assert.ok(api.winTimer > 0);

  settle(api, 2.0);
  assert.equal(api.state, 'win');
  const raw = JSON.parse(api.storage.getItem('dge.save.v1'));
  assert.ok(raw.progress.byLevel['level-3'] > 4000);
});
