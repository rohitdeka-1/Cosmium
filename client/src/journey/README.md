# Cosmium particle journey

The landing page uses native WebGL 2. Each formation contains the same number of points in the same order. The vertex shader blends the active pair. Camera, text, and morph progress follow scroll in either direction. Idle drift and orbital motion use elapsed visible time.

To add a scene:

1. Add its formation name in `scenes.ts`. Generate a position per particle in `formations.ts`, then append its name to the renderer’s `kinds` array. Add a shader pose only if the shape needs its own motion.
2. Add the scene’s timing range, camera position, look-at point, and section ID to `scenes.ts`. Keep ranges contiguous from zero to one.
3. Set the text block’s title, emphasis, and body in the same entry. LandingPage renders the heading, paragraph, and navigation link from that copy.

The particle budgets and pixel ratio limits live in `renderer.ts`. `scroll.ts` measures the scroll distance, `start.ts` runs the frame loop, and `text.ts` handles text transitions. Browsers without WebGL use the lighter Canvas 2D renderer. Reduced motion uses the stacked HTML sections.

Run `npm ci` and `npm run dev` in the client directory to open the landing page.
