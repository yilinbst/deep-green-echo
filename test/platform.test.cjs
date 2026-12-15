'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, STEP } = require('./harness.cjs');

function clearEnemies(api) {
  for (const e of api.enemies) e.dead = true;
}

test('第二关的移动平台会动，关卡数据本身不被污染', () => {
  const api = loadGame();
  api.loadLevel(1);

  const moving = api.platforms.filter(p => p.move);
  assert.equal(moving.length, 2, '第二关应有两块移动平台');
  assert.ok(moving.every(p => typeof p.baseX === 'number' && typeof p.baseY === 'number'));

  const dataBefore = Array.from(api.level.platforms, p => ({ x: p.x, y: p.y }));
  const before = Array.from(moving, p => ({ x: p.x, y: p.y }));

  settle(api, 1.2);

  moving.forEach((p, i) => {
    const dx = Math.abs(p.x - before[i].x);
    const dy = Math.abs(p.y - before[i].y);
    assert.ok(dx + dy > 6, '第 ' + i + ' 块移动平台应产生位移');
  });

  const dataAfter = Array.from(api.level.platforms, p => ({ x: p.x, y: p.y }));
  assert.deepEqual(dataAfter, dataBefore, '关卡数据不应被运行时位置改写');
  assert.ok(api.level.platforms.every(p => !('dx' in p) && !('t' in p)));
});

test('玩家站在移动平台上会被带着走', () => {
  const api = loadGame();
  api.loadLevel(1);
  clearEnemies(api);

  const pl = api.platforms.find(p => p.move && p.move.axis === 'x');
  api.player.x = pl.baseX + pl.w / 2;
  api.player.y = pl.baseY;
  api.player.vx = 0;
  api.player.vy = 0;
  settle(api, 0.2);

  const startX = api.player.x;
  const startPlX = pl.x;
  settle(api, 1);
  const carried = api.player.x - startX;
  const moved = pl.x - startPlX;
  assert.ok(Math.abs(moved) > 15, '平台本身应有位移');
  assert.ok(Math.abs(carried - moved) < 6, '玩家位移应基本跟随平台，实际 ' + carried.toFixed(1) + ' vs ' + moved.toFixed(1));
  assert.equal(api.player.onGround, true);
});

test('水位按周期升降：低潮安全，涨潮减速掉血', () => {
  const api = loadGame();
  api.loadLevel(1);
  clearEnemies(api);

  const water = api.level.water;
  assert.ok(water, '第二关应配置水位段');
  api.player.x = (water.x1 + water.x2) / 2;
  api.player.y = 650;
  api.player.invuln = 0;

  settle(api, 0.2);
  assert.equal(api.inWater(), false, '低潮时不应判定为浸水');
  assert.equal(api.player.hp, api.player.maxHp);

  settle(api, 4);
  assert.equal(api.inWater(), true, '半个周期后应涨潮');
  assert.ok(api.waterYAt() < 650);
  assert.ok(api.player.hp < api.player.maxHp, '涨潮时应周期性扣血');
});

test('水位与移动平台配置错误会被自检报出来', () => {
  const api = loadGame();
  const badLevel = JSON.parse(JSON.stringify(api.level1));

  badLevel.platforms[0].move = { axis: 'z', range: -10, speed: 0 };
  badLevel.water = { x1: 900, x2: 400, baseY: 660, rise: -5, period: 0 };

  const errors = api.validateLevel(badLevel);
  assert.ok(errors.some(e => e.includes('移动轴非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('移动范围非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('移动速度非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('水位段左右颠倒')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('水位涨幅非法')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('水位周期非法')), errors.join(' / '));
});
