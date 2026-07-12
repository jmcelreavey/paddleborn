## Context

Paddleborn is being rebuilt from the DevHub React/canvas easter egg into a single-subreddit Devvit game. The old game already proves the core loop: win Pong rounds, draft perks, gather coins, and improve a persistent loadout. The rebuild must work primarily on mobile, retain the complete current inventory, and add a daily competitive reason to return without external infrastructure.

The Devvit Phaser template provides a Phaser WebView client and a Hono server. Devvit Redis is scoped to the r/paddleborn installation, which is exactly the desired leaderboard boundary. App requests are stateless and client code cannot be trusted with rewards or persistent state.

## Goals / Non-Goals

**Goals:**

- Make each daily challenge feel like a distinct mini-expedition, not normal Pong with different multipliers.
- Keep all day generation deterministic from a UTC date without a scheduler or stored daily seed.
- Keep the gameplay simulation local and responsive while the server owns rewards, inventory, achievements, and leaderboards.
- Make art replaceable without tying game rules to Phaser texture assets.
- Ship all current inventory and mechanics in the first release.

**Non-Goals:**

- Perfect anti-cheat through server replay simulation.
- Infinite procedural content, live multiplayer, cross-subreddit rankings, payments, notifications, or logged-out play.
- A general-purpose level editor or arbitrary modifier framework.

## Decisions

### Daily challenges are three-act expeditions

Each UTC date maps to a stable seed. A small seeded PRNG selects a fixed daily expedition from hand-authored cards:

```
date → seed → [arena rule, enemy archetype, contract] x 3 acts
```

An act ends after a fixed number of round wins. The selected cards change the qualitative rules of a court, not just its numeric tuning. The deterministic PRNG also drives creature, power-up, perk-offer, and AI variation order for the daily mode.

The first-release card pool is intentionally finite and readable:

| Card type       | Initial cards                                       | What changes                                                        |
| --------------- | --------------------------------------------------- | ------------------------------------------------------------------- |
| Arena rule      | Rune Bumpers, Warp Gates, Gravity Well, Storm Court | Ball trajectory, collision space, or timed court event              |
| Enemy archetype | Warden, Splitter, Hexer                             | AI shield cadence, extra-ball behavior, or a telegraphed disruption |
| Contract        | Relic Hunter, Survivor, Speed Clear, Glass Cannon   | Additional objective and completion condition/reward                |

Rules must be implemented as explicit game components with a common lifecycle (`startAct`, `update`, `onBallHit`, `onRoundEnd`, `render`), rather than scattered conditionals in the Pong simulation. That is the minimum boundary that lets new cards be added and visuals changed without revisiting the game loop.

**Alternatives considered:**

- Numeric modifiers only: cheap but repetitive; rejected.
- Fully random physics and arbitrary stacked effects: more surprising but difficult to learn, balance, validate, and support; rejected.
- Hand-authored daily schedules: more control but requires an operations workflow; rejected for v1.

### Rewards prioritize completed play, not attendance

A server submission awards the run's earned coins only after basic validation. A daily expedition adds:

- Completion coins for finishing an act/run.
- Contract bonus for satisfying that act's objective.
- One first-clear bonus per player per UTC day.
- Personal-best bonus when the submitted daily score exceeds the player's previous score for that date.

The leaderboard itself awards rank and visibility only. It does not promise moderator-managed Reddit flair or a top-ten reward that creates ongoing support work.

### Short streaks; broad achievements

Daily clear streaks increment only after an eligible daily submission and reset when the previous clear was before yesterday. Win streaks are run-local and reset on game over.

Streak achievement thresholds are deliberately short: daily clears at 2, 3, and 7 days; in-run wins at 3, 5, 8, and 12 rounds. The rest of the achievement catalogue rewards play variety:

| Area        | Examples                                                                            |
| ----------- | ----------------------------------------------------------------------------------- |
| Progression | first win, rounds 5/10/20, coin hoard, max upgrades                                 |
| Combat      | no-damage round, multiball uses, creature hits, shield breaks                       |
| Pet mastery | win a run with each pet, use each pet ability a fixed number of times               |
| Collection  | complete each cosmetic family and full inventory                                    |
| Daily       | first clear, clear each arena rule, clear each enemy archetype, contract specialist |
| Hidden      | Glass Hero, speed clear, unusual perk combinations                                  |

Achievement icons are visual data associated with achievement definitions. They use the same render adapter as other game art, so procedural placeholders can later become texture atlas frames without changing unlock logic.

### Phaser owns presentation; shared definitions own rules

The client is split into Phaser scenes for boot/preload, home/shop, run, perk draft, result, leaderboard, and trophy wall. Pure TypeScript definitions hold item metadata, perks, daily cards, achievement criteria, and seeded-random helpers. Phaser-specific rendering is kept behind entity/card renderers. This permits initial procedural graphics while preserving a single replacement point for each visual.

The run scene owns real-time input, physics, and presentation. The server does not receive paddle movement or frame events; mobile latency would make that unpleasant and a full deterministic replay is disproportionate to the stakes.

### Familiars are original, visual-first mascots

The three pet slots are replaced by original 8-bit familiars: Mossbit (time pool), Wispit (helper ball), and Cindlet (ball acceleration). A familiar is a persistent court companion, not only an ability selector: it follows beside the player paddle, has idle and rally-reaction animations, and performs a distinctive ability animation.

Shop cards show a looping familiar preview before its name and ability. The same semantic familiar asset key supplies the shop preview, HUD portrait, court companion, and trophy art. Each familiar definition owns an `id`, display name, ability identifier, and preview asset key; gameplay uses only the ability identifier.

**Alternative considered:** reusing turtle, bat, and dragon names. Rejected because original silhouettes and names give cosmetic purchases a visual identity.

### Server validation is bounded sanity validation

Starting a run returns the authenticated player profile, date seed, daily expedition, and a short-lived run identifier. Submitting a run requires that identifier and reports the reached act/round, score, elapsed duration, claimed contract completion, and aggregate event counters.

The server validates identity, one active run at a time, elapsed-time plausibility, maximum possible reward/score for the expedition, one first-clear award per day, and monotonic personal-best/leaderboard updates. Redis transactions protect coin spending and reward updates.

**Alternative considered:** deterministic input-log replay. It is stronger but requires fully deterministic browser physics, input logging, versioned simulation rules, and replay infrastructure. Start with bounded validation and add replay validation only if cheating materially harms the subreddit.

### Redis stays compact and subreddit-scoped

Use a stable profile hash keyed by Reddit user ID, daily sorted sets keyed by UTC date, and per-day profile metadata rather than unbounded standalone keys. Persist achievement IDs and cosmetic IDs as compact JSON arrays in the profile. Cap leaderboard reads to the displayed range. No scheduler is required because all daily keys include their date; old leaderboard keys can expire on write or be retained within a documented small window.

## Risks / Trade-offs

- [Daily cards become a second game] → Start with four arena rules, three enemy archetypes, and four contracts; each card must modify an existing ball/paddle/AI system before adding new entity types.
- [Server validation misses sophisticated cheats] → Cap rewards, validate session timing and state transitions, and keep leaderboard score separate from coin awards. Revisit replay validation from observed abuse, not speculation.
- [A busy WebView makes touch play unreliable] → Use left-side drag for paddle placement and two large right-side action buttons; test on real mobile Reddit clients before broad content work.
- [Redis profile writes conflict] → Use transactions for purchases, daily rewards, and achievement unlocks; use atomic sorted-set updates for leaderboard scores.
- [Procedural placeholders linger] → Define asset keys and renderer interfaces before drawing; no game rule reads a color or Phaser texture directly.
- [Too many v1 cosmetics obscure the core] → Implement every existing item as requested, but unlock and shop presentation can be data-driven rather than bespoke UI per item.

## Migration Plan

1. Scaffold from the official Devvit Phaser template in this repository; the DevHub easter egg remains untouched.
2. Deploy privately to r/paddleborn with a fresh Redis namespace and playtest on mobile.
3. Seed starter inventories server-side for new profiles and validate reward caps before publishing.
4. Roll back by disabling or unpublishing the Devvit app. No migration or rollback of the existing DevHub localStorage save is required.

## Open Questions

- Should an expedition have three acts of one round each, or three acts containing several rounds? The recommended first tuning target is three acts with escalating two-round, two-round, and boss-round structures.
- Are contracts fail-fast (the daily run ends when failed) or bonus-only? Recommended: bonus-only except Glass Cannon, so unfamiliar rules do not waste a whole run.
- Should standard runs also use arena cards, or are cards daily-only at launch? Recommended: daily-only first so the evergreen run remains an approachable upgrade loop.
