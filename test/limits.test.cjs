'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, STEP } = require('./harness.cjs');

test('粒子上限：超出后丢最旧的一批', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.maxParticles, 260);

  const extra = api.maxParticles + 140;
  for (let i = 0; i < extra; i += 1) {
    api.particles.push({ x: i, y: 0, vx: 0, vy: 0, life: 5, color: '#fff', r: 2 });
  }
  assert.ok(api.particles.length > api.maxParticles);

  api.update(STEP);

  assert.equal(api.particles.length, api.maxParticles);
  assert.equal(api.particles[0].x, extra - api.maxParticles, '应保留最新的粒子');
  assert.equal(api.particles[api.particles.length - 1].x, extra - 1);
});

test('子弹上限：超出后丢最旧的一批', () => {
  const api = loadGame();
  api.resetGame();
  assert.equal(api.maxBullets, 140);

  const extra = api.maxBullets + 160;
  for (let i = 0; i < extra; i += 1) {
    api.bullets.push({
      tag: i, x: 2000, y: 300, vx: 0, vy: 0, r: 2, life: 5,
      friendly: true, damage: 0, grav: 0, color: '#d8fff7',
    });
  }
  assert.ok(api.bullets.length > api.maxBullets);

  api.updateBullets(STEP);

  assert.ok(api.bullets.length <= api.maxBullets);
  assert.equal(api.bullets[0].tag, extra - api.maxBullets, '应保留最新的子弹');
});

test('连续开火不会让子弹数突破上限', () => {
  const api = loadGame();
  api.resetGame();
  api.player.x = 1600;
  settleAmmo(api);

  for (let i = 0; i < 40; i += 1) {
    api.player.fireCd = 0;
    api.shoot();
    api.updateBullets(STEP);
    assert.ok(api.bullets.length <= api.maxBullets, '第 ' + i + ' 轮后子弹超限');
  }
});

function settleAmmo(api) {
  api.player.y = 650;
  api.player.onGround = true;
}
