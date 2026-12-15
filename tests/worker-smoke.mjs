import assert from 'node:assert/strict';
import worker from '../worker.js';

const expected = new Response('asset-ok', { status: 200 });
let requestedUrl = '';
const response = await worker.fetch(new Request('https://portfolio.example/'), {
  ASSETS: { fetch: async request => { requestedUrl = request.url; return expected; } }
});
assert.equal(requestedUrl, 'https://portfolio.example/');
assert.equal(response, expected);
assert.equal(await response.text(), 'asset-ok');
console.log('worker-smoke: PASS');