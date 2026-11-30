import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const OUT = path.resolve('docs/assets');
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({ headless: true, executablePath: CHROME });

async function shoot(context, route, file, options = {}) {
  const page = await context.newPage();
  await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  if (options.action) await options.action(page);
  const client = await context.newCDPSession(page);
  const payload = { format: 'webp', quality: 82, captureBeyondViewport: Boolean(options.fullPage) };
  if (options.fullPage) {
    const metrics = await client.send('Page.getLayoutMetrics');
    const size = metrics.cssContentSize ?? metrics.contentSize;
    payload.clip = { x: 0, y: 0, width: Math.ceil(size.width), height: Math.ceil(size.height), scale: 1 };
  }
  const result = await client.send('Page.captureScreenshot', payload);
  const target = path.join(OUT, file);
  fs.writeFileSync(target, Buffer.from(result.data, 'base64'));
  console.log(target);
  await client.detach();
  await page.close();
}

const desktop = await browser.newContext({
  viewport: { width: 1600, height: 1000 },
  reducedMotion: 'reduce',
});
await shoot(desktop, '/', 'hero.webp');
await shoot(desktop, '/architecture/', 'architecture.webp');
await shoot(desktop, '/modules/', 'modules.webp');
await shoot(desktop, '/modules/execution-loop/', 'module-detail.webp');
await shoot(desktop, '/flows/approval-decision/', 'flow-detail.webp');
await shoot(desktop, '/source-tree/', 'source-tree.webp');
await shoot(desktop, '/modules/execution-loop/', 'sources.webp', {
  action: async (page) => {
    await page.locator('#sources').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
  },
});
await shoot(desktop, '/', 'search.webp', {
  action: async (page) => {
    await page.locator('.course-hero__title').click();
    await page.keyboard.press('Control+k');
    await page.locator('.search-box input').waitFor({ state: 'visible' });
    await page.locator('.search-box input').fill('decision/state');
    await page.waitForTimeout(700);
  },
});
await desktop.close();

const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  reducedMotion: 'reduce',
});
await shoot(mobile, '/', 'mobile.webp');
await shoot(mobile, '/architecture/', 'mobile-architecture.webp');
await mobile.close();

await browser.close();
