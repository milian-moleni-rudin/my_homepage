# Portfolio Engine

A dependency-free, vanilla WebGL2 foundation for the Milian Moléni Rudin portfolio.

## Current scope

- A small engine lifecycle with resize, visibility handling and frame timing.
- A scene manager with explicit enter/update/render/exit lifecycle.
- Pointer and keyboard input, including a true static-render path for reduced-motion preferences.
- A procedural blue marble planet, tilted multi-band rings with separate inner and outer ring families, fine ringlets, several dark divisions, atmosphere and a deep star field.
- A scroll-driven hyperspace intro with ice-blue, white and restrained magenta streaks, followed by the existing planet reveal. The title-to-planet scroll runway is 40% longer, wheel scrolling responds immediately and eases over a longer interval, and the planet pose resets whenever the transition crosses between title and planet.
- A three-row MILIAN / MOLÉNI / RUDIN homepage wordmark traced as SVG vector outlines from the supplied CONCRETE personal-use font, with white / saturated royal-blue / white color treatment. The original font file is not redistributed; the missing É glyph is composed as a matching vector accent.
- No framework, bundler or package manager. The CONCRETE lettering is embedded only as static SVG outlines for this personal portfolio; the TTF file itself is not included or redistributed. The source ZIP identifies the font as personal/non-commercial and forbids distributing the font file on websites. All scene graphics and warp effects are rendered locally.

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
- `site/src/scenes/PlanetScene.js` — the planet chapter and scroll-driven handoff to the spacecraft.
- The spacecraft chapter uses a reusable procedural low-poly mesh and a continuous camera approach in the same WebGL2 scene.

The project intentionally uses native WebGL2 rather than adding a framework or a build pipeline. The renderer is isolated behind a small API so a later renderer change does not leak into scene code. Per-frame transform matrices are reused; the animation loop avoids allocating temporary matrix buffers. The ring mesh uses a dense radial/angular grid and a procedural shader to create distinct inner and outer ring families, tightly packed narrow ringlets, several dark divisions and subtle angular variation. Rings render after the planet against its depth buffer so the far side is occluded naturally.

## Checks

Run the dependency-free checks from the project root:

```sh
node tests/import-check.mjs
node tests/project-check.mjs
node tests/callout-smoke.mjs
node tests/renderer-smoke.mjs
node tests/worker-smoke.mjs
```

The renderer smoke test uses a mock WebGL2 context. It verifies renderer setup, draw calls, buffer uploads and GPU-resource cleanup, but it does not replace a real browser/GPU visual check.

## Cloudflare

`wrangler.toml` is prepared for a Cloudflare Worker with static assets. No deployment is performed by these checks. Publish only after the checks pass and the deployed page is verified. The intro uses one external font stylesheet; the WebGL scene remains self-contained.