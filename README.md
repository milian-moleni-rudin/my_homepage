# Milian Moléni Rudin — Portfolio

Personal portfolio website.

- \`index.html\`: canonical existing portfolio and CV content.
- \`worker.js\`: Cloudflare Workers entrypoint serving the existing homepage and the separate experience route.
- \`experience/\`: self-contained interactive portfolio journey built with semantic HTML, CSS 3D transforms and native JavaScript.
- Swedish/English language switch, guided navigation, free exploration, responsive layouts and reduced-motion support.

## The experience

The \`/experience/\` route tells one connected story: atom, planet, spacecraft, technology, the person behind the work, seven personal objects to explore, and a closing contact scene.

Each of the seven objects opens an integrated information panel. The guided route and free-exploration section work on desktop and mobile. The original homepage remains available at \`/\`.

## Implementation

- Handwritten HTML, plain CSS and native JavaScript.
- CSS 3D scenes and a lightweight canvas starfield; no runtime or build dependencies.
- No external scripts, fonts, image CDNs or third-party assets.
- Keyboard-accessible controls, visible focus, responsive layout and reduced-motion support.
- The Cloudflare Worker routes \`/experience/*\` to its existing static-assets binding while preserving the original homepage.
