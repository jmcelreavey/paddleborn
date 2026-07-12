## 1. Deterministic difficulty levers

- [x] 1.1 Add tuning constants (endurance threshold and floor, predictive ramp, Heat score weight) to `constants.ts` and bump `GAME_RULESET_VERSION`.
- [x] 1.2 Derive a depth-scaled `pointsNeeded` in `refreshDerivedStats`, keeping the first three rounds at three and capping at seven.
- [x] 1.3 Derive and apply an `aiPredict` factor in `refreshDerivedStats` / `moveAI` so the AI blends toward the ball's predicted crossing point after aim error floors.
- [x] 1.4 Fold an endurance shrink into `paddleHeight` so the player paddle tightens to a bounded floor in deep runs, composing with the big-racket perk and grow power-up.
- [x] 1.5 Weight `heatBonusScore` in the `result()` run score without touching coins or the Heat payout.

## 2. Verification

- [x] 2.1 Add engine tests: base target for early rounds, stepped-up and capped target for deep runs, zero predictive factor at run start, paddle unshrunk early and reduced-to-floor deep, and Heat-weighted score.
- [x] 2.2 Confirm the existing Rally Heat, daily transition, Glass Cannon, replay-determinism, and reward tests still pass.
- [x] 2.3 Run tests, lint, type-check, and OpenSpec validation.
