'use strict';

// v0.55 整帧补齐：Boss 剩余 16 招专属蓄力 / 出招整帧（32 张）+ 主角三把武器全部姿态整帧（30 张）。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, setupBoss } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');

function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF');
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tag = b.toString('ascii', 12, 16);
  if (tag === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
  if (tag === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (tag === 'VP8L') { const bits = b.readUInt32LE(21); return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }; }
  throw new Error('未知 WebP 块：' + tag);
}

const ALL_MOVES = {
  resonator: ['sweep', 'low', 'high', 'volley', 'quakeRain', 'pod', 'stomp'],
  ironchew: ['drill', 'rockfall'],
  multiarm: ['slam', 'sweepLow', 'sweepHigh'],
  gatekeeper: ['charge', 'scan', 'volley'],
  hatchery: ['pulse', 'spray', 'summon'],
  echoLeader: ['dash', 'sweep', 'volley', 'spike'],
};

test('Boss 全招式整帧：六台 Boss 22 招全部有蓄力 / 出招整帧，表项与标定完整', () => {
  const api = loadGame();
  assert.deepEqual(Object.keys(api.bossMoveArt).sort(), Object.keys(ALL_MOVES).sort());
  const art = api.bossArtKeys;
  const cfgTable = api.bossActionCfg;
  const byKind = api.bossArtByKind;
  let moveCount = 0;
  let frameCount = 0;
  for (const [boss, attacks] of Object.entries(ALL_MOVES)) {
    assert.deepEqual(Object.keys(api.bossMoveArt[boss]).sort(), [...attacks].sort(), boss + ' 招式表应齐全');
    for (const attack of attacks) {
      const move = api.bossMoveArt[boss][attack];
      assert.deepEqual(Object.keys(move).sort(), ['strike', 'windup']);
      for (const phase of ['windup', 'strike']) {
        const key = move[phase];
        assert.ok(key.startsWith(boss === 'echoLeader' ? 'echo' : boss), key + ' 命名应以 ' + boss + ' 开头');
        assert.ok(art.includes(key), key + ' 应加入 BOSS_ART');
        assert.ok(byKind[boss].includes(key), key + ' 应归属 ' + boss + ' 的按需加载表');
        assert.ok(cfgTable[key], key + ' 应有动作标定');
        const cfg = cfgTable[key];
        if (boss === 'resonator') {
          assert.ok(cfg.h > 180 && cfg.h < 300 && cfg.ax > 0.3 && cfg.ax < 0.75, key + ' 锚点应合理');
          assert.ok(cfg.lamp && cfg.lamp.length === 2);
          assert.equal(cfg.base, false);
        } else if (boss === 'ironchew') {
          assert.ok(cfg.w > 200 && cfg.w < 420 && cfg.socket[0] > 0 && cfg.socket[0] < 0.45 && cfg.socket[1] > 0.3 && cfg.socket[1] < 0.85, key + ' 钻头座标定应合理');
          assert.ok(cfg.lamp && cfg.lamp.length === 2);
        } else if (boss === 'multiarm') {
          assert.ok(cfg.h > 150 && cfg.h < 300 && cfg.ax > 0.25 && cfg.ax < 0.8, key + ' 锚点应合理');
          assert.ok(cfg.core && cfg.core.length === 2 && cfg.bar && cfg.bar.length === 2);
        } else if (boss === 'gatekeeper') {
          assert.ok(cfg.h > 180 && cfg.h < 260 && cfg.coreSide > 20 && cfg.coreSide < 70 && cfg.coreY < -100, key + ' 核心标定应合理');
        } else if (boss === 'hatchery') {
          assert.ok(cfg.s > 250 && cfg.s < 340 && cfg.hole[0] > 0.35 && cfg.hole[0] < 0.65 && cfg.hole[1] > 0.35 && cfg.hole[1] < 0.65, key + ' 中央孔标定应合理');
        } else {
          assert.ok(cfg.h > 180 && cfg.h < 300 && cfg.ax > 0.3 && cfg.ax < 0.75 && cfg.visor && cfg.visor.length === 2, key + ' 面罩 / 锚点应合理');
        }
        frameCount += 1;
      }
      moveCount += 1;
    }
  }
  assert.equal(moveCount, 22, '六台 Boss 共 22 种独立招式');
  assert.equal(frameCount, 44, '应有 44 张招式整帧（22 招 × 2 阶段）');
  // 32 张 v0.55 新增帧单图文件与尺寸
  const newFrames = [
    ['boss-resonator-low-windup', 640, 640], ['boss-resonator-low-strike', 640, 640],
    ['boss-resonator-high-windup', 640, 640], ['boss-resonator-high-strike', 640, 640],
    ['boss-resonator-volley-windup', 640, 640], ['boss-resonator-volley-strike', 640, 640],
    ['boss-resonator-quake-rain-windup', 640, 640], ['boss-resonator-quake-rain-strike', 640, 640],
    ['boss-resonator-pod-windup', 640, 640], ['boss-resonator-pod-strike', 640, 640],
    ['boss-resonator-stomp-windup', 640, 640], ['boss-resonator-stomp-strike', 640, 640],
    ['boss-ironchew-rockfall-windup', 640, 480], ['boss-ironchew-rockfall-strike', 640, 480],
    ['boss-multiarm-sweep-low-windup', 640, 640], ['boss-multiarm-sweep-low-strike', 640, 640],
    ['boss-multiarm-sweep-high-windup', 640, 640], ['boss-multiarm-sweep-high-strike', 640, 640],
    ['boss-gatekeeper-scan-windup', 640, 480], ['boss-gatekeeper-scan-strike', 640, 480],
    ['boss-gatekeeper-volley-windup', 640, 480], ['boss-gatekeeper-volley-strike', 640, 480],
    ['boss-hatchery-spray-windup', 640, 640], ['boss-hatchery-spray-strike', 640, 640],
    ['boss-hatchery-summon-windup', 640, 640], ['boss-hatchery-summon-strike', 640, 640],
    ['boss-echo-sweep-windup', 480, 640], ['boss-echo-sweep-strike', 480, 640],
    ['boss-echo-volley-windup', 480, 640], ['boss-echo-volley-strike', 480, 640],
    ['boss-echo-spike-windup', 480, 640], ['boss-echo-spike-strike', 480, 640],
  ];
  const map = api.atlasMap;
  for (const [name, w, h] of newFrames) {
    const file = path.join(PROTO, 'assets', name + '.webp');
    assert.ok(fs.existsSync(file), '缺少新 Boss 整帧单图：' + name);
    const dim = webpSize(file);
    assert.equal(dim.width, w, name + ' 宽度');
    assert.equal(dim.height, h, name + ' 高度');
    const region = map['assets/' + name + '.webp'];
    assert.ok(region, name + ' 应映射到 Boss 图集');
    assert.equal(region[3], w);
    assert.equal(region[4], h);
  }
  assert.equal(newFrames.length, 32);
});

test('Boss 动作帧选择：22 招在无图时全部回退通用帧，硬直 / 待机仍返回 null', () => {
  const api = loadGame();
  const levels = { resonator: 0, ironchew: 1, multiarm: 2, gatekeeper: 3, hatchery: 4, echoLeader: 5 };
  for (const [kind, idx] of Object.entries(levels)) {
    api.loadLevel(idx);
    const boss = setupBoss(api);
    assert.equal(boss.bossKind, kind);
    for (const attack of ALL_MOVES[kind]) {
      boss.attack = attack;
      boss.action = 'tele';
      assert.equal(api.bossActionKey(boss, 'genW', 'genS'), 'genW', kind + '/' + attack + ' 蓄力缺图应回退通用帧');
      boss.action = 'recover';
      assert.equal(api.bossActionKey(boss, 'genW', 'genS'), 'genS', kind + '/' + attack + ' 出招缺图应回退通用帧');
    }
    boss.action = 'idle';
    assert.equal(api.bossActionKey(boss, 'genW', 'genS'), null);
  }
});

test('分武器动作整帧：30 张新素材全部入 3 张武器图集，按需加载入口可用', () => {
  const api = loadGame();
  const frames = api.heroWeaponFrames;
  const tokens = {
    runA: 'run-a', runB: 'run-b', jump: 'jump', crouch: 'crouch', roll: 'roll', prone: 'prone',
    fireRun: 'fire-run', fireJump: 'fire-jump', fireCrouch: 'fire-crouch', fireProne: 'fire-prone',
  };
  const map = api.atlasMap;
  let newCount = 0;
  for (const wp of ['shotgun', 'rail', 'grenade']) {
    const atlas = 'assets/atlas-hero-' + wp + '.webp';
    const atlasFile = path.join(PROTO, atlas);
    assert.ok(fs.existsSync(atlasFile), '缺少武器动作图集：' + atlas);
    const dim = webpSize(atlasFile);
    assert.equal(dim.width, 1920);
    assert.equal(dim.height, 1920);
    const size = fs.statSync(atlasFile).size;
    assert.ok(size > 100 * 1024 && size < 320 * 1024, atlas + ' 体积应受控：' + Math.round(size / 1024) + ' KB');
    for (const [st, token] of Object.entries(tokens)) {
      const cfg = frames[wp][st];
      const src = 'assets/hero-' + wp + '-' + token + '.webp';
      assert.equal(cfg.src, src);
      const region = map[src];
      assert.ok(region, src + ' 应映射到 ' + atlas);
      assert.equal(region[0], atlas);
      assert.equal(region[3], 480);
      assert.equal(region[4], 640);
      const file = path.join(PROTO, src);
      assert.ok(fs.existsSync(file), '缺少单图回退：' + src);
      const single = webpSize(file);
      assert.equal(single.width, 480);
      assert.equal(single.height, 640);
      assert.equal(api.heroWeaponFrameKey(wp, st), wp + st.charAt(0).toUpperCase() + st.slice(1));
      newCount += 1;
    }
  }
  assert.equal(newCount, 30, '三把武器各 10 张新动作帧共 30 张');
  // 站 / 射仍沿用 v0.52 key；按需加载入口在无 DOM 环境安全 no-op
  assert.equal(api.heroWeaponFrameKey('shotgun', 'stand'), 'shotgunStand');
  assert.equal(api.heroWeaponFrameKey('shotgun', 'fireStand'), 'shotgunFire');
  assert.equal(typeof api.ensureHeroWeaponArt, 'function');
  assert.doesNotThrow(() => api.ensureHeroWeaponArt('rifle'));
  assert.doesNotThrow(() => api.ensureHeroWeaponArt('shotgun'));
  // 武器动作图集内 10 个矩形恰好铺满 4×3 网格且不重叠
  const rects = Object.entries(map).filter(([, r]) => r[0] === 'assets/atlas-hero-shotgun.webp').map(([, r]) => r);
  assert.equal(rects.length, 10);
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      const a = rects[i];
      const b = rects[j];
      assert.ok(!(a[1] < b[1] + b[3] && a[1] + a[3] > b[1] && a[2] < b[2] + b[4] && a[2] + a[4] > b[2]), '武器动作图集矩形不应重叠');
    }
  }
});
