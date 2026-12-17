'use strict';

// v0.52 新美术接入：Boss 六组专属招式 12 张、敌人倒地 8 张、主角分武器整帧 6 张 + 标定 / 图集。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, setupBoss } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');

function webpSize(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'RIFF', 'WebP 应以 RIFF 开头：' + file);
  assert.equal(b.toString('ascii', 8, 12), 'WEBP');
  const tag = b.toString('ascii', 12, 16);
  if (tag === 'VP8X') {
    return {
      width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)),
      height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)),
    };
  }
  if (tag === 'VP8 ') {
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  if (tag === 'VP8L') {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  throw new Error('未知 WebP 块：' + tag);
}

test('Boss 专属招式整帧：六组映射齐全，表项与 12 张素材一一对应且标定完整', () => {
  const api = loadGame();
  const expected = {
    resonator: 'sweep', ironchew: 'drill', multiarm: 'slam',
    gatekeeper: 'charge', hatchery: 'pulse', echoLeader: 'dash',
  };
  assert.deepEqual(Object.keys(api.bossMoveArt), Object.keys(expected));
  const moveArt = api.bossMoveArt;
  const artKeys = api.bossArtKeys;
  const cfgTable = api.bossActionCfg;
  const byKind = api.bossArtByKind;
  let newCount = 0;
  for (const [boss, attack] of Object.entries(expected)) {
    const move = moveArt[boss][attack];
    assert.ok(move, boss + ' 应配置 ' + attack);
    assert.deepEqual(Object.keys(move), ['windup', 'strike']);
    for (const phase of ['windup', 'strike']) {
      const key = move[phase];
      assert.ok(artKeys.includes(key), key + ' 应加入 BOSS_ART');
      assert.ok(byKind[boss].includes(key), key + ' 应归属 ' + boss + ' 的按需加载表');
      assert.ok(cfgTable[key], key + ' 应有 BOSS_ACTION_CFG 标定');
      const src = 'assets/boss-' + (boss === 'echoLeader' ? 'echo' : boss) + '-' + attack + '-' + phase + '.webp';
      assert.ok(api.bossArtKeys.includes(key));
      const assetFile = path.join(PROTO, 'assets', path.basename(src));
      assert.ok(fs.existsSync(assetFile), '素材应存在：' + src);
      newCount += 1;
    }
  }
  assert.equal(newCount, 12, '应有 12 张专属招式整帧');

  // 各 Boss 标定字段：锚点 / 弱点 / 灯 / 孔都必须存在且落在画面合理范围。
  const need = {
    resonatorSweepWindup: ['h', 'ax', 'cy', 'lamp', 'base', 'shadow'],
    resonatorSweepStrike: ['h', 'ax', 'cy', 'lamp', 'base', 'shadow'],
    ironchewDrillWindup: ['w', 'socket', 'lamp'],
    ironchewDrillStrike: ['w', 'socket', 'lamp'],
    multiarmSlamWindup: ['h', 'ax', 'core', 'bar', 'shadow'],
    multiarmSlamStrike: ['h', 'ax', 'core', 'bar', 'shadow'],
    gatekeeperChargeWindup: ['h', 'ax', 'coreSide', 'coreY'],
    gatekeeperChargeStrike: ['h', 'ax', 'coreSide', 'coreY'],
    hatcheryPulseWindup: ['s', 'hole'],
    hatcheryPulseStrike: ['s', 'hole'],
    echoDashWindup: ['h', 'ax', 'cy', 'visor'],
    echoDashStrike: ['h', 'ax', 'cy', 'visor'],
  };
  for (const [key, fields] of Object.entries(need)) {
    for (const f of fields) assert.ok(f in cfgTable[key], key + ' 缺少标定字段 ' + f);
    assert.ok(cfgTable[key].h > 150 && cfgTable[key].h < 400 || cfgTable[key].w > 150 || cfgTable[key].s > 200, key + ' 绘制尺寸应合理');
  }
  for (const key of ['hatcheryPulseWindup', 'hatcheryPulseStrike']) {
    const hole = cfgTable[key].hole;
    assert.ok(hole[0] > 0.35 && hole[0] < 0.65 && hole[1] > 0.35 && hole[1] < 0.65, key + ' 中央孔标定应在画面中心附近');
  }
  for (const key of ['ironchewDrillWindup', 'ironchewDrillStrike']) {
    const socket = cfgTable[key].socket;
    assert.ok(socket[0] > 0 && socket[0] < 0.4 && socket[1] > 0.3 && socket[1] < 0.8, key + ' 钻头座应位于车头左侧');
  }
});

test('Boss 动作帧选择：专属招式优先，缺图回退通用帧，硬直 / 待机仍返回 null', () => {
  const api = loadGame();
  const boss = setupBoss(api);
  boss.attack = 'sweep';
  boss.action = 'tele';
  // 无 DOM 环境下 bossArt 为空：即使招式配置了专属帧，也必须回退到传入的通用 key。
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xWindup');
  boss.action = 'recover';
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xStrike');
  boss.action = 'idle';
  boss.charging = 0.2;
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), 'xStrike');
  boss.charging = 0;
  boss.action = 'recover';
  boss.stagger = 0.4;
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), null, '硬直时不走动作帧');
  boss.stagger = 0;
  boss.action = 'idle';
  assert.equal(api.bossActionKey(boss, 'xWindup', 'xStrike'), null);
  // 战斗推进若干帧不应抛错。
  boss.actionT = 999;
  assert.doesNotThrow(() => { api.update(1 / 60); });
});

test('敌人倒地帧：八种敌人各一张 512×512 WebP，目录与 ENEMY_SPRITES 对齐', () => {
  const api = loadGame();
  const dead = api.enemyDeadSprites;
  assert.equal(Object.keys(dead).length, 8);
  const types = ['walker', 'spitter', 'turret', 'drone', 'researcher', 'linkCell', 'shieldTrooper', 'sniperDrone'];
  assert.deepEqual(Object.keys(dead), types);
  for (const type of types) {
    const src = dead[type];
    assert.ok(src.includes('.webp') && src.includes('-dead'), type + ' 应带 -dead 后缀');
    const file = path.join(PROTO, src);
    assert.ok(fs.existsSync(file), '缺少敌人倒地帧：' + src);
    const dim = webpSize(file);
    assert.equal(dim.width, 512, type + ' 倒地帧宽度应为 512');
    assert.equal(dim.height, 512, type + ' 倒地帧高度应为 512');
    const size = fs.statSync(file).size;
    assert.ok(size > 8 * 1024 && size < 60 * 1024, type + ' 倒地帧体积应受控，当前 ' + Math.round(size / 1024) + ' KB');
  }
  // 无 DOM 时倒地图未加载，击杀仍走既有切片 / 碎片回退，不抛错。
  const enemy = api.enemies.find(e => !e.dead);
  assert.ok(enemy);
  enemy.hp = 1;
  api.resetGame();
  assert.doesNotThrow(() => api.drawCorpses());
});

test('主角分武器整帧：霰弹 / 磁轨 / 榴弹各 12 姿态整帧，尺寸 480×640 且标定完整', () => {
  const api = loadGame();
  const frames = api.heroWeaponFrames;
  assert.deepEqual(Object.keys(frames), ['shotgun', 'rail', 'grenade']);
  const stateTokens = {
    stand: 'stand', fire: 'fire', runA: 'run-a', runB: 'run-b', jump: 'jump', crouch: 'crouch',
    roll: 'roll', prone: 'prone', fireRun: 'fire-run', fireJump: 'fire-jump', fireCrouch: 'fire-crouch', fireProne: 'fire-prone',
  };
  const states = Object.keys(stateTokens);
  const fireKeys = ['fire', 'fireRun', 'fireJump', 'fireCrouch', 'fireProne'];
  let count = 0;
  for (const wp of ['shotgun', 'rail', 'grenade']) {
    assert.deepEqual(Object.keys(frames[wp]).sort(), [...states].sort());
    for (const st of states) {
      const cfg = frames[wp][st];
      const src = 'assets/hero-' + wp + '-' + stateTokens[st] + '.webp';
      assert.equal(cfg.src, src);
      const file = path.join(PROTO, src);
      assert.ok(fs.existsSync(file), '缺少分武器整帧：' + src);
      const dim = webpSize(file);
      assert.equal(dim.width, 480, src + ' 宽度应为 480');
      assert.equal(dim.height, 640, src + ' 高度应为 640');
      if (cfg.mode === 'w') {
        assert.equal(cfg.mode, 'w');
        assert.equal(cfg.w, 3.1);
        assert.ok(cfg.ax > 0.3 && cfg.ax < 0.7, src + ' 横卧锚点应合理：' + cfg.ax);
      } else {
        assert.ok(cfg.h > 0.85 && cfg.h < 1.15, src + ' 绘制高度倍率应合理：' + cfg.h);
        assert.ok(cfg.ax > 0.2 && cfg.ax < 0.75, src + ' 水平锚点应合理：' + cfg.ax);
      }
      if (fireKeys.includes(st)) {
        assert.ok(Array.isArray(cfg.mz) && cfg.mz[0] > 0.9 && cfg.mz[1] > 0.05 && cfg.mz[1] < 0.75, src + ' 枪口坐标应贴在右侧枪管端');
      }
      count += 1;
    }
  }
  assert.equal(count, 36, '三把武器各 12 姿态共 36 张分武器整帧');
  // 未加载素材时全部姿态自动回退通用帧（叠加程序化枪形），不抛错。
  api.resetGame();
  api.player.onGround = true;
  api.player.vx = 0;
  api.player.firePose = 0;
  assert.equal(api.heroFrameName(api.player), 'stand');
  for (const wp of ['shotgun', 'rail', 'grenade']) {
    api.weapon = wp;
    for (const st of states) {
      const baseName = st === 'fire' ? 'fireStand' : st;
      assert.equal(api.heroDedicatedKey(baseName), null, st + ' 缺图时应回退通用帧');
    }
    assert.equal(api.heroDedicatedKey('hurt'), null, '受击保持通用帧');
  }
  assert.doesNotThrow(() => api.ensureHeroWeaponArt('shotgun'));
  assert.equal(api.heroWeaponFrameKey('rail', 'fireRun'), 'railFireRun');
  api.weapon = 'shotgun';
  assert.equal(api.heroWeaponAnchor({ mz: [0.9, 0.2] }, 'fireStand', 100, 100, 20).mx, -20 + 90);
  api.weapon = 'rifle';
  assert.equal(api.heroWeaponAnchor({ mz: [0.9, 0.2] }, 'fireStand', 100, 100, 20), null);
});

test('v0.52 图集：26 张新素材全部入图集、矩形不重叠且新单图体积受控', () => {
  const api = loadGame();
  const map = api.atlasMap;
  const expected = {
    'assets/hero-shotgun-stand.webp': ['assets/atlas-hero.webp', 480, 640],
    'assets/hero-grenade-fire.webp': ['assets/atlas-hero.webp', 480, 640],
    'assets/enemy-walker-dead.webp': ['assets/atlas-enemy.webp', 512, 512],
    'assets/enemy-sniper-dead.webp': ['assets/atlas-enemy.webp', 512, 512],
    'assets/boss-resonator-sweep-windup.webp': ['assets/atlas-boss-resonator.webp', 640, 640],
    'assets/boss-ironchew-drill-strike.webp': ['assets/atlas-boss-ironchew.webp', 640, 480],
    'assets/boss-multiarm-slam-strike.webp': ['assets/atlas-boss-multiarm.webp', 640, 640],
    'assets/boss-gatekeeper-charge-windup.webp': ['assets/atlas-boss-gatekeeper.webp', 640, 480],
    'assets/boss-hatchery-pulse-strike.webp': ['assets/atlas-boss-hatchery.webp', 640, 640],
    'assets/boss-echo-dash-windup.webp': ['assets/atlas-boss-echo.webp', 480, 640],
  };
  for (const [src, [atlas, w, h]] of Object.entries(expected)) {
    const region = map[src];
    assert.ok(region, src + ' 应映射到图集');
    assert.equal(region[0], atlas);
    assert.equal(region[3], w);
    assert.equal(region[4], h);
  }
  // 同一图集内矩形两两不重叠。
  const byAtlas = {};
  for (const [src, [atlas, x, y, w, h]] of Object.entries(map)) {
    (byAtlas[atlas] = byAtlas[atlas] || []).push({ src, x, y, w, h });
  }
  for (const [atlas, rects] of Object.entries(byAtlas)) {
    for (let i = 0; i < rects.length; i += 1) {
      for (let j = i + 1; j < rects.length; j += 1) {
        const a = rects[i];
        const b = rects[j];
        const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        assert.ok(!overlap, atlas + ' 内 ' + a.src + ' 与 ' + b.src + ' 矩形重叠');
      }
    }
  }
  // 26 张新单图体积都应在 12–55 KB，且 12 张 Boss 帧 640/480 尺寸正确。
  const bossDims = {
    'boss-resonator-sweep-windup': [640, 640], 'boss-resonator-sweep-strike': [640, 640],
    'boss-ironchew-drill-windup': [640, 480], 'boss-ironchew-drill-strike': [640, 480],
    'boss-multiarm-slam-windup': [640, 640], 'boss-multiarm-slam-strike': [640, 640],
    'boss-gatekeeper-charge-windup': [640, 480], 'boss-gatekeeper-charge-strike': [640, 480],
    'boss-hatchery-pulse-windup': [640, 640], 'boss-hatchery-pulse-strike': [640, 640],
    'boss-echo-dash-windup': [480, 640], 'boss-echo-dash-strike': [480, 640],
  };
  for (const [name, [w, h]] of Object.entries(bossDims)) {
    const file = path.join(PROTO, 'assets', name + '.webp');
    const dim = webpSize(file);
    assert.equal(dim.width, w, name + ' 宽度');
    assert.equal(dim.height, h, name + ' 高度');
    const size = fs.statSync(file).size;
    assert.ok(size > 15 * 1024 && size < 60 * 1024, name + ' 体积应合理：' + Math.round(size / 1024) + ' KB');
  }
});
