'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

const KEY = 'dge.save.v1';

function winRun(api) {
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.bullets.push({
    x: boss.x, y: boss.y - 130,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 1, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  if (api.bossReward) api.chooseBossReward(0);
  settle(api, 2.2);
}

test('全部关卡数据都通过自检，各关有自己的几何与敌人', () => {
  const api = loadGame();
  assert.ok(api.levels.length >= 4, '至少四关');
  for (const lv of api.levels) {
    assert.deepEqual(Array.from(api.validateLevel(lv)), [], lv.id + ' 数据不合法');
  }
  assert.equal(api.level1.id, 'level-1');
  assert.equal(api.levels[1].id, 'level-2');
  assert.equal(api.levels[2].id, 'level-3');
  assert.notEqual(api.levels[1].width, api.level1.width);
  assert.notEqual(api.levels[1].arena.left, api.level1.arena.left);
});

test('loadLevel 切换关卡数据，并夹在合法范围', () => {
  const api = loadGame();
  assert.equal(api.levelIndex, 0);
  assert.equal(api.level.id, 'level-1');

  api.loadLevel(1);
  assert.equal(api.levelIndex, 1);
  assert.equal(api.level.id, 'level-2');
  assert.equal(api.state, 'play');
  assert.equal(api.player.x, api.level.spawn.x);
  assert.equal(api.enemies.length, api.level.enemies.length);
  assert.deepEqual(Array.from(api.enemies, e => e.x), Array.from(api.level.enemies, e => e.x));
  assert.equal(api.pickups.length, api.level.pickups.length);
  assert.equal(api.checkpoints.length, api.level.checkpoints.length);
  assert.equal(api.bossArena.left, api.level.arena.left);
  assert.equal(api.bossArena.right, api.level.arena.right);

  api.loadLevel(99);
  assert.equal(api.levelIndex, api.levels.length - 1, '超出范围应夹到最后一关');
  api.loadLevel(-3);
  assert.equal(api.levelIndex, 0);
});

test('通关后进入下一关，最后一关回标题', () => {
  const api = loadGame();
  const last = api.levels.length - 1;

  for (let i = 0; i <= last; i += 1) {
    const boss = setupBoss(api, { phase: 2 });
    if (boss.arms) for (const arm of boss.arms) arm.dead = true;
    boss.hp = 1;
    api.bullets.push({
      x: boss.x, y: boss.y - 128,
      vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 2, grav: 0, color: '#d8fff7',
    });
    api.updateBullets(STEP);
    if (api.bossReward) api.chooseBossReward(0);
    settle(api, 2.0);
    assert.equal(api.state, i === last ? 'ending' : 'win', '第 ' + (i + 1) + ' 关应结算');

    if (i === last) {
      assert.equal(api.advanceLevel(), false);
      assert.equal(api.state, 'title');
      assert.equal(api.levelIndex, last, '最后一关不应越界');
    } else {
      assert.equal(api.advanceLevel(), true);
      assert.equal(api.levelIndex, i + 1);
      assert.equal(api.state, 'play');
    }
  }
});

test('进度按关卡分别记录，并记住到达过的最高关', () => {
  const api = loadGame();
  api.loadLevel(1);
  api.player.x = 1750;
  api.player.y = 650;
  settle(api, 0.1);
  assert.equal(api.checkpoints[0].active, true);

  const raw = JSON.parse(api.storage.getItem(KEY));
  assert.ok(raw.progress.byLevel['level-2'] >= 1750);
  assert.equal(raw.progress.level, 1);
  assert.equal(raw.progress.checkpoints, 1);

  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.save.progress.level, 1);
  assert.ok(again.save.progress.byLevel['level-2'] >= 1750);
});

test('旧版只有 farthest 的存档会迁移到第一关', () => {
  const api = loadGame({
    storageSeed: {
      [KEY]: JSON.stringify({ version: 1, progress: { farthest: 1200, checkpoints: 1 } }),
    },
  });
  assert.equal(api.save.progress.byLevel['level-1'], 1200);
  assert.equal(api.save.progress.level, 0);
  assert.equal(api.save.progress.farthest, 1200);

  const summary = api.saveSummary();
  assert.ok(summary.includes('第 1 关'), summary);
  assert.ok(summary.includes('29%'), summary);
});

test('第二关的 Boss 战场在右侧，触发点跟着关卡数据走', () => {
  const api = loadGame();
  api.loadLevel(1);
  const trigger = api.level.arena.left;
  api.player.x = trigger - 60;
  api.player.y = 650;
  settle(api, 0.1);
  assert.equal(api.bossArena.active, false);

  api.player.x = trigger + 10;
  settle(api, 0.1);
  assert.equal(api.bossArena.active, true);
  assert.ok(api.boss);
  assert.ok(api.boss.x > trigger, 'Boss 应出现在第二关战场内');
});
