# Celestial particle journey

Run `npm ci` and `npm run dev` in the client directory. Scrolling moves a single particle cloud through the formations in `scenes.ts`. Headings and supporting copy sit to the left of the cloud on desktop and frame it vertically on portrait phones.

The asset catalogue lives in `assets/catalog.ts`. To add a formation, sample its positions and colours in `formations.ts` and reference it from the scene’s shape. Each scene also defines its scroll range, camera zoom, text and gradient. The stage blends consecutive gradients only around section boundaries.

`start.ts` coordinates scrolling, framing and pointer movement. WebGL renders the particles with a Canvas 2D fallback. Reduced motion uses static illustrations in document order.
