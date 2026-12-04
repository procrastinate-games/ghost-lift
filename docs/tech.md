# Technical notes

The original single-scene DOM/SVG game is preserved in `src/game.js` with responsive CSS in `index.html`. State contains stable passenger IDs, destinations, floor queues, trips, score, timing and run mode. Display names come from matched locale catalogs. Notices store stable message keys and parameters so language changes re-render the active message instead of replacing gameplay state. Storage errors are caught.

`node scripts/build.mjs` produces a complete offline `dist/index.html`, inlining the game script and compile-time build metadata, then copies `public/` including `game.json`. No runtime dependencies or parent-frame navigation. The npm lockfile pins the Playwright test dependency. Tests build a fresh entry point and serve it on an ephemeral localhost port, driving real Chrome/Chromium with desktop and mobile contexts. They also validate catalog keys and interpolation parameters.

There is no settings/about screen. A directly accessible globe above the game is the in-game language-menu equivalent. The only visible build label is the version in the bottom-right while ready. No audio or mute control is needed.
