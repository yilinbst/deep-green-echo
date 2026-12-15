'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle } = require('./harness.cjs');

test('每关都有开场无线电简报，且不影响操作', () => {
  const api = loadGame();
  assert.equal(api.story.length, api.levels.length, '一关一段简报');
  for (let i = 0; i < api.levels.length; i += 1) {
    api.loadLevel(i);
    assert.equal(api.state, 'play', '简报是非阻塞叠层');
    assert.equal(api.briefingIndex, i);
    assert.ok(api.briefingT > 0, '开场应显示简报');
    assert.ok(api.story[i].lines.length >= 2, '简报至少两行');
  }
  settle(api, 4.2);
  assert.equal(api.briefingT, 0, '简报会自动消失');
});

test('标题页关卡选择：默认只解锁第一关', () => {
  const api = loadGame();
  assert.equal(api.state, 'title');
  assert.equal(api.unlockedLevels(), 1);
  assert.equal(api.selectedLevel, 0);

  api.startFromTitle();
  assert.equal(api.state, 'play');
  assert.equal(api.levelIndex, 0);
});

test('通关后解锁下一关，可以从标题直接进已解锁关卡', () => {
  const api = loadGame();
  api.save.progress.level = 3;
  assert.equal(api.unlockedLevels(), 4);

  api.selectedLevel = 3;
  api.startFromTitle();
  assert.equal(api.levelIndex, 3);
  assert.equal(api.level.id, 'level-4');
  assert.equal(api.state, 'play');
});

test('关卡按钮排在标题页内且不重叠', () => {
  const api = loadGame();
  const rects = [];
  for (let i = 0; i < api.levels.length; i += 1) rects.push(api.levelPillRect(i));
  for (const r of rects) {
    assert.ok(r.y > 380 && r.y + r.h < 596, '关卡按钮不应压到设置区');
  }
  for (let i = 1; i < rects.length; i += 1) {
    assert.ok(rects[i].x > rects[i - 1].x + rects[i - 1].w, '按钮不能重叠');
  }
  const mid = rects[Math.floor(rects.length / 2)];
  assert.ok(Math.abs(mid.x + mid.w / 2 - 640) < 400, '整排按钮应在屏幕中间');
});

test('背景音乐可以关闭，关闭后不再排音', () => {
  const api = loadGame();
  api.settings.music = false;
  assert.equal(api.musicUpdate(1), false);
  api.settings.music = true;
  // 没有解锁音频时也不会报错，只是不发声
  assert.equal(typeof api.musicUpdate(1), 'boolean');
  assert.ok(api.settingsItems.some(item => item.id === 'music'), '设置页应能开关音乐');
});

test('每关都有自己的配色主题', () => {
  const api = loadGame();
  const seen = new Set();
  for (let i = 0; i < api.levels.length; i += 1) {
    api.loadLevel(i);
    const theme = api.currentTheme();
    assert.ok(theme && theme.top && theme.ground, api.levels[i].id + ' 缺少主题');
    seen.add(theme.top);
  }
  assert.ok(seen.size >= 3, '至少三套不同色调');
});
