# Ghost Lift

A tiny spooky shift at the Midnight Hotel. Move a two-seat lift between five floors, deliver guests for points and keep Ember and Frost apart. Your 90-second shift begins on the first move.

A game for [Games to Procrastinate To](https://procrastinate.games/).

## Run locally

Use Node.js 20 or newer. Run `npm ci`, `npm test`, then `npm run build`. Open `dist/index.html` directly for an offline game, or serve `dist/` with any static web server. The browser tests use installed Chrome/Chromium; set `CHROME_BIN` if it is elsewhere.

## Controls

Arrow Up / Arrow Down, or the visible touch buttons, travel one floor. Guests enter automatically when the lift stops with a free seat. Each delivery earns one point. Ember and Frost both flee at the next stop if they ride together; revisit the floor to collect them separately. The globe changes between English and Russian at any time, without restarting the shift.

Only the selected language is stored locally, using `pg:ghost-lift:locale`. No external services, accounts, telemetry, runtime dependencies, or audio are required. All SVG artwork and CSS are original to this prototype.

## Build and release

`package.json` owns the version. The build uses `VITE_GAME_VERSION`, `VITE_GAME_COMMIT`, and `VITE_BUILD_DATE` when CI supplies them, with a local package-version fallback. Only the version appears on the ready screen; it disappears during play. The shared publisher owns deployment and catalog integration. See [AGENTS.md](AGENTS.md) for current platform policy.
