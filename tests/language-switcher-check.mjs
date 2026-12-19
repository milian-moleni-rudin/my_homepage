import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root=new URL('../',import.meta.url).pathname;
const html=await readFile(join(root,'site/index.html'),'utf8');
const styles=await readFile(join(root,'site/styles.css'),'utf8');
const main=await readFile(join(root,'site/main.js'),'utf8');
const language=await readFile(join(root,'site/src/ui/LanguageSwitcher.js'),'utf8');

assert.match(html,/id="language-switcher"/,'the language picker should be part of the opening intro');
assert.match(html,/data-current-flag="sv"/,'Swedish should be the initial flag');
assert.match(html,/data-current-flag="en"/,'the UK flag should be available for English');
assert.match(html,/data-current-flag="de"/,'the German flag should be available for German');
assert.match(html,/data-language="sv"/,'the menu should offer Swedish');
assert.match(html,/data-language="en"/,'the menu should offer English');
assert.match(html,/data-language="de"/,'the menu should offer German');
assert.match(html,/aria-controls="language-options"/,'the trigger should identify its expandable options');
assert.match(html,/data-i18n="aboutCopy"/,'the about copy should have a translation key');
assert.match(styles,/\.language-switcher[\s\S]*?opacity:var\(--title-opacity,1\)/,'the picker should fade with the intro wordmark');
assert.ok(main.includes('languageVisible=progress<.46') && main.includes('languageSwitcher?.setIntroVisible(languageVisible)'), 'the picker should become unavailable as the title fades away');
assert.ok(main.includes("languageSwitcher.root.style.setProperty('--title-opacity',String(titleOpacity))"), 'the picker opacity should follow the title opacity');
assert.match(language,/localStorage\.getItem\('portfolio-language'\)/,'the selected language should persist between visits');
assert.match(language,/localStorage\.setItem\('portfolio-language',language\)/,'language changes should be saved');
assert.match(language,/document\.documentElement\.lang=this\.language==='en'\?'en-GB':'sv'/,'the document language should follow the selected language');
assert.match(language,/event\.key==='Escape'/,'the expanded picker should close with Escape');
assert.match(language,/data-i18n-aria/,'accessible labels should be translated too');
console.log('language-switcher-check: PASS');
