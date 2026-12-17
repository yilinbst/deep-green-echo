'use strict';

// v0.53 表现层统一：程序化部件墨线质感（drawInkPart）、状态化裂纹 / 残端 / 过热、敌人受击定格与后挫。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

// 假 ctx 把 createLinearGradient / createRadialGradient 直接挂在对象上、不进 calls，
// 这里包一层计数以便断言“确实走了渐变”。
function spyGradients(api) {
  const ctx = api.__ctx;
  const oldL = ctx.createLinearGradient;
  const oldR = ctx.createRadialGradient;
  const counter = { linear: 0, radial: 0 };
  ctx.createLinearGradient = (...args) => { counter.linear += 1; return oldL(...args); };
  ctx.createRadialGradient = (...args) => { counter.radial += 1; return oldR(...args); };
  return counter;
}

test('drawInkPart：统一墨线部件绘制路径（渐变填充 + 裁剪高光 + 裂纹 + 过热 + 描边）', () => {
  const api = loadGame();
  const calls = api.__ctx.calls;
  const grad = spyGradients(api);
  calls.length = 0;
  api.drawInkPart(() => { api.__ctx.beginPath(); api.__ctx.moveTo(-10, -10); api.__ctx.lineTo(10, 0); api.__ctx.lineTo(-10, 10); }, {
    box: { x: -10, y: -10, w: 20, h: 20 },
    top: '#d6d6d6', mid: '#8a8a8a', bottom: '#333333',
    cracks: 0.6, heat: 0.7, seed: 5,
  });
  const names = calls.map(c => c[0]);
  assert.ok(grad.linear >= 2, '应创建受光填充与高光 / 过热渐变');
  assert.ok(names.includes('clip'), '应在路径内裁剪高光、裂纹与余烬');
  assert.ok(names.includes('stroke'), '应描出墨线外轮廓');
  const fills = calls.filter(c => c[0] === 'fill');
  assert.ok(fills.length >= 1);
  const strokes = calls.filter(c => c[0] === 'stroke');
  assert.ok(strokes.length >= 3, '外轮廓 + 裂纹折线应有多次描边');
  // 不含裂纹 / 过热时只保留基础高光与描边，不画裂纹折线。
  calls.length = 0;
  api.drawInkPart(() => { api.__ctx.beginPath(); api.__ctx.arc(0, 0, 8, 0, Math.PI * 2); }, {
    box: { x: -8, y: -8, w: 16, h: 16 }, cracks: 0, heat: 0,
  });
  assert.equal(calls.filter(c => c[0] === 'stroke').length, 1, '无裂纹时只描一次外轮廓');
  assert.ok(calls.some(c => c[0] === 'clip'));
});

test('bossPartState：残血 / 二阶段加深裂纹，过热与可反击窗口泛余烬', () => {
  const api = loadGame();
  const full = api.bossPartState({ hp: 100, maxHp: 100, phase: 1, vulnerable: 0, charging: 0 });
  assert.equal(full.cracks, 0);
  assert.ok(full.heat <= 0.01);
  const half = api.bossPartState({ hp: 50, maxHp: 100, phase: 2, vulnerable: 0, charging: 0 });
  assert.ok(half.cracks > 0.4, '半血二阶段裂纹应明显：' + half.cracks);
  assert.ok(half.heat > 0.4, '二阶段余烬应升起：' + half.heat);
  const low = api.bossPartState({ hp: 12, maxHp: 100, phase: 2, vulnerable: 0, charging: 0 });
  assert.ok(low.cracks > half.cracks, '越残血裂纹越密');
  const hot = api.bossPartState({ hp: 60, maxHp: 100, phase: 1, vulnerable: 1.2, charging: 0 });
  assert.ok(hot.heat > 0.85, '可反击 / 过热窗口应最亮');
  const drill = api.bossPartState({ hp: 60, maxHp: 100, phase: 1, vulnerable: 0, charging: 0.2 });
  assert.ok(drill.heat > 0.85, '钻头突进蓄力应过热');
  assert.deepEqual({ ...api.bossPartState(null) }, { cracks: 0, heat: 0 });
});

test('drawCoreWear：核心裂纹随血量 / 阶段生长，过热窗口叠光晕', () => {
  const api = loadGame();
  const calls = api.__ctx.calls;
  const grad = spyGradients(api);
  const boss = { hp: 100, maxHp: 100, phase: 1, vulnerable: 0, charging: 0 };
  calls.length = 0;
  const gradBefore = grad.radial;
  api.drawCoreWear(10, 20, 16, boss, '#57d0c3', 31);
  assert.equal(calls.length, 0, '满血一阶段无裂纹也不泛光');
  assert.equal(grad.radial, gradBefore);

  boss.hp = 30; boss.phase = 2;
  calls.length = 0;
  api.drawCoreWear(10, 20, 16, boss, '#57d0c3', 31);
  const strokes = calls.filter(c => c[0] === 'stroke');
  assert.ok(strokes.length >= 3, '残血二阶段应长出多条裂纹');
  assert.ok(grad.radial > gradBefore, '二阶段应叠核心余烬光晕');

  boss.phase = 3; boss.hp = 100; boss.vulnerable = 1;
  calls.length = 0;
  api.drawCoreWear(0, 0, 20, boss, '#ff9a6a', 7);
  assert.ok(calls.filter(c => c[0] === 'stroke').length >= 4, '三阶段核心应叠更密裂纹');
  assert.ok(calls.some(c => c[0] === 'arc'), '过热窗口应叠加发光球');
});

test('markEnemyHit：普通敌人受击定格 0.04 秒并朝弹道方向后挫，Boss 不受影响', () => {
  const api = loadGame();
  api.resetGame();
  const enemy = api.enemies.find(e => !e.dead && e.type !== 'boss');
  assert.ok(enemy);
  const hpBefore = enemy.hp;
  api.markEnemyHit(enemy, -3);
  assert.equal(enemy.hitStop, 0.04);
  assert.equal(enemy.recoil, 1);
  assert.equal(enemy.recoilDir, -1);
  assert.equal(enemy.hp, hpBefore, '后挫 / 定格只影响表现，不改血量');

  api.update(STEP);
  assert.ok(enemy.hitStop < 0.04 && enemy.hitStop > 0, 'hit-stop 应逐帧递减');
  assert.ok(enemy.recoil < 1 && enemy.recoil > 0, '后挫应逐帧衰减');
  for (let i = 0; i < 12; i += 1) api.update(STEP);
  assert.equal(enemy.hitStop, 0);
  assert.equal(enemy.recoil, 0);

  api.markEnemyHit(enemy, 0);
  assert.equal(enemy.recoilDir, 1, '水平零位移默认朝正方向');
  const boss = { type: 'boss', dead: false, hitStop: undefined, recoil: undefined };
  api.markEnemyHit(boss, 1);
  assert.equal(boss.hitStop, undefined, 'Boss 不套用普通敌人 hit-stop');
  enemy.dead = true;
  api.markEnemyHit(enemy, 1);
  assert.equal(enemy.recoilDir, 1);
});

test('drawArmStump：断臂残端走墨线部件 + 裸露内构 + 跳动火花', () => {
  const api = loadGame();
  const calls = api.__ctx.calls;
  const grad = spyGradients(api);
  calls.length = 0;
  const boss = { hp: 35, maxHp: 100, phase: 2, vulnerable: 0, charging: 0 };
  assert.doesNotThrow(() => api.drawArmStump(boss, 1));
  const names = calls.map(c => c[0]);
  assert.ok(grad.linear >= 2, '残端应带墨线部件渐变与超高光');
  assert.ok(names.includes('ellipse'), '应画出裸露内构的断口');
  assert.ok(names.filter(n => n === 'arc').length >= 3, '断口应叠跳动火花');
  assert.ok(names.includes('clip'));
});
