## Context

The Phaser rewrite currently type-checks but does not preserve the working DevHub game. The most severe regressions are architectural rather than cosmetic: a resize-mode viewport conflicts with fixed desktop coordinates, horizontal wall handling prevents normal scoring, and a replacement touch control scheme removed established desktop controls. The original `KonamiPong.tsx` is the behavioral and visual reference; it is not a source file to transplant into Phaser.

This repair deliberately pauses new daily-expedition work. A daily mode cannot be evaluated while normal Pong, mobile layout, and the full inventory are unreliable.

## Goals / Non-Goals

**Goals:**

- Restore a satisfying and recognizable version of the original game in Phaser.
- Keep a single, fixed coordinate system that fits safely in Reddit desktop and narrow mobile WebViews.
- Preserve both original desktop inputs and deliberate touch affordances.
- Make all current cosmetics and familiar mascots visibly distinct without adding an asset pipeline dependency.
- Establish automated and human sign-off gates that prevent a type-check-only completion claim.

**Non-Goals:**

- Redesign daily expeditions, server rewards, Redis data, or leaderboard behavior.
- Add new gameplay systems, assets, packages, multiplayer, or external services.
- Pixel-perfect reproduction of every canvas particle or sound before core playability is restored.

## Decisions

### Use the original logical court dimensions everywhere

The Phaser game uses one exported `800 × 500` logical viewport, matching the original `W` and `H`. Phaser scales that viewport with `FIT` and centers it within the available WebView. Scenes use shared layout constants or dimensions derived from the game scale, never bare `1024`, `768`, `900`, or `512` assumptions.

The court, HUD, and action controls live within that logical viewport. A narrow portrait WebView letterboxes the game rather than cropping it; a landscape WebView maximizes usable scale.

**Alternative considered:** continue using `RESIZE` and make every scene responsive independently. Rejected because it repeats the bug: game rules use a fixed court while scene elements silently move or disappear as the iframe changes size.

### Restore original input as the desktop baseline; add touch without replacing it

Desktop retains keyboard paddle movement, pointer movement anywhere over the court, left-click familiar activation, and held right-click slow mode. Touch moves the paddle by vertical drag and uses compact, in-bounds ability controls that do not cover the paddle or leave the visible viewport. Inputs share semantic engine operations (`setPaddleTarget`, `activateFamiliar`, `setSlowActive`) so input devices do not fork game rules.

**Alternative considered:** a desktop-like left-side touch control zone. Rejected because it made pointer control unexpectedly fail over most of the court and consumed too much mobile space.

### Port scoring and effects as rule behavior before visual polish

The engine evaluates top/bottom wall bounces, directional paddle collisions, power-up/creature collisions, then horizontal out-of-bounds scoring. It never reflects a normal ball at the scoring boundary. A scoring ball is removed/reset exactly once.

The repair restores the existing effect semantics: timed grow, multiball, timed global slowmo, shield, heart-to-coins at full HP, creature effects, local familiar time pool, familiar cooldowns, and coin multipliers. The aim preview is a pure read of incoming ball state and uses wall-bounce prediction; it does not influence physics.

### Keep procedural visuals, but render by type and semantic key

Use Phaser Graphics for the repair because the original already supplies pixel-grid and primitive drawing logic. Rendering gets type-specific metadata for courts, power-ups, creatures, weapons, balls, and familiars. The renderer selects visuals from asset keys and item/type metadata; the run engine exposes state, not colors or drawing instructions.

Initial familiar art must use three visibly distinct silhouettes: Mossbit, Wispit, and Cindlet. Shop preview, HUD portrait, and court companion reuse the same familiar renderer with different scale/animation context.

**Alternative considered:** add sprite sheets now. Rejected because it would delay restoring gameplay and makes a repair change depend on uncreated art assets.

### Treat every v1 inventory item as data-driven but visible

The shop lists every defined paddle, ball, court, familiar, and upgrade. It distinguishes owned, equipped, purchasable, and unaffordable states, and lets the player equip every owned cosmetic category. A scrollable or paginated shop is acceptable; silently slicing the catalogue is not.

### Require behavior checks and visual evidence

Run-engine tests cover scoring, shield consumption, all power-up effects, familiar ability outcomes, perk transition, and deterministic aim prediction. The repaired game is manually checked at desktop and narrow-mobile viewport sizes using a documented checklist. Captured evidence must show a full court, HUD, both action controls, and no clipped scene content.

## Risks / Trade-offs

- [The original file mixes rules and Canvas rendering] → Port behavior into the existing engine in small, tested pieces; keep drawing changes in renderer helpers.
- [Fixed 800×500 is small in portrait] → Fit and letterbox rather than crop; retain large touch targets in logical coordinates and test on a narrow viewport.
- [Restoring every visual delays expedition work] → Restore the existing visual language with primitives/pixel grids, not a new art production pipeline.
- [Parity becomes subjective] → Use explicit functional scenarios plus side-by-side screenshots against the original.
- [Current daily code depends on engine behavior] → Do not change server contracts; preserve the engine public snapshot/run interfaces where possible and defer new daily behavior to the follow-up change.

## Migration Plan

1. Preserve the current Devvit server and shared persistence work; do not reset or delete it.
2. Repair the client engine, scaling, input, rendering, and shop against the documented parity scenarios.
3. Run type-check and engine behavior tests, then capture desktop and narrow-mobile visual evidence.
4. Only after review accepts the evidence, begin `complete-daily-expedition`.
5. If a repair breaks Devvit integration, revert the targeted client change; the server schema needs no migration.

## Open Questions

- Does the Reddit mobile expanded view reliably permit landscape orientation, or must the 800×500 game remain playable letterboxed in portrait? The repair assumes portrait-safe fit and should verify against a real device before release.
- Which original particle and synthesized sound details are required for parity sign-off? Default: restore core feedback first, then match finer effects only where the comparison still feels materially worse.
