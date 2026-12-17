'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss, settle, STEP } = require('./harness.cjs');

const KEY = 'dge.save.v1';

function readRaw(api) {
  return JSON.parse(api.storage.getItem(KEY));
}

// 复用 flow.test 的击杀方式，把一局打到结算。
function winRun(api) {
  const boss = setupBoss(api, { phase: 2, hp: 2 });
  api.bullets.push({
    x: boss.x, y: boss.y - 130,
    vx: 0, vy: 0, r: 4, life: 1, friendly: true, damage: 1, grav: 0, color: '#d8fff7',
  });
  api.updateBullets(STEP);
  if (api.bossReward) api.chooseBossReward(0);
  settle(api, 2.2);
}

test('首次启动没有存档时用默认设置，写档结构完整', () => {
  const api = loadGame();

  assert.equal(api.storageKey, KEY);
  assert.equal(api.loadSave(), null, '空存储应返回 null');
  assert.equal(api.settings.volume, 4);
  assert.equal(api.settings.musicVolume, 4);
  assert.equal(api.muted, false);
  assert.equal(api.hasSaveRecord(), false);

  assert.equal(api.saveGame(), true);
  const raw = readRaw(api);
  assert.equal(raw.version, 4);
  assert.deepEqual(raw.logs, []);
  assert.deepEqual(raw.settings, {
    volume: 4, musicVolume: 4, shake: 1, flash: true, touchLayout: 'right', difficulty: 'normal', music: true,
    keys: { left: 'KeyA', right: 'KeyD', jump: 'Space', roll: 'ShiftLeft', stance: 'KeyS', fire: 'KeyJ', switch: 'KeyK', interact: 'KeyE', support: 'KeyF' },
  });
  assert.equal(raw.muted, false);
  assert.deepEqual(raw.progress, { farthest: 0, checkpoints: 0, level: 0, byLevel: {} });
  assert.deepEqual(raw.stats, { wins: 0, bestTime: 0, downs: 0 });
});

test('设置与静音改动立即落盘，并在下次启动时恢复', () => {
  const api = loadGame();
  api.openSettings('title');

  api.adjustSetting(-1);            // 音量 4 → 3
  api.moveSettings(3);              // 跳过音乐音量 / 音效输出
  api.adjustSetting(1);             // 震屏 全 → 关
  api.moveSettings(1);
  api.adjustSetting(1);             // 闪白 开 → 关
  api.moveSettings(1);
  api.adjustSetting(1);             // 触屏布局 右手 → 左手
  api.toggleMute();                 // M 键静音也要落盘

  const raw = readRaw(api);
  assert.deepEqual(raw.settings, {
    volume: 3, musicVolume: 4, shake: 0, flash: false, touchLayout: 'left', difficulty: 'normal', music: true,
    keys: { left: 'KeyA', right: 'KeyD', jump: 'Space', roll: 'ShiftLeft', stance: 'KeyS', fire: 'KeyJ', switch: 'KeyK', interact: 'KeyE', support: 'KeyF' },
  });
  assert.equal(raw.muted, true);

  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.settings.volume, 3);
  assert.equal(again.settings.shake, 0);
  assert.equal(again.settings.flash, false);
  assert.equal(again.settings.touchLayout, 'left');
  assert.equal(again.muted, true);
  assert.equal(again.joy.baseX, 1280 - 150, '读档后触屏布局应同步生效');
  assert.equal(again.settingsValue('mute'), '静音');
});

test('检查点会写入最远进度与已激活数量', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = 1650;
  api.player.y = 650;
  settle(api, 0.1);
  assert.equal(api.checkpoints[0].active, true);

  const raw = readRaw(api);
  assert.ok(raw.progress.farthest >= 1650, '最远进度应记录到检查点位置');
  assert.equal(raw.progress.checkpoints, 1);
  assert.equal(api.hasSaveRecord(), true);

  const again = loadGame({ localStorage: api.storage });
  assert.ok(again.save.progress.farthest >= 1650);
  assert.equal(again.save.progress.checkpoints, 1);
});

test('倒地次数累加并跨局保留', () => {
  const api = loadGame();
  api.resetGame();
  api.player.hp = 1;
  api.hurtPlayer(1);
  assert.equal(api.state, 'dead');
  settle(api, 1.3);
  assert.equal(api.state, 'play');

  assert.equal(readRaw(api).stats.downs, 1);

  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.save.stats.downs, 1);
});

test('通关记录次数与最佳用时，重开也不清零', () => {
  const api = loadGame();
  api.resetGame();
  winRun(api);
  assert.equal(api.state, 'win');

  const first = readRaw(api);
  assert.equal(first.stats.wins, 1);
  assert.ok(first.stats.bestTime > 0, '最佳用时应记录该局用时');
  assert.ok(first.progress.farthest >= 3460, '通关应刷新最远进度');

  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.save.stats.wins, 1);

  // 第二局用时更长，最佳用时不应被覆盖成更差的值。
  again.resetGame();
  settle(again, 1);
  winRun(again);
  const second = readRaw(again);
  assert.equal(second.stats.wins, 2);
  assert.ok(second.stats.bestTime <= first.stats.bestTime);
});

test('损坏的 JSON 或错误字段都回退默认，不抛错', () => {
  const broken = loadGame({ storageSeed: { [KEY]: '{not json' } });
  assert.equal(broken.loadSave(), null);
  assert.equal(broken.settings.volume, 4);
  assert.equal(broken.save.progress.farthest, 0);

  const wrongTypes = loadGame({
    storageSeed: {
      [KEY]: JSON.stringify({
        settings: { volume: 'loud', shake: 0.7, flash: 'yes', touchLayout: 'up' },
        progress: { farthest: -5, checkpoints: 'x' },
        stats: { wins: -3, bestTime: 'fast', downs: 2.7 },
      }),
    },
  });
  assert.equal(wrongTypes.settings.volume, 4, '非法音量应回退默认');
  assert.equal(wrongTypes.settings.musicVolume, 4, '旧档缺音乐音量字段时回退默认');
  assert.equal(wrongTypes.settings.shake, 1, '非法档位应回退默认');
  assert.equal(wrongTypes.settings.flash, true);
  assert.equal(wrongTypes.settings.touchLayout, 'right');
  assert.equal(wrongTypes.save.progress.farthest, 0);
  assert.equal(wrongTypes.save.progress.checkpoints, 0);
  assert.equal(wrongTypes.save.stats.wins, 0);
  assert.equal(wrongTypes.save.stats.bestTime, 0);
  assert.equal(wrongTypes.save.stats.downs, 3, '非法但可用的数字应取整后保留');
});

test('只写了部分字段的存档也能读，缺的走默认', () => {
  const api = loadGame({
    storageSeed: { [KEY]: JSON.stringify({ settings: { volume: 1 } }) },
  });
  assert.equal(api.settings.volume, 1);
  assert.equal(api.settings.musicVolume, 4);
  assert.equal(api.settings.shake, 1);
  assert.equal(api.muted, false);
  assert.equal(api.save.stats.wins, 0);
});

test('没有 localStorage 时静默降级，玩法不受影响', () => {
  const api = loadGame({ noStorage: true });
  assert.equal(api.loadSave(), null);
  assert.equal(api.saveGame(), false);
  assert.doesNotThrow(() => api.hurtPlayer(1));

  api.resetGame();
  api.player.x = 1650;
  assert.doesNotThrow(() => settle(api, 0.1));
  assert.equal(api.checkpoints[0].active, true);
  assert.equal(api.state, 'play');
});
