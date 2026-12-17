'use strict';

// 在 Node 里加载灰盒原型：用 vm 隔离出一个假浏览器环境，
// 让测试可以直接驱动 update / bossUpdate，而不需要真实 Canvas。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const GAME_PATH = path.resolve(__dirname, '..', 'prototype', 'game.js');

function makeContext2D() {
  const gradient = { addColorStop() {} };
  const calls = [];
  const target = {
    calls,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    measureText: () => ({ width: 0 }),
  };
  return new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop];
      if (typeof prop === 'string') {
        obj[prop] = (...args) => {
          calls.push([prop, ...args]);
        };
        return obj[prop];
      }
      return undefined;
    },
    set(obj, prop, value) {
      obj[prop] = value;
      return true;
    },
  });
}

function makeCanvas() {
  const canvas = {
    width: 1280,
    height: 720,
    style: {},
    lastContext: null,
    getContext: () => {
      canvas.lastContext = makeContext2D();
      return canvas.lastContext;
    },
    addEventListener() {},
  };
  return canvas;
}

// 假 localStorage：既能注入既有存档，也能在多个 loadGame 之间共享同一份存储。
function makeStorage(seed) {
  const map = new Map();
  if (seed) for (const key of Object.keys(seed)) map.set(key, String(seed[key]));
  return {
    map,
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); },
    clear() { map.clear(); },
    get length() { return map.size; },
  };
}

function loadGame(options = {}) {
  const canvas = makeCanvas();
  const storage = options.noStorage
    ? null
    : (options.localStorage || makeStorage(options.storageSeed));
  const sandbox = {
    window: {
      matchMedia: () => ({ matches: false }),
      addEventListener() {},
      AudioContext: options.AudioContext,
      localStorage: storage || undefined,
      navigator: options.navigator,
    },
    navigator: options.navigator,
    document: { getElementById: () => canvas },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
  };
  // 可选注入伪 Image，用于测试素材加载失败重试；默认不注入以走无 DOM 回退分支。
  if (options.Image) sandbox.Image = options.Image;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(GAME_PATH, 'utf8'), sandbox, { filename: GAME_PATH });
  const api = sandbox.window.__DGE__;
  if (!api) throw new Error('game.js 没有导出 window.__DGE__');
  api.__ctx = canvas.lastContext;
  api.storage = storage;
  return api;
}

const STEP = 1 / 60;

function settle(api, seconds) {
  const frames = Math.round(seconds / STEP);
  for (let i = 0; i < frames; i += 1) api.update(STEP);
}

// 把玩家放进 Boss 战场，清掉杂兵与拾取物，方便单独测 Boss。
function setupBoss(api, { phase = 1, hp = null } = {}) {
  api.resetGame();
  for (const e of api.enemies) e.dead = true;
  for (const p of api.pickups) p.taken = true;
  api.bossArena.active = true;
  api.bossArena.cleared = false;
  api.player.x = api.bossArena.left;
  api.player.y = 650;
  api.player.vx = 0;
  api.player.vy = 0;
  api.player.onGround = true;
  api.spawnBoss();
  const boss = api.boss;
  boss.phase = phase;
  boss.hp = hp === null ? boss.maxHp : hp;
  boss.intro = 0;
  boss.stagger = 0;
  boss.action = 'idle';
  boss.actionT = 999;
  return boss;
}

module.exports = { loadGame, settle, setupBoss, STEP };
