# Portfolio Engine — project rules

- This repository contains the engine foundation only. Do not build the CV, ship, atom or later portfolio sections here until explicitly requested.
- The first scene contains exactly one planet, its rings, atmosphere and background stars. No moon or other orbiting body.
- Use handwritten HTML, CSS and JavaScript ES modules. No React, Vite, GSAP, CSS Modules, bundlers or unnecessary dependencies.
- Prefer browser platform APIs and keep rendering, scene lifecycle, input and presentation separated.
- Preserve responsive behavior, reduced-motion support, keyboard accessibility and graceful WebGL failure handling.
- Avoid per-frame allocations and DOM writes. Cap pixel ratio and frame delta. Dispose GPU resources on scene exit and renderer shutdown.
- Never publish from this repository without explicit release authorization and verified checks.