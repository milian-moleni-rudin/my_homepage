import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
const main=await readFile(new URL('../site/main.js',import.meta.url),'utf8');
const renderer=await readFile(new URL('../site/src/core/Renderer.js',import.meta.url),'utf8');
const styles=await readFile(new URL('../site/styles.css',import.meta.url),'utf8');

assert.match(html,/<div class="ship-callouts" id="ship-callouts" aria-hidden="true">/);
assert.equal((html.match(/class="ship-callout ship-callout--/g)||[]).length,2);
assert.doesNotMatch(html,/<button[^>]+ship-callout|data-ship-section/);
assert.doesNotMatch(main,/data-ship-section|shipCallouts\.querySelectorAll\('button'\)|ship-callout.*addEventListener/);
assert.match(main,/getShipCalloutAnchors\(\)/);
assert.match(main,/nav\.querySelector\(\`.ship-callout--\${name}\`\)/);
assert.match(renderer,/this\.shipMvp=mat4Identity\(\)/);
assert.doesNotMatch(renderer,/getShipCalloutAnchors\(\)\{\s*if\(!this\.ship\)return null/,'callouts must not fall back to the viewport origin while the model is loading');
assert.match(renderer,/const width=Math\.max\(1,this\.width\),height=Math\.max\(1,this\.height\)/,'callout anchors must always use finite viewport dimensions');
assert.match(renderer,/mat4Multiply\(this\.shipMvp,this\.viewProjection,this\.model\)/);
assert.match(styles,/\.ship-callouts\{[^}]*pointer-events:none/);
assert.match(styles,/\.ship-callout\{[^}]*pointer-events:none/);
assert.match(styles,/\.ship-callout__dot\{[^}]*right:0/);
assert.match(styles,/\.ship-callout__leader\{[^}]*right:8px/);
assert.match(styles,/\.ship-callout--experience \.ship-callout__dot\{left:-8px;right:auto\}/);
assert.doesNotMatch(styles,/\.ship-callout:hover|\.ship-callout:focus-visible/);
console.log('callout-smoke: PASS');
