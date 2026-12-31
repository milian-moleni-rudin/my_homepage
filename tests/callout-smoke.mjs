import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html=await readFile(new URL('../site/index.html',import.meta.url),'utf8');
const main=await readFile(new URL('../site/main.js',import.meta.url),'utf8');
const renderer=await readFile(new URL('../site/src/core/Renderer.js',import.meta.url),'utf8');
const styles=await readFile(new URL('../site/styles.css',import.meta.url),'utf8');
const engine=await readFile(new URL('../site/src/core/Engine.js',import.meta.url),'utf8');
const language=await readFile(new URL('../site/src/ui/LanguageSwitcher.js',import.meta.url),'utf8');

assert.match(html,/id="ship-callouts"/,'ship callouts must exist in the scene');
assert.match(html,/data-i18n="educationLabel"/,'education label must be localizable');
assert.match(html,/data-i18n="experienceLabel"/,'experience label must be localizable');
assert.match(styles,/\.universe\.is-ship-callouts-visible:not\(\.is-panel-open\) \.ship-callouts/,'callouts must appear only in the final ship scene and hide behind panels');
assert.match(styles,/\.ship-callouts[\s\S]*?pointer-events:none/,'callouts must remain passive and non-interactive');
assert.match(main,/engine\.shipProgress>=\.88&&!informationPanel\?\.isOpen/,'callouts must wait until the final ship framing');
assert.match(main,/engine\.onFrame=\(\)=>\{const anchors=engine\.renderer\.getShipCalloutAnchors\(\)/,'callout positions must refresh from the rendered 3D frame');
assert.match(main,/const visible=Boolean\(anchors\)&&engine\.shipProgress>=\.88/,'callouts must remain hidden if an anchor cannot be projected');
assert.match(renderer,/projectShipPoint\(point\)/,'callout anchors must be projected from actual ship geometry');
assert.match(renderer,/education:this\.projectShipPoint\(\[-5\.808115,1\.348921,\.409132\]\)/,'education anchor must stay on the measured forward hull edge');
assert.match(renderer,/experience:this\.projectShipPoint\(\[5\.936151,1\.921395,2\.083832\]\)/,'experience anchor must stay on the measured right engine housing');
assert.match(engine,/this\.onFrame\?\.\(\)/,'engine must refresh overlay positions after each rendered frame');
assert.match(language,/educationLabel: 'Education'/,'education label must translate');
assert.match(language,/experienceLabel: 'Experience'/,'experience label must translate');
console.log('ship-callout-geometry-check: PASS');
