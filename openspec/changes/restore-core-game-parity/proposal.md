## Why

The current Phaser build is a functional and visual regression from the DevHub Konami Pong game: normal scoring can stall, the fixed-coordinate UI is clipped on mobile, controls and the aim arrow are missing, effects are incomplete, and large parts of the inventory and presentation are absent. The game needs a proven playable baseline before daily-expedition work adds more systems on top of it.

## What Changes

- Restore correct side scoring, paddle collision, shields, power-up effects, creatures, familiar abilities, perk drafts, coins, and round progression from `devhub-private/dashboard/components/KonamiPong.tsx` into the Phaser run engine.
- Restore desktop keyboard and pointer behavior alongside mobile touch controls, without making the desktop or mobile control scheme a degraded fallback for the other.
- Use one fixed logical game viewport and responsive fit scaling so every scene, court, HUD element, and action control remains visible and usable on narrow mobile Reddit WebViews.
- Restore the bounce-aware aim arrow that previews the player’s outgoing ball direction.
- Restore visual readability and item differentiation: court grid/line/backdrop, weapon-shaped paddles, ball trails, type-specific power-ups and creatures, and distinct animated familiar silhouettes.
- Complete the v1 shop and equipment paths for all six paddle skins, five ball skins, five court skins, three familiars, and three upgrades.
- Remove Devvit/Phaser template leakage, including the literal `"<% name %>"` post title and template browser title.
- Add explicit parity verification: scripted run-engine checks and reviewed desktop plus narrow-mobile screenshots against the DevHub reference before the change is complete.

## Capabilities

### New Capabilities

- `core-gameplay-parity`: Correct Phaser implementation of the established Pong run loop, including scoring, physics, effects, controls, aim preview, perks, creatures, and familiars.
- `responsive-game-layout`: Fixed-aspect Phaser presentation that fits within desktop and mobile WebViews without clipping interactive controls or game content.
- `inventory-and-shop-parity`: Full persistent cosmetic and upgrade inventory, purchase, equip, and preview flows for the original v1 catalogue.
- `game-presentation-parity`: Distinct, readable render treatments for courts, weapons, balls, power-ups, creatures, and original 8-bit familiars.
- `parity-verification`: Automated engine checks and repeatable visual acceptance evidence tied to the DevHub reference behavior.

### Modified Capabilities

None — the repository has no archived baseline specs; this change establishes the corrective contract.

## Impact

- **Client**: `RunEngine`, Phaser scene layout/input, rendering helpers, game configuration, and shop scenes.
- **Server**: Fixed post branding only; Redis schema and daily API contracts remain unchanged.
- **Reference**: The existing `KonamiPong.tsx` is the behavior and presentation baseline, not code to copy directly.
- **Dependencies**: No new packages or external services.
- **Delivery gate**: `complete-daily-expedition` must not begin implementation until this change’s behavior and mobile visual checks pass.
