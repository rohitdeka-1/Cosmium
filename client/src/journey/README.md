# Cosmium scroll journey

Run `npm ci` and `npm run dev` in the client directory. Open the local URL printed by Vite. The landing animation uses local assets and native WebGL 2. Canvas 2D supplies a fallback when GPU acceleration is unavailable. Reduced motion or a failed asset load leaves readable, illustrated sections in document order.

## Change a scene

1. In `scenes.ts`, set its ID, start and end scroll fractions, camera framing, cobalt background blend, and title and body. Keep ranges contiguous from 0 to 1.
2. Add formation stops within the scene. A stop gives a local scroll fraction and a formation name. Each interval holds its starting shape and then morphs into the next stop. Add new named formations to the union and sampler in `formations.ts`.
3. Add scene-specific controls or a static illustration in `LandingPage.tsx`. Navigation and heading text are generated from the same scene entries.

## Swap artwork

The asset catalog is `assets/catalog.ts`. Local WebP artwork and gzip-compressed models live in `client/public/assets/morph/`. Each mesh is a JSON array of triangles. Each record stores nine integer XYZ coordinates (1000 units per world unit) and one index into the duotone palette. Models are sampled by triangle area. The monitor also samples a rasterized code glyph. The learner portrait is sampled by pixel luminance. The catalog identifies all substitute assets. Keep the transparent WebP preview aligned with a replacement model for the static layout.

## Tuning

Edit colors and font families in `styles/journey-theme.css`. The typography was checked against the public site's stylesheet. Particle formations and their palette live in `formations.ts`. GPU budgets (20,000 desktop and 6,000 mobile) and camera interpolation are in `start.ts`. `renderer.ts` blends positions and colors on the GPU. `canvasRenderer.ts` draws solid surfaces and the software particle fallback. `scroll.ts` measures travel distance and handles scene jumps. `text.ts` applies progress-driven fades and word offsets. Motion derives from scroll position, with desktop cursor interaction layered on top.
