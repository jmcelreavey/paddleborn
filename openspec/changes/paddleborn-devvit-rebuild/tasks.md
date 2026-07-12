## 1. Project Scaffold

- [x] 1.1 Copy Devvit Phaser template into repo and configure for paddleborn / r/paddleborn
- [x] 1.2 Add shared TypeScript module layout (definitions, rng, types, render keys)
- [x] 1.3 Wire client API helper and replace template counter demo with Paddleborn init flow

## 2. Shared Game Definitions

- [x] 2.1 Port inventory catalogs (6 paddles, 5 balls, 5 courts, 3 familiars, 3 upgrades, 7 perks)
- [x] 2.2 Add daily expedition card definitions (arena rules, enemy archetypes, contracts)
- [x] 2.3 Add achievement definitions (~25) and reward/streak constants
- [x] 2.4 Implement seeded PRNG and daily expedition builder from UTC date + ruleset version

## 3. Server Authority

- [x] 3.1 Implement Redis profile model with starter inventory and atomic purchase/equip transactions
- [x] 3.2 Add authenticated run session issuance (standard + daily) with short-lived run IDs
- [x] 3.3 Add bounded run submission validation and atomic reward persistence
- [x] 3.4 Add daily leaderboard sorted sets, first-clear tracking, and streak updates
- [x] 3.5 Expose Hono API routes for profile, shop, runs, daily, leaderboard, and achievements

## 4. Game Core Client

- [x] 4.1 Implement asset-key render adapters (procedural placeholders for cosmetics and familiars)
- [x] 4.2 Build RunScene with paddle/ball physics, AI opponent, HP rounds, and mobile touch controls
- [x] 4.3 Add power-ups (grow, multiball, slowmo, shield, heart) and creatures (ghost, demon, fairy, blob)
- [x] 4.4 Add familiar court companions with Mossbit/Wispit/Cindlet abilities and animations
- [x] 4.5 Add perk draft scene between rounds with seeded offer generation

## 5. Daily Challenge

- [x] 5.1 Implement daily card lifecycle components (arena rules, enemy archetypes, contracts)
- [x] 5.2 Wire three-act daily expedition flow with act intro UI and contract tracking
- [x] 5.3 Connect daily run submission, rewards, and leaderboard display scene

## 6. Progression & Meta UI

- [x] 6.1 Build HomeScene with standard run, daily run, shop, and equipment flows
- [x] 6.2 Implement shop/equip UI with animated familiar previews
- [x] 6.3 Add trophy wall scene and achievement unlock feedback on result screen
- [x] 6.4 Add result scene showing coins earned, streaks, and navigation back to home

## 7. Verification

- [x] 7.1 Run TypeScript build/type-check and fix compile errors
- [x] 7.2 Smoke-test API route contracts and deterministic daily seed generation
