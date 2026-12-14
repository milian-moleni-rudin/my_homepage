import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const baseURL = 'http://127.0.0.1:4173/experience/';
const resultsDir = 'test-results';
await mkdir(resultsDir, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
});

const failures = [];
async function verifyViewport(name, viewport) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('requestfailed', request => {
    if (!request.url().includes('fonts.googleapis.com') && !request.url().includes('fonts.gstatic.com')) {
      failures.push(`${name}: request failed: ${request.url()} — ${request.failure()?.errorText}`);
    }
  });

  try {
    const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 45000 });
    assert.equal(response?.status(), 200, `${name}: route should return HTTP 200`);
    await page.waitForFunction(() => {
      const canvas = document.querySelector('canvas');
      return canvas && (canvas.getContext('webgl2') || canvas.getContext('webgl'));
    }, { timeout: 20000 });
    await page.waitForFunction(() => document.querySelector('#loading')?.classList.contains('is-done'));
    assert.equal(await page.locator('#errorMessage').isVisible(), false, `${name}: startup fallback must remain hidden`);

    const canvas = page.locator('#world');
    const canvasBox = await canvas.boundingBox();
    assert.ok(canvasBox && canvasBox.width >= viewport.width - 1 && canvasBox.height >= viewport.height - 1,
      `${name}: WebGL canvas should fill viewport`);

    await page.waitForTimeout(500);\n    await page.screenshot({ path: `${resultsDir}/${name}-initial.png`, fullPage: true });

    await page.locator('#enterButton').click();
    await page.waitForFunction(() => document.querySelector('#intro')?.classList.contains('is-hidden'));
    for (const id of ['core', 'science', 'projects', 'experience', 'contact']) {
      const button = page.locator(`[data-destination="${id}"]`);
      await button.click();
      assert.equal(await button.evaluate(node => node.classList.contains('active')), true,
        `${name}: ${id} should become active`);
      assert.equal(await page.locator('#infoPanel').getAttribute('aria-hidden'), 'false',
        `${name}: destination should open its information panel`);
    }
    assert.equal(await page.locator('#panelTitle').textContent(), 'Contact');
    await page.locator('#panelClose').click();
    assert.equal(await page.locator('#infoPanel').getAttribute('aria-hidden'), 'true');

    const motion = page.locator('#motionToggle');
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'false', `${name}: motion toggle should switch off`);
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'true', `${name}: motion toggle should switch on`);

    await page.keyboard.press('Escape');
    await page.screenshot({ path: `${resultsDir}/${name}-exploration.png`, fullPage: true });

    assert.deepEqual(pageErrors, [], `${name}: uncaught page errors`);
    assert.deepEqual(consoleErrors, [], `${name}: browser console errors`);
    console.log(`PASS ${name}: WebGL startup, guided entry, five destinations, panel state and motion controls`);
  } catch (error) {
    failures.push(`${name}: ${error.stack ?? error.message}`);
    await page.screenshot({ path: `${resultsDir}/${name}-failure.png`, fullPage: true }).catch(() => {});
  } finally {
    await page.close();
  }
}

try {
  await verifyViewport('desktop', { width: 1440, height: 1000 });
  await verifyViewport('mobile', { width: 390, height: 844 });
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(failures.join('\n\n'));
  process.exitCode = 1;
}
