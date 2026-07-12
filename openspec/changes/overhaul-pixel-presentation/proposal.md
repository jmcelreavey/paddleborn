## Why

The game mechanics are readable and stable, but the presentation still looks like debug geometry: weapons barely differ, paddles do not react to play, familiars float beside the paddle without personality, and full-screen scaling blurs the court. Paddleborn needs a coherent custom pixel-art identity that makes equipment, companions, impact, and game state immediately legible.

## What Changes

- Replace anti-aliased vector-style rendering with crisp pixel-art rendering and integer-friendly scaling where the viewport allows it.
- Create a small custom sprite atlas in-repo for every paddle weapon, ball, familiar, power-up, creature, and common impact effect; do not add a generic sprite library.
- Give each paddle weapon a distinct silhouette, idle pose, strike animation, contact frame, and short recovery.
- Give every weapon its own visual response to slow mode and familiar abilities rather than reusing one generic skill animation.
- Move the equipped familiar to a dedicated court-side perch and give Mossbit, Wispit, and Cindlet unique idle, cheer, sad/miss, and activated animations.
- Recast power-ups and creatures as small roaming court critters with distinct silhouettes and happy or angry activation reactions.
- Add restrained arcade feedback for scores, damage, Rally Heat thresholds, contracts, and familiar activation using sprite flashes, hit-stop, particles, and screen motion.
- Redesign the run HUD and scene framing as a compact 8-bit game interface while preserving all existing controls and gameplay information.
- Apply the visual language consistently to home, draft, result, leaderboard, trophy, and shop/equipment surfaces.
- Give every achievement a unique pixel badge and make trophies selectable to explain their unlock condition and current status.
- Rebuild the home menu and shop as an original fantasy-book interface with leather framing, parchment pages, bookmark navigation, item grids, animated previews, and page-turn transitions.
- Replace coarse actor shapes with more detailed, semantically authored pixel art and multi-frame weapon motion such as sword sweeps, shield thrusts, hammer impacts, and spell casts.
- Replace abstract achievement runes with badges that depict each achievement's actual objective.
- Expand paddles, balls, courts, and familiars, and paginate categories inside the book when they exceed one six-slot spread.
- Add original synthesized sound effects and adaptive chiptune music whose tempo and layers intensify with rounds and Rally Heat.
- Improve full-screen text rendering and fill unused mobile space with a responsive, themed presentation shell without stretching gameplay.
- Add screenshot-based desktop and narrow-mobile acceptance checks for sharpness, readability, animation state, and safe control placement.

## Capabilities

### New Capabilities

- `pixel-rendering-pipeline`: Crisp scaling, sprite generation/loading, palette rules, and reusable animation/effect primitives.
- `animated-game-actors`: Distinct animated paddle weapons, balls, creatures, power-ups, and three uniquely behaving familiars.
- `arcade-interface-redesign`: Cohesive court framing, HUD hierarchy, menus, drafts, results, and responsive presentation.
- `adaptive-game-audio`: Gesture-safe synthesized music, gameplay sound effects, intensity progression, mute control, and lifecycle cleanup.
- `presentation-verification`: Repeatable sharpness, motion, accessibility, desktop, and narrow-mobile visual checks.

### Modified Capabilities

None - existing mechanics and API contracts remain unchanged.

## Impact

- **Client**: Phaser configuration, preload pipeline, render helpers, all scenes, input feedback, and static assets.
- **Shared/server**: No gameplay, replay, reward, API, or Redis changes.
- **Dependencies**: Phaser only; custom assets and animations live in the repository. The linked commercial Fantasy Book UI pack is reference material only and is not copied or bundled.
- **Scope boundary**: No 3D rendering, dynamic skin editor, downloadable assets, licensed sound pack, or live-service audio.
