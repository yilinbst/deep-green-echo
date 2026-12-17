#!/usr/bin/env node
'use strict';

// v0.56 真实浏览器 E2E（零依赖）：用 scripts/browser-driver.cjs 拉起本机 Chromium / Chrome，
// 走「标题页 → 真实键盘操作 → 切枪按需加载 → 六关 Boss 整帧 → 暂停恢复」主链路，
// 同时收集控制台报错 / 失败请求 / 关键请求白名单与画布像素统计，输出截图与 JSON 报告。
//
// 用法：
//   npm run e2e                       # 找不到浏览器时打印 SKIP 并退出 0
//   npm run e2e -- --require-browser  # CI 使用：找不到浏览器直接失败
//   CHROME_PATH=/path/to/chrome npm run e2e

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {
  findBrowser, launchBrowser, startStaticServer, sleep, DESKTOP_VIEWPORT,
} = require('./browser-driver.cjs');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');
const ART_DIR = path.join(ROOT, 'test', 'e2e', 'artifacts');

const BOSS_MOVES = {
  resonator: ['sweep', 'low', 'high', 'volley', 'quakeRain', 'pod', 'stomp'],
  ironchew: ['drill', 'rockfall'],
  multiarm: ['slam', 'sweepLow', 'sweepHigh'],
  gatekeeper: ['charge', 'scan', 'volley'],
  hatchery: ['pulse', 'spray', 'summon'],
  echoLeader: ['dash', 'sweep', 'volley', 'spike'],
};
const BOSS_KINDS = ['resonator', 'ironchew', 'multiarm', 'gatekeeper', 'hatchery', 'echoLeader'];

async function waitNetworkQuiet(page, quietMs = 350, maxMs = 6000) {
  const t0 = Date.now();
  let lastSize = -1;
  let stableSince = Date.now();
  while (Date.now() - t0 < maxMs) {
    const size = page.requests.size;
    if (size !== lastSize) { lastSize = size; stableSince = Date.now(); }
    if (Date.now() - stableSince >= quietMs) return;
    await sleep(60);
  }
}

// 在页面内采样画布像素：按 16px 步长统计量化色数与亮度标准差，判断画面不是纯色 / 空白。
async function canvasStats(page) {
  return page.evaluate(() => {
    const c = document.getElementById('game');
    const g = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    const data = g.getImageData(0, 0, w, h).data;
    const colors = new Set();
    let sum = 0;
    let sum2 = 0;
    let n = 0;
    for (let y = 0; y < h; y += 16) {
      for (let x = 0; x < w; x += 16) {
        const i = (y * w + x) * 4;
        const r = data[i];
        const gg = data[i + 1];
        const b = data[i + 2];
        const l = 0.2126 * r + 0.7152 * gg + 0.0722 * b;
        sum += l;
        sum2 += l * l;
        n += 1;
        colors.add(((r >> 4) << 8) | ((gg >> 4) << 4) | (b >> 4));
      }
    }
    const mean = sum / n;
    const std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    return { colors: colors.size, lumaMean: +mean.toFixed(2), lumaStd: +std.toFixed(2) };
  });
}

function buildScenarios({ page, expectedVersion }) {
  const E = (fn, ...args) => page.evaluate(fn, ...args);
  const reports = {};

  return [
    {
      name: 'title-load',
      async run() {
        await page.goto(server.url);
        await page.waitFor(() => !!window.__DGE__, { timeout: 15000 });
        const version = await E(() => window.__DGE__.version);
        assert.equal(version, expectedVersion, '标题页版本应与 game.js GAME_VERSION 一致');
        await page.waitFor(() => window.__DGE__.heroFrameKeys.length >= 19, { timeout: 15000 });
        await waitNetworkQuiet(page);
        await sleep(200);
        const state = await E(() => window.__DGE__.state);
        assert.equal(state, 'title', '首屏应停在标题页');
        const urls = [...page.requests.keys()];
        for (const need of ['/assets/atlas-hero.webp', '/assets/atlas-portrait.webp', '/assets/atlas-story.webp']) {
          assert.ok(urls.includes(need), '标题页应请求 ' + need);
        }
        for (const lazy of ['/assets/atlas-hero-shotgun.webp', '/assets/atlas-boss-resonator.webp', '/assets/atlas-enemy.webp']) {
          assert.ok(!urls.includes(lazy), '标题页不应提前请求按需素材 ' + lazy);
        }
        const stats = await canvasStats(page);
        assert.ok(stats.colors >= 40, '标题页画面颜色应足够丰富：' + JSON.stringify(stats));
        assert.ok(stats.lumaStd >= 12, '标题页画面应有明暗层次：' + JSON.stringify(stats));
        await page.screenshot(path.join(ART_DIR, '01-title.png'));
        reports.titleUrlCount = urls.length;
        return { version, titleRequests: urls.length, canvas: stats };
      },
    },
    {
      name: 'title-enter',
      async run() {
        await page.press('Enter');
        await page.waitFor(() => window.__DGE__.state === 'play', { timeout: 8000 });
        await sleep(300);
        const info = await E(() => ({
          state: window.__DGE__.state,
          hp: window.__DGE__.player.hp,
          x: Math.round(window.__DGE__.player.x),
        }));
        assert.equal(info.state, 'play');
        assert.ok(info.hp > 0, '开局应有血量');
        return info;
      },
    },
    {
      name: 'keyboard-controls',
      async run() {
        const out = {};
        // 移动：按住 D 450ms 应向右位移
        const x0 = await E(() => window.__DGE__.player.x);
        await page.keyDown('KeyD');
        await sleep(450);
        await page.keyUp('KeyD');
        await sleep(80);
        const x1 = await E(() => window.__DGE__.player.x);
        assert.ok(x1 - x0 > 30, `按住 D 应向右移动，实际位移 ${Math.round(x1 - x0)}px`);
        out.moveDx = Math.round(x1 - x0);

        // 跳跃：空格起跳并离地，落地后继续
        await page.press('Space', 40);
        await sleep(120);
        const air = await E(() => ({ onGround: window.__DGE__.player.onGround, vy: window.__DGE__.player.vy }));
        assert.ok(!air.onGround, '按 Space 应起跳离地');
        out.jumpVy = Math.round(air.vy);
        await page.waitFor(() => window.__DGE__.player.onGround, { timeout: 3000 });

        // 姿态：S 循环 站 → 蹲 → 卧 → 站（有 0.12s 冷却，间隔 240ms）
        const stances = [];
        for (let i = 0; i < 3; i += 1) {
          await page.press('KeyS', 30);
          await sleep(240);
          stances.push(await E(() => window.__DGE__.player.stance));
        }
        assert.deepEqual(stances, ['crouch', 'prone', 'stand'], 'S 应循环 站 → 蹲 → 卧 → 站');
        out.stances = stances;

        // 射击：按住 J 期间应出现己方子弹
        await page.keyDown('KeyJ');
        let maxBullets = 0;
        for (let i = 0; i < 9; i += 1) {
          await sleep(60);
          const n = await E(() => window.__DGE__.bullets.filter(b => b.friendly).length);
          if (n > maxBullets) maxBullets = n;
        }
        await page.keyUp('KeyJ');
        assert.ok(maxBullets > 0, '按住 J 应发射己方子弹');
        out.maxBullets = maxBullets;

        // 翻滚：Shift 触发翻滚（需落地且冷却结束）
        await page.waitFor(() => window.__DGE__.player.onGround && window.__DGE__.player.rollCd <= 0, { timeout: 3000 });
        await page.press('ShiftLeft', 30);
        await sleep(70);
        const afterRoll = await E(() => ({ rollTime: window.__DGE__.player.rollTime, state: window.__DGE__.state }));
        assert.ok(afterRoll.rollTime > 0, '按 Shift 应触发翻滚');
        out.rollTime = +afterRoll.rollTime.toFixed(2);
        if (afterRoll.state === 'pause') {
          // 兜底：个别环境派发 Shift 仍可能触发一次 window blur，游戏按设计在失焦时暂停；
          // 按暂停菜单首项「继续」Enter 恢复（驱动层已开启焦点模拟，正常情况下不会走到这里）。
          await page.press('Enter', 30);
          await page.waitFor(() => window.__DGE__.state === 'play', { timeout: 3000 });
          out.headlessBlurPause = true;
        }
        return out;
      },
    },
    {
      name: 'weapon-switch-lazy',
      async run() {
        // 获得霰弹（脚本直接授予，与局内拾取等效）→ 引擎按需拉取武器动作图集
        await E(() => window.__DGE__.grantWeapon('shotgun'));
        await page.waitFor(() => window.__DGE__.weapon === 'shotgun', { timeout: 3000 });
        await page.waitFor(() => {
          const keys = window.__DGE__.heroFrameKeys;
          return keys.includes('shotgunRunA') && keys.includes('shotgunFireRun') && keys.includes('shotgunFireProne');
        }, { timeout: 6000 });
        assert.ok(page.requests.has('/assets/atlas-hero-shotgun.webp'), '切到霰弹后应按需请求 atlas-hero-shotgun.webp');
        // 真实按 K 循环切枪：霰弹 → 步枪 → 霰弹
        await page.waitFor(() => window.__DGE__.player.rollTime <= 0 && window.__DGE__.player.onGround, { timeout: 3000 });
        await page.press('KeyK', 30);
        await page.waitFor(() => window.__DGE__.weapon === 'rifle', { timeout: 3000 });
        await page.press('KeyK', 30);
        await page.waitFor(() => window.__DGE__.weapon === 'shotgun', { timeout: 3000 });
        const info = await E(() => ({
          weapon: window.__DGE__.weapon,
          runA: window.__DGE__.heroDedicatedKey('runA'),
          fireRun: window.__DGE__.heroDedicatedKey('fireRun'),
          fireProne: window.__DGE__.heroDedicatedKey('fireProne'),
        }));
        assert.equal(info.weapon, 'shotgun');
        assert.equal(info.runA, 'shotgunRunA');
        assert.equal(info.fireRun, 'shotgunFireRun');
        assert.equal(info.fireProne, 'shotgunFireProne');
        await sleep(200);
        await page.screenshot(path.join(ART_DIR, '02-weapon-shotgun.png'));
        return info;
      },
    },
    {
      name: 'six-levels-boss-frames',
      async run() {
        const result = {};
        for (let idx = 0; idx < BOSS_KINDS.length; idx += 1) {
          const kind = BOSS_KINDS[idx];
          const moves = BOSS_MOVES[kind];
          await E(({ idx }) => {
            const d = window.__DGE__;
            d.loadLevel(idx);
            d.bossArena.active = true;
            d.bossArena.cleared = false;
            d.spawnBoss();
          }, { idx });
          const res = await page.waitFor(({ kind, moves }) => {
            const d = window.__DGE__;
            const table = d.bossMoveArt[kind];
            if (!table) return false;
            const keys = Object.values(table).flatMap(m => [m.windup, m.strike]);
            const loaded = d.bossLoadedKeys;
            if (!keys.every(k => loaded.includes(k))) return false;
            const b = d.boss;
            let hit = 0;
            for (const attack of moves) {
              b.attack = attack;
              b.stagger = 0;
              b.action = 'tele';
              const w = d.bossActionKey(b, 'genW', 'genS');
              b.action = 'recover';
              const s = d.bossActionKey(b, 'genW', 'genS');
              if (w === table[attack].windup && s === table[attack].strike) hit += 1;
            }
            b.action = 'idle';
            const idle = d.bossActionKey(b, 'genW', 'genS');
            return { frames: keys.length, moves: moves.length, hit, idle };
          }, { timeout: 10000, args: [{ kind, moves }] });
          assert.equal(res.hit, moves.length, `${kind} 蓄力 / 出招应命中专属整帧（${res.hit}/${moves.length}）`);
          assert.equal(res.idle, null, `${kind} 待机应回退整帧 / 拆件（null）`);
          result[kind] = res;

          if (idx === 0) {
            // 第一关 Boss：走到 Boss 附近截一张 low 蓄力实景图，确认专属整帧真的画出来了
            await E(() => {
              const d = window.__DGE__;
              const b = d.boss;
              b.intro = 0;
              d.player.x = b.x - 230;
              d.player.y = 650;
              d.player.vx = 0;
              d.player.vy = 0;
              d.player.onGround = true;
            });
            await sleep(450);
            await E(() => {
              const d = window.__DGE__;
              const b = d.boss;
              b.intro = 0;
              b.stagger = 0;
              b.attack = 'low';
              b.action = 'tele';
              b.actionT = 0.25;
            });
            await sleep(120);
            const key = await E(() => window.__DGE__.bossActionKey(window.__DGE__.boss, 'genW', 'genS'));
            assert.equal(key, 'resonatorLowWindup', '实战中 low 蓄力应命中专属整帧');
            await page.screenshot(path.join(ART_DIR, '03-boss-low-windup.png'));
          }
        }
        await sleep(150);
        return result;
      },
    },
    {
      name: 'pause-resume',
      async run() {
        await E(() => window.__DGE__.loadLevel(0));
        await sleep(150);
        // P 打开暂停菜单；暂停中默认选中「继续」，Enter 恢复
        await page.press('KeyP', 30);
        await page.waitFor(() => window.__DGE__.state === 'pause', { timeout: 3000 });
        const paused = await E(() => window.__DGE__.state);
        await page.press('Enter', 30);
        await page.waitFor(() => window.__DGE__.state === 'play', { timeout: 3000 });
        const resumed = await E(() => window.__DGE__.state);
        assert.equal(paused, 'pause');
        assert.equal(resumed, 'play');
        return { paused, resumed };
      },
    },
    {
      name: 'battle-canvas-nonblank',
      async run() {
        await sleep(250);
        const stats = await canvasStats(page);
        assert.ok(stats.colors >= 40, '战斗画面颜色应足够丰富：' + JSON.stringify(stats));
        assert.ok(stats.lumaStd >= 12, '战斗画面应有明暗层次：' + JSON.stringify(stats));
        await page.screenshot(path.join(ART_DIR, '04-battle.png'));
        return { canvas: stats };
      },
    },
  ];
}

let server = null;

async function main() {
  const args = process.argv.slice(2);
  const requireBrowser = args.includes('--require-browser');
  const executable = findBrowser();
  if (!executable) {
    const msg = '未找到 Chrome / Chromium / Edge（可用 CHROME_PATH 指定）';
    if (requireBrowser) {
      console.error('[e2e] FAIL ' + msg);
      process.exit(1);
    }
    console.log('[e2e] SKIP ' + msg);
    return;
  }

  const gameSrc = fs.readFileSync(path.join(PROTO, 'game.js'), 'utf8');
  const expectedVersion = (gameSrc.match(/const GAME_VERSION = '(v[\d.]+)';/) || [])[1];
  assert.ok(expectedVersion, '应从 game.js 读到 GAME_VERSION');

  fs.mkdirSync(ART_DIR, { recursive: true });
  server = await startStaticServer(PROTO);
  const startedAt = new Date();
  const t0 = Date.now();
  let browser = null;
  const scenarioResults = [];
  let page = null;
  let fatal = null;

  try {
    browser = await launchBrowser({ executablePath: executable });
    page = await browser.newPage({ viewport: DESKTOP_VIEWPORT });
    const scenarios = buildScenarios({ page, expectedVersion });
    for (const sc of scenarios) {
      const s0 = Date.now();
      try {
        const detail = await sc.run();
        scenarioResults.push({ name: sc.name, ok: true, ms: Date.now() - s0, detail });
        console.log(`[e2e] PASS ${sc.name} (${Date.now() - s0}ms)`);
      } catch (err) {
        scenarioResults.push({ name: sc.name, ok: false, ms: Date.now() - s0, error: err && err.message ? err.message : String(err) });
        console.error(`[e2e] FAIL ${sc.name} (${Date.now() - s0}ms): ${err && err.message ? err.message : err}`);
      }
    }

    // 全链路结束后再校验：零控制台报错、零失败请求
    const consoleErrors = page ? page.errors.slice() : [];
    const failedRequests = page ? page.requestList().filter(r => r.status >= 400) : [];
    if (consoleErrors.length) {
      console.error('[e2e] 控制台 / 网络报错：');
      for (const e of consoleErrors) console.error(`  - [${e.kind}] ${e.text}`);
    }
    const allPassed = scenarioResults.length > 0
      && scenarioResults.every(r => r.ok)
      && consoleErrors.length === 0
      && failedRequests.length === 0;

    const report = {
      version: expectedVersion,
      browser: browser ? browser.product : '',
      executable,
      startedAt: startedAt.toISOString(),
      durationMs: Date.now() - t0,
      ok: allPassed,
      scenarios: scenarioResults,
      consoleErrors,
      requests: page ? {
        count: page.requests.size,
        failed: failedRequests.map(r => ({ url: r.url, status: r.status })),
        urls: [...page.requests.keys()].sort(),
      } : { count: 0, failed: [], urls: [] },
      artifacts: fs.existsSync(ART_DIR) ? fs.readdirSync(ART_DIR).filter(n => n.endsWith('.png')).sort() : [],
    };
    fs.writeFileSync(path.join(ART_DIR, 'e2e-report.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(`[e2e] ${allPassed ? 'PASS' : 'FAIL'} ${scenarioResults.filter(r => r.ok).length}/${scenarioResults.length} 场景，` +
      `请求 ${report.requests.count} 个，报错 ${consoleErrors.length} 条，耗时 ${report.durationMs}ms`);
    if (!allPassed) fatal = new Error('E2E 场景未全部通过');
  } catch (err) {
    fatal = err;
    console.error('[e2e] 运行异常：' + (err && err.stack ? err.stack : err));
  } finally {
    if (browser) await browser.close();
    if (server) await server.close();
  }
  process.exit(fatal || !scenarioResults.every(r => r.ok) ? 1 : 0);
}

if (require.main === module) {
  main().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { BOSS_MOVES, BOSS_KINDS };
