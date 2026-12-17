'use strict';

// v0.54 绘制调用日志视觉快照：与 test/golden/render-snapshots.json 逐条比对。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { captureScenes, GOLDEN_PATH } = require('../scripts/update-render-snapshots.cjs');

const ROOT = path.join(__dirname, '..');
const golden = JSON.parse(fs.readFileSync(GOLDEN_PATH, 'utf8'));

test('绘制日志视觉快照：五幕调用与 golden 完全一致（版本号同步）', () => {
  const current = captureScenes();
  assert.equal(current.version, golden.version, '快照版本应随 GAME_VERSION 更新，请运行 npm run snapshots:update');
  assert.deepEqual(Object.keys(current.scenes).sort(), Object.keys(golden.scenes).sort(), '场景集合应一致');
  for (const [name, expected] of Object.entries(golden.scenes)) {
    const actual = current.scenes[name];
    assert.ok(actual, '缺少场景：' + name);
    assert.equal(actual.calls, expected.calls, name + ' 绘制调用条数发生变化');
    assert.equal(actual.hash, expected.hash, name + ' 绘制调用日志哈希变化，请核对画面或运行 npm run snapshots:update');
    const len = Math.max(actual.log.length, expected.log.length);
    for (let i = 0; i < len; i += 1) {
      const a = JSON.stringify(actual.log[i]);
      const b = JSON.stringify(expected.log[i]);
      if (a !== b) assert.fail(name + ' 第 ' + i + ' 条绘制调用变化：当前 ' + a + ' / 基线 ' + b);
    }
  }
});

test('视觉快照可复现：连续两次捕获一致，五幕均包含足量绘制调用', () => {
  const a = captureScenes();
  const b = captureScenes();
  for (const name of Object.keys(a.scenes)) {
    assert.equal(a.scenes[name].hash, b.scenes[name].hash, name + ' 两次捕获应完全一致');
  }
  assert.ok(a.scenes.title.calls > 100, '标题页应有足量绘制调用：' + a.scenes.title.calls);
  assert.ok(a.scenes.playLevel1.calls > 1000, '第一关世界 + HUD 应有足量绘制调用：' + a.scenes.playLevel1.calls);
  assert.ok(a.scenes.settings.calls > 20, '设置页应有绘制调用：' + a.scenes.settings.calls);
  assert.ok(a.scenes.keysGamepad.calls > 30, '手柄键位页应有绘制调用：' + a.scenes.keysGamepad.calls);
  assert.ok(a.scenes.bossResonator.calls > 1000, 'Boss 战应有足量绘制调用：' + a.scenes.bossResonator.calls);
});

test('视觉快照文件与零依赖脚本接线', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['snapshots:update'], 'node scripts/update-render-snapshots.cjs');
  assert.ok(fs.existsSync(path.join(ROOT, 'scripts', 'update-render-snapshots.cjs')));
  assert.ok(!pkg.dependencies && !pkg.devDependencies, '快照与脚本不应引入第三方依赖');
  const raw = fs.readFileSync(GOLDEN_PATH, 'utf8');
  assert.ok(raw.length > 10000, 'golden 文件应保存完整调用日志');
  assert.ok(golden.scenes && Object.keys(golden.scenes).length === 5);
  assert.equal(golden.generatedBy, undefined, '不写入宿主相关元数据');
});
