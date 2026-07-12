## Why

Paddleborn’s daily mode currently has a deterministic seed and named cards, but many rules are invisible or incomplete and therefore do not create the authored-feeling expeditions promised to players. Once core gameplay parity is restored, the daily mode needs clear court events, enemy behavior, contracts, rewards, and leaderboard outcomes that are understandable during play.

## What Changes

- **Prerequisite**: Begin implementation only after `restore-core-game-parity` has passed its desktop and narrow-mobile acceptance checks.
- Complete the deterministic UTC-date expedition generator so every player in r/paddleborn receives the same ordered three-act run without a cron job.
- Implement visible and telegraphed arena rules: Rune Bumpers, Warp Gates, Gravity Well, and Storm Court. A rule must have an on-court representation and a predictable player-facing effect, not an invisible random state change.
- Implement distinct enemy archetypes: Warden, Splitter, and Hexer, each with readable cues and behavior that changes the opponent encounter.
- Implement and explain contracts: Relic Hunter, Survivor, Speed Clear, and Glass Cannon. Contracts must visibly track progress and distinguish bonus-only failure from Glass Cannon’s fail-fast condition.
- Complete server-authoritative daily run rewards, first-clear tracking, personal-best handling, short daily-clear streaks, and subreddit-scoped daily leaderboards.
- Validate every daily settlement by replaying a fixed-tick input trace from the server-issued seed; client-reported scores, rewards, acts, and contract outcomes are not authoritative.
- Add expedition result screens that explain which acts, contracts, rewards, personal bests, achievements, and leaderboard changes were earned.
- Verify deterministic output, reward idempotency, and the visible/interactive behavior of each initial card type.

## Capabilities

### New Capabilities

- `daily-expedition-generation`: Versioned deterministic date-seed generation and three-act assembly for the r/paddleborn installation.
- `daily-arena-rules`: Visible, telegraphed, and deterministic court-rule behavior for the initial arena-rule pool.
- `daily-enemy-archetypes`: Readable opponent behaviors for Warden, Splitter, and Hexer.
- `daily-contracts`: Contract objectives, progress UI, success/failure semantics, and rewards for the initial contract pool.
- `daily-rewards-and-rankings`: Validated daily reward settlement, first clear and personal-best rules, streak progression, daily sorted-set leaderboard, and result presentation.
- `daily-expedition-verification`: Deterministic generation, server idempotency, and per-card behavior checks.

### Modified Capabilities

None — the repository has no archived baseline specs; this change establishes the delivery contract for the daily experience.

## Impact

- **Client**: Daily act renderer, run engine card lifecycle, progress HUD, and results/leaderboard scenes.
- **Server**: Start-run payload, submission validation, Redis first-clear/personal-best/streak/leaderboard transactions.
- **Shared**: Daily card definitions, seeded RNG contracts, reward caps, and achievement criteria.
- **Dependencies**: Devvit Redis and Hono only; no scheduler, external service, realtime system, or payment flow.
- **Scope boundary**: This change improves daily-only gameplay. It does not redesign standard runs, multiplayer, notifications, or cross-subreddit leaderboards.
