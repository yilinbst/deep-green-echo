'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./harness.cjs');

function clone(level) {
  return JSON.parse(JSON.stringify(level));
}

test('首关数据通过自检，结构与预期一致', () => {
  const api = loadGame();
  assert.deepEqual(Array.from(api.validateLevel(api.level1)), []);

  assert.equal(api.level1.enemies.length, 8);
  assert.equal(api.level1.blocks.length, 6);
  assert.equal(api.level1.platforms.length, 4);
  assert.equal(api.level1.pickups.length, 4);
  assert.equal(api.level1.checkpoints.length, 2);
  assert.equal(api.enemies.find(e => e.type === 'turret').elite, true);
});

test('出生点、敌人、拾取物与战场都从关卡数据生成', () => {
  const api = loadGame();
  api.resetGame();

  assert.equal(api.player.x, api.level1.spawn.x);
  assert.equal(api.player.y, api.level1.spawn.y);
  assert.equal(api.enemies.length, api.level1.enemies.length);
  assert.deepEqual(Array.from(api.pickups, p => p.x), Array.from(api.level1.pickups, p => p.x));
  assert.deepEqual(Array.from(api.checkpoints, c => c.x), Array.from(api.level1.checkpoints, c => c.x));
  assert.equal(api.bossArena.left, api.level1.arena.left);
  assert.equal(api.bossArena.right, api.level1.arena.right);
  assert.equal(api.bossArena.cameraX, api.level1.arena.cameraX);

  // 每次重开都应是干净的副本，不应污染关卡数据本身。
  api.enemies[0].dead = true;
  api.pickups[0].taken = true;
  api.checkpoints[0].active = true;
  assert.deepEqual(Array.from(api.validateLevel(api.level1)), []);
  api.resetGame();
  assert.equal(api.enemies[0].dead, false);
  assert.equal(api.pickups[0].taken, false);
  assert.equal(api.checkpoints[0].active, false);
});

test('悬空的拾取物、敌人与出生点都会被报出来', () => {
  const api = loadGame();
  const level = clone(api.level1);
  level.pickups[0].y = 200;
  level.enemies[2].y = 200;
  level.spawn.y = 120;

  const errors = api.validateLevel(level);
  assert.ok(errors.some(e => e.includes('拾取物 0 悬空')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('敌人 2 悬空')), errors.join(' / '));
  assert.ok(errors.some(e => e.includes('出生点不在可行走面上')), errors.join(' / '));
});

test('重叠的平台、颠倒或越界的战场会被报出来', () => {
  const api = loadGame();

  const overlapped = clone(api.level1);
  overlapped.platforms.push({ x: 400, y: 520, w: 120, h: 18 });
  assert.ok(api.validateLevel(overlapped).some(e => e.includes('重叠')));

  const inverted = clone(api.level1);
  inverted.arena = { cameraX: 2870, left: 4000, right: 3500 };
  assert.ok(api.validateLevel(inverted).some(e => e.includes('战场左右边界颠倒')));

  const tooWide = clone(api.level1);
  tooWide.arena = { cameraX: 2870, left: 3460, right: 9999 };
  assert.ok(api.validateLevel(tooWide).some(e => e.includes('战场超出关卡宽度')));

  const badCamera = clone(api.level1);
  badCamera.arena = { cameraX: 9000, left: 3460, right: 4110 };
  assert.ok(api.validateLevel(badCamera).some(e => e.includes('镜头位置越界')));
});

test('空数据或残缺数据不崩，直接返回错误列表', () => {
  const api = loadGame();
  assert.deepEqual(Array.from(api.validateLevel(null)), ['关卡数据缺失']);

  const errors = api.validateLevel({});
  assert.ok(errors.length > 0, '缺字段的关卡应报错而不是放行');
});
