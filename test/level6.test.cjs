'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

test('第六关是最后救援，Boss 是回声领队，数据通过自检', () => {
  const api = loadGame();
  api.loadLevel(5);
  const lv = api.level;
  assert.equal(lv.id, 'level-6');
  assert.equal(lv.bossKind, 'echoLeader');
  assert.ok(lv.bossName.includes('回声领队'));
  assert.deepEqual(Array.from(api.validateLevel(lv)), []);
  assert.equal(api.levels.length, 6, '六关构成一个战役周期');
});

test('回声领队按 66% / 33% 血线进入二三阶段', () => {
  const api = loadGame();
  api.loadLevel(5);
  const boss = setupBoss(api);
  assert.equal(boss.phase, 1);
  assert.equal(boss.maxHp, 160);

  boss.hp = boss.maxHp * 0.6;
  api.bossUpdate(boss, STEP);
  assert.equal(boss.phase, 2);
  assert.ok(boss.stagger > 0, '阶段转换应给出硬直窗口');

  boss.stagger = 0;
  boss.hp = boss.maxHp * 0.3;
  api.bossUpdate(boss, STEP);
  assert.equal(boss.phase, 3);
  assert.ok(api.toastText.includes('第三阶段'), api.toastText);
});

test('回声领队的横扫与地面尖刺都会生成危险区', () => {
  const api = loadGame();
  api.loadLevel(5);
  const boss = setupBoss(api);

  boss.attack = 'sweep';
  boss.action = 'tele';
  boss.actionT = 0.005;
  api.bossUpdate(boss, STEP);
  assert.ok(api.hazards.some(h => h.kind === 'armSweep'), '横扫应生成低位危险带');

  api.hazards.length = 0;
  boss.phase = 3;
  boss.attack = 'spike';
  boss.action = 'tele';
  boss.actionT = 0.005;
  boss.spikeXs = [4400, 4600, 4800];
  api.bossUpdate(boss, STEP);
  const spikes = api.hazards.filter(h => h.kind === 'scanColumn');
  assert.equal(spikes.length, 3, '三阶段尖刺应有三根');
});

test('冲锋撞到玩家扣 2 格', () => {
  const api = loadGame();
  api.loadLevel(5);
  const boss = setupBoss(api);
  api.player.x = boss.x - 180;
  api.player.y = 650;
  api.player.hp = 5;
  api.player.invuln = 0;

  boss.chargeDir = -1;
  boss.charging = 0.6;
  for (let i = 0; i < 30 && api.player.hp === 5; i += 1) api.bossUpdate(boss, STEP);

  assert.equal(api.player.hp, 3, '冲锋命中应扣 2 格');
  assert.equal(boss.charging, 0, '命中后冲锋结束');
});

test('击破回声领队进入结局页', () => {
  const api = loadGame();
  api.loadLevel(5);
  const boss = setupBoss(api, { phase: 3, hp: 2 });
  api.bullets.push({
    x: boss.x, y: boss.y - 128, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 3, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  api.chooseBossReward(0);
  assert.equal(boss.dead, true);

  settle(api, 2.2);
  assert.equal(api.state, 'ending', '最终 Boss 击破后应进入结局');

  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('循环已关闭')), '结局页应有关闭循环的标题');
  assert.ok(texts.some(t => t.includes('先救人')), '结局页应有领队守则');
});
