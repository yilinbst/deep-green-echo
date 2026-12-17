'use strict';

// v0.36 性能瘦身：按需加载 / 素材体积回归 / 无 DOM 回退安全。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadGame, STEP } = require('./harness.cjs');

const ROOT = path.join(__dirname, '..');
const PROTOTYPE = path.join(ROOT, 'prototype');
const ASSETS = path.join(PROTOTYPE, 'assets');

test('按需加载：无 DOM 环境下进度保持 0/0，关卡切换与结局接口不报错', () => {
  const api = loadGame();
  assert.equal(api.assetProgress.total, 0);
  assert.equal(api.assetProgress.done, 0);
  assert.equal(api.requestedAssets.size, 0);
  for (let i = 0; i < 6; i += 1) {
    assert.doesNotThrow(() => api.loadLevel(i));
    assert.equal(api.assetProgress.total, 0, '无 DOM 时不应记录图片请求');
  }
  assert.doesNotThrow(() => api.ensureEndingArt());
  api.resetGame();
  api.update(STEP);
});

test('素材体积回归：全部位图引用存在，总体积受控，初始包只含主角 / 头像 / 标题图', () => {
  const src = fs.readFileSync(path.join(PROTOTYPE, 'game.js'), 'utf8');
  const refs = new Set();
  const re = /assets\/[A-Za-z0-9._-]+\.(?:jpg|png|webp)/g;
  let m;
  while ((m = re.exec(src)) !== null) refs.add(m[0]);
  assert.ok(refs.size >= 60, '应引用至少 60 张素材：' + refs.size);
  let total = 0;
  for (const rel of refs) {
    const file = path.join(PROTOTYPE, rel);
    assert.ok(fs.existsSync(file), '缺少素材文件：' + rel);
    total += fs.statSync(file).size;
  }
  assert.ok(total < 10.5 * 1024 * 1024, '素材总体积应控制在 10.5 MB 以内，当前 ' + Math.round(total / 1024) + ' KB');

  // 标题页只应直接请求：主角 13 通用帧 + 分武器站 / 射 6 帧 + 头像 4 张 + 标题主视觉 1 张 = 24 张；
  // 其余 30 张分武器动作整帧在首次使用对应武器时按需拉取。
  const heroBlock = src.slice(src.indexOf('const HERO_FRAMES = {'), src.indexOf('const HERO_WEAPON_FRAMES = {'));
  const weaponBlock = src.slice(src.indexOf('const HERO_WEAPON_FRAMES = {'), src.indexOf('const heroArt ='));
  const heroCount = (heroBlock.match(/assets\/hero-[\w-]+\.webp/g) || []).length;
  const weaponCount = (weaponBlock.match(/assets\/hero-[\w-]+\.webp/g) || []).length;
  const titleCount = heroCount + 6 + 4 + 1;
  assert.equal(heroCount, 13, '主角通用动作帧应为 13 张');
  assert.equal(weaponCount, 36, '分武器整帧应为 3 把武器 × 12 姿态 = 36 张');
  assert.equal(titleCount, 24);
  assert.ok(src.includes('ensureHeroWeaponArt(weapon)'), '非步枪动作整帧应在游戏运行中按需加载');
  // 起始请求路径里不应再出现背景 / Boss / 敌人素材的预加载调用
  const initStart = src.lastIndexOf('// 初始化');
  const initBlock = src.slice(initStart, src.indexOf('requestAnimationFrame(frame);', initStart));
  assert.ok(!/loadSceneArt|loadBossArt|loadEnemyArt|loadStoryArt/.test(initBlock), '初始化不应再全量加载');
  assert.ok(initBlock.includes('loadHeroArt()') && initBlock.includes('loadPortraits()') && initBlock.includes('ensureTitleArt()'));
  // 背景图已压缩到 1600×900 以内（用文件体积粗略约束，单张应小于 480 KB）
  for (const f of fs.readdirSync(ASSETS).filter(n => n.startsWith('bg-level'))) {
    const size = fs.statSync(path.join(ASSETS, f)).size;
    assert.ok(size < 480 * 1024, f + ' 单张背景应小于 480 KB，当前 ' + Math.round(size / 1024) + ' KB');
  }
});
