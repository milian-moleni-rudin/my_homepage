import assert from 'node:assert/strict';
import worker from '../worker.js';

async function request(path, assetHeaders = {}) {
  const response = await worker.fetch(new Request(`https://portfolio.example${path}`), {
    ASSETS: {
      fetch: async () => new Response('<!doctype html><title>ok</title>', {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': 'attachment; filename="random"',
          ...assetHeaders
        }
      })
    }
  });
  return response;
}

const root = await request('/');
assert.equal(root.headers.get('content-type'), 'text/html; charset=utf-8');
assert.equal(root.headers.get('content-disposition'), null);
assert.equal(root.headers.get('x-content-type-options'), 'nosniff');
assert.match(await root.text(), /<!doctype html>/i);

const html = await request('/index.html');
assert.equal(html.headers.get('content-type'), 'text/html; charset=utf-8');

const css = await request('/styles.css');
assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');

const js = await request('/main.js');
assert.equal(js.headers.get('content-type'), 'text/javascript; charset=utf-8');

const image = await request('/planet.webp');
assert.equal(image.headers.get('content-type'), 'image/webp');

const missing = await worker.fetch(new Request('https://portfolio.example/missing'), {
  ASSETS: { fetch: async () => new Response('not found', { status: 404 }) }
});
assert.equal(missing.status, 404);

console.log('worker-smoke: PASS');
