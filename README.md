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
- Procedural space scene, atomic/orbital core, four destinations, custom camera orbit and zoom, raycast selection, floating information panels, keyboard navigation and responsive layout.
- Rendering is demand-driven while idle; motion is opt-in. Desktop rendering cost is reduced with a capped pixel ratio and lighter scene geometry.
- Browser CI validates desktop interactions and reports both observed frame cadence and CPU render cost. Mobile receives layout/navigation smoke coverage and a simulated touch-pointer raycast check for selecting the central 3D core. Real-device touch behavior still needs a final check on a physical phone.
- Placeholder copy only; final portfolio information will be added after the 3D foundation is approved.

Install the exact dependency versions with `npm ci`, then run `npm run typecheck` and `npm run build`. After building, serve the repository root with `python -m http.server 8000` and open `http://localhost:8000/experience/`. Three.js and fonts are loaded from CDNs.

**Release boundary:** the current Worker embeds its own HTML response. Adding these files to GitHub does not publish the route on the live domain. Hosting integration is a separate step and must be tested before release.
