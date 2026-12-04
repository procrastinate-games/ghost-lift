# Session state

Candidate first release: **1.0.0**. Adapted from `/workspace/ghost-lift/ghost-lift.html` into a separate project; original file was not changed. Template workflow and platform bootstrap loader preserved. No copied canonical policy documents.

Current policy loaded at commit `51f675b661914e7a678d5053dd14323f51187e03` of `procrastinate-games/game-template` (`PLATFORM`, `VERSIONING`, `LOCALIZATION`, `GAME-CREATOR`). Read installed quick-game and Phaser guidance; preserved the existing lightweight DOM/SVG architecture rather than replacing a working prototype.

English and Russian text reviewed in coherent groups: identity/floors/passenger names, instructions/control copy, active notices and end/restart flow. Both retain playful hotel flavor and consistent terminology. No human/native-speaker review claimed. Russian result and delivered-count wording avoid inflection-dependent nouns. Runtime title, SVG labels and floor destinations update with the locale. Globe uses original bundled SVG and names English/Русский, with active indication and keyboard focus.

Run `npm test`, `npm run build`, and the shared game-publisher validation before release. Publishing and public verification are owned by the parent task; this local work does not establish deployment success.

## Local release QA

`npm ci` and `npm run build` passed. `npm test` passed in Chromium for 1280×900 desktop and 360×800 touch layouts: keyboard/touch movement, scoring, incompatible-passenger flight and recovery, timed end, three consecutive restarts, catalog key/parameter equality, Russian-browser English default, language persistence and invalid/storage-failure fallback, in-place active-notice translation preserving riders/floor/score, no horizontal overflow or uncaught page errors. English/Russian screenshots were inspected for text coverage, Cyrillic and readable labels. Additional 740×360 landscape checks cover both open language menus and touch delivery. Real phone hardware and Safari were not tested.

First test corrections affected test assumptions only: random-looking deterministic passenger spawning meant a recovery path through the Lobby acquired another passenger; tests now use an empty-floor detour to verify separation. The fake clock is installed before navigation so timer callbacks are controlled. Game rules remain as in the prototype.
