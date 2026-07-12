## 1. Deterministic Rally Heat

- [x] 1.1 Add capped per-rally Heat state, band calculation, and point-reset behavior to the shared run engine.
- [x] 1.2 Apply Heat speed escalation on player returns and Heat payout multipliers on player-scored points.
- [x] 1.3 Include cumulative Heat coin and score rewards in render and replay result types; bump the game ruleset version.

## 2. Player Feedback

- [x] 2.1 Render a compact in-run Heat meter with current Heat, next band progress, and payout multiplier.
- [x] 2.2 Show Heat-derived rewards separately in the result presentation.

## 3. Verification

- [x] 3.1 Add deterministic engine and replay tests for Heat increments, cap, reset, speed, payout, and repeatable settlement.
- [x] 3.2 Run tests, lint, type-check, build, OpenSpec validation, and desktop/narrow-mobile Devvit visual QA.
