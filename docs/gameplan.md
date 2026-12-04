# Ghost Lift gameplan

A small, playful, spooky lift game: deliver as many guests as possible during a 90-second shift. The player chooses up/down, moving exactly one floor per action. Five floors, two seats, automatic boarding and distinct destination labels keep the loop immediately readable. Ember and Frost are incompatible and flee together at the next stop; staggered readiness lets the player recover them separately. No campaign, unlocks or backend.

The existing standalone DOM/SVG prototype is the approved starting point. Preserve its mechanics and stack while adding publication packaging and complete English/Russian UI. Default language is English even in a Russian browser. The globe remains directly accessible before and during a shift. A run starts only on the first valid movement.

Acceptance: desktop keyboard and mobile touch both move the cab; delivery scores; incompatible riders flee and can be recovered; the timer ends the shift and repeated restart works. Both languages cover current messages and preserve run state when switched. Support 360px portrait and landscape with accessible 44px controls. No device exceptions.
