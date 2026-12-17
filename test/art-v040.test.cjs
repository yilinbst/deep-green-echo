'use strict';

// v0.40 表现层补强：敌人死亡切片演出、Boss 击破过载演出、主角各武器持枪叠加层。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, setupBoss } = require('./harness.cjs');

test('敌人死亡演出：击杀生成尸体快照并随时间回收，不重复生成', () => {
  const api = loadGame();
  api.resetGame();
  const walker = api.enemies.find(e => e.type === 'walker');
  api.killEnemy(walker, 'rifle');
  assert.equal(api.corpses.length, 1, '击杀应生成一份死亡演出快照');
  const c = api.corpses[0];
  assert.equal(c.type, 'walker');
  assert.equal(c.t, 0);
  assert.ok(c.dur > 0.3 && c.dur < 1, '普通敌人死亡演出时长应适中：' + c.dur);
  assert.equal(c.td, false);
  api.killEnemy(walker, 'rifle');
  assert.equal(api.corpses.length, 1, '重复击杀同一目标不应叠加尸体');
  assert.doesNotThrow(() => { api.drawWorld(); api.drawHUD(); });
  settle(api, 0.3);
  assert.equal(api.corpses.length, 1, '演出中途仍在播放');
  assert.doesNotThrow(() => api.drawWorld());
  settle(api, 0.4);
  assert.equal(api.corpses.length, 0, '演出结束后应自动回收');
  api.resetGame();
  assert.equal(api.corpses.length, 0, '重开应清空死亡演出');
});

test('精英死亡演出更长，俯视关同样生成并按俯视绘制安全', () => {
  const api = loadGame();
  api.resetGame();
  const elite = api.enemies.find(e => e.elite);
  api.killEnemy(elite, 'rifle');
  assert.equal(api.corpses.length, 1);
  assert.equal(api.corpses[0].elite, true);
  assert.ok(api.corpses[0].dur > 0.7, '精英死亡演出应更长');
  api.resetGame();

  api.loadLevel(4);
  const target = api.enemies.find(e => !e.elite);
  api.killEnemy(target, 'rifle');
  assert.equal(api.corpses.length, 1);
  assert.equal(api.corpses[0].td, true, '俯视关尸体应标记俯视绘制');
  assert.doesNotThrow(() => api.drawWorld());
  settle(api, 0.8);
  assert.equal(api.corpses.length, 0, '俯视关死亡演出也会结束回收');
});

test('Boss 击破过载演出：记录 bossDeath 并在 1.7 秒后自动结束', () => {
  const api = loadGame();
  const boss = setupBoss(api);
  api.killEnemy(boss, 'rifle');
  assert.equal(api.corpses.length, 0, 'Boss 不走普通敌人尸体');
  assert.ok(api.bossDeath, '应生成 Boss 过载演出');
  assert.equal(api.bossDeath.kind, api.boss.bossKind);
  assert.ok(api.bossDeath.dur >= 1.6);
  assert.doesNotThrow(() => { api.drawWorld(); api.drawBossDeath(); });
  assert.ok(api.bossDeath, '绘制不应清除演出');
  settle(api, 0.7);
  assert.ok(api.bossDeath && api.bossDeath.t > 0.6);
  assert.doesNotThrow(() => api.drawWorld());
  settle(api, 1.2);
  assert.equal(api.bossDeath, null, '1.7 秒后演出结束');
});

test('主角武器持枪锚点：步枪不叠加，霰弹 / 磁轨 / 榴弹各自前探并返回姿态', () => {
  const api = loadGame();
  api.resetGame();
  api.weapon = 'rifle';
  assert.equal(api.heroWeaponAnchor({ mz: [0.985, 0.135] }, 'fireStand', 80, 150, 34), null);
  api.weapon = 'rail';
  const railFire = api.heroWeaponAnchor({ mz: [0.985, 0.135] }, 'fireStand', 80, 150, 34);
  api.weapon = 'shotgun';
  const shotFire = api.heroWeaponAnchor({ mz: [0.985, 0.135] }, 'fireStand', 80, 150, 34);
  api.weapon = 'grenade';
  const grenFire = api.heroWeaponAnchor({ mz: [0.985, 0.135] }, 'fireStand', 80, 150, 34);
  assert.ok(railFire && shotFire && grenFire);
  assert.ok(railFire.mx > grenFire.mx && grenFire.mx > shotFire.mx, '磁轨枪口应最靠前，榴弹次之');
  assert.ok(Math.abs(railFire.my - shotFire.my) < 0.001, '同一帧纵向锚点一致');
  // 非射击帧用待机锚点表，跳跃 / 受击 / 翻滚不返回叠加姿态
  api.weapon = 'shotgun';
  const idle = api.heroWeaponAnchor({}, 'stand', 80, 150, 34);
  assert.ok(idle && idle.mx > 0, '待机帧应返回叠加锚点');
  assert.equal(api.heroWeaponAnchor({}, 'jump', 80, 150, 34), null, '跳跃帧不强行叠枪');
  assert.equal(api.heroWeaponAnchor({}, 'hurt', 80, 150, 34), null);
  assert.ok(Object.keys(api.heroIdleMuzzle).length >= 5);
  assert.ok(api.heroWeaponShape.rail.muzzle > api.heroWeaponShape.shotgun.muzzle);
});

test('各武器持枪叠加层与死亡演出：无 DOM 绘制不报错', () => {
  const api = loadGame();
  api.resetGame();
  for (const w of ['rifle', 'shotgun', 'rail', 'grenade']) {
    if (w !== 'rifle' && !api.build.ownedWeapons.includes(w)) api.grantWeapon(w);
    api.weapon = w;
    for (const [name, cfg] of [['fireStand', { mz: [0.985, 0.135] }], ['stand', {}], ['crouch', {}], ['prone', {}]]) {
      assert.doesNotThrow(() => api.drawHeroWeaponOverlay(cfg, name, 80, 150, 34), w + ' / ' + name);
    }
    api.player.muzzle = 0.05;
    api.player.firePose = 0.1;
    api.player.stance = 'stand';
    assert.doesNotThrow(() => api.drawPlayer());
  }
  api.weapon = 'shotgun';
  const p = api.player;
  Object.assign(p, { vx: 0, onGround: true, stance: 'crouch', rollTime: 0, hurtT: 0, firePose: 0.1, muzzle: 0.05 });
  assert.doesNotThrow(() => api.drawPlayer());
  p.firePose = 0;
  assert.doesNotThrow(() => api.drawWorld());
  api.weapon = 'rifle';
  assert.equal(api.heroWeaponAnchor({ mz: [0.985, 0.135] }, 'fireStand', 80, 150, 34), null);
});
