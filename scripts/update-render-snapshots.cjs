'use strict';

// v0.54：绘制调用日志视觉快照。
// 在 Node 假 Canvas 里驱动固定场景，把 drawWorld / drawHUD / drawOverlay 的绘制调用按顺序记下来，
// 归一化数字后写入 test/golden/render-snapshots.json；测试比对整份日志，任何几何 / 文案 / 绘制顺序变化都会暴露。
// 更新快照：npm run snapshots:update
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { loadGame } = require('../test/harness.cjs');

const ROOT = path.join(__dirname, '..');
const GOLDEN_PATH = path.join(ROOT, 'test', 'golden', 'render-snapshots.json');
const STEP = 1 / 60;

function normalizeArg(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    const r = Math.round(v * 100) / 100;
    return Object.is(r, -0) ? 0 : r;
  }
  if (Array.isArray(v)) return v.map(normalizeArg);
  if (v === null || v === undefined || typeof v === 'string' || typeof v === 'boolean') return v;
  return String(v);
}

function captureScene(api, fn) {
  const calls = api.__ctx.calls;
  calls.length = 0;
  fn(api);
  return calls.map(call => call.map((v, i) => (i === 0 ? String(v) : normalizeArg(v))));
}

function sceneDigest(log) {
  const json = JSON.stringify(log);
  return {
    calls: log.length,
    hash: crypto.createHash('sha256').update(json).digest('hex'),
    log,
  };
}

// 五幕固定场景：标题页、第一关开局、设置页、手柄键位页、回响救援机横扫蓄力。
function captureScenes() {
  const scenes = {};

  // 1) 标题页：叠加层（引子、关卡选择、成就 / 记录、按钮）。
  let api = loadGame();
  scenes.title = captureScene(api, a => {
    a.state = 'title';
    a.drawHUD();
    a.drawOverlay();
  });

  // 2) 第一关开局：推进 30 帧到 0.5 秒，记录世界 + HUD + 叠加层。
  api = loadGame();
  api.resetGame({ quiet: true });
  for (let i = 0; i < 30; i += 1) api.update(STEP);
  scenes.playLevel1 = captureScene(api, a => {
    a.drawWorld();
    a.drawHUD();
    a.drawOverlay();
  });

  // 3) 设置页 11 行。
  api = loadGame();
  api.openSettings('title');
  scenes.settings = captureScene(api, a => a.drawOverlay());

  // 4) 按键设置页（手柄页签）。
  api = loadGame();
  api.openKeySettings();
  api.switchKeysTab('gamepad');
  api.moveKeyIndex(2);
  scenes.keysGamepad = captureScene(api, a => a.drawOverlay());

  // 5) Boss 战：回响救援机横扫蓄力（新专属招式整帧与程序化核心 / 探照灯叠加）。
  api = loadGame();
  api.resetGame({ quiet: true });
  for (const e of api.enemies) e.dead = true;
  for (const p of api.pickups) p.taken = true;
  api.bossArena.active = true;
  api.bossArena.cleared = false;
  api.spawnBoss();
  api.startCinema('level', 0.001, { name: '', sub: '' });
  const b = api.boss;
  b.intro = 0;
  b.stagger = 0;
  b.action = 'tele';
  b.attack = 'sweep';
  b.actionT = 0.5;
  b.phase = 1;
  b.hp = b.maxHp;
  api.particles.length = 0;
  api.player.x = b.x - 220;
  api.player.vx = 0;
  api.player.vy = 0;
  api.player.onGround = true;
  api.camera.x = b.x - 480;
  scenes.bossResonator = captureScene(api, a => {
    a.drawWorld();
    a.drawHUD();
  });

  const scenesOut = {};
  for (const [name, log] of Object.entries(scenes)) scenesOut[name] = sceneDigest(log);
  return { version: api.version, scenes: scenesOut };
}

function writeGolden() {
  const snapshot = captureScenes();
  fs.mkdirSync(path.dirname(GOLDEN_PATH), { recursive: true });
  fs.writeFileSync(GOLDEN_PATH, JSON.stringify(snapshot, null, 2) + '\n');
  const summary = Object.entries(snapshot.scenes).map(([name, s]) => name + ':' + s.calls + ' 调用');
  console.log('已更新 ' + path.relative(ROOT, GOLDEN_PATH) + '（' + snapshot.version + '）');
  console.log(summary.join(' / '));
  return snapshot;
}

if (require.main === module) {
  writeGolden();
}

module.exports = { captureScenes, writeGolden, normalizeArg, sceneDigest, GOLDEN_PATH };
