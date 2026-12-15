'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, STEP } = require('./harness.cjs');

function makePad() {
  return {
    connected: true,
    axes: [0, 0],
    buttons: [0, 1, 2, 3, 4, 5].map(() => ({ pressed: false, value: 0 })),
  };
}

function fakeNav(pad) {
  return { getGamepads: () => [pad] };
}

function press(pad, index, down) {
  pad.buttons[index] = { pressed: down, value: down ? 1 : 0 };
}

test('手柄按键映射与摇杆死区', () => {
  const api = loadGame();
  assert.equal(api.padDeadzone, 0.28);
  assert.equal(api.padSnapshot(null), null);

  assert.equal(api.padSnapshot({ axes: [0.1], buttons: [] }).x, 0, '死区内应视为 0');
  assert.equal(api.padSnapshot({ axes: [0.5], buttons: [] }).x, 0.5);
  assert.equal(api.padSnapshot({ axes: [-9], buttons: [] }).x, -1, '摇杆应被夹到 -1');
  assert.equal(api.padSnapshot({ axes: [], buttons: [] }).x, 0, '没有轴时不报错');

  const pad = makePad();
  const idle = api.padSnapshot(pad);
  assert.deepEqual(
    [idle.jump, idle.roll, idle.fire, idle.switch, idle.stance, idle.aim],
    [false, false, false, false, false, false],
  );

  for (const [index, key] of [[0, 'jump'], [1, 'roll'], [2, 'fire'], [3, 'switch'], [4, 'stance'], [5, 'aim']]) {
    press(pad, index, true);
    const snap = api.padSnapshot(pad);
    assert.equal(snap[key], true, key + ' 应映射到按钮 ' + index);
    const others = ['jump', 'roll', 'fire', 'switch', 'stance', 'aim'].filter(k => k !== key);
    for (const other of others) assert.equal(snap[other], false);
    press(pad, index, false);
  }

  // 扳机用 value 表示半按时也应算作按下。
  const withTrigger = { axes: [0], buttons: [null, null, null, null, { value: 0.8 }] };
  assert.equal(api.padSnapshot(withTrigger).stance, true);
});

test('左摇杆推动移动，松开即停（含死区）', () => {
  const pad = makePad();
  const api = loadGame({ navigator: fakeNav(pad) });
  api.resetGame();
  settle(api, 0.2);

  const x0 = api.player.x;
  pad.axes = [0.2, 0];
  settle(api, 0.2);
  assert.ok(Math.abs(api.player.x - x0) < 2, '死区内的摇杆不应让角色移动');

  pad.axes = [1, 0];
  settle(api, 0.2);
  const moved = api.player.x - x0;
  assert.ok(moved > 30, '推满摇杆应明显向右移动，实际 ' + moved.toFixed(1));

  const x1 = api.player.x;
  pad.axes = [0, 0];
  settle(api, 0.2);
  assert.ok(Math.abs(api.player.x - x1) < 2, '松开摇杆后应停下');
});

test('A 跳与 B 翻滚是边沿触发，按住不连发', () => {
  const pad = makePad();
  const api = loadGame({ navigator: fakeNav(pad) });
  api.resetGame();
  settle(api, 0.2);

  press(pad, 0, true);
  api.update(STEP);
  assert.ok(api.player.vy < 0, '按 A 应起跳');

  settle(api, 0.9);
  assert.equal(api.player.rollTime, 0);

  press(pad, 1, true);
  api.update(STEP);
  assert.ok(api.player.rollTime > 0, '按 B 应翻滚');

  const rollBefore = api.player.rollCd;
  settle(api, 0.7);
  assert.ok(api.player.rollTime <= 0, '按住 B 不应连续翻滚');
  assert.ok(api.player.rollCd <= rollBefore);
});

test('X 持续射击，Y 切枪，LB 蹲，RB 切换索敌', () => {
  const pad = makePad();
  const api = loadGame({ navigator: fakeNav(pad) });
  api.resetGame();
  settle(api, 0.2);

  assert.equal(api.weapon, 'rifle');
  const before = api.bullets.length;
  press(pad, 2, true);
  settle(api, 0.4);
  assert.ok(api.bullets.length > before, '按住 X 应持续开火');
  assert.equal(api.padFireHeld, true);
  press(pad, 2, false);
  api.update(STEP);
  assert.equal(api.padFireHeld, false);

  press(pad, 3, true);
  api.update(STEP);
  assert.equal(api.weapon, 'shotgun', 'Y 应切换武器');
  press(pad, 3, false);
  api.update(STEP);

  assert.equal(api.player.stance, 'stand');
  press(pad, 4, true);
  api.update(STEP);
  assert.equal(api.player.stance, 'crouch', 'LB 应切到蹲伏');
  press(pad, 4, false);
  api.update(STEP);

  const mode = api.aimMode;
  press(pad, 5, true);
  api.update(STEP);
  assert.notEqual(api.aimMode, mode, 'RB 应切换索敌模式');
});

test('没有手柄或 Gamepad API 报错时静默降级', () => {
  const none = loadGame();
  assert.equal(none.pollGamepad(), false);
  none.resetGame();
  assert.doesNotThrow(() => settle(none, 0.1));
  assert.equal(none.padMoveX, 0);

  const broken = loadGame({ navigator: { getGamepads() { throw new Error('blocked'); } } });
  assert.equal(broken.pollGamepad(), false);
  assert.equal(broken.padMoveX, 0);
  assert.equal(broken.padFireHeld, false);

  const disconnected = loadGame({ navigator: { getGamepads: () => [{ connected: false, axes: [1], buttons: [] }] } });
  assert.equal(disconnected.pollGamepad(), false);
  assert.equal(disconnected.padMoveX, 0);
});
