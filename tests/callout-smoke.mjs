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
assert.match(styles,/\.ship-callout--education\s*\{[^}]*transform:translate3d\(calc\(-100% \+ 97px\),-50%,0\)/,'education callout group must be shifted 3px left from its previous position');
assert.match(styles,/\.ship-callout--experience\s*\{[^}]*transform:translate3d\(-115px,calc\(-50% \+ 65px\),0\)/,'experience callout group must be shifted 10px right and 20px down');
assert.match(main,/engine\.shipProgress>=\.84&&!informationPanel\?\.isOpen/,'callouts must wait until the final ship framing');
assert.match(main,/engine\.onFrame=\(\)=>\{const anchors=engine\.renderer\.getShipCalloutAnchors\(\)/,'callout positions must refresh from the rendered 3D frame');
assert.match(main,/window\.addEventListener\('scroll',requestScrollUpdate/,'scrolling must continue updating the scene and ship callout anchors');
assert.match(main,/const viewportScroll=clamp\(window\.scrollY\/maxScroll\)\*7/,'scene progress should use the same normalized whole-page progress as the HUD');
assert.match(main,/if\(!restoringViewportProgress\)preservedPageProgress=clamp\(window\.scrollY\/maxScroll\)/,'the HUD percentage should be remembered before a viewport transition');
assert.match(main,/const onScroll=\(\)=>\{[\s\S]*?preservedPageProgress=clamp\(window\.scrollY\/maxScroll\)[\s\S]*?requestScrollUpdate\(\);\};[\s\S]*?addEventListener\('scroll',onScroll/,'scroll progress must be captured synchronously before a fullscreen/windowed resize');
assert.match(main,/removeEventListener\('scroll',onScroll\)/,'the synchronous scroll listener should be cleaned up on page teardown');
assert.match(main,/const progress=preservedPageProgress;[\s\S]*?const nextScrollY=progress\*nextMaxScroll[\s\S]*?window\.scrollTo\(\{top:nextScrollY,behavior:'instant'\}\)/,'fullscreen and windowed changes should restore the exact previous page percentage');
assert.match(main,/const onViewportResize=\(\)=>\{[\s\S]*?const nextScrollY=progress\*nextMaxScroll[\s\S]*?window\.scrollTo\(\{top:nextScrollY,behavior:'instant'\}\)/,'viewport changes should restore the exact progress percentage captured before fullscreen/windowed transition');
assert.match(main,/window\.addEventListener\('resize',onViewportResize/,'viewport changes should refresh the scene layout');
assert.match(main,/window\.removeEventListener\('resize',onViewportResize/,'the resize handler should be removed on page teardown');
assert.match(html,/data-i18n="experienceLabel">Erfarenhet<\/span>/,'the left ship marker should display Experience');
assert.match(html,/data-i18n="educationLabel">Utbildning<\/span>/,'the right ship marker should display Education');

assert.match(main,/const visible=Boolean\(anchors\)&&engine\.shipProgress>=\.84/,'callouts must remain hidden if an anchor cannot be projected');
assert.match(renderer,/education:\{x:this\.width\*\.211,y:this\.height\*\.679\}/,'education anchor must match the reference front-left hull position');
assert.match(renderer,/experience:\{x:this\.width\*\.804,y:this\.height\*\.467\}/,'experience anchor must match the lower right engine position');
assert.match(engine,/this\.onFrame\?\.\(\)/,'engine must refresh overlay positions after each rendered frame');
assert.match(language,/educationLabel: 'Education'/,'education label must translate');
assert.match(language,/experienceLabel: 'Experience'/,'experience label must translate');
assert.match(styles,/\.ship-callout--education \.ship-callout__label \{ text-align:left; \}/,'education label must start at the left edge of its line');
assert.match(styles,/\.ship-callout--experience \.ship-callout__label \{ text-align:right; \}/,'experience label must end at the right edge of its line');
assert.match(styles,/font:600 14px\/1\.2 Inter/,'callout typography must remain stable across viewport sizes');
assert.match(renderer,/const shipDistance=\(1\.92\*1\.08\)\/Math\.tan\(Math\.PI\/4\.2\*\.5\)/,'ship camera distance must normalize against viewport height to preserve framing in windowed and fullscreen modes');
console.log('ship-callout-geometry-check: PASS'); // reference-aligned anchors
