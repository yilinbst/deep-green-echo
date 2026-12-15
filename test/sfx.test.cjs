'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, setupBoss, STEP } = require('./harness.cjs');

// 只关心“有没有发声”，噪声与振荡器都记一笔。
function makeFakeAudio() {
  const nodes = { osc: [], noise: [] };
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    state: 'running',
    destination: {},
    resume() {},
    tick(sec) { this.currentTime += sec; },
    createGain() {
      return {
        gain: {
          value: 1,
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
    },
    createOscillator() {
      const osc = {
        type: 'sine',
        connect() {},
        start() {},
        stop() { nodes.osc.push(osc); },
      };
      osc.frequency = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} };
      return osc;
    },
    createBufferSource() {
      const src = { buffer: null, connect() {}, start() {}, stop() { nodes.noise.push(src); } };
      return src;
    },
    createBuffer(channels, len) {
      return { getChannelData: () => new Float32Array(len) };
    },
    createBiquadFilter() {
      return { type: 'bandpass', frequency: { value: 0 }, Q: { value: 0 }, connect() {} };
    },
  };
  return { ctx, nodes };
}

function loadWithAudio() {
  const fake = makeFakeAudio();
  const api = loadGame({ AudioContext: function FakeAudioContext() { return fake.ctx; } });
  return { api, ...fake };
}

function voicesLeft(nodes) {
  return nodes.osc.length + nodes.noise.length;
}

test('新增的动作、菜单与敌人音效都能发声', () => {
  const { api, nodes } = loadWithAudio();
  const added = [
    'jump', 'roll', 'land', 'switchWeapon', 'empty',
    'enemyWarn', 'enemyDeath', 'phase', 'menuMove', 'menuConfirm',
    'warnDrill', 'warnRock', 'drill', 'rockFall',
  ];
  for (const name of added) {
    assert.ok(api.sfxNames.includes(name), name + ' 应加入音效表');
    nodes.osc.length = 0;
    nodes.noise.length = 0;
    assert.equal(api.sfx(name), true);
    assert.ok(voicesLeft(nodes) > 0, name + ' 应有实际发声');
  }
});

test('跳跃与落地各响一次', () => {
  const { api, nodes } = loadWithAudio();
  api.resetGame();
  settle(api, 0.2);

  nodes.osc.length = 0;
  nodes.noise.length = 0;
  api.tryJump();
  assert.ok(nodes.osc.length > 0, '起跳应有音效');

  nodes.osc.length = 0;
  nodes.noise.length = 0;
  settle(api, 1.2);
  assert.equal(api.player.onGround, true);
  assert.ok(voicesLeft(nodes) > 0, '落地应有音效');
});

test('切枪与空仓分别有声', () => {
  const { api, nodes } = loadWithAudio();
  api.resetGame();
  settle(api, 0.2);

  nodes.osc.length = 0;
  api.switchWeapon();
  assert.equal(api.weapon, 'shotgun');
  assert.ok(nodes.osc.length > 0, '切枪应有音效');

  // 打空 8 发散射弹药后，再按切枪应给空仓提示音。
  for (let i = 0; i < 8; i += 1) {
    api.shoot();
    settle(api, 0.6);
  }
  assert.equal(api.weapon, 'rifle');
  assert.equal(api.ammo, 0);

  nodes.osc.length = 0;
  nodes.noise.length = 0;
  api.switchWeapon();
  assert.equal(api.weapon, 'rifle', '没有弹药时不应切枪');
  assert.ok(voicesLeft(nodes) > 0, '空仓应有提示音');
});

test('Boss 阶段转换与敌人死亡都会发声', () => {
  const { api, nodes } = loadWithAudio();
  const boss = setupBoss(api, { phase: 1, hp: 100 });
  boss.hp = boss.maxHp * 0.4;

  nodes.osc.length = 0;
  api.bossUpdate(boss, STEP);
  assert.equal(boss.phase, 2);
  assert.ok(nodes.osc.length > 0, '阶段转换应有音效');

  api.resetGame();
  api.player.x = 620;
  settle(api, 0.1);
  const walker = api.enemies.find(e => e.type === 'walker' && !e.dead);
  assert.ok(walker);
  walker.hp = 1;
  api.bullets.push({
    x: walker.x, y: walker.y - walker.h / 2,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 1, grav: 0, color: '#d8fff7',
  });
  nodes.osc.length = 0;
  nodes.noise.length = 0;
  api.updateBullets(STEP);
  assert.equal(walker.dead, true);
  assert.ok(nodes.noise.length > 0, '敌人死亡应有音效');
});

test('暂停菜单与确认有独立音效', () => {
  const { api, nodes } = loadWithAudio();
  api.resetGame();

  nodes.osc.length = 0;
  api.openPause();
  assert.ok(nodes.osc.length > 0, '打开暂停应有确认音');

  nodes.osc.length = 0;
  api.movePause(1);
  assert.ok(nodes.osc.length > 0, '移动光标应有音效');

  nodes.osc.length = 0;
  api.activatePause();
  assert.ok(nodes.osc.length > 0, '确认选项应有音效');
});
