## Why

The existing Paddleborn game is a React/Canvas roguelite Pong embedded as a Konami code easter egg in the DevHub dashboard. It works but is trapped in a single web app with localStorage persistence, no social features, and no distribution channel. Rebuilding it as a Devvit app on Reddit's platform gives it a native home, server-authoritative state, daily engagement hooks, and access to Reddit's community distribution — turning a hidden toy into a standalone community game.

## What Changes

- **New project**: Phaser 4 game running inside a Devvit WebView post, deployed to a dedicated subreddit (r/paddleborn)
- **Core gameplay ported**: Paddle/ball/AI mechanics, weapon sprites, power-ups, creatures, original 8-bit familiar mascots (Mossbit/Wispit/Cindlet), perk drafts, and HP-based round progression — all rewritten from React/Canvas to Phaser scenes
- **Server-authoritative state**: All persistence moves from client `localStorage` to Devvit Redis. Client is a dumb renderer; server validates results and holds coins, inventory, upgrades, streaks, and achievements
- **Daily seeded challenge**: Deterministic seed derived from the date assembles a three-act expedition from curated arena rules, enemy archetypes, and contracts. Numeric tuning supports these rules but is not the primary source of variety. No cron job needed. Same expedition for all players in the subreddit
- **Daily leaderboard**: Redis sorted set per day, scoped to the single subreddit installation. Top scores visible in-game
- **Reward tiers**: Server-awarded coins for completed runs, contract completion, first daily clear, and personal bests. Daily clears also advance a short daily streak; leaderboards remain competitive rather than a source of Reddit flair
- **Dual streak system**: Daily clear streak (consecutive calendar days with a completed daily run) and win streak (consecutive rounds within a run). Achievements use short, credible thresholds rather than month-scale attendance requirements
- **Achievement system**: ~25 achievements across progression, combat, collection, daily challenges, pet mastery, and hidden categories. Each rendered as a pixel-art icon in a trophy wall
- **Full inventory ships in v1**: All 6 paddle skins, 5 ball skins, 5 court skins, 3 original familiar mascots, 3 upgrades, 7 perks
- **Mobile-first touch controls**: Touch drag for paddle movement, tap for pet ability
- **Art assets swappable**: All sprites drawn via Phaser Graphics (procedural) but structured so any sprite can be replaced with a texture atlas later without touching game logic
- **Login required**: No logged-out player support in v1 — simplifies identity to Reddit username

## Non-Goals

- Live multiplayer or friend rooms
- Payments or in-app purchases
- External services (no Fly, Cloudflare, or third-party backends)
- Notifications (v2)
- Blob storage (Redis is sufficient)
- Logged-out player support (v2)

## Capabilities

### New Capabilities

- `game-core`: Phaser-based pong gameplay — paddle/ball physics, AI opponent, power-ups (grow/multiball/slowmo/shield/heart), creatures (ghost/demon/fairy/blob), original familiar mascots (Mossbit/Wispit/Cindlet) with active abilities and animated visual presence, perk draft system between rounds, HP and round progression, procedural pixel-art rendering, sound synthesis, touch and mouse input
- `daily-challenge`: Deterministic date-based seed generation, three-act expedition assembly from curated arena rules, enemy archetypes, and contracts, daily leaderboard via Redis sorted set, server-awarded completion/contract/personal-best rewards, and daily clear tracking without a scheduler
- `progression-system`: Persistent player state — coins, inventory (paddles/balls/courts/familiars), equipped items, upgrades (startHp/coinBoost/powerupFreq), perk levels, dual streak tracking (daily clear + in-run win streak), achievement tracking (~25 achievements across progression/combat/collection/daily/familiar-mastery/hidden categories), shop/equip flow
- `server-authority`: Hono API routes on Devvit server, Redis data model (user profiles hash, daily leaderboards sorted sets, daily seed strings, attempt tracking), server-side score validation (sanity checks against theoretical max), Reddit identity integration (`reddit.getCurrentUsername()`), subreddit-scoped data isolation

### Modified Capabilities

None — this is a greenfield project.

## Impact

- **New repo structure**: Devvit Phaser template scaffolded (`npm create devvit@latest --template=phaser`), TypeScript throughout
- **Dependencies**: Phaser 4.2.0, Hono, Vite, `@devvit/web`, `@devvit/start`, `@devvit/redis` — all provided by the template
- **Deployment**: Devvit CLI (`devvit upload` + `devvit publish`) to a single subreddit
- **No external infra**: No databases, servers, or services outside Devvit's managed platform
- **Existing game**: `KonamiPong.tsx` in devhub-private remains untouched — this is a parallel rebuild, not a migration
