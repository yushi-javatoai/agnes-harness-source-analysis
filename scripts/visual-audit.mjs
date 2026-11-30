import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const OUT = path.resolve('artifacts');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(OUT, { recursive: true });

const results = { checks: [], errors: [], screenshots: [] };

const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const page = await context.newPage();

page.on('console', (message) => {
  if (message.type() === 'error') results.errors.push(`console: ${message.text()}`);
});
page.on('pageerror', (error) => results.errors.push(`pageerror: ${error.message}`));
page.on('requestfailed', (request) => {
  if (request.url().includes('/favicon')) return;
  results.errors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`);
});

async function goto(route) {
  await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1300);
}

async function shot(name, fullPage = true) {
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage });
  results.screenshots.push(file);
}

async function check(name, fn) {
  try {
    const detail = await fn();
    results.checks.push({ name, ok: true, detail: detail ?? '' });
  } catch (error) {
    results.checks.push({ name, ok: false, detail: error.message });
  }
}

await goto('/');
await check('overview metrics', async () => {
  await page.waitForFunction(
    () => {
      const values = [...document.querySelectorAll('.metric-card__value')].map((el) => el.textContent?.trim());
      return values[0] === '70' && values[1] === '10' && values[2] === '12' && values[3] === '5' && values[4] === '29' && values[5] === '33';
    },
    { timeout: 8000 },
  );
  const values = await page.locator('.metric-card__value').allTextContents();
  const expected = ['70', '10', '12', '5', '29', '33', 'Apache-2.0', 'pre-alpha'];
  if (!expected.every((value, index) => values[index]?.trim() === value)) {
    throw new Error(`metrics=${JSON.stringify(values)}`);
  }
  return values.join(' / ');
});
await check('overview no horizontal overflow', async () => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 1) throw new Error(`overflow=${overflow}px`);
  return '0px';
});
await check('overview content', async () => {
  const h1 = await page.locator('h1').first().textContent();
  const cards = await page.locator('.module-card').count();
  const flows = await page.locator('.flow-row').count();
  if (!h1?.includes('系统地图') || cards !== 6 || flows !== 5) throw new Error(`${h1} cards=${cards} flows=${flows}`);
  return `cards=${cards} flows=${flows}`;
});
await shot('01-overview-light');

await page.getByRole('button', { name: '切换主题' }).click();
await page.waitForTimeout(400);
await check('dark theme applied', async () => {
  const theme = await page.evaluate(() => document.documentElement.dataset.theme);
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (theme !== 'dark') throw new Error(`theme=${theme} bg=${bg}`);
  return `theme=${theme} bg=${bg}`;
});
await shot('02-overview-dark');
await page.getByRole('button', { name: '切换主题' }).click();
await page.waitForTimeout(300);

await goto('/architecture/');
await check('architecture graph', async () => {
  const nodes = await page.locator('.react-flow__node').count();
  const edges = await page.locator('.react-flow__edge').count();
  if (nodes < 10 || edges < 10) throw new Error(`nodes=${nodes} edges=${edges}`);
  return `nodes=${nodes} edges=${edges}`;
});
await shot('03-architecture');
await check('architecture node drawer', async () => {
  await page.locator('.react-flow__node-diagramNode').first().click();
  await page.waitForTimeout(500);
  const drawer = page.locator('.node-detail');
  if (!(await drawer.isVisible())) throw new Error('node drawer not visible');
  const title = await page.locator('.ant-drawer-title').first().textContent();
  await shot('04-architecture-node', false);
  await page.keyboard.press('Escape');
  return title ?? '';
});
await check('architecture deep link node', async () => {
  await page.goto(`${BASE}/architecture/?view=architecture&node=clients`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(900);
  const visible = await page.locator('.node-detail').isVisible();
  if (!visible) throw new Error('deep-linked node drawer not visible');
  await page.keyboard.press('Escape');
  return 'node=clients';
});

await goto('/modules/execution-loop/');
await check('module detail', async () => {
  const title = await page.locator('h1').first().textContent();
  const citations = await page.locator('.citation').count();
  const sections = await page.locator('.module-body section').count();
  if (!title?.includes('执行循环') || citations < 3 || sections < 8) {
    throw new Error(`title=${title} citations=${citations} sections=${sections}`);
  }
  return `citations=${citations} sections=${sections}`;
});
await shot('05-module-detail');

await goto('/modules/');
await check('modules index', async () => {
  const cards = await page.locator('.module-card').count();
  if (cards !== 12) throw new Error(`cards=${cards}`);
  return `cards=${cards}`;
});
await shot('06-modules');

await goto('/flows/approval-decision/');
await check('flow detail', async () => {
  const nodes = await page.locator('.flow-node').count();
  const steps = await page.locator('.flow-step-list li').count();
  if (nodes < 6 || steps < 6) throw new Error(`nodes=${nodes} steps=${steps}`);
  return `nodes=${nodes} steps=${steps}`;
});
await shot('07-flow-detail');
await check('flow step drawer', async () => {
  await page.locator('.flow-step-list button').first().click();
  await page.waitForTimeout(400);
  if (!(await page.locator('.step-detail').isVisible())) throw new Error('step drawer not visible');
  await page.keyboard.press('Escape');
  return 'ok';
});

await goto('/source-tree/');
await check('source tree', async () => {
  const nodes = await page.locator('.ant-tree-treenode').count();
  if (nodes < 10) throw new Error(`treenodes=${nodes}`);
  await page.locator('.ant-tree-treenode').filter({ hasText: 'packages' }).first().click();
  await page.waitForTimeout(400);
  const detailVisible = await page.locator('.source-detail').isVisible();
  if (!detailVisible) throw new Error('source detail not visible');
  return `treenodes=${nodes}`;
});
await shot('08-source-tree');

await check('source deep links', async () => {
  await page.goto(`${BASE}/source-tree/?path=${encodeURIComponent('packages/ai/src/base-url.ts')}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Boolean(document.querySelector('.source-open[href*="github.com"]')), { timeout: 6000 });
  const sourceHref = await page.locator('.source-open').first().getAttribute('href');
  if (!sourceHref?.includes('github.com/AgnesAI-Labs/agnes-harness/blob/')) {
    throw new Error(`unexpected source link ${sourceHref}`);
  }
  await goto('/modules/execution-loop/');
  await page.waitForFunction(() => Boolean(document.querySelector('.citation__path[href*="github.com"]')), { timeout: 6000 });
  const citationHref = await page.locator('.citation__path[href*="github.com"]').first().getAttribute('href');
  if (!citationHref?.includes('#L')) throw new Error(`citation link missing line anchor ${citationHref}`);
  return `${sourceHref.split('/').slice(-2).join('/')} · ${citationHref.split('#')[1]}`;
});

await goto('/');
await page.keyboard.press('Control+K');
await page.waitForTimeout(500);
await check('global search', async () => {
  const input = page.locator('.search-box__input input');
  if (!(await input.isVisible())) throw new Error('search input not visible');
  await input.fill('decision/state');
  await page.waitForTimeout(700);
  const results = await page.locator('.search-result').count();
  if (results < 1) throw new Error('no search results');
  await shot('09-search', false);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(900);
  const url = page.url();
  if (!url.includes('/modules/') && !url.includes('/flows/')) throw new Error(`unexpected search target ${url}`);
  return `${results} results -> ${url}`;
});

await page.setViewportSize({ width: 390, height: 844 });
await goto('/');
await check('mobile 390 no overflow', async () => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 1) throw new Error(`overflow=${overflow}px`);
  return '0px';
});
await shot('10-mobile-overview');
await check('mobile navigation', async () => {
  await page.getByRole('button', { name: '打开导航' }).click();
  await page.waitForTimeout(500);
  const drawerVisible = await page.locator('.ant-drawer-section').isVisible();
  if (!drawerVisible) throw new Error('mobile nav drawer not visible');
  await shot('11-mobile-nav', false);
  await page.keyboard.press('Escape');
  return 'ok';
});

await page.setViewportSize({ width: 1024, height: 900 });
await goto('/architecture/');
await check('tablet 1024 no overflow', async () => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  if (overflow > 1) throw new Error(`overflow=${overflow}px`);
  return '0px';
});
await shot('12-architecture-tablet');

await browser.close();
results.health = results.checks.every((check) => check.ok) && results.errors.length === 0;
fs.writeFileSync(path.join(OUT, 'audit.json'), `${JSON.stringify(results, null, 2)}\n`);
console.log(JSON.stringify(results, null, 2));
if (!results.health) process.exit(1);
