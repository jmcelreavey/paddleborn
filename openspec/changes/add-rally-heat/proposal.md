## Why

Rallies currently have little escalating tension: a long exchange plays much like a short one until it ends. A compact Rally Heat meter makes successful returns visibly more valuable while making the ball faster, giving players a clear risk/reward choice without adding a new mode, currency, or persistence system.

## What Changes

- Add a per-rally Heat meter that increases on each player paddle return and resets whenever the point ends.
- Apply bounded Heat-based score and coin bonuses when the player wins a rally.
- Increase ball speed in visible Heat bands so longer rallies become harder before their reward is paid.
- Render the current Heat level, next threshold, and active reward multiplier in the in-run HUD.
- Include Heat-derived rewards in the deterministic shared engine so client play and daily replay settlement agree.

## Capabilities

### New Capabilities

- `rally-heat`: Per-rally escalation, risk/reward payouts, deterministic settlement, and visible Heat feedback.

### Modified Capabilities

None — the repository has no archived baseline specs; this change adds a focused gameplay capability.

## Impact

- **Shared**: `RunEngine` state, scoring, and deterministic replay result derivation.
- **Client**: Run HUD and result presentation.
- **Server**: Daily replay settlement consumes the engine-derived Heat rewards without a new API or Redis data model.
- **Dependencies**: None.
- **Scope boundary**: No new cards, progression tracks, currencies, run modes, or persistent Heat state.
