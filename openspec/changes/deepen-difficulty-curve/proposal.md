## Why

Standard runs plateau. Every round is first-to-three regardless of how deep the run
is, and the only AI difficulty lever — random aim error — bottoms out around round
twelve (`aiError` floors at 15). Past that point the court stops getting harder in
any way a skilled player can feel, so a competent player can rally almost forever and
the endless mode offers weak competition. The daily leaderboard also under-rewards
skilled play: grinding rounds outscores winning tense, high-Heat rallies.

This change deepens the curve so mastery keeps mattering: rounds ask for more points
as the run goes deep, the AI keeps sharpening after its aim error floors, the player's
paddle tightens under sustained pressure, and Rally Heat carries real weight on the
leaderboard.

## What Changes

- Scale the points required to win a round with run depth, keeping the first rounds at
  three so the early game and existing pacing are unchanged.
- Add a second AI lever — predictive interception — that ramps in after aim error
  floors, so the collector keeps improving deep into a run instead of plateauing.
- Add an endurance factor that gradually shrinks the player paddle in deep runs,
  raising the skill ceiling without ever fully closing the gap.
- Weight Rally Heat more heavily in the deterministic run score so sustained,
  risky rallies out-rank round grinding on the daily leaderboard.

## Capabilities

### New Capabilities

- `difficulty-curve`: Depth-scaled round targets, a non-plateauing AI, endurance paddle
  pressure, and Heat-weighted scoring — all deterministic and replay-safe.

### Modified Capabilities

None archived — this adds a focused tuning capability over the existing `RunEngine`.

## Impact

- **Shared**: `RunEngine` derived-stat refresh, AI targeting, round-win threshold, and
  the replay result score formula. New tuning constants in `constants.ts`.
- **Client**: No new UI; the run HUD already reads `pointsNeeded` and paddle size from
  the snapshot.
- **Server**: Daily settlement replays the same engine, so scores reflect the new
  weighting with no API or Redis change.
- **Ruleset**: Deterministic simulation and score change, so `GAME_RULESET_VERSION` is
  bumped; version-bound sessions from the prior ruleset are rejected as they are today.
- **Scope boundary**: No new cards, currencies, modes, perks, or persisted state.
