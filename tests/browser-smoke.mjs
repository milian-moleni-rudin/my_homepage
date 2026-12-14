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

    const frameSample = await page.evaluate(async () => {
      const intervals = [];
      let previous = 0;
      for (let frame = 0; frame < 120; frame += 1) {
        await new Promise(resolve => requestAnimationFrame(now => {
          if (previous) intervals.push(now - previous);
          previous = now;
          resolve();
        }));
      }
      const steadyFrames = intervals.slice(-45);
      const sorted = [...steadyFrames].sort((a, b) => a - b);
      const average = steadyFrames.reduce((sum, value) => sum + value, 0) / steadyFrames.length;
      return {
        averageFps: Math.round(1000 / average),
        p95FrameMs: Math.round(sorted[Math.floor(sorted.length * 0.95)] * 10) / 10,
      };
    });
    console.log(`PERF ${name}: ${frameSample.averageFps} steady FPS; p95 frame ${frameSample.p95FrameMs} ms`);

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
    }
    if (mobile) {
      const hitTarget = await page.evaluate(({ x, y }) => {
        const target = document.elementFromPoint(x, y);
        return { tag: target?.tagName, id: target?.id };
      }, { x: coreX, y: coreY });
      assert.equal(hitTarget.id, 'world',
        `mobile: the projected core point should hit the WebGL canvas; target: ${JSON.stringify(hitTarget)}`);
      await page.evaluate(() => {
        const canvas = document.querySelector('#world');
        window.__portfolioPointerEvents = [];
        for (const type of ['pointerdown', 'pointerup', 'pointercancel']) {
          canvas?.addEventListener(type, event => window.__portfolioPointerEvents.push({
            type, pointerType: event.pointerType, button: event.button,
            x: event.clientX, y: event.clientY,
          }));
        }
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: coreX, y: coreY, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchEnd',
        touchPoints: [],
      });
      await page.waitForTimeout(100);
      const pointerEvents = await page.evaluate(() => window.__portfolioPointerEvents);
      assert.ok(pointerEvents.some(event => event.type === 'pointerdown' && event.pointerType === 'touch'),
        `mobile: real CDP touch input should reach the WebGL canvas; events: ${JSON.stringify(pointerEvents)}`);
      assert.ok(pointerEvents.some(event => event.type === 'pointerup' && event.pointerType === 'touch'),
        `mobile: real CDP touch input should complete on the WebGL canvas; events: ${JSON.stringify(pointerEvents)}`);
      await cdp.detach();
    } else await page.mouse.click(coreX, coreY);
    assert.equal(await page.locator('#infoPanel').getAttribute('aria-hidden'), 'false',
      `${name}: clicking the 3D core should open its panel`);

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

    const motion = page.locator('#motionToggle');
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'false',
      `${name}: motion toggle should switch off`);
    await motion.click();
    assert.equal(await motion.getAttribute('aria-pressed'), 'true',
      `${name}: motion toggle should switch on`);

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
    console.log(`PASS ${name}: WebGL, raycast object selection, guided entry, five destinations, panels, orbit, zoom and motion controls`);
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
