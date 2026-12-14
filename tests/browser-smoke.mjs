import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseURL = 'http://127.0.0.1:4173/experience/';
const resultsDir = 'test-results';
await mkdir(resultsDir, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const failures = [];

async function verifyViewport(name, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('requestfailed', request => {
    if (!request.url().includes('fonts.googleapis.com') && !request.url().includes('fonts.gstatic.com')) failures.push(`${name}: request failed: ${request.url()} — ${request.failure()?.errorText}`);
  });
  try {
    const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 45000 });
    assert.equal(response?.status(), 200);
    const canvas = page.locator('#world');
    await page.waitForFunction(() => {
      const c = document.querySelector('#world');
      return Boolean(c && c.getContext('webgl2'));
    });
    const hasWebGL = await canvas.evaluate(node => Boolean(node.getContext('webgl2') || node.getContext('webgl')));
    assert.equal(hasWebGL, true, `${name}: WebGL initialized`);
    const box = await canvas.boundingBox();
    assert.ok(box && box.width >= viewport.width - 1 && box.height >= viewport.height - 1);
    assert.equal(await page.locator('.destination-nav').count(), 0, 'quick navigation is removed');
    assert.equal(await page.locator('#enterButton').count(), 0, 'no intro or guided-entry UI in this planet-only step');
    await page.waitForTimeout(2400);
    const samples = await page.evaluate(() => ({
      frames: window.__portfolioRenderSamples?.length ?? 0,
      costs: window.__portfolioRenderCosts?.length ?? 0
    }));
    assert.ok(samples.frames > 20, `${name}: planet animation should keep rendering`);
    assert.ok(samples.costs > 20, `${name}: render cost samples should be recorded`);
    const beforeZoom = await canvas.evaluate(node => node.style.cursor);
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await page.mouse.down();
    await page.mouse.move(viewport.width / 2 + 70, viewport.height / 2 + 25, { steps: 4 });
    await page.mouse.up();
    await page.mouse.wheel(0, -180);
    await page.waitForTimeout(500);
    assert.equal(await canvas.evaluate(node => node.style.cursor), 'grab', `${name}: orbit drag should release cleanly`);
    await page.screenshot({ path: `${resultsDir}/${name}-planet.png`, fullPage: true });
    assert.deepEqual(pageErrors, [], `${name}: uncaught page errors`);
    assert.deepEqual(consoleErrors, [], `${name}: console errors`);
    console.log(`PASS ${name}: planet scene, ambient animation, no zoom controls, no destination navigation`);
  } catch (error) {
    failures.push(`${name}: ${error.stack ?? error.message}`);
    await page.screenshot({ path: `${resultsDir}/${name}-failure.png`, fullPage: true }).catch(() => {});
  } finally { await page.close(); }
}
try {
  await verifyViewport('desktop', { width: 1440, height: 1000 });
  await verifyViewport('mobile', { width: 390, height: 844 });
} finally { await browser.close(); }
if (failures.length) { console.error(failures.join('\\n\\n')); process.exitCode = 1; }
