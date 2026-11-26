// Real-browser rendering tests (PLAN §7.3 + DOM halves of §7.4).
// Drives the Playwright-cached Chromium headless shell over CDP with Node's
// built-in WebSocket client. No jsdom fallback: RULES.txt requires a desktop
// browser, and this path is verified working in this VM.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8137;
const HS = `${process.env.HOME}/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell`;

let server;
let chrome;
let ws;
let msgId = 0;
const pending = new Map();

function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expression) {
  const res = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) throw new Error(`page JS threw: ${JSON.stringify(res.exceptionDetails)}`);
  return res.result.value;
}

async function navigate(hash, width = 1280, height = 800) {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 640 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/${hash}` });
  const deadline = Date.now() + 15000;
  for (;;) {
    const ready = await evalJs('window.__shotReady === true');
    if (ready) return;
    if (Date.now() > deadline) throw new Error(`__shotReady never became true for ${hash}`);
    await new Promise((r) => setTimeout(r, 200));
  }
}

before(async () => {
  server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: repo, stdio: 'pipe' });
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/`);
      if (r.ok) break;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  chrome = spawn(HS, [
    '--headless', '--disable-gpu', '--no-sandbox', '--force-device-scale-factor=1',
    '--remote-debugging-port=9223', '--window-size=1280,800', 'about:blank',
  ], { stdio: 'pipe' });
  let target;
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:9223/json/list')).json();
      target = list.find((t) => t.type === 'page');
      if (target) break;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.ok(target, 'no CDP page target');
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  };
  await cdp('Page.enable');
  await cdp('Runtime.enable');
}, { timeout: 60000 });

after(async () => {
  try { ws?.close(); } catch { /* ignore */ }
  try { chrome?.kill('SIGKILL'); } catch { /* ignore */ }
  try { server?.kill('SIGKILL'); } catch { /* ignore */ }
});

const ROUTES = ['#/', '#/population', '#/economy', '#/health', '#/education', '#/regions', '#/methodology', '#/nope'];

// T14 — every route renders without throwing; __shotReady true; title set.
test('T14 every route renders, shotReady true, title set', { timeout: 60000 }, async () => {
  for (const route of ROUTES) {
    await navigate(route);
    const title = await evalJs('document.title');
    assert.ok(title && title.length > 3, `${route}: title missing`);
    assert.match(title, /Velmarra/, `${route}: title must name Velmarra`);
    const errors = await evalJs('window.__pageErrors ? window.__pageErrors.length : 0');
    assert.equal(errors, 0, `${route}: page JS errors recorded`);
  }
});

// T15 — every page has the nav with all 7 section links, each routing.
test('T15 nav has all 7 section links on every page', { timeout: 60000 }, async () => {
  const want = ['#/', '#/population', '#/economy', '#/health', '#/education', '#/regions', '#/methodology'];
  for (const route of ROUTES.slice(0, 7)) {
    await navigate(route);
    const hrefs = await evalJs('[...document.querySelectorAll("nav a")].map(a => a.getAttribute("href"))');
    for (const w of want) assert.ok(hrefs.includes(w), `${route}: nav missing ${w}`);
  }
});

// T16 — content pages show a chart (SVG, ≥3 labelled points) and a table;
// every figure shows a source + year string.
test('T16 content pages show chart + table + sourced figures', { timeout: 60000 }, async () => {
  for (const route of ['#/', '#/population', '#/economy', '#/health', '#/education', '#/regions']) {
    await navigate(route);
    const charts = await evalJs('document.querySelectorAll("main svg.chart").length');
    assert.ok(charts >= 1, `${route}: no chart SVG`);
    const points = await evalJs('document.querySelectorAll("main svg.chart [data-point]").length');
    assert.ok(points >= 3, `${route}: chart has ${points} labelled points, want >=3`);
    const tables = await evalJs('document.querySelectorAll("main table").length');
    assert.ok(tables >= 1, `${route}: no table`);
    const sources = await evalJs('document.querySelectorAll("main .source").length');
    assert.ok(sources >= 1, `${route}: no source lines`);
  }
  // Methodology: source-register table present (chart exempt per PLAN).
  await navigate('#/methodology');
  assert.ok(await evalJs('document.querySelectorAll("main table").length >= 1'), 'methodology: no source table');
  assert.ok(await evalJs('document.body.textContent.includes("National Statistics Office")'), 'methodology: no source register text');
});

// T17 — overview KPI cards: exactly 6, each with value + year + source.
test('T17 overview has exactly 6 KPI cards with value, year, source', { timeout: 30000 }, async () => {
  await navigate('#/');
  const n = await evalJs('document.querySelectorAll(".kpi-card").length');
  assert.equal(n, 6, `KPI cards: ${n} != 6`);
  const ok = await evalJs(`[...document.querySelectorAll(".kpi-card")].every(c =>
    c.querySelector(".kpi-value") && c.querySelector(".kpi-year") && c.querySelector(".source"))`);
  assert.ok(ok, 'every KPI card needs value + year + source');
});

// T18 — regions table: 6 rows; Anselm detail panel by default.
test('T18 regions table has 6 rows and Anselm detail by default', { timeout: 30000 }, async () => {
  await navigate('#/regions');
  const rows = await evalJs('document.querySelectorAll("#regions-table tbody tr").length');
  assert.equal(rows, 6, `region rows: ${rows} != 6`);
  const detail = await evalJs('document.querySelector("#region-detail").textContent');
  assert.match(detail, /Anselm/, 'detail panel must default to Anselm');
  assert.match(detail, /1,102,300/, 'detail panel must show Anselm population');
});

// T19 — not-found route renders the friendly message + home link.
test('T19 unknown route shows not-found with home link', { timeout: 30000 }, async () => {
  await navigate('#/nope');
  const text = await evalJs('document.querySelector("main").textContent');
  assert.match(text, /No such page/i, 'not-found message missing');
  const home = await evalJs('[...document.querySelectorAll("main a")].some(a => a.getAttribute("href") === "#/")');
  assert.ok(home, 'not-found page needs a home link');
});

// T20 — phone viewport: no horizontal overflow, nav collapses, cards stack.
test('T20 phone layout: no overflow, collapsed nav, stacked cards', { timeout: 30000 }, async () => {
  await navigate('#/', 390, 844);
  const overflow = await evalJs('document.documentElement.scrollWidth');
  assert.ok(overflow <= 391, `phone horizontal overflow: scrollWidth ${overflow}`);
  const menuVisible = await evalJs('getComputedStyle(document.querySelector("#nav-toggle")).display !== "none"');
  assert.ok(menuVisible, 'phone nav toggle must be visible');
  const cardWidth = await evalJs('document.querySelector(".kpi-card").getBoundingClientRect().width');
  const mainWidth = await evalJs('document.querySelector("main").getBoundingClientRect().width');
  assert.ok(cardWidth > mainWidth * 0.8, 'phone KPI cards must stack near full width');
});

// T21 — desktop viewport: no horizontal overflow, charts and tables fit.
test('T21 desktop layout: no overflow', { timeout: 30000 }, async () => {
  await navigate('#/economy');
  const overflow = await evalJs('document.documentElement.scrollWidth <= window.innerWidth');
  assert.ok(overflow, 'desktop horizontal overflow on economy page');
  await navigate('#/regions');
  const overflow2 = await evalJs('document.documentElement.scrollWidth <= window.innerWidth');
  assert.ok(overflow2, 'desktop horizontal overflow on regions page');
});

// T22 (DOM) — typing in search filters the indicator list; nonsense query
// shows the no-match line, never a blank list.
test('T22 search works in the browser', { timeout: 30000 }, async () => {
  await navigate('#/');
  await evalJs(`(() => {
    const box = document.querySelector("#indicator-search");
    box.value = "unemploy";
    box.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()`);
  const visible = await evalJs('document.querySelectorAll("#indicator-list li:not([hidden])").length');
  assert.ok(visible >= 1 && visible < 6, `search "unemploy" shows ${visible} items`);
  await evalJs(`(() => {
    const box = document.querySelector("#indicator-search");
    box.value = "zzz-no-such-indicator";
    box.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  })()`);
  const noMatch = await evalJs('document.querySelector("#no-match") !== null && !document.querySelector("#no-match").hidden');
  assert.ok(noMatch, 'nonsense query must show the no-match line');
});

// T23 (DOM) — year toggle switches the population chart between 5 and 10 points.
test('T23 year toggle switches chart points in the browser', { timeout: 30000 }, async () => {
  await navigate('#/population');
  const before = await evalJs('document.querySelectorAll("#pop-chart [data-point]").length');
  assert.equal(before, 10, `population chart default must show 10 points, got ${before}`);
  await evalJs('document.querySelector("[data-range=\\"5y\\"]").click()');
  const after = await evalJs('document.querySelectorAll("#pop-chart [data-point]").length');
  assert.equal(after, 5, `population chart 5y must show 5 points, got ${after}`);
  const caption = await evalJs('document.querySelector("#pop-chart-caption").textContent');
  assert.match(caption, /2021/, 'caption must update to the 5y window');
});

// T24 (DOM) — clicking the Population header sorts the regions table.
test('T24 table sort works in the browser', { timeout: 30000 }, async () => {
  await navigate('#/regions');
  await evalJs('document.querySelector("th[data-sort=\\"population\\"]").click()');
  const first = await evalJs('document.querySelector("#regions-table tbody tr th").textContent');
  assert.match(first, /Isles of Kerran/, 'ascending sort must put Kerran first');
});

// T25 (DOM) — selecting Kerran updates the detail panel.
test('T25 region selector updates the detail panel in the browser', { timeout: 30000 }, async () => {
  await navigate('#/regions');
  await evalJs(`(() => {
    const sel = document.querySelector("#region-select");
    sel.value = "Isles of Kerran";
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  })()`);
  const detail = await evalJs('document.querySelector("#region-detail").textContent');
  assert.match(detail, /455,400/, 'detail panel must show Kerran population');
});

// T26 (DOM) — CSV button builds a Blob with the page figures.
test('T26 CSV download builds a Blob with the page figures', { timeout: 30000 }, async () => {
  await navigate('#/population');
  const csv = await evalJs(`(async () => {
    let captured = null;
    const orig = URL.createObjectURL.bind(URL);
    URL.createObjectURL = (blob) => { captured = blob; return orig(blob); };
    document.querySelector("[data-csv]").click();
    if (!captured) return null;
    return await captured.text();
  })()`);
  assert.ok(csv, 'CSV button must create a Blob');
  assert.match(csv, /4284600/, 'CSV must contain the 2025 population');
  assert.match(csv, /2015/, 'CSV must contain the 2015 row');
});
