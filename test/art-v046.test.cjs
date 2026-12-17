'use strict';

// v0.46 Boss 待机 / 硬直整帧：回声领队。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, settle } = require('./harness.cjs');

const ASSETS = path.join(__dirname, '..', 'prototype', 'assets');

test('回声领队待机 / 硬直整帧配置与素材：两张新图登记且体积受控', () => {
  const api = loadGame();
  assert.ok(api.bossArtKeys.includes('echoIdle'));
  assert.ok(api.bossArtKeys.includes('echoStagger'));
  assert.ok(api.bossArtByKind.echoLeader.includes('echoIdle'));
  assert.ok(api.bossArtByKind.echoLeader.includes('echoStagger'));
  const idle = api.bossPoseCfg.echoIdle;
  const stagger = api.bossPoseCfg.echoStagger;
  for (const cfg of [idle, stagger]) {
    assert.ok(cfg.h > 180 && cfg.h < 340, '整帧高度应合理：' + cfg.h);
    assert.ok(cfg.ax > 0.15 && cfg.ax < 0.7, '水平锚点应贴胸口核心：' + cfg.ax);
    assert.ok(cfg.cy <= -150 && cfg.cy >= -190, '核心局部坐标应落在核心判定带附近：' + cfg.cy);
    assert.equal(cfg.visor.length, 2, '应标定面罩补光点');
    assert.ok(cfg.shadow > 40 && cfg.shadow < 130);
  }
  assert.equal(idle.cy, -180, '待机核心应与 bossCoreY(-180) 对齐');
  assert.ok(stagger.cy > idle.cy && stagger.cy >= -170, '硬直核心下移但不超出 ±40 判定带');
  assert.ok(stagger.h > idle.h, '硬直跪姿整帧比站姿略高（包含铺开的披风与膝部）');
  for (const file of ['boss-echo-idle.webp', 'boss-echo-stagger.webp']) {
    const full = path.join(ASSETS, file);
    assert.ok(fs.existsSync(full), '缺少素材：' + file);
    const size = fs.statSync(full).size;
    assert.ok(size > 12 * 1024 && size < 90 * 1024, file + ' 体积应受控，当前 ' + Math.round(size / 1024) + ' KB');
  }
});

test('回声领队整帧接入：无 DOM 下待机 / 硬直 / 受击绘制与血量不变', () => {
  const api = loadGame();
  api.loadLevel(5);
  assert.equal(api.levelIndex, 5);
  const boss = api.boss;
  // 第六关开局 Boss 尚未生成时单独验证绘制不报错；生成后用 stagger/flash 覆盖三种姿态
  api.bossArena.active = true;
  api.bossArena.cleared = false;
  api.spawnBoss();
  const b = api.boss;
  assert.equal(b.bossKind, 'echoLeader');
  const hpBefore = b.hp;
  assert.doesNotThrow(() => api.drawWorld());
  b.stagger = 1.2;
  assert.equal(api.bossPose(b), 'stagger');
  assert.doesNotThrow(() => api.drawWorld());
  b.flash = 0.1;
  assert.equal(api.bossPose(b), 'hit');
  assert.doesNotThrow(() => api.drawWorld());
  assert.equal(b.hp, hpBefore, '渲染姿态不应改动 Boss 血量');
  settle(api, 0.1);
});
