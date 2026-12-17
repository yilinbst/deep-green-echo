'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./harness.cjs');

// 只关心主增益：第一个 createGain 就是音频主通道。
function fakeAudio() {
  const gains = [];
  const ctx = {
    currentTime: 0,
    sampleRate: 48000,
    state: 'running',
    destination: {},
    resume() {},
    createGain() {
      const g = {
        gain: {
          value: 1,
          setValueAtTime() {},
          linearRampToValueAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect() {},
      };
      gains.push(g);
      return g;
    },
    createOscillator() {
      return {
        type: 'sine',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start() {},
        stop() {},
      };
    },
    createBufferSource() {
      return { buffer: null, connect() {}, start() {}, stop() {} };
    },
    createBuffer() {
      return { getChannelData: () => new Float32Array(8) };
    },
    createBiquadFilter() {
      return { type: 'bandpass', frequency: { value: 0 }, Q: { value: 0 }, connect() {} };
    },
  };
  return { ctx, gains };
}

test('默认设置与音量档位映射', () => {
  const api = loadGame();
  assert.equal(api.settings.volume, 4);
  assert.equal(api.settings.musicVolume, 4);
  assert.equal(api.settings.shake, 1);
  assert.equal(api.settings.flash, true);
  assert.equal(api.settings.touchLayout, 'right');
  assert.equal(api.volumeGain(), 0.4);
  assert.equal(api.musicGain(), 0.8);
});

test('暂停菜单：继续、进设置、回标题', () => {
  const api = loadGame();
  api.resetGame();

  assert.equal(api.openPause(), true);
  assert.equal(api.state, 'pause');
  assert.deepEqual([...api.pauseItems.map(i => i.id)], ['resume', 'settings', 'restart', 'title']);

  api.activatePause();
  assert.equal(api.state, 'play', '第一项是继续');

  api.openPause();
  api.movePause(1);
  assert.equal(api.pauseItems[api.pauseIndex].id, 'settings');
  api.activatePause();
  assert.equal(api.state, 'settings');

  api.moveSettings(api.settingsItems.length - 1);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'back');
  api.activateSettings();
  assert.equal(api.state, 'pause', '从暂停进的设置应回到暂停');

  api.movePause(2);
  assert.equal(api.pauseItems[api.pauseIndex].id, 'title');
  api.activatePause();
  assert.equal(api.state, 'title');
});

test('设置项：音量上下限、震屏档位、闪白、触屏布局', () => {
  const api = loadGame();
  api.resetGame();
  api.openSettings('title');
  assert.equal(api.state, 'settings');
  assert.equal(api.settingsIndex, 0);

  api.adjustSetting(1);
  assert.equal(api.settings.volume, 5);
  api.adjustSetting(1);
  assert.equal(api.settings.volume, 5, '音量上限为 5 档');
  for (let i = 0; i < 10; i += 1) api.adjustSetting(-1);
  assert.equal(api.settings.volume, 0);
  assert.equal(api.volumeGain(), 0);

  api.moveSettings(3);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'shake');
  api.adjustSetting(1);
  assert.equal(api.settings.shake, 0);
  api.adjustSetting(1);
  assert.equal(api.settings.shake, 0.5);

  api.moveSettings(1);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'flash');
  api.adjustSetting(1);
  assert.equal(api.settings.flash, false);

  api.moveSettings(1);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'touchLayout');
  const rightJump = api.touchButtons.find(b => b.id === 'jump').x;
  assert.equal(rightJump, 1164);
  assert.equal(api.joy.baseX, 150);

  api.adjustSetting(1);
  assert.equal(api.settings.touchLayout, 'left');
  assert.equal(api.touchButtons.find(b => b.id === 'jump').x, 1280 - rightJump, '左手布局应整体镜像');
  assert.equal(api.joy.baseX, 1280 - 150);
});

test('设置里的音效输出与 M 键共用同一个静音状态', () => {
  const api = loadGame();
  api.openSettings('title');
  api.moveSettings(2);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'mute');
  assert.equal(api.muted, false);

  api.adjustSetting(1);
  assert.equal(api.muted, true);
  assert.equal(api.settingsValue('mute'), '静音');
});

test('音乐音量分轨：独立于主音量调节、0 档停止音乐调度并写档', () => {
  const api = loadGame();
  api.openSettings('title');
  api.moveSettings(1);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'musicVolume');
  assert.equal(api.settingsValue('musicVolume'), '4 / 5');

  api.adjustSetting(1);
  assert.equal(api.settings.musicVolume, 5);
  api.adjustSetting(1);
  assert.equal(api.settings.musicVolume, 5, '音乐音量上限为 5 档');
  assert.equal(api.musicGain(), 1);
  assert.equal(api.settings.volume, 4, '调音乐音量不应改动主音量');

  for (let i = 0; i < 8; i += 1) api.adjustSetting(-1);
  assert.equal(api.settings.musicVolume, 0);
  assert.equal(api.musicGain(), 0);

  const raw = JSON.parse(api.storage.getItem(api.storageKey));
  assert.equal(raw.settings.musicVolume, 0);
  assert.equal(raw.settings.volume, 4);
  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.settings.musicVolume, 0);
  assert.equal(again.settings.volume, 4);

  // 主增益只作用在 bus 上；音乐调度在 0 档应直接返回 false
  const fake = fakeAudio();
  const live = loadGame({ AudioContext: function FakeAudioContext() { return fake.ctx; } });
  live.resumeAudio();
  live.resetGame();
  live.settings.musicVolume = 0;
  assert.equal(live.musicUpdate(1), false, '音乐音量为 0 时不调度音符');
  live.settings.musicVolume = 5;
  assert.equal(live.musicUpdate(1), true, ' nonzero 档位应恢复调度');
});

test('震屏强度为 0 时完全没有位移', () => {
  const api = loadGame();
  api.resetGame();
  api.settings.shake = 0;
  api.hurtPlayer(1);

  let moved = false;
  for (let i = 0; i < 60; i += 1) {
    const off = api.shakeOffset();
    if (off.x !== 0 || off.y !== 0) moved = true;
  }
  assert.equal(moved, false, '关闭震屏后不应有任何位移');

  api.settings.shake = 1;
  let moving = false;
  for (let i = 0; i < 200; i += 1) {
    const off = api.shakeOffset();
    if (off.x !== 0 || off.y !== 0) moving = true;
  }
  assert.equal(moving, true, '开启震屏后应有位移');
});

test('受击闪白可以在设置里关掉', () => {
  const on = loadGame();
  on.resetGame();
  on.hurtPlayer(1);
  assert.ok(on.screenFlash > 0);

  const off = loadGame();
  off.resetGame();
  off.settings.flash = false;
  off.hurtPlayer(1);
  assert.equal(off.screenFlash, 0);
});

test('音量档位作用到音频主增益', () => {
  const fake = fakeAudio();
  const api = loadGame({ AudioContext: function FakeAudioContext() { return fake.ctx; } });

  api.sfx('rifle');
  assert.equal(fake.gains.length > 0, true);
  assert.ok(Math.abs(fake.gains[0].gain.value - 0.4) < 1e-9, '4/5 档应映射到 0.4');

  api.openSettings('title');
  api.adjustSetting(-1);
  assert.ok(Math.abs(fake.gains[0].gain.value - 0.3) < 1e-9, '3/5 档应映射到 0.3');
});
