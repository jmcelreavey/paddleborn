## Context

The client renders most actors every frame with `Phaser.GameObjects.Graphics` primitives. The game uses a fixed `800x500` logical canvas with `FIT`, but does not enable pixel-art sampling, round rendered positions, or control renderer resolution. This produces soft full-screen scaling and leaves no useful frame model for expressive weapons or familiars.

## Goals / Non-Goals

**Goals:**

- Establish a coherent custom 8-bit visual system with crisp output at Reddit iframe and full-screen sizes.
- Make equipment and familiars recognizable by silhouette and motion, not color alone.
- Make animation communicate gameplay events without obscuring the ball or controls.
- Keep splash loading small and preserve mobile performance.

**Non-Goals:**

- No third-party sprite pack, rendering framework, 3D layer, mechanics changes, or server work.
- No large art pipeline or runtime procedural asset editor.
- No animation that changes collision geometry or replay behavior.

## Decisions

### Build a tiny custom indexed-color atlas

Create source sprites on an 8-pixel grid with one shared outline color, a court-neutral palette, and item-specific accent ramps. Store a small number of PNG atlases under `public/assets/game/` with adjacent JSON frame data loaded by Phaser. Generate repetitive atlas composition with a checked-in Node script, but keep authored pixel matrices/data in source control.

This is preferable to a generic sprite library because the catalogue is small and identity depends on each weapon and familiar reading as part of the same game. Continuing with runtime `Graphics` shapes was rejected because it cannot provide authored contact poses efficiently.

### Separate simulation actors from presentation actors

`RunScene` will maintain Phaser sprites that mirror shared-engine positions. Engine state remains authoritative; scene-only animation state responds to contacts, scores, damage, thresholds, and familiar activation. Collision boxes never depend on sprite frame dimensions.

### Use event deltas instead of a new event bus

The scene compares current and previous render snapshots to trigger strike, cheer, activation, score, and damage animations. Collection removal is the narrow exception: the engine exposes a bounded presentation-only drain so expiry and serve resets cannot masquerade as pickup collisions. Replay outcomes remain unchanged.

### Fix sharpness at the renderer and CSS layers

Enable Phaser `pixelArt`, `antialias: false`, and `roundPixels`. Apply `image-rendering: pixelated` to the canvas and size it through existing `FIT` behavior. Use device resolution carefully rather than increasing the logical simulation size. Integer scaling is preferred where space permits; fractional fit remains available on narrow screens to prevent clipping.

### Give each familiar a fixed perch and three states

Familiars sit in a bottom court-side perch away from the player collision lane. Mossbit has a slow breathing/sprouting idle, a leaf-burst cheer, a wilted miss, and a widening time-pool activation. Wispit has a flickering orbit idle, a looping victory spin, a dim droop, and a splitting activation. Cindlet has a coal-pop idle, a flame-hop cheer, a smoking sulk, and a brief ignition surge. Reduced-motion mode uses readable static key frames and flashes instead of loops.

### Animate abilities through the equipped weapon

Each weapon adds two authored frames beyond its strike cycle: a slow-mode channel and a familiar-ability cast. The Iron Sword braces, Mithril Blade leaves a narrow afterimage, Battle Axe slams, War Hammer pulses, Arcane Staff channels from its crystal, and Golden Sword throws a broad arc. These are presentation-only responses to existing inputs.

### Make pickups roaming critters

Power-ups and creatures use three frames: roaming idle, happy activation, and angry activation. Their displayed sprite wanders within a few pixels of the authoritative collision position, preserving replay geometry. Helpful effects react happily when collected; hostile Demon and Blob effects react angrily before disappearing.

### Redesign hierarchy without adding UI systems

Use one bitmap font treatment, hard-edged panels, limited palette ramps, and state-color tokens. Keep critical HP, score, Heat, contract, SLOW, and PET information visible at all times. Menus and results reuse the same panel/button primitives; no component framework is added.

### Present navigation as a living fantasy tome

Home and shop share an original open-book shell built from crisp Phaser primitives and repository-owned icon frames. The shell uses a dark leather cover, brass corners, parchment pages, a central stitched spine, page-edge shadows, and bookmark tabs. It borrows the interaction grammar of fantasy-book RPG menus without copying the linked commercial pack.

The home spread places adventure choices on the left page and today's expedition plus equipped loadout on the right. The shop uses category bookmarks, a six-slot item grid on the left page, and a selected-item detail page with animated preview, ownership, price, description, and one contextual action. Existing catalog sizes fit one spread, so pagination is deliberately omitted until a category exceeds six items.

Page changes use a short center-out parchment sweep when motion is allowed and an instant redraw under reduced motion. All actions remain reachable by pointer, touch, and the existing keyboard focus model.

### Increase authored sprite detail and motion variety

Keep the atlas generator but raise its capacity and replace shared geometric templates with item-specific silhouettes, highlights, material details, and animation poses. Weapons retain the existing logical collision rectangle while their sprites use distinct strike motion: blades sweep, shields thrust, hammers compress and rebound, lances jab, and magical weapons cast. Roaming critters use species-specific bodies rather than one of four generic templates.

Achievement badges use explicit symbols tied to their requirements: round numerals, coin stacks, shields, familiar portraits, collection objects, calendars, flames, contracts, and speed marks. Deterministic hash decoration is removed.

### Generate adaptive chiptune audio at runtime

Use the native Web Audio API through one client audio director, avoiding downloaded or licensed audio. Music starts only after a user gesture, uses short pulse/triangle/noise voices, and raises tempo plus melody/percussion layers across four intensity tiers derived from run progress and Rally Heat. Paddle materials receive distinct contact timbres; score, damage, critter, familiar, and UI actions receive bounded effects. The director stops timers and voices on scene changes and exposes a persistent mute toggle.

### Paginate expanded catalogs inside the book

Add four paddles, four balls, four courts, and three familiars. Categories remain six slots per page; page arrows and a page counter appear only when needed. Changing pages uses the improved multi-strip parchment turn and preserves the selected category. No virtualized list or scrolling dependency is added.

### Improve responsive presentation without distortion

Raise renderer resolution for crisp text on high-density/full-screen displays. Keep gameplay's fixed aspect ratio, but fill unused mobile viewport space with the game's leather-and-rune backdrop rather than black bars. The narrow book layout remains zoomed and single-page; it must not stretch the canvas non-uniformly.

## Risks / Trade-offs

- [Atlas work expands endlessly] -> Ship the existing catalogue only and define explicit frame budgets per actor.
- [Effects hide gameplay] -> Reserve effects outside the ball lane, cap particles, and keep hit-stop below 70ms.
- [Fractional mobile scaling still softens pixels] -> Prefer sharp nearest-neighbor sampling and test representative narrow widths; never crop controls to force integer scale.
- [Animation harms accessibility] -> Honor reduced motion and avoid rapid full-screen flashes.
- [Asset load slows inline view] -> Load game atlases only from `game.html`; keep `splash.html` unchanged.
- [Book ornament reduces readability] -> Keep decoration outside text columns and retain high-contrast ink on parchment.
- [Audio is blocked before interaction] -> Queue no notes until the first pointer or keyboard gesture successfully resumes the audio context.
- [Expanded catalog overwhelms the book] -> Keep six items per spread and show explicit page navigation only for larger categories.

## Migration Plan

1. Add sharp renderer settings and shared visual tokens.
2. Introduce atlases actor-by-actor behind existing asset keys.
3. Replace run actors and feedback, then migrate supporting scenes.
4. Remove superseded procedural actor drawing after screenshot acceptance.
5. Roll back by restoring the procedural render helpers; no persisted data changes.
