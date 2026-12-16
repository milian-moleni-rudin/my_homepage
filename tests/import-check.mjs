import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'site/main.js',
  'site/src/core/Engine.js',
  'site/src/core/Input.js',
  'site/src/core/Renderer.js',
  'site/src/core/SceneManager.js',
  'site/src/core/math.js',
  'site/src/scenes/PlanetScene.js',
  'site/src/ui/ExploreCallout.js'
];
for (const file of files) {
  const source = await readFile(join(root, file), 'utf8');
  for (const match of source.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    const specifier = match[1];
    assert.ok(specifier.startsWith('.'), `${file} contains a non-local dependency: ${specifier}`);
    const target = resolve(dirname(join(root, file)), specifier);
    await readFile(target, 'utf8');
  }
}
console.log('import-check: PASS');