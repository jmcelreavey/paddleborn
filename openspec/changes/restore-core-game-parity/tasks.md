## 1. Layout and Branding

- [x] 1.1 Replace template post/document branding with Paddleborn branding.
- [x] 1.2 Establish shared 800 by 500 logical layout constants and fit-scaled Phaser configuration.
- [x] 1.3 Reposition every scene and run control within the logical viewport for desktop and narrow-mobile fit scaling.

## 2. Core Run Parity

- [x] 2.1 Correct horizontal scoring, directional paddle collisions, and single-reset behavior in the run engine.
- [x] 2.2 Restore keyboard, full-court pointer, desktop familiar/slow controls, and in-bounds touch controls.
- [x] 2.3 Restore timed slowmo, full-health heart reward, local Mossbit time pool, creature effects, and existing perk/familiar behavior.
- [x] 2.4 Restore the bounce-aware aim preview from deterministic run state.

## 3. Visual and Inventory Parity

- [x] 3.1 Restore semantic court, weapon, ball-trail, power-up, creature, effect, and familiar rendering.
- [x] 3.2 Complete the shop and equip flows for every paddle, ball, court, familiar, and upgrade.

## 4. Verification

- [x] 4.1 Add deterministic run-engine regression checks for scoring, effects, familiars, perks, and aim prediction.
- [x] 4.2 Run type checks and automated checks; resolve failures.
- [x] 4.3 Capture and review desktop and narrow-mobile gameplay evidence against the DevHub reference.
