'use strict';

// v0.45 素材转 WebP：全部位图引用切换到 WebP，总体积与体积上限回归。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PROTOTYPE = path.join(ROOT, 'prototype');
const ASSETS = path.join(PROTOTYPE, 'assets');

test('全部素材引用切换为 WebP：无残留 jpg 引用，155 张单图 + 13 张图集齐全且总体积受控', () => {
  const src = fs.readFileSync(path.join(PROTOTYPE, 'game.js'), 'utf8');
  const jpgRefs = src.match(/assets\/[A-Za-z0-9._-]+\.jpg['"]/g) || [];
  assert.equal(jpgRefs.length, 0, '不应再引用 jpg 素材：' + jpgRefs.slice(0, 3).join(', '));
  const refs = new Set();
  const re = /assets\/[A-Za-z0-9._-]+\.webp/g;
  let m;
  while ((m = re.exec(src)) !== null) refs.add(m[0]);
  assert.equal(refs.size, 168, '应正好引用 168 张 WebP 素材（155 张单图 + 13 张图集）：' + refs.size);
  let total = 0;
  for (const rel of refs) {
    const file = path.join(PROTOTYPE, rel);
    assert.ok(fs.existsSync(file), '缺少 WebP 素材：' + rel);
    total += fs.statSync(file).size;
  }
  assert.ok(total < 10.5 * 1024 * 1024, 'WebP 总体积应控制在 10.5 MB 以内，当前 ' + Math.round(total / 1024) + ' KB');
  // 目录中不应再残留 jpg 位图
  const leftover = fs.readdirSync(ASSETS).filter(n => /\.jpe?g$/i.test(n));
  assert.equal(leftover.length, 0, 'assets 目录不应残留 jpg：' + leftover.slice(0, 3).join(', '));
  // 体积最大的背景图转 WebP 后进一步缩小
  for (const f of fs.readdirSync(ASSETS).filter(n => n.startsWith('bg-level'))) {
    assert.ok(f.endsWith('.webp'), '背景应为 WebP：' + f);
    const size = fs.statSync(path.join(ASSETS, f)).size;
    assert.ok(size < 360 * 1024, f + ' 单张背景应小于 360 KB，当前 ' + Math.round(size / 1024) + ' KB');
  }
});
