'use strict';

// v0.39 玩法补完：战术支援「救援信标」与六关特殊奖励事件（救援舱 / 军需箱 / 救援信号）。
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle, setupBoss, STEP } = require('./harness.cjs');

function clearEnemies(api) {
  for (const e of api.enemies) e.dead = true;
}

test('救援信标：部署后清弹 + 灼烧敌人，持续 8 秒进入冷却，HUD 绘制安全', () => {
  const api = loadGame();
  api.resetGame();
  clearEnemies(api);
  const p = api.player;
  p.x = 700;
  p.y = 650;
  p.invuln = 10;

  assert.equal(api.deploySupport(), true, '冷却就绪时应能部署');
  assert.ok(api.beacon, '应生成信标');
  assert.equal(api.beacon.x, 700);
  assert.equal(api.beacon.t, api.supportDuration);
  assert.equal(p.supportCd, api.supportCd);
  assert.equal(api.deploySupport(), false, '信标运行期间不能重复部署');

  // 放一只贴脸敌人和两发敌弹：近弹被清，远弹保留，敌人被脉冲灼烧 1 点
  const dummy = { type: 'walker', x: 665, y: 650, w: 70, h: 50, hp: 3, maxHp: 3, flash: 0, dead: false, cd: 9, tele: 0 };
  api.enemies.push(dummy);
  api.bullets.push(
    { x: 800, y: 614, vx: 0, vy: 0, r: 4, life: 5, friendly: false, damage: 1, grav: 0, color: '#f88' },
    { x: 1100, y: 614, vx: 0, vy: 0, r: 4, life: 5, friendly: false, damage: 1, grav: 0, color: '#f88' },
  );

  const calls = api.__ctx.calls;
  calls.length = 0;
  assert.doesNotThrow(() => { api.drawWorld(); api.drawHUD(); });
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('救援信标') && t.includes('运行中')), 'HUD 应显示信标运行中');

  // 初始脉冲 0.25 秒：0.3 秒内应触发一次
  settle(api, 0.3);
  assert.equal(dummy.hp, 2, '脉冲应灼烧范围内敌人 1 点');
  assert.equal(api.bullets.filter(b => !b.friendly).length, 1, '范围内敌弹应被清除，范围外保留');
  dummy.dead = true;
  for (const b of api.bullets) b.dead = true;

  // 持续 8 秒后信标回收，冷却还剩约 16 秒
  settle(api, 7.8);
  assert.equal(api.beacon, null, '8 秒后信标应消失');
  assert.ok(p.supportCd > 15 && p.supportCd < 17, '冷却应剩余约 16 秒：' + p.supportCd);
  assert.equal(api.deploySupport(), false, '冷却中不能部署');

  calls.length = 0;
  assert.doesNotThrow(() => api.drawHUD());
  const coolTexts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(coolTexts.some(t => t.includes('救援信标') && t.includes('冷却')), 'HUD 应显示冷却秒数');

  // 冷却结束后可再次部署
  p.invuln = 30;
  settle(api, 16.2);
  assert.equal(p.supportCd, 0);
  assert.equal(api.deploySupport(), true, '冷却结束后应恢复就绪');
  assert.ok(api.beacon);
});

test('救援信标对 Boss 每跳只掉 1 点，并能在俯视关生效与绘制', () => {
  const api = loadGame();
  const boss = setupBoss(api, { phase: 1 });
  const hpBefore = boss.hp;
  api.player.x = boss.x;
  api.player.y = 650;
  api.player.invuln = 20;
  assert.equal(api.deploySupport(), true);
  settle(api, 0.3);
  assert.equal(boss.hp, hpBefore - 1, 'Boss 每跳只掉 1 点');

  // 俯视关：信标按玩家 y 定位，更新与绘制都不报错
  api.loadLevel(4);
  api.player.x = 700;
  api.player.y = 900;
  assert.equal(api.deploySupport(), true);
  assert.equal(api.beacon.y, 900);
  assert.doesNotThrow(() => { api.drawWorld(); api.drawHUD(); });
  settle(api, 0.3);
  assert.doesNotThrow(() => api.drawWorld());
  clearEnemies(api);
  settle(api, 8.0);
  assert.equal(api.beacon, null, '俯视关信标也会到时回收');
});

test('特殊奖励事件：六关各一处，类型与位置合法', () => {
  const api = loadGame();
  assert.equal(api.eventDefs.length, 6);
  const expectTypes = ['pod', 'crate', 'signal', 'pod', 'crate', 'signal'];
  for (let i = 0; i < 6; i += 1) {
    api.loadLevel(i);
    assert.equal(api.events.length, 1, '第 ' + (i + 1) + ' 关应有 1 处事件');
    const ev = api.events[0];
    assert.equal(ev.type, expectTypes[i]);
    assert.equal(ev.opened, false);
    assert.ok(api.eventLabel[ev.type], '事件类型应有标签与提示');
    const cp = api.checkpoints[api.checkpoints.length - 1];
    assert.ok(Math.abs(ev.x - cp.x) <= 270, '事件应靠近最后一个检查点：' + ev.x + ' / ' + cp.x);
    assert.ok(ev.x > 0 && ev.x < api.level.width, '事件位置应在关卡内');
  }
  assert.ok(api.touchButtons.some(b => b.id === 'support' && b.label === '援'), '触屏应有支援按钮');
});

test('感染救援舱：回血 + 护盾并唤醒两只感染体，重复触发无效', () => {
  const api = loadGame();
  api.loadLevel(0);
  const ev = api.events[0];
  assert.equal(ev.type, 'pod');
  api.player.hp = 2;
  api.player.shield = 0;
  const before = api.enemies.length;
  const ok = api.triggerEvent(ev);
  assert.equal(ok, true);
  assert.equal(ev.opened, true);
  assert.equal(api.player.hp, 4, '恢复 2 格生命');
  assert.equal(api.player.shield, 1, '护盾 +1');
  assert.equal(api.enemies.length, before + 2, '应刷出两只感染体');
  assert.equal(api.triggerEvent(ev), false, '已开启的事件不能重复触发');
});

test('公司军需箱：靠近开改件三选一，选中后消失；Esc 暂离则留原地', () => {
  const api = loadGame();
  api.loadLevel(1);
  const ev = api.events[0];
  assert.equal(ev.type, 'crate');
  api.player.x = 10;
  assert.equal(api.nearestEvent(), null, '距离远时不能交互');
  api.player.x = ev.x;
  assert.equal(api.nearestEvent(), ev, '靠近后应可交互');
  assert.equal(api.triggerEvent(ev), true);
  assert.equal(api.state, 'reward');
  assert.equal(api.rewardPanel.event, ev, '面板应标记事件来源');
  const calls = api.__ctx.calls;
  calls.length = 0;
  assert.doesNotThrow(() => api.drawOverlay());
  const texts = calls.filter(c => c[0] === 'fillText').map(c => String(c[1]));
  assert.ok(texts.some(t => t.includes('公司军需箱')), '面板标题应标明军需箱');
  assert.equal(api.closeReward(), true);
  assert.equal(api.state, 'play');
  assert.equal(ev.opened, false, '暂离后军需箱应留在原地');
  assert.equal(api.triggerEvent(ev), true);
  assert.equal(api.chooseReward(0), true);
  assert.equal(ev.opened, true, '选取改件后军需箱才消失');
  assert.equal(api.state, 'play');
  assert.equal(api.build.mods.length, 1, '军需箱应免费装配一件改件');
  assert.doesNotThrow(() => { api.drawWorld(); api.drawHUD(); });
});

test('隐藏救援信号：回满生命、护盾 +1 并把当前武器升 1 级（上限 MK III）', () => {
  const api = loadGame();
  api.loadLevel(2);
  const ev = api.events[0];
  assert.equal(ev.type, 'signal');
  api.weapon = 'rifle';
  api.build.weaponMk.rifle = 1;
  api.player.hp = 1;
  api.player.shield = 0;
  assert.equal(api.triggerEvent(ev), true);
  assert.equal(api.player.hp, api.player.maxHp, '生命应回满');
  assert.equal(api.player.shield, 1);
  assert.equal(api.build.weaponMk.rifle, 2, '当前武器应升到 MK II');
  assert.equal(ev.opened, true);

  // 上限 MK III
  api.loadLevel(5);
  const ev2 = api.events[0];
  assert.equal(ev2.type, 'signal');
  api.weapon = 'rifle';
  api.build.weaponMk.rifle = 3;
  api.triggerEvent(ev2);
  assert.equal(api.build.weaponMk.rifle, 3, 'MK 等级不应超过 III');
});

test('俯视关军需箱：按玩家坐标靠近触发，面板与绘制安全', () => {
  const api = loadGame();
  api.loadLevel(4);
  const ev = api.events[0];
  assert.equal(ev.type, 'crate');
  api.player.x = ev.x;
  api.player.y = ev.y;
  assert.equal(api.nearestEvent(), ev, '俯视关应按两轴距离判定');
  assert.equal(api.triggerEvent(ev), true);
  assert.equal(api.state, 'reward');
  assert.equal(api.rewardPanel.event, ev);
  assert.doesNotThrow(() => { api.drawOverlay(); api.drawWorld(); api.drawHUD(); });
  assert.equal(api.chooseReward(1), true);
  assert.equal(ev.opened, true);
  assert.equal(api.state, 'play');
});

test('无 DOM 绘制安全：横版 / 俯视关带事件与信标绘制不报错', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = api.events[0].x;
  api.deploySupport();
  assert.doesNotThrow(() => { api.drawWorld(); api.drawHUD(); });
  api.loadLevel(4);
  api.player.x = api.events[0].x;
  api.player.y = api.events[0].y;
  api.deploySupport();
  assert.doesNotThrow(() => { api.drawWorld(); api.drawHUD(); });
  api.update(STEP);
});
