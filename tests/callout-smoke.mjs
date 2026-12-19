import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
const main=await readFile(new URL('../site/main.js',import.meta.url),'utf8');
const styles=await readFile(new URL('../site/styles.css',import.meta.url),'utf8');

assert.match(html,/class="interaction-hint"[^>]*>Klicka för att interagera</);
assert.match(main,/new Engine\(canvas,status,errorPanel,hint\)/);
assert.match(styles,/\.interaction-hint \{/);
assert.doesNotMatch(html+main+styles,/explore-leader|explore-label|ExploreCallout/);
console.log('callout-smoke: PASS');
