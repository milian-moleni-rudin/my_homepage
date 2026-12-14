# Milian Moléni Rudin — Portfolio

Personal portfolio website.

- `index.html`: canonical website source (HTML, CSS, JavaScript).
- `worker.js`: Cloudflare Workers entrypoint serving the site.
- Separate animated views, floating navigation, responsive layout and reduced-motion support.
- Swedish/English language switch and expandable skill cards.

Hosted on Cloudflare Workers at the `workers.dev` subdomain.

## 3D experience foundation

The new `/experience/` route is an isolated prototype alongside the existing site. It does not replace the current portfolio or alter the Cloudflare Worker.

- Semantic HTML and hand-written CSS.
- TypeScript compiled directly with `tsc`; no bundler or framework.
- Three.js for the 3D scene, loaded as a browser ES module through an import map.
- First staged scene: one central planet in the existing procedural space environment, with a rotating surface, atmospheric rim, orbital traces, one orbiting moon and subtle orbital dust. No destination menu, no ship and no extra destination planets. The original free camera orbit and scroll-to-zoom controls remain active.
- The planet and its surrounding orbital elements animate continuously; the camera remains freely orbitable by dragging and zoomable by scrolling or touch gestures. Reduced-motion preferences receive a static scene apart from user-controlled camera movement. Desktop and mobile use capped pixel ratios.
- Browser CI validates the planet scene on desktop and mobile, including WebGL initialization, continuous ambient animation, and the absence of the old quick-navigation and intro controls.
- Placeholder copy only; final portfolio information will be added after the 3D foundation is approved.

Install the exact dependency versions with `npm ci`, then run `npm run typecheck` and `npm run build`. After building, serve the repository root with `python -m http.server 8000` and open `http://localhost:8000/experience/`. Three.js and fonts are loaded from CDNs.

**Release boundary:** the current Worker embeds its own HTML response. Adding these files to GitHub does not publish the route on the live domain. Hosting integration is a separate step and must be tested before release.
