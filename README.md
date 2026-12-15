# Portfolio Engine

A dependency-free, vanilla WebGL2 foundation for the Milian Moléni Rudin portfolio.

## Current scope

- A small engine lifecycle with resize, visibility handling and frame timing.
- A scene manager with explicit enter/update/render/exit lifecycle.
- Pointer and keyboard input, including a true static-render path for reduced-motion preferences.
- A procedural blue/cyan planet, tilted multi-band rings with separate inner and outer ring families, fine ringlets, several dark divisions, atmosphere and a deep star field.
- No framework, bundler, package manager or remote assets.

## Run locally

Serve the project root over HTTP (ES modules and WebGL require a local server):

```sh
cd site
python -m http.server 8080
```

Then open `http://localhost:8080/`.

## Architecture

- `site/index.html` — document shell and accessible canvas host.
- `site/styles.css` — responsive presentation layer.
- `site/main.js` — application composition.
- `site/src/core/` — engine, input, scene lifecycle, math and WebGL renderer.
- `site/src/scenes/PlanetScene.js` — the first and only scene.

The project intentionally uses native WebGL2 rather than adding a framework or a build pipeline. The renderer is isolated behind a small API so a later renderer change does not leak into scene code. Per-frame transform matrices are reused; the animation loop avoids allocating temporary matrix buffers. The ring mesh uses a dense radial/angular grid and a procedural shader to create distinct inner and outer ring families, tightly packed narrow ringlets, several dark divisions and subtle angular variation. Rings render after the planet against its depth buffer so the far side is occluded naturally.

## Checks

Run the dependency-free checks from the project root:

```sh
node tests/import-check.mjs
node tests/project-check.mjs
node tests/renderer-smoke.mjs
node tests/worker-smoke.mjs
```

The renderer smoke test uses a mock WebGL2 context. It verifies renderer setup, draw calls, buffer uploads and GPU-resource cleanup, but it does not replace a real browser/GPU visual check.

## Cloudflare

`wrangler.toml` is prepared for a Cloudflare Worker with static assets. No deployment is performed by these checks. Publish only after the actual browser rendering has been inspected and the release target is explicitly confirmed.