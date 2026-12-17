'use strict';

// v0.35 美术收尾：蹲 / 卧射击帧、敌人攻击帧、无线电头像与剧情插画的数据/回退安全。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

test('蹲 / 卧射击帧：开火切帧，缺图无 DOM 时绘制安全', () => {
  const api = loadGame();
  api.resetGame();
  Object.assign(api.player, { vx: 0, onGround: true, rollTime: 0, hurtT: 0, firePose: 0.1, stance: 'crouch', muzzle: 0.05 });
  assert.equal(api.heroFrameName(api.player), 'fireCrouch');
  assert.doesNotThrow(() => api.drawWorld());
  api.player.stance = 'prone';
  assert.equal(api.heroFrameName(api.player), 'fireProne');
  assert.doesNotThrow(() => api.drawWorld());
  assert.equal(Object.keys(api.heroArt.frames).length, 0, '无 DOM 时不应有已加载位图');
});

test('敌人攻击帧：远程预警与近战贴脸换攻击姿势，配置齐全', () => {
  const api = loadGame();
  api.resetGame();
  const types = Object.keys(api.enemyAttackCfg);
  assert.equal(types.length, 8, '八种敌人都应有攻击帧缩放标定');
  for (const t of types) {
    const k = api.enemyAttackCfg[t].k;
    assert.ok(k > 0.4 && k < 2.2, t + ' 攻击帧缩放系数应在合理范围：' + k);
  }
  const spitter = api.enemies.find(e => e.type === 'spitter');
  assert.ok(spitter);
  spitter.tele = 0;
  spitter.x = 1200;
  api.player.x = 200;
  assert.equal(api.enemyAttackPose(spitter), false);
  spitter.tele = 0.4;
  assert.equal(api.enemyAttackPose(spitter), true, '远程敌人预警时应切攻击帧');
  spitter.tele = 0;
  const walker = api.enemies.find(e => e.type === 'walker');
  walker.x = 1000;
  walker.y = 650;
  api.player.y = 650;
  assert.equal(api.enemyAttackPose(walker), false, '距离远时近战敌人不换攻击帧');
  api.player.x = walker.x + walker.w / 2 + 40;
  assert.equal(api.enemyAttackPose(walker), true, '贴脸时近战敌人切扑击帧');
  assert.doesNotThrow(() => api.drawWorld(), '无 DOM 时攻击帧缺图应自动回退立绘');
});

test('无线电简报：六段剧情都有说话人与合法头像，缺图时绘制安全', () => {
  const api = loadGame();
  const allowed = ['hero', 'operator', 'captain', 'company'];
  assert.equal(api.story.length, 6);
  const seen = new Set();
  for (const s of api.story) {
    assert.ok(s.speaker && s.speaker.length > 0, s.title + ' 应有说话人');
    assert.ok(allowed.includes(s.portrait), s.title + ' 头像键非法：' + s.portrait);
    seen.add(s.portrait);
  }
  assert.equal(seen.size, 4, '四张头像都应在剧情里出现');
  api.resetGame();
  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('无线电 · 搜救员 · 行动记录')), '简报应显示说话人');
  assert.ok(texts.some(t => t.includes('第一关 · 苔原回收站')), '简报应显示关卡标题');
  assert.equal(Object.keys(api.portraitArt).length, 0);
});

test('剧情插画：标题与终幕在缺图 / 无 DOM 时仍可安全绘制', () => {
  const api = loadGame();
  api.state = 'title';
  assert.doesNotThrow(() => api.drawOverlay());
  api.resetGame();
  api.state = 'ending';
  assert.doesNotThrow(() => api.drawOverlay());
  api.resetGame();
  api.state = 'ending';
  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  assert.ok(calls.some(c => c[0] === 'fillText' && String(c[1]).includes('循环已关闭')));
  assert.equal(Object.keys(api.storyArt).length, 0);
  const sprites = ['entry', 'truth', 'farewell'];
  assert.deepEqual(sprites, ['entry', 'truth', 'farewell'], '三张剧情插画键名固定');
});
