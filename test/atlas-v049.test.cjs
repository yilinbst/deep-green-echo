'use strict';

// v0.49 图集打包：33 张主角 / 头像 / 敌人帧合并为 3 张图集，单图保留作回退。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./harness.cjs');

const ASSETS = path.join(__dirname, '..', 'prototype', 'assets');

test('图集映射覆盖 149 张素材，矩形落在对应图集尺寸内且文件齐全', () => {
  const api = loadGame();
  const map = api.atlasMap;
  const keys = Object.keys(map);
  assert.equal(keys.length, 149, '应映射 149 张素材（49 主角 + 4 头像 + 24 敌人 + 69 Boss + 3 剧情）：' + keys.length);
  const sheets = new Map([
    ['assets/atlas-hero.webp', [1920, 3200]],
    ['assets/atlas-portrait.webp', [640, 640]],
    ['assets/atlas-enemy.webp', [2048, 3072]],
    ['assets/atlas-boss-resonator.webp', [2560, 3200]],
    ['assets/atlas-boss-ironchew.webp', [1920, 1600]],
    ['assets/atlas-boss-multiarm.webp', [1920, 2560]],
    ['assets/atlas-boss-gatekeeper.webp', [1920, 2080]],
    ['assets/atlas-boss-hatchery.webp', [1920, 1920]],
    ['assets/atlas-boss-echo.webp', [1920, 2560]],
    ['assets/atlas-story.webp', [1280, 2160]],
    ['assets/atlas-hero-shotgun.webp', [1920, 1920]],
    ['assets/atlas-hero-rail.webp', [1920, 1920]],
    ['assets/atlas-hero-grenade.webp', [1920, 1920]],
  ]);
  let total = 0;
  for (const [src, region] of Object.entries(map)) {
    const [atlas, x, y, w, h] = region;
    const dim = sheets.get(atlas);
    assert.ok(dim, src + ' 应指向已登记图集之一');
    assert.ok(x >= 0 && y >= 0 && x + w <= dim[0] && y + h <= dim[1], src + ' 矩形应落在图集内');
    assert.ok(w > 0 && h > 0);
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'prototype', src)), '单图回退文件应存在：' + src);
  }
  for (const atlas of sheets.keys()) {
    const full = path.join(__dirname, '..', 'prototype', atlas);
    assert.ok(fs.existsSync(full), '缺少图集：' + atlas);
    const size = fs.statSync(full).size;
    assert.ok(size > 20 * 1024 && size < 700 * 1024, atlas + ' 体积应受控，当前 ' + Math.round(size / 1024) + ' KB');
    if (!atlas.includes('boss-')) total += size;
  }
  assert.ok(total < 2200 * 1024, '非 Boss 图集合计应小于 2200 KB，当前 ' + Math.round(total / 1024) + ' KB');
  // 覆盖主角 49 帧（13 通用 + 6 站射 + 30 动作）、头像 4 张、敌人 24 张、剧情 3 张
  assert.equal(keys.filter(k => k.includes('/hero-')).length, 49);
  assert.equal(keys.filter(k => k.includes('/portrait-')).length, 4);
  assert.equal(keys.filter(k => k.includes('/enemy-')).length, 24);
  assert.equal(keys.filter(k => k.includes('/story-')).length, 3);
});
