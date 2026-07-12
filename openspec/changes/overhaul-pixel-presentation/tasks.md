## 1. Pixel Foundation

- [x] 1.1 Enable nearest-neighbor pixel rendering, rounded display positions, crisp canvas CSS, and responsive full-viewport fitting.
- [x] 1.2 Define the shared palette, frame budgets, animation names, and reduced-motion behavior.
- [x] 1.3 Add custom atlas source data, a minimal atlas build script, generated PNG/JSON assets, and game-only preload wiring.

## 2. Animated Actors

- [x] 2.1 Replace procedural paddle rendering with distinct idle, strike/contact, and recovery sprites for all six player weapons and the opponent.
- [x] 2.2 Replace procedural balls, power-ups, and creatures with readable custom pixel sprites and bounded contact effects.
- [x] 2.3 Move familiars to a court-side perch and implement unique idle, point-cheer, and activation animations for Mossbit, Wispit, and Cindlet.
- [x] 2.4 Trigger presentation-only contact, score, damage, Heat-threshold, contract, and ability feedback from render-state deltas.

## 3. Interface Redesign

- [x] 3.1 Build reusable pixel panel, label, meter, and button helpers with keyboard/touch focus and pressed states.
- [x] 3.2 Redesign the run court frame and HUD while preserving HP, score, Heat, contract, SLOW, PET, aim, and mobile-safe placement.
- [x] 3.3 Apply the shared visual language to home, draft, result, leaderboard, trophy, shop, and equipment presentation.

## 4. Verification

- [x] 4.1 Add checks for atlas completeness, animation mappings, reduced-motion fallbacks, and unchanged simulation collision geometry.
- [x] 4.2 Run tests, lint, type-check, build, and strict OpenSpec validation.
- [x] 4.3 Capture and review desktop, full-screen, and narrow-mobile gameplay showing all weapon families, all familiar states, Heat feedback, sharp scaling, and unobstructed controls.

## 5. Expressive Actor Expansion

- [x] 5.1 Add weapon-specific slow-mode and familiar-ability frames and trigger them from existing controls.
- [x] 5.2 Add unique sad/miss frames and reactions plus richer per-familiar idle motion.
- [x] 5.3 Replace pickup and creature frames with distinct roaming critter idle, happy, and angry reactions without changing collision positions.
- [x] 5.4 Extend atlas completeness checks and run all automated and visual verification gates.

## 6. Achievement Vault

- [x] 6.1 Generate a unique pixel badge frame for every achievement key and validate atlas coverage.
- [x] 6.2 Replace procedural trophy triangles with selectable badges and a locked/unlocked detail panel.
- [x] 6.3 Run automated checks, strict validation, and desktop/mobile trophy-wall visual QA.

## 7. Fantasy Book Menu And Shop

- [x] 7.1 Add reusable leather-cover, parchment-page, spine, brass-corner, bookmark, item-slot, and page-turn presentation helpers.
- [x] 7.2 Add original menu, category, currency, and equipment icon frames to the custom atlas with coverage checks.
- [x] 7.3 Rebuild the home menu as a two-page adventure spread with daily challenge and equipped-loadout summaries.
- [x] 7.4 Rebuild the shop as bookmark navigation, a six-slot item grid, and a selected-item detail/action page.
- [x] 7.5 Run asset generation, tests, lint, type-check, build, strict validation, and desktop/mobile browser QA.

## 8. Detailed Art, Audio, And Variety

- [x] 8.1 Expand the catalog with four paddles, four balls, four courts, and three familiars, including deterministic familiar behavior where needed.
- [x] 8.2 Replace generic weapon and critter templates with detailed material/species-specific frames and true swing, thrust, impact, recoil, and cast motion.
- [x] 8.3 Replace hash-derived achievement badges with semantic objective-specific symbols and extend atlas coverage tests.
- [x] 8.4 Add six-slot book pagination and a multi-strip parchment page-turn for expanded categories.
- [x] 8.5 Add a gesture-safe Web Audio director with adaptive four-tier chiptune music, weapon-specific contact sounds, event effects, mute persistence, and cleanup.
- [x] 8.6 Improve renderer text resolution and add a themed full-height mobile backdrop without non-uniform canvas stretching.
- [x] 8.7 Run generation, tests, lint, type-check, build, strict validation, desktop/full-screen/mobile browser QA, and final review.
