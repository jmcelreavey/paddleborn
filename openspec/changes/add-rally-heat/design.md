## Context

`RunEngine` already owns deterministic paddle collisions, point resolution, coin awards, and replay results. A player return currently changes ball direction but does not carry meaningful value into the eventual point, so long rallies lack an escalating decision beyond survival.

## Goals / Non-Goals

**Goals:**

- Make each player paddle return increase a capped per-rally Heat counter.
- Make long rallies visibly faster and pay more only when the player scores the point.
- Keep Heat state, payouts, and replay outcomes deterministic.
- Show current Heat, the next band, and the active payout multiplier in the existing run HUD.

**Non-Goals:**

- No persistent Heat, new currency, card, contract, perk, mode, server endpoint, or Redis key.
- No changes to familiar, arena-rule, or enemy behavior.
- No attempt to balance Heat independently for every daily card in this change.

## Decisions

### Use one capped counter per rally

`RunEngine` will store `rallyHeat` from `0` through `12`. A confirmed collision between a ball travelling toward the player and the player paddle increments it by one, including multiball returns. Any point ending resets it to zero before the next serve.

The counter belongs in the shared engine rather than client scene state so daily replay produces the same payouts. A per-ball counter was rejected because it makes multiball HUD and payout rules harder to understand without adding meaningful player choice.

### Use four visible bands with bounded speed and payout

At Heat `3`, `6`, `9`, and `12`, the HUD advances one band. Each band adds `5%` ball speed for the remainder of the rally and adds a `+25%` payout multiplier when the player wins the point, capped at `2x` at Heat 12. The regular point award is multiplied by the active payout multiplier, and its rounded difference is both the extra coin reward and the extra score contribution.

This uses existing point-award logic instead of a second reward currency or a separate score formula. Continuous per-return speed scaling was rejected because it is harder to read and can make fast balls unplayable before the cap.

### Apply speed on player returns and rewards on player points

On a player paddle collision, the engine applies the current band speed to the outgoing ball while preserving its angle. A Heat band affects only subsequent player returns, so crossing a threshold has a clear cause. On a player-scored point, the engine calculates and records the Heat bonus before clearing the counter. On a player-conceded point, the counter is simply cleared.

The render snapshot exposes `rallyHeat`, `rallyHeatBand`, and `rallyHeatMultiplier`. The result data exposes cumulative Heat bonus coins and score so the result scene and server settlement can explain the source without trusting client values.

### Treat the change as a ruleset version update

Because Heat changes deterministic simulation and settlement values, implementation will update `GAME_RULESET_VERSION`. Existing sessions are already version-bound and will be rejected by the current replay version validation. Rolling back means restoring the prior ruleset version and deployment; no data migration is necessary.

## Risks / Trade-offs

- [Heat makes late rallies too difficult] → Cap it at four bands and verify a deterministic long-rally engine test before tuning values.
- [Multiball builds Heat quickly] → Count actual player returns but retain the universal cap; tune the cap only if playtesting shows it dominates normal rallies.
- [HUD competes with daily contract information] → Use a compact horizontal meter adjacent to the existing run-status area, not another overlay.
- [Old clients submit a different trace] → The existing ruleset-version check rejects it before settlement.
