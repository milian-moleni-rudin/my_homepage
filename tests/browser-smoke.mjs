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
    '--touch-events=enabled',
  ],
});

const failures = [];

async function verifyViewport(name, viewport) {
  const mobile = viewport.width < 760;
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile });
  const pageErrors = [];
  const consoleErrors = [];

  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('requestfailed', request => {
    const url = request.url();
    if (!url.includes('fonts.googleapis.com') && !url.includes('fonts.gstatic.com')) {
      failures.push(`${name}: request failed: ${url} — ${request.failure()?.errorText}`);
    }
  });

  try {
    const response = await page.goto(baseURL, { waitUntil: 'networkidle', timeout: 45000 });
    assert.equal(response?.status(), 200, `${name}: route should return HTTP 200`);

    await page.waitForFunction(() => document.querySelector('#loading')?.classList.contains('is-done'));
    assert.equal(await page.locator('#errorMessage').isVisible(), false,
      `${name}: startup fallback must remain hidden`);

    const canvas = page.locator('#world');
    const hasWebGL = await canvas.evaluate(node => Boolean(
      node.getContext('webgl2') || node.getContext('webgl'),
    ));
    assert.equal(hasWebGL, true, `${name}: Three.js should have initialized a WebGL context`);
    const canvasBox = await canvas.boundingBox();
    assert.ok(canvasBox && canvasBox.width >= viewport.width - 1 && canvasBox.height >= viewport.height - 1,
      `${name}: WebGL canvas should fill viewport`);

    assert.equal(await page.locator('#motionToggle').getAttribute('aria-pressed'), 'false',
      `${name}: motion should start disabled`);
    await page.waitForTimeout(150);
    const idleCount = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    await page.waitForTimeout(300);
    const idleCountAfter = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    assert.equal(idleCountAfter, idleCount, `${name}: scene should not render continuously while idle`);

    await page.locator('#motionToggle').click();
    await page.waitForTimeout(2200);
    const frameSample = await page.evaluate(() => {
      const intervals = window.__portfolioRenderSamples ?? [];
      const costs = (window.__portfolioRenderCosts ?? []).slice(5).sort((a, b) => a - b);
      const steadyIntervals = intervals.slice(5).filter(value => value < 250);
      const average = steadyIntervals.reduce((sum, value) => sum + value, 0) / Math.max(1, steadyIntervals.length);
      return {
        renderedFrames: intervals.length,
        averageFps: Math.round(1000 / average),
        p95RenderCostMs: Math.round((costs[Math.floor(costs.length * .95)] ?? 0) * 100) / 100,
        medianRenderCostMs: Math.round((costs[Math.floor(costs.length * .5)] ?? 0) * 100) / 100,
      };
    });
    console.log(`PERF ${name}: ${frameSample.averageFps} observed scene FPS (software-rendered CI); median render CPU ${frameSample.medianRenderCostMs} ms, p95 ${frameSample.p95RenderCostMs} ms; ${frameSample.renderedFrames} samples`);
    assert.ok(frameSample.renderedFrames > 10, `${name}: scene should produce render samples`);

    await page.locator('#motionToggle').click();
    await page.waitForTimeout(100);
    const pausedCount = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    await page.waitForTimeout(300);
    const pausedCountAfter = await page.evaluate(() => window.__portfolioRenderSamples?.length ?? 0);
    assert.equal(pausedCountAfter, pausedCount, `${name}: rendering should pause when motion is disabled`);

    await page.waitForTimeout(500);
    const labelsBeforeEntry = await page.locator('.world-label.is-visible').count();
    assert.equal(labelsBeforeEntry, 0, `${name}: destination labels must stay hidden behind the introduction`);
    await page.screenshot({ path: `${resultsDir}/${name}-initial.png`, fullPage: true });

    await page.locator('#enterButton').click();
    await page.waitForFunction(() => document.querySelector('#intro')?.classList.contains('is-hidden'));
    await page.waitForTimeout(900);

    const coreLabel = await page.locator('[data-label="core"]').evaluate(node => ({
      left: parseFloat(node.style.left),
      top: parseFloat(node.style.top),
    }));
    assert.ok(Number.isFinite(coreLabel.left) && Number.isFinite(coreLabel.top),
      `${name}: core label should be projected into screen space`);
    const visibleDestinations = await page.locator('.world-label').evaluateAll(nodes =>
      nodes.filter(node => node.classList.contains('is-visible')).length,
    );
    assert.equal(visibleDestinations, 5, `${name}: all five destinations should remain in the navigable camera view`);

    const coreX = coreLabel.left - (mobile ? 14 : 26);
    const coreY = coreLabel.top + (mobile ? 14 : 24);
    if (!mobile) {
      await page.mouse.move(coreX, coreY);
      await page.waitForFunction(() => document.querySelector('#world')?.style.cursor === 'pointer');
      await page.mouse.click(coreX, coreY);
      assert.equal(await page.locator('#infoPanel').getAttribute('aria-hidden'), 'false',
        `desktop: clicking the 3D core should open its panel`);
    } else {
      await page.evaluate(() => {
        const canvas = document.querySelector('#world');
        window.__touchProbe = { pointerDown: 0, pointerUp: 0, touchStart: 0, touchEnd: 0 };
        for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) {
          canvas.addEventListener(type, () => { window.__touchProbe[type === 'pointerdown' ? 'pointerDown' : type === 'pointerup' ? 'pointerUp' : type === 'touchstart' ? 'touchStart' : 'touchEnd']++; }, true);
        }
      });
      await page.touchscreen.tap(coreX, coreY);
      const touchProbe = await page.evaluate(() => window.__touchProbe);
      console.log(`TOUCH ${name}: ${JSON.stringify(touchProbe)} at ${Math.round(coreX)},${Math.round(coreY)}`);
      await page.waitForFunction(() => document.querySelector('#infoPanel')?.getAttribute('aria-hidden') === 'false',
        null, { timeout: 5000 });
      assert.equal(await page.locator('#panelTitle').textContent(), 'The Origin',
        'mobile: tapping the 3D core should open its information panel');
      await page.locator('#panelClose').click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${resultsDir}/mobile-world.png`, fullPage: true });
    }

    for (const id of ['core', 'science', 'projects', 'experience', 'contact']) {
      const button = page.locator(`[data-destination="${id}"]`);
      await button.click();
      assert.equal(await button.evaluate(node => node.classList.contains('active')), true,
        `${name}: ${id} should become active`);
      assert.equal(await page.locator('#infoPanel').getAttribute('aria-hidden'), 'false',
        `${name}: destination should open its information panel`);
    }

    assert.equal(await page.locator('#panelTitle').textContent(), 'Contact');
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${resultsDir}/${name}-contact-panel.png`, fullPage: true });

    await page.locator('#panelClose').click();
    await page.waitForTimeout(400);
    assert.equal(await page.locator('#infoPanel').getAttribute('aria-hidden'), 'true');

    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('[data-destination="experience"]').evaluate(node => node.classList.contains('active')), true,
      `${name}: ArrowLeft should move to the previous destination`);
    await page.keyboard.press('Home');
    assert.equal(await page.locator('[data-destination="core"]').evaluate(node => node.classList.contains('active')), true,
      `${name}: Home should return to the core`);

    const motion = page.locator('#motionToggle');
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'true',
      `${name}: motion toggle should switch on`);
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'false',
      `${name}: motion toggle should switch off`);

    await page.keyboard.press('Escape');
    await page.mouse.move(viewport.width * 0.55, viewport.height * 0.52);
    await page.mouse.down();
    await page.mouse.move(viewport.width * 0.59, viewport.height * 0.56, { steps: 5 });
    await page.mouse.up();
    await page.mouse.wheel(0, -120);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${resultsDir}/${name}-exploration.png`, fullPage: true });

    assert.deepEqual(pageErrors, [], `${name}: uncaught page errors`);
    assert.deepEqual(consoleErrors, [], `${name}: browser console errors`);
    console.log(`PASS ${name}: WebGL, guided entry, five destinations, panels, orbit, zoom and motion controls`);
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
  console.error(failures.join('\\n\\n'));
  process.exitCode = 1;
}
