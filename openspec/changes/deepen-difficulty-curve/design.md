## Context

`RunEngine` recomputes derived stats (`ballSpeed`, `aiSpeed`, `aiError`, `paddleHeight`)
in `refreshDerivedStats`, which runs at construction and after every round via
`advanceAfterDraft`. Difficulty currently scales three numbers with `totalRoundsWon`,
but two of the three saturate: `aiError` clamps at 15 (round ~12) and `pointsNeeded` is
a constant 3. The result is a plateau. Scoring for the daily leaderboard lives in
`result()` and already tracks `heatBonusScore`, but the score formula weights it 1:1
with plain coins, so Heat mastery does not stand out.

## Goals / Non-Goals

**Goals:**

- Keep the opening minutes of a run byte-for-byte unchanged so existing pacing, feel,
  and tests hold.
- Give deep runs at least two independent, legible difficulty levers that never fully
  plateau.
- Make Rally Heat the clearest path to a top daily score.
- Keep every value deterministic so daily replay settlement stays authoritative.

**Non-Goals:**

- No new HUD, mode, card, currency, perk, or persisted state.
- No re-tuning of individual daily cards or familiars.
- No change to the Heat coin economy or the per-point Heat payout the HUD shows.

## Decisions

### Derive the round target from rounds won

`pointsNeeded = min(7, 3 + floor(totalRoundsWon / 3))`, recomputed in
`refreshDerivedStats`. Rounds one through three (rounds won 0–2) stay at 3, matching the
current daily act cadence and the existing engine tests, then the target steps up every
three rounds to a cap of 7. Using `totalRoundsWon` keeps it deterministic and makes the
daily's fixed seven-round expedition ramp gently (3,3,3,4,4,4,5).

An act-index-based target was rejected because it would not scale endless standard runs
and would diverge between the two modes.

### Add predictive AI aim as the second lever

In `moveAI`, blend the target between the ball's current `y` and its predicted crossing
`y` at the AI paddle: `predicted = ball.y + ball.vy * ((ai.x - ball.x) / ball.vx)`, then
`target = lerp(ball.y, predicted, aiPredict) + error`. `aiPredict = min(1, max(0,
totalRoundsWon - 10) * 0.08)` is derived in `refreshDerivedStats` and is 0 for the first
ten rounds, so opening play is identical. As it ramps the AI tracks the true intercept
instead of the ball's momentary position, which keeps sharpening after `aiError` floors
and approaches — but never reaches instantly — perfect coverage. Threats are already
filtered to balls moving toward the AI (`vx > 0`), so the division is safe.

Raising `aiSpeed` faster was rejected as the sole lever because past a point it makes the
AI twitch across the court rather than read the rally; prediction reads as skill.

### Add an endurance shrink to the player paddle

`enduranceScale = max(0.6, 1 - max(0, totalRoundsWon - 8) * 0.02)`, folded into the
existing `paddleHeight` product alongside the big-racket perk. No shrink for the first
eight rounds; then 2% per round down to a 60% floor near round 28. Because `paddleHeight`
already flows into `player.h` each frame and into collision geometry, this needs no other
wiring. It is a soft, endless precision tax that pairs with rising ball speed to create
the "get good or lose faster" ceiling.

### Weight Heat only in the run score

In `result()`, score becomes `actsCleared*1000 + totalRoundsWon*100 + coins +
heatBonusScore * HEAT_SCORE_WEIGHT + (completed ? 250 : 0)` with `HEAT_SCORE_WEIGHT = 3`.
Coins, the HUD payout, and the `heatBonusScore` field itself are untouched, so the Heat
economy and existing Heat tests are unaffected; only the ranking score changes. This
promotes Heat to the dominant skill signal on the leaderboard using data the engine
already records.

### Bump the ruleset version

These changes alter deterministic simulation and settlement values, so
`GAME_RULESET_VERSION` is bumped. Version-bound sessions from the prior ruleset are
rejected by the existing replay-version check; no migration is needed and rollback is a
version and deploy revert.

## Risks / Trade-offs

- [Deep runs become unfair] → Every lever has a floor or cap (target ≤ 7, paddle ≥ 60%,
  predict ≤ 1) and the first rounds are untouched; tune constants after playtest.
- [Heat weight dominates the leaderboard] → 3x is a deliberate nudge, not a lock; coins
  and rounds still contribute and the weight is a single constant to retune.
- [Predictive AI diverges old replays] → Old traces are already ruleset-bound and
  rejected; new traces remain deterministic, which the replay test asserts.
