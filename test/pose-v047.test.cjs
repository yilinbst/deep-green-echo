'use strict';

// v0.47 Boss 专属招式姿态差异：同一台 Boss 不同招式在共用蓄力 / 出招帧上叠加不同姿态变换。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, setupBoss } = require('./harness.cjs');

const EXPECTED = {
  resonator: ['low', 'high', 'sweep', 'quakeRain', 'pod', 'stomp'],
  ironchew: ['drill', 'rockfall'],
  multiarm: ['slam', 'sweepLow', 'sweepHigh'],
  gatekeeper: ['scan', 'volley', 'charge'],
  hatchery: ['summon', 'pulse', 'spray'],
  echoLeader: ['dash', 'volley', 'sweep', 'spike'],
};

test('六台 Boss 的每种招式都有独立蓄力 / 出招姿态参数', () => {
  const api = loadGame();
  const table = api.bossMovePoseTable;
  for (const [bossKind, attacks] of Object.entries(EXPECTED)) {
    assert.ok(table[bossKind], bossKind + ' 应有招式姿态表');
    for (const attack of attacks) {
      const set = table[bossKind][attack];
      assert.ok(set && set.windup && set.strike, bossKind + ' / ' + attack + ' 应同时定义蓄力与出招姿态');
      for (const pose of ['windup', 'strike']) {
        const v = set[pose];
        const keys = Object.keys(v);
        assert.ok(keys.length > 0, '姿态变换不应为空');
        for (const k of keys) {
          assert.ok(['dx', 'dy', 'rot', 'sx', 'sy'].includes(k), '未知变换字段：' + k);
          assert.ok(Number.isFinite(v[k]), '变换字段应为数字');
        }
      }
    }
  }
});

test('不同招式姿态互相可区分，未知招式返回 null', () => {
  const api = loadGame();
  const pick = (kind, attack, pose) => api.bossMovePose({ bossKind: kind, attack, action: pose === 'strike' ? 'windup' : 'tele', charging: pose === 'strike' ? 0.1 : 0 }, pose);
  const rLow = pick('resonator', 'low', 'windup');
  const rHigh = pick('resonator', 'high', 'windup');
  assert.notDeepEqual(rLow, rHigh, '低扫与高扫姿态应不同');
  assert.notDeepEqual(pick('multiarm', 'sweepLow', 'strike'), pick('multiarm', 'sweepHigh', 'strike'));
  assert.notDeepEqual(pick('ironchew', 'drill', 'strike'), pick('ironchew', 'rockfall', 'strike'));
  assert.notDeepEqual(pick('gatekeeper', 'scan', 'strike'), pick('gatekeeper', 'charge', 'strike'));
  assert.notDeepEqual(pick('hatchery', 'pulse', 'strike'), pick('hatchery', 'spray', 'strike'));
  assert.notDeepEqual(pick('echoLeader', 'dash', 'windup'), pick('echoLeader', 'spike', 'windup'));
  assert.equal(api.bossMovePose({ bossKind: 'resonator', attack: 'unknown' }, 'windup'), null);
  assert.equal(api.bossMovePose({ bossKind: 'nope', attack: 'low' }, 'windup'), null);
  assert.equal(api.bossMovePose(null), null);
  assert.equal(pick('resonator', 'low', 'stagger'), null, '非蓄力 / 出招姿态不套用');
});

test('姿态变换接入各 Boss 绘制路径且不影响判定与血量', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'prototype', 'game.js'), 'utf8');
  assert.ok((src.match(/applyBossMove\(ctx, bossMovePose\(e\)\)/g) || []).length >= 4, '至少四台 Boss 应调用 applyBossMove');
  assert.ok(src.includes('bossActionArt(e, \'hatcheryWindup\', \'hatcheryStrike\')') && src.includes('mv.rot ? mv.rot : 0'), '孵化心应接入姿态旋转');

  const api = loadGame();
  const boss = setupBoss(api, { phase: 1 });
  const hp = boss.hp;
  for (const attack of ['low', 'high', 'sweep', 'stomp']) {
    boss.attack = attack;
    boss.action = 'tele';
    boss.stagger = 0;
    boss.charging = 0;
    assert.equal(api.bossPose(boss), 'windup');
    assert.ok(api.bossMovePose(boss), '应取到 ' + attack + ' 的蓄力姿态');
    assert.doesNotThrow(() => api.drawWorld());
    boss.action = 'recover';
    boss.charging = 0.2;
    assert.equal(api.bossPose(boss), 'strike');
    assert.ok(api.bossMovePose(boss), '应取到 ' + attack + ' 的出招姿态');
    assert.doesNotThrow(() => api.drawWorld());
  }
  assert.equal(boss.hp, hp, '姿态渲染不应改动 Boss 血量');
});
