# Publication handoff

Release candidate 1.0.0 follows canonical policy SHA 51f675b661914e7a678d5053dd14323f51187e03. Template workflow remains publisher v3.

The owner created procrastinate-games/ghost-lift from the official template after the integration could not create it. Initial main was 7bd89b154d4e8abd4a967f2f6934487c317833d3. API confirmed push permission. Prepared game files were copied onto this history, preserving the existing workflow and canonical policy files.

Local npm ci/test/build and publisher v3 validation passed. Gameplay/localization tests cover desktop, mobile portrait and landscape, keyboard/touch, delivery, incompatibility and recovery, timer, three restarts, locale defaults/persistence and denied storage. Cover is 960×600 WebP. Portal baseline lint/typecheck, 86 catalog tests, build/verify:export and 63 browser tests passed (27 conditional skips). English/Russian text and representative screenshots reviewed. Physical phones and Safari were not tested.

Deployment, exact source SHA and release tag are verified after push through the standard Actions publisher, then reported in the task handoff.
