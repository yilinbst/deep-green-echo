'use strict';

// v0.50 图集打包二期：六台 Boss 共 25 帧按 Boss 合并为 6 张图集。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./harness.cjs');

const ASSETS = path.join(__dirname, '..', 'prototype', 'assets');

test('Boss 图集：六张 Boss 图集覆盖 69 帧（含 v0.52 / v0.55 专属招式 44 帧）且体积受控', () => {
  const api = loadGame();
  const map = api.atlasMap;
  const bossEntries = Object.entries(map).filter(([src]) => src.includes('/boss-'));
  assert.equal(bossEntries.length, 69, '应覆盖六台 Boss 的 69 张素材');
  const expected = {
    resonator: 20, ironchew: 7, multiarm: 10, gatekeeper: 10, hatchery: 9, echo: 13,
  };
  let total = 0;
  for (const [boss, count] of Object.entries(expected)) {
    const atlas = 'assets/atlas-boss-' + boss + '.webp';
    const entries = bossEntries.filter(([, region]) => region[0] === atlas);
    assert.equal(entries.length, count, boss + ' 图集应包含 ' + count + ' 帧');
    const full = path.join(__dirname, '..', 'prototype', atlas);
    assert.ok(fs.existsSync(full), '缺少 Boss 图集：' + atlas);
    const size = fs.statSync(full).size;
    assert.ok(size > 20 * 1024 && size < 700 * 1024, atlas + ' 体积应受控，当前 ' + Math.round(size / 1024) + ' KB');
    total += size;
  }
  assert.ok(total < 2400 * 1024, '六张 Boss 图集合计应小于 2400 KB，当前 ' + Math.round(total / 1024) + ' KB');
  // 每台 Boss 的单图仍保留作回退
  for (const [src] of bossEntries) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'prototype', src)), '单图回退缺失：' + src);
  }
});
