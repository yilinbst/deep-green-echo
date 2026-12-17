'use strict';

// v0.44 Boss 待机 / 硬直整帧试点：回响救援机。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, setupBoss } = require('./harness.cjs');

const ASSETS = path.join(__dirname, '..', 'prototype', 'assets');

test('待机 / 硬直整帧配置与素材：回响救援机两张新图登记在案且单张受控', () => {
  const api = loadGame();
  assert.ok(api.bossArtKeys.includes('resonatorIdle'));
  assert.ok(api.bossArtKeys.includes('resonatorStagger'));
  assert.ok(api.bossArtByKind.resonator.includes('resonatorIdle'));
  assert.ok(api.bossArtByKind.resonator.includes('resonatorStagger'));
  const idle = api.bossPoseCfg.resonatorIdle;
  const stagger = api.bossPoseCfg.resonatorStagger;
  for (const cfg of [idle, stagger]) {
    assert.ok(cfg.h > 180 && cfg.h < 300, '整帧高度应落在合理范围');
    assert.ok(cfg.ax > 0.3 && cfg.ax < 0.7, '水平锚点应在包围盒中段');
    assert.ok(cfg.cy < -100 && cfg.cy > -160, '核心局部坐标应贴核心判定');
    assert.equal(cfg.lamp.length, 2);
    assert.ok(cfg.shadow > 40 && cfg.shadow < 160);
  }
  assert.ok(stagger.h < idle.h, '硬直整帧应比待机略小（塌陷感）');
  for (const file of ['boss-resonator-idle.webp', 'boss-resonator-stagger.webp']) {
    const full = path.join(ASSETS, file);
    assert.ok(fs.existsSync(full), '缺少素材：' + file);
    const size = fs.statSync(full).size;
    assert.ok(size > 20 * 1024 && size < 140 * 1024, file + ' 体积应受控，当前 ' + Math.round(size / 1024) + ' KB');
  }
});

test('整帧接入不影响无 DOM 下的 Boss 待机 / 硬直 / 受击绘制与判定', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 1 });
  const hpBefore = boss.hp;
  assert.doesNotThrow(() => api.drawWorld());
  boss.stagger = 1.2;
  assert.equal(api.bossPose(boss), 'stagger');
  assert.doesNotThrow(() => api.drawWorld());
  boss.flash = 0.1;
  assert.equal(api.bossPose(boss), 'hit');
  assert.doesNotThrow(() => api.drawWorld());
  assert.equal(boss.hp, hpBefore, '渲染姿态不应改动 Boss 血量');
});
