'use strict';

// v0.42 键位重映射：默认键位 / 改键互换 / 保留键拒绝 / 按键设置页 / 存档迁移。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./harness.cjs');

test('默认键位、显示名与备用键', () => {
  const api = loadGame();
  assert.equal(api.defaultKeys.left, 'KeyA');
  assert.equal(api.keyFor('jump'), 'Space');
  assert.equal(api.keyFor('support'), 'KeyF');
  assert.equal(api.keyDisplay('Space'), '空格');
  assert.equal(api.keyDisplay('KeyA'), 'A');
  assert.equal(api.keyDisplay('ArrowLeft'), '←');
  assert.equal(api.keyDisplay('ShiftLeft'), '左Shift');
  assert.equal(api.isActionKey('left', 'KeyA'), true);
  assert.equal(api.isActionKey('left', 'ArrowLeft'), true, '方向键备用');
  assert.equal(api.isActionKey('roll', 'ShiftRight'), true, '右 Shift 备用');
  assert.equal(api.isActionKey('fire', 'KeyJ'), true);
  assert.equal(api.isActionKey('fire', 'KeyG'), false);
  assert.equal(api.keyBindItems.length, 9);
});

test('改键：写入设置并落盘，重启后恢复；冲突动作自动互换', () => {
  const api = loadGame();
  assert.equal(api.assignKey('fire', 'KeyU'), true);
  assert.equal(api.keyFor('fire'), 'KeyU');
  assert.equal(api.keyFor('switch'), 'KeyK');
  const raw = JSON.parse(api.storage.getItem(api.storageKey));
  assert.equal(raw.settings.keys.fire, 'KeyU');
  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.keyFor('fire'), 'KeyU');

  // 把射击改到切换武器的 KeyK 上，两者应互换，保证动作键不重复
  assert.equal(api.assignKey('fire', 'KeyK'), true);
  assert.equal(api.keyFor('fire'), 'KeyK');
  assert.equal(api.keyFor('switch'), 'KeyU');
  assert.equal(api.isActionKey('fire', 'KeyK'), true);
  assert.equal(api.isActionKey('switch', 'KeyU'), true);
  assert.ok(api.keyNotice.includes('互换'));
});

test('保留键拒绝绑定：系统键 / 菜单键 / 方向键保持不可改', () => {
  const api = loadGame();
  for (const code of ['KeyM', 'KeyR', 'KeyP', 'Escape', 'Enter', 'ArrowLeft']) {
    assert.equal(api.assignKey('jump', code), false, code + ' 应被拒绝');
    assert.equal(api.keyFor('jump'), 'Space');
  }
  assert.ok(api.keyNotice.includes('保留'));
  assert.ok(api.reservedKeys.includes('KeyM'));
});

test('按键设置页：进入 / 导航 / 捕获 / 重置 / 返回设置', () => {
  const api = loadGame();
  api.openSettings('title');
  const idx = api.settingsItems.findIndex(i => i.id === 'keys');
  assert.ok(idx > 0);
  assert.equal(api.settingsValue('keys'), '修改');
  for (let i = 0; i < idx; i += 1) api.moveSettings(1);
  assert.equal(api.settingsItems[api.settingsIndex].id, 'keys');
  api.activateSettings();
  assert.equal(api.state, 'keys');
  assert.equal(api.keysIndex, 0);

  api.activateKeyItem();
  assert.equal(api.keyCapture, 'left', 'Enter 进入等待新按键状态');
  const calls = api.__ctx.calls;
  calls.length = 0;
  assert.doesNotThrow(() => api.drawOverlay());
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('按键设置')));
  assert.ok(texts.some(t => t.includes('按下新按键')), '捕获中应提示按新键');

  assert.equal(api.assignKey(api.keyCapture, 'KeyQ'), true);
  api.closeKeySettings();
  assert.equal(api.keyFor('left'), 'KeyQ');
  assert.equal(api.state, 'settings');

  api.openKeySettings();
  api.moveKeyIndex(-1);
  assert.equal(api.keysIndex, api.keyBindItems.length, '向上从第一行绕到最后一行（恢复默认）');
  api.moveKeyIndex(1);
  assert.equal(api.keysIndex, 0, '再向下回到第一行');
  api.moveKeyIndex(-1);
  api.activateKeyItem();
  assert.equal(api.keyFor('left'), 'KeyA');
  assert.ok(api.keyNotice.includes('恢复默认'));
  api.closeKeySettings();
  assert.equal(api.state, 'settings');
});

test('键位存档迁移：旧档缺字段用默认，非法 / 保留 / 重复项回退默认', () => {
  const KEY = 'dge.save.v1';
  const old = loadGame({ storageSeed: { [KEY]: JSON.stringify({ version: 4, settings: { volume: 4 } }) } });
  assert.equal(old.keyFor('fire'), 'KeyJ');
  assert.equal(old.keyFor('support'), 'KeyF');

  const dirty = loadGame({
    storageSeed: {
      [KEY]: JSON.stringify({
        version: 4,
        settings: {
          keys: {
            left: 'KeyQ', right: 'KeyQ', jump: 'KeyM', fire: 42, roll: 'ShiftLeft',
            stance: 'ArrowDown', interact: 'KeyE', support: 'KeyF', switch: 'KeyK',
          },
        },
      }),
    },
  });
  assert.equal(dirty.keyFor('left'), 'KeyQ', '合法改键保留');
  assert.equal(dirty.keyFor('right'), 'KeyD', '重复键回退默认');
  assert.equal(dirty.keyFor('jump'), 'Space', '保留键回退默认');
  assert.equal(dirty.keyFor('fire'), 'KeyJ', '非字符串回退默认');
  assert.equal(dirty.keyFor('stance'), 'KeyS', '方向键保留不能作为动作绑定');
  dirty.saveGame();
  const raw = JSON.parse(dirty.storage.getItem(KEY));
  assert.equal(raw.settings.keys.left, 'KeyQ');
  assert.equal(raw.settings.keys.roll, 'ShiftLeft');
});
