import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseURL = 'http://127.0.0.1:4173/experience/';
await mkdir('test-results', { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const failures = [];

async function verifyViewport(name, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, isMobile: viewport.width < 760, hasTouch: viewport.width < 760 });
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  try {
    const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 45000 });
    assert.equal(response?.status(), 200);
    await page.waitForFunction(() => document.querySelector('#loading')?.classList.contains('is-done'));
    assert.equal(await page.locator('#errorMessage').isVisible(), false);
    const canvas = page.locator('#world');
    assert.equal(await canvas.evaluate(node => Boolean(node.getContext('webgl2') || node.getContext('webgl'))), true);
    const box = await canvas.boundingBox();
    assert.ok(box && box.width >= viewport.width - 1 && box.height >= viewport.height - 1);
    assert.equal(await page.locator('.destination-nav').count(), 0, 'destination menu must be removed');
    assert.equal(await page.locator('#intro').count(), 0, 'the planet is the opening scene');
    assert.equal(await page.locator('#infoPanel').count(), 0, 'no destination panels in this stage');
    assert.equal(await page.locator('#motionToggle').getAttribute('aria-pressed'), 'false');
    await page.waitForTimeout(150);
    const idle = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0), idle, 'motion-off scene should idle');
    await page.locator('#motionToggle').click();
    await page.waitForTimeout(1400);
    const moving = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    assert.ok(moving > idle + 10, 'planet and orbital elements should animate');
    await page.screenshot({ path: `test-results/${name}-planet.png`, fullPage: true });
    await page.locator('#motionToggle').click();
    await page.waitForTimeout(100);
    const paused = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0), paused, 'motion-off should pause rendering');
    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
    console.log(`PASS ${name}: planet scene, orbital animation, no zoom/navigation, motion pause`);
  } catch (error) {
    failures.push(`${name}: ${error.stack ?? error.message}`);
    await page.screenshot({ path: `test-results/${name}-failure.png`, fullPage: true }).catch(() => {});
  } finally { await page.close(); }
}

try {
  await verifyViewport('desktop', { width: 1440, height: 1000 });
  await verifyViewport('mobile', { width: 390, height: 844 });
} finally { await browser.close(); }
if (failures.length) { console.error(failures.join('\\n\\n')); process.exitCode = 1; }
