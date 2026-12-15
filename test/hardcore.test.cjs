'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, settle } = require('./harness.cjs');

const KEY = 'dge.save.v1';

function hardcore(api) {
  api.settings.difficulty = 'hardcore';
  api.resetGame();
}

function die(api) {
  api.player.invuln = 0;
  api.hurtPlayer(1);
  assert.equal(api.state, 'dead');
  settle(api, 1.2);
}

test('普通难度：一击只掉一格，命数不参与结算', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.settings.difficulty, 'normal');

  api.hurtPlayer(1);
  assert.equal(api.player.hp, api.player.maxHp - 1);
  assert.equal(api.state, 'play');
  assert.equal(api.lives, api.hardcoreLives);
});

test('硬核：一击倒地、扣一命，检查点重生保留剩余命数', () => {
  const api = loadGame();
  hardcore(api);
  assert.equal(api.lives, 3);
  assert.equal(api.hardcoreLives, 3);

  api.player.x = 1650;
  api.player.y = 650;
  settle(api, 0.1);
  assert.equal(api.checkpoints[0].active, true);

  die(api);
  assert.equal(api.lives, 2);
  assert.equal(api.state, 'play');
  assert.equal(api.player.x, api.checkpoints[0].x, '应从检查点重生');
  assert.equal(api.player.hp, api.player.maxHp);

  die(api);
  assert.equal(api.lives, 1);
  assert.equal(api.state, 'play');
});

test('硬核：三条命用尽后停在结算页，不再重生', () => {
  const api = loadGame();
  hardcore(api);

  die(api);
  die(api);
  assert.equal(api.lives, 1);

  die(api);
  assert.equal(api.lives, 0);
  assert.equal(api.state, 'gameover');

  settle(api, 2);
  assert.equal(api.state, 'gameover', '结算页不应自动回到战斗');

  api.resetGame();
  assert.equal(api.state, 'play');
  assert.equal(api.lives, 3, '重开本局应重置命数');
  assert.equal(api.player.hp, api.player.maxHp);
});

test('硬核的倒地次数照常计入存档', () => {
  const api = loadGame();
  hardcore(api);
  die(api);
  assert.equal(JSON.parse(api.storage.getItem(KEY)).stats.downs, 1);
});

test('难度可以在设置里切换并落盘', () => {
  const api = loadGame();
  api.openSettings('title');
  api.moveSettings(api.settingsItems.findIndex(i => i.id === 'difficulty'));
  assert.equal(api.settingsValue('difficulty'), '普通');

  api.adjustSetting(1);
  assert.equal(api.settings.difficulty, 'hardcore');
  assert.ok(api.settingsValue('difficulty').startsWith('硬核'));
  assert.equal(JSON.parse(api.storage.getItem(KEY)).settings.difficulty, 'hardcore');

  api.adjustSetting(1);
  assert.equal(api.settings.difficulty, 'normal');

  api.cycleDifficulty();
  assert.equal(api.isHardcore(), true);

  const again = loadGame({ localStorage: api.storage });
  assert.equal(again.settings.difficulty, 'hardcore', '难度应写进存档');
  assert.equal(again.isHardcore(), true);
});
