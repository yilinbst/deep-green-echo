'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, setupBoss, STEP } = require('./harness.cjs');

const KEY = 'dge.save.v1';

test('v2 旧档能读入，并补上 v3 的成绩 / 成就 / 续关字段', () => {
  const v2 = {
    version: 2,
    settings: { volume: 2, shake: 0, flash: false, touchLayout: 'left', difficulty: 'hardcore', music: false },
    muted: true,
    progress: { farthest: 900, checkpoints: 1, level: 0, byLevel: { 'level-1': 900 } },
    stats: { wins: 2, bestTime: 90, downs: 4 },
  };
  const api = loadGame({ storageSeed: { [KEY]: JSON.stringify(v2) } });
  assert.equal(api.settings.sfxVolume, 2, 'v2 单音量旧档迁移为音效音量');
  assert.equal(api.settings.musicVolume, 2, '缺失的音乐音量沿用旧值');
  assert.equal(api.save.stats.wins, 2);
  assert.equal(api.save.progress.byLevel['level-1'], 900);
  assert.equal(Object.keys(api.records).length, 0, '旧档没有成绩表时应为空');
  assert.equal(Object.keys(api.achievementState).length, 0, '旧档没有成就时应为空');
  assert.equal(api.runState, null, '旧档没有续关快照');
});

test('检查点写入续关快照，resumeRun 从该检查点恢复且保留 Build', () => {
  const api = loadGame();
  api.resetGame();
  api.grantWeapon('rail');
  api.player.x = 1650;
  api.player.y = 650;
  settle(api, 0.1);

  const snap = api.runState;
  assert.ok(snap, '激活检查点应写入续关快照');
  assert.equal(snap.level, 0);
  assert.equal(snap.cp, 0);
  assert.ok(snap.build.ownedWeapons.includes('rail'), '快照应保留已解锁武器');

  const again = loadGame({ localStorage: api.storage });
  assert.ok(again.runState, '重新启动后仍能读到续关快照');
  assert.equal(again.resumeRun(), true);
  assert.equal(again.state, 'play');
  assert.equal(again.levelIndex, 0);
  assert.equal(again.player.x, again.checkpoints[0].x, '应站在检查点上');
  assert.equal(again.checkpoints[0].active, true, '检查点应保持激活，重生点才对');
  assert.ok(again.build.ownedWeapons.includes('rail'), '恢复后仍持有磁轨枪');
});

test('不断点通关会解锁成就并写入每关最佳成绩', () => {
  const api = loadGame();
  api.resetGame();
  const boss = setupBoss(api);
  boss.hp = 1;
  api.bullets.push({
    x: boss.x, y: boss.y - 128, vx: 0, vy: 0,
    r: 4, life: 1, friendly: true, damage: 5, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  if (api.bossReward) api.chooseBossReward(0);
  settle(api, 2.2);
  assert.equal(api.state, 'win');
  assert.equal(api.achievementState.firstBlood, true, '击破 Boss 应解锁第一次回响');
  assert.equal(api.achievementState.noDown, true, '零倒地通关');
  assert.equal(api.achievementState.speedrun, true, '用时极短应解锁信号抢占');

  const rec = api.records['level-1'];
  assert.ok(rec && rec.clears >= 1, '应记录通关次数');
  assert.ok(rec.bestTime > 0 && rec.bestTime <= 5, '最佳用时应接近实际用时');
  assert.equal(rec.bestDeaths, 0);

  const raw = JSON.parse(api.storage.getItem(KEY));
  assert.equal(raw.version, 5);
  assert.deepEqual(raw.logs, []);
  assert.equal(raw.achievements.firstBlood, true);
  assert.ok(raw.records['level-1'].bestTime > 0);
});

test('标题页展示成就数量、每关最佳用时与续关入口', () => {
  const seed = {
    version: 3,
    progress: { farthest: 3200, checkpoints: 2, level: 0, byLevel: { 'level-1': 3200 } },
    stats: { wins: 1, bestTime: 75, downs: 2 },
    records: { 'level-1': { clears: 1, bestTime: 75, bestDeaths: 0 } },
    achievements: { firstBlood: true },
    run: {
      level: 0, cp: 1, elapsed: 40, lives: 3, weapon: 'rifle',
      build: {
        mods: [], relic: null, recycle: 0, kills: 0,
        weaponMk: { rifle: 2, shotgun: 1, rail: 1, grenade: 1 },
        ownedWeapons: ['rifle', 'shotgun', 'rail'],
      },
    },
  };
  const api = loadGame({ storageSeed: { [KEY]: JSON.stringify(seed) } });
  assert.equal(api.state, 'title');

  const calls = api.__ctx.calls;
  calls.length = 0;
  api.drawOverlay();
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('成就 1 / 8')), '标题页应显示成就进度');
  assert.ok(texts.some(t => t.includes('1:15')), '关卡按钮应显示最佳用时');
  assert.ok(texts.some(t => t.includes('继续')), '有快照时应出现续关入口');
});

test('硬核命数耗尽会清掉续关快照', () => {
  const api = loadGame();
  api.resetGame();
  api.settings.difficulty = 'hardcore';
  api.snapshotRun(0);
  assert.ok(api.runState);

  // 连续倒地把三条命耗光
  for (let i = 0; i < 3; i += 1) {
    api.player.invuln = 0;
    api.hurtPlayer(5);
    settle(api, 1.4);
  }
  assert.equal(api.state, 'gameover');
  assert.equal(api.runState, null, '结算后不该留下可续的残局');
});

test('暂停菜单回到标题会留下续关快照，并能从快照继续', () => {
  const api = loadGame();
  api.resetGame();
  api.openPause();
  // PAUSE_ITEMS：继续 / 设置 / 重开本局 / 回到标题
  api.movePause(1);
  api.movePause(1);
  api.movePause(1);
  api.activatePause();
  assert.equal(api.state, 'title', '应回到标题');
  assert.ok(api.runState, '回到标题就该写下续关快照（暂停时 state 是 pause）');
  assert.equal(api.resumeRun(), true);
  assert.equal(api.state, 'play');
  assert.equal(api.runState.level, 0);
});
