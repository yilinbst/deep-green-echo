'use strict';

// v0.37 玩法收口：普通敌人掉落与保底、护盾涂层、遗物二选一、回声档案与存档 v4。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

function openEliteReward(api) {
  const elite = api.enemies.find(e => e.elite);
  api.bullets.push({
    x: elite.x, y: elite.y - 40, vx: 0, vy: 0,
    r: 6, life: 1, friendly: true, damage: elite.maxHp, grav: 0, color: '#fff',
  });
  api.updateBullets(STEP);
  api.player.x = elite.x;
  api.player.y = 650;
  return api.openReward();
}

test('普通敌人掉落与保底：最多 6 杀必出一次补给，Boss / 精英不走掉落', () => {
  const api = loadGame();
  api.resetGame();
  const target = api.enemies.find(e => e.type === 'walker');
  const before = api.pickups.length;
  let firstDrop = 0;
  for (let i = 1; i <= 6; i += 1) {
    target.dead = false;
    api.killEnemy(target, 'rifle');
    if (api.pickups.length > before) { firstDrop = i; break; }
  }
  assert.ok(firstDrop >= 1 && firstDrop <= 6, '保底应保证 6 杀内至少掉一次：' + firstDrop);
  const drop = api.pickups[api.pickups.length - 1];
  assert.equal(drop.dropped, true);
  assert.ok(['ammo', 'health', 'shield'].includes(drop.type), '掉落类型合法：' + drop.type);
  assert.equal(drop.y, 650, '横版掉落落在玩家脚线高度');

  // 连续击杀足够多敌人时掉落覆盖多次，但 6 杀保底始终成立
  let kills = 0;
  let drops = 0;
  let sinceLast = 0;
  let maxGap = 0;
  for (let i = 0; i < 40; i += 1) {
    target.dead = false;
    const n = api.pickups.length;
    api.killEnemy(target, 'rifle');
    kills += 1;
    if (api.pickups.length > n) {
      drops += 1;
      maxGap = Math.max(maxGap, sinceLast + 1);
      sinceLast = 0;
      api.pickups[api.pickups.length - 1].taken = true;
    } else {
      sinceLast += 1;
    }
  }
  assert.ok(drops >= 4, '40 杀应至少掉落 4 次：' + drops);
  assert.ok(maxGap <= 6, '任意两次掉落间隔不应超过 6 杀：' + maxGap);
  assert.ok(kills === 40);
});

test('护盾涂层：抵挡一次伤害并给短暂无敌，HUD 与绘制安全', () => {
  const api = loadGame();
  api.resetGame();
  api.player.hp = 5;
  api.collectPickup({ x: api.player.x, y: 650, type: 'shield' });
  assert.equal(api.player.shield, 1);
  const hp = api.player.hp;
  api.player.invuln = 0;
  api.hurtPlayer(2);
  assert.equal(api.player.hp, hp, '护盾应完全吸收一次伤害');
  assert.equal(api.player.shield, 0);
  api.player.invuln = 0;
  api.hurtPlayer(1);
  assert.equal(api.player.hp, hp - 1, '护盾耗尽后正常扣血');
  api.player.shield = 1;
  assert.doesNotThrow(() => { api.drawHUD(); api.drawWorld(); });
});

test('遗物二选一：已有遗物时给两个不同候选，按 5 可替换为副候选', () => {
  const api = loadGame();
  api.resetGame();
  api.build.relic = 'symbioticFilter';
  api.player.maxHp = 4;
  api.player.hp = 4;
  assert.equal(openEliteReward(api), true);
  const main = api.rewardPanel.relic;
  const alt = api.rewardPanel.relicAlt;
  assert.ok(main && alt, '已有遗物时应给两个候选');
  assert.notEqual(main.id, alt.id);
  assert.notEqual(main.id, 'symbioticFilter');
  assert.notEqual(alt.id, 'symbioticFilter');
  assert.doesNotThrow(() => api.drawOverlay());
  assert.equal(api.takeRelic(1), true);
  assert.equal(api.build.relic, alt.id, 'takeRelic(1) 应换成副候选');
  assert.equal(api.player.maxHp, 5, '卸下共生滤芯后最大生命恢复');
  assert.equal(api.takeRelic(0), false, '已选过遗物后不能重复更换');
  // 首次开卡仍是单个共生滤芯
  const fresh = loadGame();
  fresh.resetGame();
  assert.equal(openEliteReward(fresh), true);
  assert.equal(fresh.rewardPanel.relic.id, 'symbioticFilter');
  assert.equal(fresh.rewardPanel.relicAlt, null);
});

test('回声档案：每关检查点旁可收集并写入存档 v4，重复收集不重复记', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.logs.length, 1, '当前关应有 1 份档案');
  assert.equal(api.archiveLogs.length, 6, '六关各一份档案');
  const lg = api.logs[0];
  assert.equal(lg.taken, false);
  assert.ok(Math.abs(lg.x - api.checkpoints[0].x) <= 60, '档案应放在检查点附近');
  api.player.x = lg.x;
  api.player.y = 650;
  // 走到档案位置自动收录
  api.update(STEP);
  assert.equal(lg.taken, true);
  assert.ok(api.saveLogs.includes(lg.id));
  api.collectLog(lg);
  assert.equal(api.saveLogs.filter(id => id === lg.id).length, 1, '重复收集不重复记录');
  const raw = JSON.parse(api.storage.getItem(api.storageKey));
  assert.equal(raw.version, 4);
  assert.ok(raw.logs.includes(lg.id));
  // 重新进关，已收录的档案不再出现
  api.loadLevel(0);
  assert.equal(api.logs[0].taken, true);
  // 档案页绘制包含已收录标题与未发现占位
  api.state = 'archive';
  const calls = api.__ctx.calls;
  calls.length = 0;
  assert.doesNotThrow(() => api.drawOverlay());
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('回声档案')));
  assert.ok(texts.some(t => t.includes(lg.title)), '已收录档案应显示标题');
  assert.ok(texts.some(t => t.includes('未发现')), '未收录档案应显示占位');
});

test('存档 v3 迁移：旧档没有 logs 字段时自动补空数组，已收录 id 会被校验', () => {
  const KEY = 'dge.save.v1';
  const v3 = {
    version: 3,
    progress: { farthest: 800, checkpoints: 1, level: 0, byLevel: { 'level-1': 800 } },
    stats: { wins: 1, bestTime: 80, downs: 1 },
    records: {},
    achievements: { firstBlood: true },
  };
  const old = loadGame({ storageSeed: { [KEY]: JSON.stringify(v3) } });
  assert.equal(old.save.stats.wins, 1);
  assert.equal(old.saveLogs.length, 0);
  old.saveGame();
  const raw = JSON.parse(old.storage.getItem(KEY));
  assert.equal(raw.version, 4);
  assert.equal(raw.logs.length, 0);

  const dirty = Object.assign({}, v3, { version: 4, logs: ['log-1', 'bad-id', 'log-1', 42] });
  const fixed = loadGame({ storageSeed: { [KEY]: JSON.stringify(dirty) } });
  assert.deepEqual([...fixed.saveLogs], ['log-1'], '只保留合法且去重的档案 id');
});
