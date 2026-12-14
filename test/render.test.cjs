'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, setupBoss } = require('./harness.cjs');

function textsDrawn(api) {
  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawWorld();
  return calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
}

test('三种新招式都有各自可读的画布预警文字', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });

  boss.action = 'tele';
  boss.attack = 'sweep';
  assert.ok(textsDrawn(api).some(t => t.includes('低位')), '两段扫描缺少提示');

  boss.attack = 'pod';
  boss.podXs = [3480, 3660];
  assert.ok(textsDrawn(api).some(t => t.includes('荚囊')), '荚囊缺少提示');

  boss.attack = 'stomp';
  boss.stompX = 3550;
  assert.ok(textsDrawn(api).some(t => t.includes('重踩')), '重踩缺少提示');
});

test('重踩会在平台层留下裂痕', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 2 });
  api.hazards.push({ kind: 'stompCrack', x: 3550, life: 0.35, max: 0.35 });

  boss.action = 'idle';
  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawWorld();

  assert.ok(calls.some(c => c[0] === 'stroke'), '裂痕应产生描边绘制');
});
