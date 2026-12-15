'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

// 最小 AudioContext 桩：记录每次合成的振荡器、噪声与频率轨迹。
function makeFakeAudio() {
  const nodes = { osc: [], noise: [] };
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    state: 'running',
    destination: {},
    resume() { this.state = 'running'; },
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
        freqLog: [],
        connect() {},
        start(t) { osc.startT = t; },
        stop(t) { osc.stopT = t; nodes.osc.push(osc); },
      };
      osc.frequency = {
        value: 0,
        setValueAtTime(v) { osc.freqLog.push(v); },
        exponentialRampToValueAtTime(v) { osc.freqLog.push(v); },
      };
      return osc;
    },
    createBufferSource() {
      const src = {
        buffer: null,
        connect() {},
        start(t) { src.startT = t; },
        stop(t) { src.stopT = t; nodes.noise.push(src); },
      };
      return src;
    },
    createBuffer(channels, len) {
      const data = new Float32Array(len);
      return { getChannelData: () => data };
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

function freqsOf(api, nodes, name) {
  nodes.osc.length = 0;
  api.sfx(name);
  return nodes.osc.map(o => o.freqLog[0]);
}

test('没有 AudioContext 时静默降级，不影响玩法', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.sfx('rifle'), false);
  assert.doesNotThrow(() => api.update(STEP));
  assert.equal(api.state, 'play');
});

test('三种预警音的频率形状互不相同', () => {
  const { api, nodes } = loadWithAudio();

  const low = freqsOf(api, nodes, 'warnLow');
  const high = freqsOf(api, nodes, 'warnHigh');
  const acid = freqsOf(api, nodes, 'warnAcid');

  assert.ok(low.length >= 1 && high.length >= 2, '高位预警应是双声');
  assert.ok(acid.length >= 4, '酸雨预警应是三连滴落加低频嗡鸣');
  assert.ok(Math.max(...low) < Math.min(...high), '低位应明显低于高位');
  assert.notDeepEqual(low, acid);
  assert.notDeepEqual(high, acid);
});

test('任何单次音效都不超过 0.6 秒', () => {
  const { api, nodes } = loadWithAudio();

  for (const name of api.sfxNames) {
    nodes.osc.length = 0;
    nodes.noise.length = 0;
    api.sfx(name);
    for (const o of nodes.osc) {
      assert.ok(o.stopT - o.startT <= 0.61, name + ' 的振荡器过长');
    }
    for (const n of nodes.noise) {
      assert.ok(n.stopT - n.startT <= 0.61, name + ' 的噪声过长');
    }
  }
});

test('连续命中做 30 毫秒节流', () => {
  const { api, nodes, ctx } = loadWithAudio();

  nodes.osc.length = 0;
  api.sfx('hitFlesh');
  const firstBurst = nodes.osc.length;
  assert.ok(firstBurst > 0);

  api.sfx('hitFlesh');
  assert.equal(nodes.osc.length, firstBurst, '同一帧内的重复命中应被节流');

  ctx.tick(0.05);
  api.sfx('hitFlesh');
  assert.ok(nodes.osc.length > firstBurst, '超过节流窗口后应重新发声');
});

test('静音后不再合成声音，但游戏状态不受影响', () => {
  const { api, nodes } = loadWithAudio();

  nodes.osc.length = 0;
  api.sfx('rifle');
  assert.ok(nodes.osc.length > 0);

  assert.equal(api.toggleMute(), true);
  assert.equal(api.muted, true);

  nodes.osc.length = 0;
  const before = api.state;
  api.sfx('rifle');
  assert.equal(nodes.osc.length, 0, '静音时不应再产生节点');
  api.update(STEP);
  assert.equal(api.state, before);

  assert.equal(api.toggleMute(), false);
  assert.equal(api.muted, false);
});

test('检查点与受击都接上了音效', () => {
  const { api, nodes } = loadWithAudio();
  api.resetGame();
  api.player.x = 1650;
  api.player.y = 650;
  nodes.osc.length = 0;
  api.update(STEP);
  assert.equal(api.checkpoints[0].active, true);
  assert.ok(nodes.osc.length >= 3, '检查点应是和弦');

  nodes.osc.length = 0;
  nodes.noise.length = 0;
  api.player.invuln = 0;
  api.hurtPlayer(1);
  assert.ok(nodes.osc.length > 0 && nodes.noise.length > 0, '受击应有闷响');
});

test('Boss 每种招式起手都会给预警音', () => {
  const { api, nodes } = loadWithAudio();
  api.resetGame();

  api.bossArena.active = true;
  api.bossArena.cleared = false;
  api.player.x = 3500;
  api.spawnBoss();
  const b = api.boss;
  b.intro = 0;
  b.phase = 2;

  // 二阶段循环：low / quakeRain / sweep / high，用 patternIndex 定点取招。
  const cases = [
    [0, 'low'],
    [1, 'quakeRain'],
    [2, 'sweep'],
    [3, 'high'],
  ];
  for (const [index, attack] of cases) {
    nodes.osc.length = 0;
    b.patternIndex = index;
    api.startBossAttack(b);
    assert.equal(b.attack, attack);
    assert.ok(nodes.osc.length > 0, attack + ' 缺少预警音');
  }
});

test('音频总线：支持时挂上压缩器、混响与延迟', () => {
  const created = { comp: 0, verb: 0, delay: 0 };
  const fake = makeFakeAudio();
  fake.ctx.createDynamicsCompressor = () => {
    created.comp += 1;
    return {
      threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
      attack: { value: 0 }, release: { value: 0 }, connect() {},
    };
  };
  fake.ctx.createConvolver = () => {
    created.verb += 1;
    return { buffer: null, connect() {} };
  };
  fake.ctx.createDelay = () => {
    created.delay += 1;
    return { delayTime: { value: 0 }, connect() {} };
  };

  const api = loadGame({ AudioContext: function FakeAudioContext() { return fake.ctx; } });
  assert.equal(api.sfx('rifle'), true);
  assert.equal(created.comp, 1, '总线应建一个压缩器');
  assert.equal(created.verb, 1, '总线应建一个混响');
  assert.equal(created.delay, 1, '总线应建一个延迟');
});

test('音乐分层：Boss 二阶段比探索段更密', () => {
  const { api, nodes } = loadWithAudio();
  api.resetGame();
  api.bossArena.active = false;
  api.sfx('weaponGet'); // 先解锁音频上下文，音乐只在上下文就绪后产生

  nodes.osc.length = 0;
  for (let i = 0; i < 8; i += 1) api.musicUpdate(1);
  const explore = nodes.osc.length;
  assert.ok(explore > 0, '探索段应有音乐');

  api.bossArena.active = true;
  api.bossArena.cleared = false;
  api.spawnBoss();
  api.boss.phase = 2;

  nodes.osc.length = 0;
  for (let i = 0; i < 8; i += 1) api.musicUpdate(1);
  const boss = nodes.osc.length;
  assert.ok(boss > explore, 'Boss 二阶段应叠更多层：' + boss + ' vs ' + explore);
});

test('新增音效（登场 / 胜利 / 低血 / 冲刺 / 增援 / 成就）都能发声', () => {
  const { api, nodes } = loadWithAudio();
  for (const name of ['bossRoar', 'victory', 'gameover', 'lowHealth', 'dash', 'summon', 'achievement']) {
    nodes.osc.length = 0;
    nodes.noise.length = 0;
    assert.equal(api.sfx(name), true, name + ' 应可播放');
    assert.ok(nodes.osc.length + nodes.noise.length > 0, name + ' 没有产生任何声音');
  }
});
