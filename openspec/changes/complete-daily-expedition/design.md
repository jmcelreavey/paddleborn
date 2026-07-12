## Context

The daily mode has a deterministic seed but currently accepts client-supplied score, rewards, act progress, and contract claims. That invalidates server-authoritative rewards and leaderboards. Daily cards are also mechanically present but visually unclear.

## Goals / Non-Goals

**Goals:**

- Replay daily runs from a server-issued seed and client input trace before awarding rewards or rankings.
- Make submission idempotent under concurrent requests.
- Make each arena rule, enemy archetype, and contract visible and trackable in the run UI.

**Non-Goals:**

- Perfect proof that a human, rather than a script, played the trace.
- Realtime simulation, multiplayer, or external anti-cheat services.
- Changing standard-run rewards in this change.

## Decisions

### Server replays input, not client results

The deterministic run engine moves to shared code so both the Phaser client and Devvit server use the same simulation. The client records compact input changes: paddle target, familiar activation, slow-mode transitions, and perk choices, each at a fixed simulation tick. The server replays the trace at the same fixed timestep, derives reached act/round, coins, counters, contract completion, and score, and ignores client-reported result fields for daily rewards and leaderboard writes.

An optimal fabricated trace can still play the game perfectly; it cannot claim impossible score, coins, acts, or contracts. That is the intended bounded anti-cheat level.

### Claim each run atomically

The server atomically claims a run ID before settlement using a Redis single-writer marker. A duplicate request returns the previously stored settlement response when available, and never awards coins twice. Failed validation removes no profile state and never writes a leaderboard entry.

### Daily cards must announce and render themselves

Arena rules expose render state: Rune Bumpers render two on-court bumpers, Warp Gates render paired gates, Gravity Well renders a field, and Storm Court telegraphs its next strike. Enemies render a readable shield, split cue, or hex cue. Contracts show progress next to the HUD.

## Risks / Trade-offs

- [Shared engine couples client and server builds] → Keep it pure TypeScript with no Phaser imports; rendering remains client-only.
- [Long traces increase payload size] → Store only state changes, cap run duration and event count, and replay at fixed 60Hz.
- [Replay differs after a rules change] → Include ruleset version in sessions and reject unsupported versions.
- [Concurrent settlement] → Claim the run before any profile or leaderboard mutation and persist the result response for retries.

## Migration Plan

1. Move the pure run engine to shared code without changing its deterministic behavior.
2. Add trace capture and replay validation for daily mode.
3. Turn on server-derived daily rewards and rankings only after replay tests pass.
4. Retain existing profile and leaderboard keys; no data migration is required.

## Open Questions

- None for the initial replay design. A later replay viewer is optional and not required for settlement.
