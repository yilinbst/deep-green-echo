'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

// 只保留地面波，避免酸雨弹干扰对波的单独验证。
function stripAcid(api) {
  for (const b of api.bullets) b.dead = true;
  api.updateBullets(STEP);
  for (const h of api.hazards) if (h.kind === 'acidMark') h.life = 0;
}

function spawnQuakeRain(api) {
  const boss = setupBoss(api, { phase: 2 });
  boss.patternIndex = 1;
  api.startBossAttack(boss);
  return boss;
}

// 手动触发一次组合，并把 Boss 停在待机，避免 update 时重复开招。
function fireQuakeRain(api) {
  const boss = spawnQuakeRain(api);
  api.executeBossAttack(boss);
  boss.action = 'idle';
  boss.actionT = 999;
  return boss;
}

test('酸雨组合生成三个固定落点、三发酸液和一道地面波', () => {
  const api = loadGame();
  const boss = spawnQuakeRain(api);

  assert.equal(boss.attack, 'quakeRain');
  assert.equal(boss.rainTargets.length, 3);
  assert.equal(boss.rainTargets[1] - boss.rainTargets[0], 180);
  assert.equal(boss.rainTargets[2] - boss.rainTargets[1], 180);

  api.executeBossAttack(boss);

  assert.equal(api.hazards.filter(h => h.kind === 'acidMark').length, 3);
  assert.equal(api.hazards.filter(h => h.kind === 'wave').length, 1);
  const acid = api.bullets.filter(b => b.acid);
  assert.equal(acid.length, 3);
  assert.ok(acid.every(b => b.vx === 0), '酸液应竖直下落');
  assert.ok(acid.every(b => b.y <= 200), '酸液必须从跳跃最高点之上落下');
  assert.deepEqual(acid.map(b => b.x), boss.rainTargets, '酸液应落在标记点上');
});

test('落点在预警开始时固定，不追踪玩家', () => {
  const api = loadGame();
  const boss = spawnQuakeRain(api);
  const locked = boss.rainTargets.slice();

  api.player.x = 3700;
  api.executeBossAttack(boss);

  assert.deepEqual(api.boss.rainTargets, locked, '落点不应跟随玩家移动');
  assert.deepEqual(
    api.hazards.filter(h => h.kind === 'acidMark').map(h => h.x),
    locked,
    '落点标记应停在原位',
  );
});

test('地面波向左推进，速度约 460 px/s', () => {
  const api = loadGame();
  fireQuakeRain(api);
  stripAcid(api);

  const wave = api.hazards.find(h => h.kind === 'wave');
  const x0 = wave.x;
  api.updateHazards(STEP);
  const dx = x0 - wave.x;

  assert.ok(dx > 7 && dx < 9, `单帧位移 ${dx.toFixed(2)} px`);
});

test('站立被地面波扣 1 格，且同一道波只伤害一次', () => {
  const api = loadGame();
  fireQuakeRain(api);
  stripAcid(api);

  settle(api, 1.4);

  assert.equal(api.player.hp, 4, '站立吃一道波应只扣 1 格');
});

test('地面波经过时，正确时机的跳跃可以躲开', () => {
  const api = loadGame();
  fireQuakeRain(api);
  stripAcid(api);

  // 波约在 0.8 秒后到达玩家位置，此时起跳可以整段越过
  settle(api, 0.6);
  api.tryJump();
  settle(api, 0.5);

  assert.equal(api.player.hp, 5, '跳跃不应被地面波命中');
});

test('地面波尊重翻滚无敌帧', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = 3460;
  api.player.y = 650;
  api.player.h = 144;

  api.hazards.push({ kind: 'wave', x: 3460, speed: 0, life: 1, max: 1, hit: false });
  api.player.rollTime = 0.3;
  api.updateHazards(STEP);
  assert.equal(api.player.hp, 5, '无敌帧内接触波不应扣血');

  api.hazards.push({ kind: 'wave', x: 3460, speed: 0, life: 1, max: 1, hit: false });
  api.player.rollTime = 0.5;
  api.updateHazards(STEP);
  assert.equal(api.player.hp, 4, '无敌帧外接触波应扣 1 格');
});

test('重生会清空酸雨标记、地面波和敌方弹体', () => {
  const api = loadGame();
  const boss = spawnQuakeRain(api);
  api.executeBossAttack(boss);
  assert.ok(api.hazards.length > 0);

  api.respawn();

  assert.equal(api.hazards.length, 0, '重生应清空 hazard');
  assert.equal(api.bullets.filter(b => !b.friendly).length, 0, '重生应清空敌方弹体');
  assert.equal(api.player.hp, api.player.maxHp);
});
