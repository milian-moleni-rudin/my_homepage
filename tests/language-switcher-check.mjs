import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root=new URL('../',import.meta.url).pathname;
const html=await readFile(join(root,'site/index.html'),'utf8');
const styles=await readFile(join(root,'site/styles.css'),'utf8');
const main=await readFile(join(root,'site/main.js'),'utf8');
const language=await readFile(join(root,'site/src/ui/LanguageSwitcher.js'),'utf8');
const {toGalactic}=await import('../site/src/ui/LanguageSwitcher.js');
const engine=await readFile(join(root,'site/src/core/Engine.js'),'utf8');
const flagFiles=await Promise.all(['sv.png','en.png','de.png'].map(name=>readFile(join(root,'site/assets/flags',name))));


assert.match(html,/id="language-switcher"/,'the language picker should be part of the opening intro');
assert.match(html,/data-current-flag="sv" src="\.\/assets\/flags\/sv\.png"/,'Swedish should use its circular flag artwork');
assert.match(html,/data-current-flag="en" src="\.\/assets\/flags\/en\.png"/,'English should use its circular UK flag artwork');
assert.match(html,/data-current-flag="de" src="\.\/assets\/flags\/de\.png"/,'German should use its circular flag artwork');
assert.match(html,/data-language="sv"/,'the menu should offer Swedish');
assert.match(html,/data-language="en"/,'the menu should offer English');
assert.match(html,/data-language="de"/,'the menu should offer German');
assert.match(html,/data-i18n-aria="selectSwedish"/,'the flag-only options should remain accessible');
assert.match(html,/src="\.\/assets\/flags\/de\.png"/,'the supplied German artwork should be referenced');
assert.match(html,/aria-controls="language-options"/,'the trigger should identify its expandable options');
assert.match(html,/data-i18n="aboutCopy"/,'the about copy should have a translation key');
assert.match(styles,/\.language-switcher[\s\S]*?opacity:var\(--title-opacity,1\)/,'the picker should fade with the intro wordmark');
assert.ok(main.includes('languageVisible=progress<.46') && main.includes('languageSwitcher?.setIntroVisible(languageVisible)'), 'the picker should become unavailable as the title fades away');
assert.ok(main.includes("languageSwitcher.root.style.setProperty('--title-opacity',String(titleOpacity))"), 'the picker opacity should follow the title opacity');
assert.match(language,/this\.language='sv'/,'every fresh page load should begin in Swedish');
assert.doesNotMatch(language,/localStorage\.getItem\('portfolio-language'\)/,'a previously selected language must not override the Swedish start language');
assert.ok(language.includes("document.documentElement.lang=this.galacticMode?'en-GB':this.language==='en'?'en-GB':this.language==='de'?'de':'sv'"), 'the document language should follow the selected language or English SGA source');
assert.ok(language.includes("german: 'Deutsch'"), 'German labels should be translated');
assert.ok(language.includes("['sv','en','de']"), 'German should be a valid saved and selectable language');
assert.match(styles,/width:87px; max-width:87px/,'the expanded picker should reveal only the two alternate flags');
assert.match(styles,/border:0; border-radius:50%; background:transparent; box-shadow:none/,'the active flag should have no enclosing border or liquid-glass background');
assert.match(styles,/translate3d\(-9px,0,0\) scale\(\.72\)/,'alternate flags should pop out from the active flag');
assert.match(language,/event\.key==='Escape'/,'the expanded picker should close with Escape');
assert.match(language,/button\.hidden=button\.dataset\.language===this\.language/,'the currently selected language should not appear among the alternatives');
assert.match(language,/data-i18n-aria/,'accessible labels should be translated too');
assert.ok(engine.includes("german?'3D-Darstellung wurde unterbrochen'"), 'graphics recovery should be translated into German');
assert.ok(engine.includes("german?'GRAFIKKONTEXT VERLOREN'"), 'the graphics status should be translated into German');
assert.match(styles,/width:36px; height:36px; aspect-ratio:1; object-fit:cover/,'desktop flags must use equal square image boxes');
assert.match(styles,/\.language-flag \{ width:34px; height:34px; \}/,'mobile flags must use equal square image boxes');
assert.ok(styles.includes('.language-flag[src$="/sv.png"] { transform:scale(1.16); transform-origin:center; }'),'Swedish flag artwork must be scaled inside the same circular button box');
assert.match(styles,/overflow:visible; opacity:0; visibility:hidden; pointer-events:none;/,'expanded flag artwork must not be clipped by the options wrapper');
for(const [index,flag] of flagFiles.entries()) {
  assert.equal(flag.readUInt32BE(16),96,`flag ${index} must be 96 pixels wide`);
  assert.equal(flag.readUInt32BE(20),96,`flag ${index} must be 96 pixels tall`);
}
console.log('language-switcher-check: PASS');


assert.match(language,/const source=this\.galacticMode\?COPY\.en:/,'galactic mode must always use English as its source language');
assert.match(language,/const value=this\.t\(element\.dataset\.i18nAria\)/,'accessible labels must use the same galactic translation as visible text');
assert.match(language,/document\.documentElement\.lang=this\.galacticMode\?'en-GB'/,'galactic mode should declare English as its source language');
assert.equal(toGalactic('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),'ᔑʖᓵ↸ᒷ⎓⊣⍑╎⋮ꖌꖎᒲリ𝙹!ᑑ∷ᓭℸ⚍⍊∴̇/||⨅','the full Latin alphabet must map to Standard Galactic Alphabet glyphs');

assert.match(language,/button\.setAttribute\('aria-label',this\.t\(button\.dataset\.i18nAria\)\)/,'language option labels must also use the English SGA source in galactic mode');
