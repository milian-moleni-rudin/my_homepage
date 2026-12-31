import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
const main=await readFile(new URL('../site/main.js',import.meta.url),'utf8');
const renderer=await readFile(new URL('../site/src/core/Renderer.js',import.meta.url),'utf8');
const styles=await readFile(new URL('../site/styles.css',import.meta.url),'utf8');
const engine=await readFile(new URL('../site/src/core/Engine.js',import.meta.url),'utf8');

assert.doesNotMatch(html,/ship-callout|ship-callouts|UTBILDNING|ERFARENHET/,'ship callout markup must be removed completely');
assert.doesNotMatch(main,/shipCallout|ship-callout|is-ship-callouts-visible/,'ship callout positioning and visibility logic must be removed');
assert.doesNotMatch(renderer,/getShipCalloutAnchors/,'renderer must not retain ship callout anchor code');
assert.doesNotMatch(engine,/getShipCalloutAnchors|onFrame/,'engine must not retain ship callout hooks');
assert.doesNotMatch(styles,/ship-callout|ship-callouts/,'ship callout styles must be removed completely');
console.log('callout-removal-check: PASS');
