# Session state

Candidate first release: **1.0.0**. Adapted from `/workspace/ghost-lift/ghost-lift.html` into a separate project; original file was not changed. Template workflow and platform bootstrap loader preserved. No copied canonical policy documents.

Current policy loaded at commit `51f675b661914e7a678d5053dd14323f51187e03` of `procrastinate-games/game-template` (`PLATFORM`, `VERSIONING`, `LOCALIZATION`, `GAME-CREATOR`). Read installed quick-game and Phaser guidance; preserved the existing lightweight DOM/SVG architecture rather than replacing a working prototype.

English and Russian text reviewed in coherent groups: identity/floors/passenger names, instructions/control copy, active notices and end/restart flow. Both retain playful hotel flavor and consistent terminology. No human/native-speaker review claimed. Russian result and delivered-count wording avoid inflection-dependent nouns. Runtime title, SVG labels and floor destinations update with the locale. Globe uses original bundled SVG and names English/Русский, with active indication and keyboard focus.

Run `npm test`, `npm run build`, and the shared game-publisher validation before release. Publishing and public verification are owned by the parent task; this local work does not establish deployment success.

## Local release QA

`npm ci` and `npm run build` passed. `npm test` passed in Chromium for 1280×900 desktop and 360×800 touch layouts: keyboard/touch movement, scoring, incompatible-passenger flight and recovery, timed end, three consecutive restarts, catalog key/parameter equality, Russian-browser English default, language persistence and invalid/storage-failure fallback, in-place active-notice translation preserving riders/floor/score, no horizontal overflow or uncaught page errors. English/Russian screenshots were inspected for text coverage, Cyrillic and readable labels. Additional 740×360 landscape checks cover both open language menus and touch delivery. Real phone hardware and Safari were not tested.

First test corrections affected test assumptions only: random-looking deterministic passenger spawning meant a recovery path through the Lobby acquired another passenger; tests now use an empty-floor detour to verify separation. The fake clock is installed before navigation so timer callbacks are controlled. Game rules remain as in the prototype.

## Local UX preview

Owner-requested, unpublished UX patch. First visit opens an isolated Wisp delivery practice with frozen time and Skip. Completing practice demonstrates +1, then Start shift resets to the original run (zero points, full 90 seconds, original passengers). Restart skips practice; a page reload opens it again. No tutorial-completion preference was introduced.

Waiting guests have dashed cards marked Waiting, passengers have solid In lift cards. Permanent destination numbers and short floor names appear on all guest cards and inside the cab. Rider destination floors carry a ◆ Drop-off marker and dashed underline, independent of color. Conflict warning and escape explanation sit directly beneath the shaft, with ⚠ also on the cab.

Procedural Web Audio cues distinguish movement, stopping, boarding, delivery, conflict and fleeing. AudioContext starts on the first allowed move only. Sound preference uses pg:ghost-lift:muted, separate from locale. Muting silences queued audio through master gain and suppresses new cues. No external assets or runtime services.

UX preview QA passed in Chromium on 1280×900, 360×800, 320×800 and 740×360 touch landscape. Fresh Russian-browser context defaults to English, tutorial/Skip preserve full shift time, practice +1 resets for the real shift, drop-off markers/labels remain legible, normal deliveries/conflict/recovery and three restarts work. Both catalogs match, language and sound preferences survive reload, and denied storage is tolerated. Audio tests observed actual Web Audio oscillator scheduling for every cue and a running context; no context before first move, no new oscillators while muted. Screenshots reviewed in Russian at both narrow widths and desktop; initial English and translated active alerts checked. No physical phone/Safari or subjective listening test. Build and publisher v3 manifest validation passed. This patch has not been committed, pushed, tagged or deployed.

## Stable controls preview

Reserved notification space uses invisible, aria-hidden layout copies of all conflict/escape messages in both catalogs. Browser layout chooses the largest wrapped height at the current width; no text is truncated. Occupied and empty seat rows have the same height, and desktop controls precede the variable journal. These changes prevent controls from shifting when notifications or occupancy change.

Chromium touch coordinate checks passed before alert, first delivery, conflict, escape and clearing: both buttons retained x/y/width/height (tolerance 0.1 CSS px). On 320×800 their Y is 721.5625, on 360×800 it is 704.671875, and on 740×360 landscape after initial scroll it is 308.625, identical in English/Russian. Direct touchscreen taps at the original button centers moved correctly through all stages. Alert text fits without clipping. Full existing gameplay/tutorial/localization/audio checks also passed. Screenshot of the 320px Russian conflict state inspected. No physical phone/Safari test. Preview only; no push, PR, tag or publication.

## Release 1.0.1

Owner approved publishing the final stable-controls preview as the next patch release, including directions, isolated practice, audio and fixed notification space. Owner reports that the complete UI does not fit on his phone and explicitly deferred further layout work. No additional UX changes were made for this release.

Policy main remains 51f675b661914e7a678d5053dd14323f51187e03. Remote main was still e5d0301ebce3d7c6381d48c234a9e7f9df240bf5. Reuse the last successful full game QA because gameplay, styles and tests are unchanged from the verified stable-controls preview; rebuild and run required publisher validation with release version 1.0.1. Exact deployed SHA and tag are verified after the standard main-triggered workflow and reported in the release handoff.
