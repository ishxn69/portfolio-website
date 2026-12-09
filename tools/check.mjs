// Layout check for docs/index.html.
//
//   npm run check        full: every sweep below, plus screenshots and tap-target warnings
//   npm run check:fast   Chrome sweeps only, failures only (what the Stop hook runs)
//
// Sweeps (each width is checked for sideways scrolling, content off screen and the typed title fitting):
//   chrome      320–1920px every 10px, plus both sides of each @media width break point in index.html
//   safari      the same widths in WebKit, Safari's engine (full check only)
//   landscape   phones held sideways: 560–940px wide, 320–430px tall; also fails when a
//               fixed or sticky bar covers more than 30% of the screen
//   android     phone and tablet widths with Roboto, Android's font, in place of Apple's fonts
//   samsung     Samsung Internet: Android widths with Roboto, a Samsung user agent and forced dark
//               mode (on by default in Samsung Internet), in Chrome's engine (full check only)
//   firefox     the chrome widths in Firefox's engine (full check only; skipped if it can't start)
//   edge        the chrome widths in Microsoft Edge (full check only; skipped if not installed)
// Opera and Samsung Internet use Chrome's engine (Chromium), so the chrome sweeps cover their layout.
// Exit code 1 when any FAIL is found. A browser that is optional and can't start is a SKIP, not a FAIL.
import { chromium, webkit, firefox } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const sitePath = path.join(here, '..', 'docs', 'index.html');
const site = pathToFileURL(sitePath).href;
const shots = path.join(here, 'screenshots');
const roboto = pathToFileURL(path.join(here, 'node_modules/@fontsource-variable/roboto/files/roboto-latin-wght-normal.woff2')).href;
const json = process.argv.includes('--json'); // machine-readable sweep result, for the Stop hook
const fast = json || process.argv.includes('--fast');
const log = json ? () => {} : console.log;
const result = {};

// Screenshot sizes: small phone, phone, tablet portrait, tablet landscape, laptop, large monitor.
const SAMPLES = [320, 390, 820, 1180, 1440, 1920];
const TOUCH_MAX = 1366; // up to large tablets in landscape

// Every 10px from 320 to 1920, plus both sides of each break point in the CSS.
const css = await readFile(sitePath, 'utf8');
const breakpoints = new Set();
for (const [, kind, px] of css.matchAll(/\((max|min)-width:\s*(\d+)px\)/g)) {
  const n = Number(px);
  if (kind === 'max') { breakpoints.add(n); breakpoints.add(n + 1); }
  else { breakpoints.add(n - 1); breakpoints.add(n); }
}
const between = (lo, hi, step) => {
  const s = new Set([...breakpoints].filter(w => w >= lo && w <= hi));
  for (let w = lo; w <= hi; w += step) s.add(w);
  return [...s].sort((a, b) => a - b);
};
const sweepWidths = between(320, 1920, 10);
// Sideways phones: about 2.2 times wider than tall, never shorter than 320px or taller than 430px.
const landscapeHeight = w => Math.min(430, Math.max(320, Math.round(w / 2.17)));

// Runs inside the page. Returns { fails: [], warns: [] }.
function inspect({ touch, landscape }) {
  const fails = [], warns = [];
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (el.classList.length ? '.' + [...el.classList].join('.') : '') +
    (el.textContent.trim() ? ` "${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 30)}"` : '');
  const visible = el => { const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0; };

  // 1. Sideways scrolling.
  if (document.documentElement.scrollWidth > vw + 1) fails.push('page scrolls sideways');

  // 2. Elements that reach past the screen edge (outermost offender of each branch).
  const all = [...document.body.querySelectorAll('*')];
  const off = all.filter(el => {
    if (!visible(el)) return false;
    const r = el.getBoundingClientRect();
    return r.right > vw + 1 || r.left < -1;
  }).filter((el, _, list) => !list.some(other => other !== el && other.contains(el)));
  for (const el of off.slice(0, 5)) fails.push(`off screen: ${name(el)}`);

  // 3. Each typed headline role must fit its column once fully typed.
  const title = document.querySelector('h1.type');
  if (title) {
    const box = title.parentElement, s = getComputedStyle(box);
    const column = box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const roles = [...title.querySelectorAll(':scope > span > span')];
    const saved = roles.map(role => [...role.children].map(c => c.getAttribute('style')));
    const show = (role, on) => [...role.children].forEach(c => c.style.cssText = `animation:none;font-size:${on ? '1em' : '0'}`);
    roles.forEach(role => show(role, false));
    for (const role of roles) {
      show(role, true);
      const width = title.firstElementChild.getBoundingClientRect().width;
      if (width > column + 1) fails.push(`typed title "${role.textContent.replace(/ /g, ' ')}" is wider than its column`);
      show(role, false);
    }
    roles.forEach((role, i) => [...role.children].forEach((c, j) =>
      saved[i][j] === null ? c.removeAttribute('style') : c.setAttribute('style', saved[i][j])));
  }

  // 4. Short screens: fixed or sticky bars must leave room to read.
  if (landscape) {
    for (const el of all.filter(visible)) {
      const pos = getComputedStyle(el).position;
      if (pos !== 'fixed' && pos !== 'sticky') continue;
      const h = el.getBoundingClientRect().height;
      if (h > vh * 0.3) fails.push(`${pos} ${name(el)} covers more than 30% of a short screen`);
    }
  }

  // 5. Tap targets on touch screens: 44px is the comfortable minimum.
  if (touch) {
    for (const el of all.filter(el => el.matches('a, button')).filter(visible)) {
      const r = el.getBoundingClientRect();
      if (r.height < 44 || r.width < 44) warns.push(`small tap target: ${name(el)} is ${Math.round(r.width)}×${Math.round(r.height)}px`);
    }
  }
  return { fails, warns };
}

// "320, 330, 340, 900" → "320–340, 900px"
function ranges(widths) {
  const out = [];
  for (const w of [...widths].sort((a, b) => a - b)) {
    const last = out[out.length - 1];
    if (last && w - last[1] <= 20) last[1] = w; else out.push([w, w]);
  }
  return out.map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join(', ') + 'px';
}

// Samsung Internet on a Galaxy phone; its dark mode darkens pages that don't opt out.
const SAMSUNG = {
  userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  colorScheme: 'dark',
};

function newContext(browser, touch, width, height, extra = {}) {
  // Firefox has no mobile emulation: it gets touch input but not isMobile.
  const mobile = touch && browser.browserType().name() !== 'firefox';
  return browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: touch ? 2 : 1,
    isMobile: mobile, hasTouch: touch,
    reducedMotion: 'reduce', // shows the first title role in full, so screenshots are stable
    ...extra,
  });
}

// Android has none of the page's Apple fonts; its sans-serif (and its Helvetica alias) is Roboto.
async function useAndroidFonts(page) {
  await page.addStyleTag({ content:
    `@font-face{font-family:"Roboto Check";src:url("${roboto}") format("woff2");font-weight:100 900}
     *{font-family:"Roboto Check",sans-serif!important}` });
  await page.evaluate(() => document.fonts.ready);
}

// One sweep: groups of widths sharing an input type, each page resized width by width.
async function sweep(browser, label, groups, { landscape = false, android = false, extra = {} } = {}) {
  const found = new Map();
  let count = 0;
  for (const { touch, widths, height } of groups) {
    if (!widths.length) continue;
    const ctx = await newContext(browser, touch, widths[0], height(widths[0]), extra);
    const page = await ctx.newPage();
    await page.goto(site, { waitUntil: 'load' });
    if (android) await useAndroidFonts(page);
    for (const width of widths) {
      await page.setViewportSize({ width, height: height(width) });
      const { fails } = await page.evaluate(inspect, { touch: false, landscape });
      for (const f of fails) (found.get(f) ?? found.set(f, []).get(f)).push(width);
      count++;
    }
    await ctx.close();
  }
  for (const [f, widths] of found) result[`${label}: ${f}`] = widths;
  log(`${found.size ? 'FAIL' : 'PASS'} ${label}: ${count} sizes`);
  for (const [f, widths] of found) log(`  FAIL ${f} at ${ranges(widths)}`);
  return found.size;
}

async function launch(label, start, { optional = false } = {}) {
  try { return await start(); }
  catch (err) {
    const why = err.message.split('\n').find(l => /error|not found|could not|doesn't exist|err\]/i.test(l) && !/headless mode/.test(l)) || err.message.split('\n')[0];
    if (optional) { log(`SKIP ${label}: could not start (${why.trim()})`); return null; }
    result[`${label} could not start`] = [0];
    log(`FAIL ${label}: could not start (${why.trim()}). Run: npm run setup`);
    return null;
  }
}

const portrait = [
  { touch: true, widths: sweepWidths.filter(w => w <= TOUCH_MAX), height: () => 1024 },
  { touch: false, widths: sweepWidths.filter(w => w > TOUCH_MAX), height: () => 900 },
];
log(`Break points found: ${[...breakpoints].sort((a, b) => a - b).join(', ') || 'none'}`);

let failCount = 0, warnCount = 0;
const chrome = await launch('chrome', () => chromium.launch({ channel: 'chrome' }));
if (chrome) {
  failCount += await sweep(chrome, 'chrome', portrait);
  failCount += await sweep(chrome, 'landscape phones',
    [{ touch: true, widths: between(560, 940, 20), height: landscapeHeight }], { landscape: true });
  failCount += await sweep(chrome, 'android fonts',
    [{ touch: true, widths: between(320, 1024, 10), height: w => (w <= 430 ? 844 : 1024) }], { android: true });
} else failCount++;
const safari = fast ? null : await launch('safari', () => webkit.launch());
if (safari) failCount += await sweep(safari, 'safari', portrait);
else if (!fast) failCount++;
const ffox = fast ? null : await launch('firefox', () => firefox.launch(), { optional: true });
if (ffox) failCount += await sweep(ffox, 'firefox', portrait);
const edge = fast ? null : await launch('edge', () => chromium.launch({ channel: 'msedge' }), { optional: true });
if (edge) failCount += await sweep(edge, 'edge', portrait);
// Samsung Internet's dark mode: Chrome's forced-dark rendering plus a dark colour scheme.
const samsung = fast ? null : await launch('samsung', () =>
  chromium.launch({ channel: 'chrome', args: ['--enable-features=WebContentsForceDark'] }));
if (samsung) failCount += await sweep(samsung, 'samsung internet',
  [{ touch: true, widths: between(320, 1024, 10), height: w => (w <= 430 ? 844 : 1024) }],
  { android: true, extra: SAMSUNG });
else if (!fast) failCount++;

// Screenshots and tap-target warnings at the sample sizes, in each engine.
if (!fast) {
  await mkdir(shots, { recursive: true });
  // Samsung Internet runs on phones and tablets only: its usual Galaxy widths.
  const engines = [['chrome', chrome, SAMPLES], ['safari', safari, SAMPLES], ['firefox', ffox, SAMPLES],
    ['edge', edge, SAMPLES], ['samsung', samsung, [360, 412, 820], { android: true, extra: SAMSUNG }]];
  for (const [engine, browser, sizes, opts = {}] of engines) {
    if (!browser) continue;
    log(`Screenshots, ${engine}:`);
    for (const width of sizes) {
      const touch = width <= TOUCH_MAX;
      const ctx = await newContext(browser, touch, width, touch ? (width <= 430 ? 844 : 1024) : 900, opts.extra);
      const page = await ctx.newPage();
      await page.goto(site, { waitUntil: 'load' });
      if (opts.android) await useAndroidFonts(page);
      const file = path.join(shots, `${engine}-${width}.png`);
      await page.screenshot({ path: file, fullPage: true });
      const { warns } = await page.evaluate(inspect, { touch, landscape: false });
      const counts = new Map();
      for (const w of warns) counts.set(w, (counts.get(w) || 0) + 1);
      warnCount += counts.size;
      log(`  ${width}px${touch ? ' (touch)' : ''} → ${path.relative(process.cwd(), file)}`);
      for (const [w, n] of counts) log(`    WARN ${w}${n > 1 ? ` (×${n})` : ''}`);
      await ctx.close();
    }
  }
}
for (const b of [chrome, safari, ffox, edge, samsung]) await b?.close();

if (json) console.log(JSON.stringify(result));
log(`\n${failCount} fail(s)${fast ? '' : `, ${warnCount} warning(s)`}.`);
process.exit(failCount ? 1 : 0);
