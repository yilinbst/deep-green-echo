'use strict';

// v0.51 设置与输入体验：音效 / 音乐真分轨、存档 v5 迁移、手柄键位重映射、触觉反馈与 PWA 接线。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, STEP } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');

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
        ramps: [],
        sets: [],
        gain: {
          value: 1,
          setValueAtTime(v) { g.sets.push(v); },
          linearRampToValueAtTime(v) { g.ramps.push(v); },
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

function makePad(buttonCount = 18) {
  const pad = {
    connected: true,
    axes: [0, 0],
    buttons: Array.from({ length: buttonCount }, () => ({ pressed: false, value: 0 })),
  };
  return pad;
}

function press(pad, index, down) {
  pad.buttons[index] = { pressed: down, value: down ? 1 : 0 };
}

test('音效 / 音乐真分轨：各自缩放声源峰值，互不影响，主增益只做静音开关', () => {
  const fake = fakeAudio();
  const api = loadGame({ AudioContext: function FakeAudioContext() { return fake.ctx; } });
  api.resumeAudio();
  api.resetGame();
  assert.ok(fake.gains.length >= 1, '应建立音频主增益');
  const master = fake.gains[0];

  // 音效 5 档（0.5）与音乐 1 档（0.1）：两边峰值应各按自己的档位缩放。
  api.settings.sfxVolume = 5;
  api.settings.musicVolume = 1;
  assert.ok(Math.abs(api.sfxGain() - 0.5) < 1e-9);
  assert.ok(Math.abs(api.musicGain() - 0.1) < 1e-9);

  let from = fake.gains.length;
  assert.equal(api.sfx('rifle'), true);
  const sfxPeaks = fake.gains.slice(from).filter(g => g.ramps.length > 0 || g.sets.length > 0).map(g => g.ramps[0] || g.sets[0]);
  assert.equal(sfxPeaks.length, 2, '步枪音效应包含一段噪声与一段音调');
  assert.ok(Math.abs(sfxPeaks[0] - 0.18 * 0.5) < 1e-9, '噪声峰值按音效档位缩放');
  assert.ok(Math.abs(sfxPeaks[1] - 0.10 * 0.5) < 1e-9, '音调峰值按音效档位缩放');
  assert.equal(master.gain.value, 1, '分轨缩放不应落到主增益上');

  from = fake.gains.length;
  assert.equal(api.musicUpdate(1), true, '音乐 1 档仍应调度');
  const musicPeaks = fake.gains.slice(from).filter(g => g.ramps.length > 0 || g.sets.length > 0).map(g => g.ramps[0] || g.sets[0]);
  assert.ok(musicPeaks.length >= 2, '探索层应至少有低音与八度跳进两层');
  assert.ok(Math.abs(musicPeaks[0] - 0.05 * 0.1) < 1e-9, '音乐低音按音乐档位缩放');
  assert.ok(Math.abs(musicPeaks[1] - 0.022 * 0.1) < 1e-9, '音乐中音按音乐档位缩放');

  // 音效归零不影响音乐调度，音乐归零停止调度；主增益始终为 1。
  api.settings.sfxVolume = 0;
  assert.equal(api.musicUpdate(1), true, '音效静音不应影响音乐调度');
  assert.equal(master.gain.value, 1);
  api.settings.sfxVolume = 5;
  api.settings.musicVolume = 0;
  assert.equal(api.musicUpdate(1), false, '音乐 0 档应停止调度');
  assert.equal(api.sfxGain(), 0.5, '音乐归零不应影响音效增益');

  // 静音开关：主增益 0 / 1，同时拦截音效与音乐调度。
  api.toggleMute();
  assert.equal(master.gain.value, 0, '静音时主增益为 0');
  api.settings.musicVolume = 4;
  assert.equal(api.sfx('rifle'), false, '静音时音效不出声');
  assert.equal(api.musicUpdate(1), false, '静音时音乐不调度');
  api.toggleMute();
  assert.equal(master.gain.value, 1, '取消静音后主增益恢复 1');
  fake.ctx.currentTime += 1; // 越过步枪音效的节流窗口
  assert.equal(api.sfx('rifle'), true);
});

test('存档 v5 迁移：旧 volume 分拆为音效 / 音乐，触觉与手柄键位缺字段回退默认', () => {
  const KEY = 'dge.save.v1';
  // v4：同时存在 volume（旧主音量）与 musicVolume（v0.41 分轨）——各自迁移，互不覆盖。
  const v4 = loadGame({
    storageSeed: {
      [KEY]: JSON.stringify({
        version: 4,
        settings: { volume: 3, musicVolume: 1, shake: 0.5, flash: false, touchLayout: 'left', difficulty: 'hardcore', music: false },
        muted: true,
      }),
    },
  });
  assert.equal(v4.settings.sfxVolume, 3);
  assert.equal(v4.settings.musicVolume, 1);
  assert.equal(v4.settings.haptics, true);
  assert.deepEqual({ ...v4.settings.padKeys }, { ...v4.defaultPadKeys });
  assert.equal(v4.settings.shake, 0.5);
  assert.equal(v4.muted, true);

  // v3：只有 volume——音效与缺失的音乐音量都沿用旧值。
  const v3 = loadGame({
    storageSeed: { [KEY]: JSON.stringify({ version: 3, settings: { volume: 2 } }) },
  });
  assert.equal(v3.settings.sfxVolume, 2);
  assert.equal(v3.settings.musicVolume, 2);
  assert.equal(v3.settings.haptics, true);

  // 写回后版本号应为 5，旧 volume 字段不再写盘。
  v4.saveGame();
  const raw = JSON.parse(v4.storage.getItem(KEY));
  assert.equal(raw.version, 5);
  assert.equal(raw.settings.sfxVolume, 3);
  assert.equal(raw.settings.musicVolume, 1);
  assert.equal(raw.settings.haptics, true);
  assert.equal(raw.settings.volume, undefined, '旧 volume 字段不应再写盘');
});

test('设置页 11 行与触觉开关：行距不重叠，切换时触发一次短震动并落盘', () => {
  const vib = [];
  const api = loadGame({ navigator: { vibrate(ms) { vib.push(ms); return true; } } });
  assert.deepEqual(
    [...api.settingsItems.map(i => i.id)],
    ['sfxVolume', 'musicVolume', 'mute', 'haptics', 'shake', 'flash', 'touchLayout', 'difficulty', 'music', 'keys', 'back'],
  );
  // 行矩形不重叠且都在画面内。
  for (let i = 0; i < api.settingsItems.length; i += 1) {
    const r = api.settingsItemRect(i);
    assert.ok(r.y >= 0 && r.y + r.h <= 720, '设置行应在画面内');
    if (i > 0) {
      const prev = api.settingsItemRect(i - 1);
      assert.ok(r.y >= prev.y + prev.h, '相邻设置行不应重叠');
    }
  }

  api.openSettings('title');
  api.moveSettings(3);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'haptics');
  assert.equal(api.settingsValue('haptics'), '开');
  api.adjustSetting(1);
  assert.equal(api.settings.haptics, false);
  assert.equal(api.settingsValue('haptics'), '关');
  assert.deepEqual(vib, [], '关闭触觉时不震动');

  api.adjustSetting(1);
  assert.equal(api.settings.haptics, true);
  assert.equal(api.settingsValue('haptics'), '开');
  assert.deepEqual(vib, [18], '重新打开触觉时给一次短震动确认');

  const raw = JSON.parse(api.storage.getItem(api.storageKey));
  assert.equal(raw.settings.haptics, true);
});

test('触觉反馈：关闭设置后 buzz 直接返回 false，翻滚 / 受击会触发震动', () => {
  const vib = [];
  const api = loadGame({ navigator: { vibrate(ms) { vib.push(ms); return true; } } });
  assert.equal(api.buzz(20), true);
  assert.deepEqual(vib, [20]);

  api.settings.haptics = false;
  assert.equal(api.buzz(20), false);
  assert.deepEqual(vib, [20], '关闭后不应再调用震动');

  api.settings.haptics = true;
  api.resetGame();
  api.player.onGround = true;
  vib.length = 0;
  api.roll();
  assert.deepEqual(vib, [12], '翻滚应触发短震动');

  api.resetGame();
  vib.length = 0;
  api.hurtPlayer(1);
  assert.deepEqual(vib, [35], '受击应触发较长震动');

  // 设备没有 vibrate 或调用抛错时静默返回 false。
  const plain = loadGame();
  assert.equal(plain.buzz(20), false);
  const broken = loadGame({ navigator: { vibrate() { throw new Error('blocked'); } } });
  assert.equal(broken.buzz(20), false);
});

test('手柄键位重映射：默认映射、改键互换、保留键拒绝与存档持久化', () => {
  const api = loadGame();
  assert.deepEqual({ ...api.defaultPadKeys }, { jump: 0, roll: 1, fire: 2, switch: 3, stance: 4, aim: 5, support: 6, interact: 7 });
  assert.equal(api.padButtonName(0), 'A');
  assert.equal(api.padButtonName(4), 'LB');
  assert.equal(api.padButtonName(7), 'RT');
  assert.equal(api.padButtonName(16), 'Home');
  assert.deepEqual([...api.padBindItems.map(i => i.id)], ['jump', 'roll', 'fire', 'switch', 'stance', 'aim', 'support', 'interact']);

  // 默认映射下按钮 6 / 7 分别对应救援信标与交互。
  const pad = makePad();
  press(pad, 6, true);
  assert.equal(api.padSnapshot(pad).support, true);
  press(pad, 6, false);
  press(pad, 7, true);
  assert.equal(api.padSnapshot(pad).interact, true);
  press(pad, 7, false);

  // 把跳跃改到按钮 2（原射击）：冲突动作自动互换。
  assert.equal(api.assignPadKey('jump', 2), true);
  assert.equal(api.padKeyFor('jump'), 2);
  assert.equal(api.padKeyFor('fire'), 0);
  assert.ok(api.keyNotice.includes('互换'));
  press(pad, 2, true);
  const snap = api.padSnapshot(pad);
  assert.equal(snap.jump, true);
  assert.equal(snap.fire, false);
  press(pad, 2, false);
  press(pad, 0, true);
  const swapped = api.padSnapshot(pad);
  assert.equal(swapped.fire, true);
  assert.equal(swapped.jump, false);
  press(pad, 0, false);

  // 保留键（Back / Start / Home）拒绝绑定，越界与非整数也拒绝。
  for (const reserved of [8, 9, 16]) {
    assert.equal(api.assignPadKey('jump', reserved), false, '按钮 ' + reserved + ' 应保留');
    assert.equal(api.padKeyFor('jump'), 2);
  }
  assert.ok(api.keyNotice.includes('保留'));
  assert.equal(api.assignPadKey('nope', 3), false);
  assert.equal(api.assignPadKey('jump', '3'), false);
  assert.equal(api.assignPadKey('jump', 1.5), false);
  assert.equal(api.assignPadKey('jump', NaN), false);
  assert.equal(api.assignPadKey('jump', 2), true, '重复绑定当前按钮视为成功且不改变');

  // 写档与重启恢复。
  const raw = JSON.parse(api.storage.getItem(api.storageKey));
  assert.equal(raw.settings.padKeys.jump, 2);
  assert.equal(raw.settings.padKeys.fire, 0);
  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.padKeyFor('jump'), 2);
  assert.equal(again.padKeyFor('fire'), 0);

  // 按当前手柄键位快照：按钮 2 此时是跳跃。
  press(pad, 2, true);
  assert.equal(again.padSnapshot(pad).jump, true);
});

test('按键设置页：键盘 / 手柄页签切换、默认重置与重新进入回到键盘页', () => {
  const api = loadGame();
  api.openKeySettings();
  assert.equal(api.keysTab, 'keyboard');
  assert.equal(api.keyBindItems.length, 9);
  assert.equal(api.state, 'keys');

  assert.equal(api.switchKeysTab('gamepad'), 'gamepad');
  assert.equal(api.keyBindItems.length, 8);
  assert.equal(api.keysIndex, 0);

  // 页面绘制包含页签与手柄按钮名，不抛错。
  const calls = api.__ctx.calls;
  calls.length = 0;
  assert.doesNotThrow(() => api.drawOverlay());
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.includes('键盘') && texts.includes('手柄'), '应画出键盘 / 手柄两个页签');
  assert.ok(texts.some(t => t.includes('按下想绑定的手柄按钮')), '手柄页应给出捕获提示');
  assert.ok(texts.includes('A') && texts.includes('LB') && texts.includes('RT'), '应显示当前手柄按钮名');

  // 改手柄键位 + 改键盘键位，手柄页重置只影响手柄映射。
  api.assignPadKey('jump', 2);
  api.assignKey('fire', 'KeyU');
  api.moveKeyIndex(-1);
  assert.equal(api.keysIndex, api.padBindItems.length, '最后一行是恢复默认手柄键位');
  api.activateKeyItem();
  assert.ok(api.keyNotice.includes('恢复默认手柄键位'));
  assert.equal(api.padKeyFor('jump'), 0);
  assert.equal(api.padKeyFor('fire'), 2);
  assert.equal(api.keyFor('fire'), 'KeyU', '重置手柄键位不应改动键盘键位');

  // 切回键盘页再重置，仅恢复键盘键位。
  api.switchKeysTab('keyboard');
  api.moveKeyIndex(-1);
  api.activateKeyItem();
  assert.ok(api.keyNotice.includes('恢复默认键位'));
  assert.equal(api.keyFor('fire'), 'KeyJ');

  // Tab 切换：不传参数时在两侧来回切。
  api.switchKeysTab();
  assert.equal(api.keysTab, 'gamepad');
  api.switchKeysTab();
  assert.equal(api.keysTab, 'keyboard');

  // 关闭后重新进入总回到键盘页。
  api.closeKeySettings();
  assert.equal(api.state, 'settings');
  api.openKeySettings();
  assert.equal(api.keysTab, 'keyboard');
  assert.equal(api.keysIndex, 0);
});

test('手柄捕获与运行期：新按钮完成改键，轮询按新键位触发支援', () => {
  const pad = makePad();
  const api = loadGame({ navigator: { getGamepads: () => [pad] } });
  api.openKeySettings();
  api.switchKeysTab('gamepad');
  api.moveKeyIndex(2); // 射击
  assert.equal(api.padBindItems[api.keysIndex].id, 'fire');
  api.activateKeyItem();
  assert.equal(api.padCapture, 'fire');

  // 按住按钮 5（默认索敌）：update 里轮询捕获，把射击改绑到按钮 5。
  press(pad, 5, true);
  api.update(STEP);
  assert.equal(api.padCapture, null, '捕获到新按钮后应结束等待');
  assert.equal(api.padKeyFor('fire'), 5);
  assert.equal(api.padKeyFor('aim'), 2, '原动作应互换到按钮 2');
  assert.ok(api.keyNotice.includes('互换'));
  press(pad, 5, false);

  // 回到游戏：按住新射击键（按钮 5）应开火，旧按键（按钮 2）不再开火。
  api.closeKeySettings();
  api.resetGame();
  for (const e of api.enemies) e.dead = true;
  const before = api.bullets.length;
  press(pad, 2, true);
  api.update(STEP);
  assert.equal(api.bullets.length, before, '旧射击键不应再开火');
  press(pad, 2, false);
  press(pad, 5, true);
  api.update(STEP);
  assert.ok(api.bullets.length > before, '新射击键应开火');
  press(pad, 5, false);

  // 交互与救援信标默认映射：在游戏里按按钮 6 部署信标。
  api.resetGame();
  for (const e of api.enemies) e.dead = true;
  api.player.invuln = 30;
  press(pad, 6, true);
  api.update(STEP);
  assert.ok(api.beacon, '按支持键应部署救援信标');
  press(pad, 6, false);
});

test('PWA：manifest、192 / 512 图标、index 接线与 Service Worker 壳资源', () => {
  const proto = path.join(ROOT, 'prototype');
  const manifestPath = path.join(proto, 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), '应存在 manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.name, '深绿回声 · Deep Green Echo');
  assert.equal(manifest.short_name, '深绿回声');
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.orientation, 'landscape');
  assert.equal(manifest.background_color, '#0a1410');
  assert.equal(manifest.theme_color, '#0a1410');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(i => i.sizes === size + 'x' + size && i.type === 'image/png' && i.purpose === 'any');
    assert.ok(icon, 'manifest 应声明 ' + size + ' PNG 图标');
    const file = path.join(proto, icon.src);
    assert.ok(fs.existsSync(file), '图标文件应存在：' + icon.src);
    const buf = fs.readFileSync(file);
    assert.deepEqual([...buf.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], '应是合法 PNG 签名');
    assert.equal(buf.readUInt32BE(16), size, 'PNG 宽度应为 ' + size);
    assert.equal(buf.readUInt32BE(20), size, 'PNG 高度应为 ' + size);
    assert.ok(buf.length > 1024 && buf.length < 400 * 1024, '图标体积应合理：' + buf.length);
  }
  assert.ok(manifest.icons.some(i => i.purpose === 'maskable'), '应提供 maskable 用途图标');

  const html = fs.readFileSync(path.join(proto, 'index.html'), 'utf8');
  assert.ok(html.includes('rel="manifest" href="manifest.webmanifest"'), 'index 应引用 manifest');
  assert.ok(html.includes('name="theme-color" content="#0a1410"'), 'theme-color 应与 manifest 一致');
  assert.ok(html.includes('rel="apple-touch-icon" href="icons/icon-192.png"'), '应声明 apple-touch-icon');
  assert.ok(html.includes('icons/icon-192.png'), '应引用 192 图标');

  const sw = fs.readFileSync(path.join(proto, 'sw.js'), 'utf8');
  const m = sw.match(/const CACHE = 'dge-shell-(v[\d.]+)';/);
  assert.ok(m, '缓存名应绑定版本号');
  const src = fs.readFileSync(path.join(proto, 'game.js'), 'utf8');
  assert.ok(src.includes("const GAME_VERSION = '" + m[1] + "';"), '缓存名版本应与 GAME_VERSION 同步');
  for (const entry of ['./manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png']) {
    assert.ok(sw.includes("'" + entry + "'"), 'Service Worker 壳列表应包含 ' + entry);
  }
});
