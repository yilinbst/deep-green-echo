'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, STEP } = require('./harness.cjs');

test('第一阶段永远不会使用酸雨组合', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 1 });

  for (let i = 0; i < 18; i += 1) {
    boss.patternIndex = i;
    api.startBossAttack(boss);
    assert.notEqual(boss.attack, 'quakeRain', `第 ${i} 次出现了 quakeRain`);
    assert.ok(['low', 'high', 'volley'].includes(boss.attack));
  }
});

test('第二阶段招式循环顺序固定', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });

  const seen = [];
  for (let i = 0; i < 8; i += 1) {
    boss.patternIndex = i;
    api.startBossAttack(boss);
    seen.push(boss.attack);
  }
  assert.deepEqual(seen, ['low', 'quakeRain', 'sweep', 'high', 'pod', 'volley', 'stomp', 'volley']);
});

test('每次攻击后都有 1.4 秒核心过热', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });

  boss.attack = 'low';
  boss.action = 'tele';
  boss.actionT = 0;
  api.bossUpdate(boss, STEP);

  assert.equal(boss.action, 'recover');
  assert.equal(boss.vulnerable, 1.4);
  assert.equal(api.beams.length, 1, '低位横扫应生成一道光束');
});

test('血量降到 50% 时进入第二阶段并硬直 1.5 秒', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 1, hp: 100 });

  boss.hp = 50;
  api.bossUpdate(boss, STEP);

  assert.equal(boss.phase, 2);
  assert.equal(boss.stagger, 1.5);
  assert.ok(boss.vulnerable > 0, '阶段转换也应给反击窗口');
});

test('低位横扫：站立扣 1，提前起跳可躲', () => {
  const standing = loadGame();
  const body1 = setupBoss(standing, { phase: 1 });
  body1.attack = 'low';
  body1.action = 'tele';
  body1.actionT = 0;
  standing.bossUpdate(body1, STEP);
  standing.updateBeams(STEP);
  assert.equal(standing.player.hp, 4, '站立应被低位横扫命中');

  const jumping = loadGame();
  const body2 = setupBoss(jumping, { phase: 1 });
  body2.attack = 'low';
  body2.action = 'tele';
  body2.actionT = 0.08;
  jumping.tryJump();
  for (let i = 0; i < 45; i += 1) jumping.update(STEP);
  assert.equal(jumping.player.hp, 5, '提前起跳应躲开低位横扫');
});

test('高位横扫：站立扣 1，卧倒可躲', () => {
  const standing = loadGame();
  const body1 = setupBoss(standing, { phase: 1 });
  body1.attack = 'high';
  body1.action = 'tele';
  body1.actionT = 0;
  standing.bossUpdate(body1, STEP);
  standing.updateBeams(STEP);
  assert.equal(standing.player.hp, 4, '站立应被高位横扫命中');

  const prone = loadGame();
  const body2 = setupBoss(prone, { phase: 1 });
  prone.applyStance('prone');
  body2.attack = 'high';
  body2.action = 'tele';
  body2.actionT = 0;
  prone.bossUpdate(body2, STEP);
  prone.updateBeams(STEP);
  assert.equal(prone.player.hp, 5, '卧倒应躲开高位横扫');
});

test('酸液齐射：一阶段 3 发，二阶段 4 发', () => {
  const phase1 = loadGame();
  const boss1 = setupBoss(phase1, { phase: 1 });
  boss1.attack = 'volley';
  phase1.executeBossAttack(boss1);
  assert.equal(phase1.bullets.filter(b => b.acid).length, 3);

  const phase2 = loadGame();
  const boss2 = setupBoss(phase2, { phase: 2 });
  boss2.attack = 'volley';
  phase2.executeBossAttack(boss2);
  assert.equal(phase2.bullets.filter(b => b.acid).length, 4);
});

test('两段扫描：先低位，0.45 秒后补高位', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });

  boss.attack = 'sweep';
  boss.action = 'tele';
  boss.actionT = 0;
  api.bossUpdate(boss, STEP);

  assert.equal(api.beams.length, 1);
  assert.equal(api.beams[0].y, 620, '第一段应是低位横扫');
  assert.ok(boss.pendingSweep, '应挂起第二段');

  for (let i = 0; i < 30; i += 1) api.bossUpdate(boss, STEP);

  assert.equal(boss.pendingSweep, null);
  assert.equal(api.beams.length, 2);
  assert.equal(api.beams[1].y, 575, '第二段应是高位横扫');
});

test('荚囊投放生成两个小怪', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });

  boss.patternIndex = 4;
  api.startBossAttack(boss);
  assert.equal(boss.attack, 'pod');
  assert.equal(boss.podXs.length, 2);

  boss.actionT = 0;
  api.bossUpdate(boss, STEP);

  const minions = api.enemies.filter(e => e.minion && !e.dead);
  assert.equal(minions.length, 2);
  assert.deepEqual(minions.map(m => m.x), boss.podXs);
});

test('小怪达到上限时荚囊改为酸液齐射', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });

  for (let i = 0; i < api.minionCap; i += 1) {
    api.enemies.push({
      type: 'walker', minion: true, x: 3600 + i * 60, y: 650, w: 70, h: 50,
      hp: 3, maxHp: 3, flash: 0, dead: false,
    });
  }

  boss.patternIndex = 4;
  api.startBossAttack(boss);
  assert.equal(boss.attack, 'volley', '满场时不应空放荚囊');
});

test('重踩：落点内扣 2 格并震动平台，落点外无伤', () => {
  const hit = loadGame();
  const boss1 = setupBoss(hit, { phase: 2 });
  boss1.patternIndex = 6;
  hit.startBossAttack(boss1);
  assert.equal(boss1.attack, 'stomp');

  boss1.actionT = 0;
  hit.bossUpdate(boss1, STEP);

  assert.equal(hit.player.hp, 3, '重踩应扣 2 格');
  assert.ok(hit.platformShake > 0, '重踩应触发平台震动');
  assert.ok(hit.hazards.some(h => h.kind === 'stompCrack'), '应留下裂痕表现');

  const miss = loadGame();
  const boss2 = setupBoss(miss, { phase: 2 });
  boss2.patternIndex = 6;
  miss.startBossAttack(boss2);
  miss.player.x = 3700;
  boss2.actionT = 0;
  miss.bossUpdate(boss2, STEP);

  assert.equal(miss.player.hp, 5, '离开落点不应受伤');
});
