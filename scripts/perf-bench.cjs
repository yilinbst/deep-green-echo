#!/usr/bin/env node
'use strict';

// v0.56 移动端性能基准（零依赖）：用 scripts/browser-driver.cjs 的 Chromium 模拟横屏手机
// （844×390、DPR 2、触摸、CPU 4 倍降速），依次跑「标题加载 → 第一关跑射 → Boss 战开火」，
// 用 rAF 帧间隔 + Long Task + 首屏请求体积做基准，输出 JSON 报告并执行硬门槛。
//
// 用法：
//   npm run perf                       # 找不到浏览器时打印 SKIP 并退出 0
//   npm run perf -- --require-browser  # CI 使用：找不到浏览器直接失败
//   PERF_MIN_FPS=20 PERF_MAX_P95=70 npm run perf   # 覆盖帧率门槛
//   CHROME_PATH=/path/to/chrome npm run perf

const fs = require('node:fs');
const path = require('node:path');
const {
  findBrowser, launchBrowser, startStaticServer, sleep, MOBILE_VIEWPORT,
} = require('./browser-driver.cjs');

const ROOT = path.join(__dirname, '..');
const PROTO = path.join(ROOT, 'prototype');
const ART_DIR = path.join(ROOT, 'test', 'e2e', 'artifacts');

const CPU_THROTTLE = 4;
const EXPLORE_MS = 3000;
const BOSS_MS = 4000;
const MIN_FPS = Number(process.env.PERF_MIN_FPS || 24);
const MAX_P95 = Number(process.env.PERF_MAX_P95 || 65);
const MAX_TITLE_REQUESTS = 14;
const MAX_TITLE_BYTES = 2.5 * 1024 * 1024;
const MAX_DOM_CONTENT_LOADED_MS = 4000;

async function waitNetworkQuiet(page, quietMs = 350, maxMs = 8000) {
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

async function startProbe(page) {
  await page.evaluate(() => {
    const probe = { frames: [], longtasks: [], active: true };
    window.__perfProbe = probe;
    try {
      probe.observer = new PerformanceObserver(list => {
        for (const e of list.getEntries()) probe.longtasks.push(e.duration);
      });
      probe.observer.observe({ entryTypes: ['longtask'] });
    } catch (err) { /* 不支持 longtask 的内核忽略 */ }
    const tick = t => {
      if (!probe.active) return;
      probe.frames.push(t);
      probe.raf = requestAnimationFrame(tick);
    };
    probe.raf = requestAnimationFrame(tick);
  });
}

async function stopProbe(page) {
  return page.evaluate(() => {
    const p = window.__perfProbe;
    p.active = false;
    if (p.raf) cancelAnimationFrame(p.raf);
    if (p.observer) p.observer.disconnect();
    const f = p.frames;
    const deltas = [];
    for (let i = 1; i < f.length; i += 1) deltas.push(f[i] - f[i - 1]);
    const n = deltas.length;
    const sorted = deltas.slice().sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const duration = n ? f[f.length - 1] - f[0] : 0;
    const pct = q => (n ? sorted[Math.min(n - 1, Math.floor(q * (n - 1)))] : 0);
    return {
      frames: n + 1,
      durationMs: +duration.toFixed(1),
      fps: duration > 0 ? +((n * 1000) / duration).toFixed(1) : 0,
      avgMs: n ? +(sum / n).toFixed(2) : 0,
      p50Ms: +pct(0.5).toFixed(2),
      p95Ms: +pct(0.95).toFixed(2),
      p99Ms: +pct(0.99).toFixed(2),
      maxMs: n ? +sorted[n - 1].toFixed(2) : 0,
      jank33: sorted.filter(d => d > 33.4).length,
      jank50: sorted.filter(d => d > 50).length,
      longTasks: p.longtasks.length,
      longTaskMs: +p.longtasks.reduce((a, b) => a + b, 0).toFixed(1),
    };
  });
}

async function main() {
  const args = process.argv.slice(2);
  const requireBrowser = args.includes('--require-browser');
  const executable = findBrowser();
  if (!executable) {
    const msg = '未找到 Chrome / Chromium / Edge（可用 CHROME_PATH 指定）';
    if (requireBrowser) {
      console.error('[perf] FAIL ' + msg);
      process.exit(1);
    }
    console.log('[perf] SKIP ' + msg);
    return;
  }

  fs.mkdirSync(ART_DIR, { recursive: true });
  const server = await startStaticServer(PROTO);
  let browser = null;
  let page = null;
  let report = null;
  let fatal = null;

  try {
    browser = await launchBrowser({ executablePath: executable });
    page = await browser.newPage({ viewport: MOBILE_VIEWPORT });
    await page.setTouchEnabled(true);

    // 1) 标题首屏加载：请求数 / 体积 / 导航耗时 / 堆占用
    await page.goto(server.url);
    await page.waitFor(() => !!window.__DGE__, { timeout: 15000 });
    const version = await page.evaluate(() => window.__DGE__.version);
    await page.waitFor(() => window.__DGE__.heroFrameKeys.length >= 19, { timeout: 15000 });
    await waitNetworkQuiet(page, 400, 8000);
    await sleep(300);

    const titleCdp = page.requestList();
    const titleBytes = titleCdp.reduce((a, r) => a + (r.bytes || 0), 0);
    const titleLoad = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0];
      const res = performance.getEntriesByType('resource');
      let resBytes = 0;
      for (const r of res) resBytes += r.encodedBodySize || r.transferSize || 0;
      const mem = performance.memory;
      return {
        domContentLoadedMs: nav ? +nav.domContentLoadedEventEnd.toFixed(0) : 0,
        loadMs: nav ? +nav.loadEventEnd.toFixed(0) : 0,
        resourceCount: res.length,
        resourceBytes: resBytes,
        jsHeapUsedMB: mem ? +(mem.usedJSHeapSize / 1048576).toFixed(1) : null,
      };
    });

    // 2) 进入第一关，模拟手机 CPU 降速下的跑射负载
    await page.setCpuThrottle(CPU_THROTTLE);
    await page.evaluate(() => { window.__DGE__.startFromTitle(); });
    await sleep(250);
    await startProbe(page);
    await page.keyDown('KeyD');
    await page.keyDown('KeyJ');
    await sleep(EXPLORE_MS);
    await page.keyUp('KeyD');
    await page.keyUp('KeyJ');
    const explore = await stopProbe(page);

    // 3) 第一关 Boss 战：带专属整帧的实战弹幕负载（临时拉高血量避免中途死亡打断采样）
    await page.evaluate(() => {
      const d = window.__DGE__;
      d.loadLevel(0);
      d.player.maxHp = 999;
      d.player.hp = 999;
      d.bossArena.active = true;
      d.bossArena.cleared = false;
      d.spawnBoss();
    });
    await page.waitFor(({ kind }) => {
      const d = window.__DGE__;
      const keys = Object.values(d.bossMoveArt[kind]).flatMap(m => [m.windup, m.strike]);
      return keys.every(k => d.bossLoadedKeys.includes(k));
    }, { timeout: 10000, args: [{ kind: 'resonator' }] });
    await page.evaluate(() => {
      const d = window.__DGE__;
      const b = d.boss;
      b.intro = 0;
      d.player.x = Math.max(d.bossArena.left + 40, b.x - 260);
      d.player.y = 650;
      d.player.vx = 0;
      d.player.vy = 0;
      d.player.onGround = true;
    });
    await sleep(250);
    await startProbe(page);
    await page.keyDown('KeyJ');
    await sleep(BOSS_MS);
    await page.keyUp('KeyJ');
    const boss = await stopProbe(page);

    const perfMetrics = await page.metrics();
    const memory = perfMetrics.JSHeapUsedSize
      ? { jsHeapUsedMB: +(perfMetrics.JSHeapUsedSize / 1048576).toFixed(1) }
      : { jsHeapUsedMB: null };

    const gates = [
      {
        id: 'title-requests',
        label: `标题首屏请求数 ≤ ${MAX_TITLE_REQUESTS}`,
        value: titleCdp.length,
        limit: MAX_TITLE_REQUESTS,
        ok: titleCdp.length <= MAX_TITLE_REQUESTS,
      },
      {
        id: 'title-bytes',
        label: `标题首屏传输体积 ≤ ${(MAX_TITLE_BYTES / 1048576).toFixed(1)} MB`,
        valueMB: +(titleBytes / 1048576).toFixed(2),
        limitMB: +(MAX_TITLE_BYTES / 1048576).toFixed(1),
        ok: titleBytes <= MAX_TITLE_BYTES,
      },
      {
        id: 'title-dcl',
        label: `DOMContentLoaded ≤ ${MAX_DOM_CONTENT_LOADED_MS} ms`,
        value: titleLoad.domContentLoadedMs,
        limit: MAX_DOM_CONTENT_LOADED_MS,
        ok: titleLoad.domContentLoadedMs <= MAX_DOM_CONTENT_LOADED_MS,
      },
      {
        id: 'explore-fps',
        label: `第一关跑射平均 FPS ≥ ${MIN_FPS}`,
        value: explore.fps,
        limit: MIN_FPS,
        ok: explore.fps >= MIN_FPS,
      },
      {
        id: 'explore-p95',
        label: `第一关跑射 P95 帧间隔 ≤ ${MAX_P95} ms`,
        value: explore.p95Ms,
        limit: MAX_P95,
        ok: explore.p95Ms <= MAX_P95,
      },
      {
        id: 'boss-fps',
        label: `Boss 战平均 FPS ≥ ${MIN_FPS}`,
        value: boss.fps,
        limit: MIN_FPS,
        ok: boss.fps >= MIN_FPS,
      },
      {
        id: 'boss-p95',
        label: `Boss 战 P95 帧间隔 ≤ ${MAX_P95} ms`,
        value: boss.p95Ms,
        limit: MAX_P95,
        ok: boss.p95Ms <= MAX_P95,
      },
    ];
    const errors = page.errors.slice();
    const ok = gates.every(g => g.ok) && errors.length === 0;

    report = {
      version,
      browser: browser.product,
      executable,
      generatedAt: new Date().toISOString(),
      profile: {
        viewport: MOBILE_VIEWPORT,
        touch: true,
        cpuThrottle: CPU_THROTTLE,
        exploreMs: EXPLORE_MS,
        bossMs: BOSS_MS,
      },
      titleLoad: {
        cdp: {
          requests: titleCdp.length,
          bytes: titleBytes,
          mb: +(titleBytes / 1048576).toFixed(2),
          urls: titleCdp.map(r => r.url).sort(),
        },
        ...titleLoad,
      },
      explore,
      boss,
      memory,
      gates,
      errors,
      ok,
    };
    fs.writeFileSync(path.join(ART_DIR, 'perf-report.json'), JSON.stringify(report, null, 2) + '\n');

    console.log(`[perf] ${browser.product} · ${MOBILE_VIEWPORT.width}×${MOBILE_VIEWPORT.height}@${MOBILE_VIEWPORT.deviceScaleFactor}x · CPU 降速 ${CPU_THROTTLE}x`);
    console.log(`[perf] 标题首屏：${titleCdp.length} 个请求 / ${(titleBytes / 1024).toFixed(0)} KB / DCL ${titleLoad.domContentLoadedMs} ms / 堆 ${titleLoad.jsHeapUsedMB === null ? 'n/a' : titleLoad.jsHeapUsedMB + ' MB'}`);
    console.log(`[perf] 第一关跑射：${explore.fps} FPS · 平均 ${explore.avgMs} ms · P95 ${explore.p95Ms} ms · 长帧>33ms ${explore.jank33} · LongTask ${explore.longTasks}`);
    console.log(`[perf] Boss 战开火：${boss.fps} FPS · 平均 ${boss.avgMs} ms · P95 ${boss.p95Ms} ms · 长帧>33ms ${boss.jank33} · LongTask ${boss.longTasks}`);
    for (const g of gates) console.log(`[perf] ${g.ok ? 'PASS' : 'FAIL'} ${g.id}: ${g.label}（实测 ${g.valueMB !== undefined ? g.valueMB + ' MB' : g.value}）`);
    if (errors.length) {
      console.error('[perf] 运行时错误：');
      for (const e of errors) console.error(`  - [${e.kind}] ${e.text}`);
    }
    console.log(`[perf] ${ok ? 'PASS' : 'FAIL'} 报告已写入 ${path.relative(ROOT, path.join(ART_DIR, 'perf-report.json'))}`);
    if (!ok) fatal = new Error('性能基准未达标');
  } catch (err) {
    fatal = err;
    console.error('[perf] 运行异常：' + (err && err.stack ? err.stack : err));
  } finally {
    if (browser) await browser.close();
    await server.close();
  }
  process.exit(fatal || !report || !report.ok ? 1 : 0);
}

if (require.main === module) {
  main().catch(err => { console.error(err); process.exit(1); });
}

module.exports = { CPU_THROTTLE, EXPLORE_MS, BOSS_MS };
