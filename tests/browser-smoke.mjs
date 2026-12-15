import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const html=await readFile(new URL('../experience/index.html',import.meta.url),'utf8');
const css=await readFile(new URL('../experience/styles.css',import.meta.url),'utf8');
const js=await readFile(new URL('../experience/main.js',import.meta.url),'utf8');
const worker=await readFile(new URL('../worker.js',import.meta.url),'utf8');
for(const id of ['intro','atom','planet','ship','technology','human','explore','ending'])assert.ok(html.includes('id="'+id+'"'),'missing chapter '+id);
for(const id of ['brain','glass','laptop','boots','heart','key','leaf']){assert.ok(html.includes('data-panel="'+id+'"'),'missing object '+id);assert.ok(js.includes(id+':{'),'missing panel '+id)}
for(const id of ['languageToggle','modeToggle','infoPanel','progressBar'])assert.ok(html.includes('id="'+id+'"'),'missing control '+id);
assert.ok(css.includes('transform-style:preserve-3d'),'3D CSS missing');assert.ok(css.includes('prefers-reduced-motion:reduce'),'reduced-motion missing');
assert.ok(worker.includes('env.ASSETS.fetch(request)'),'Worker does not route experience assets');
assert.ok(!html.includes('cdn.jsdelivr.net')&&!html.includes('fonts.googleapis.com'),'external dependencies detected');
assert.ok(js.includes('scrollIntoView'),'navigation behavior missing');
console.log('PASS: full 7-stage journey, seven interactive objects, local assets, language/mode controls and reduced-motion support.');
