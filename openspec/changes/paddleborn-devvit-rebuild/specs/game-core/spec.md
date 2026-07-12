## ADDED Requirements

### Requirement: Mobile-first single-player Pong run

The game SHALL provide a single-player Pong roguelite run against an AI opponent. A player SHALL control the paddle through touch drag on mobile and pointer drag on desktop. The game SHALL expose large touch controls for the equipped pet ability and time-slow ability.

#### Scenario: Player starts a standard run

- **WHEN** an authenticated player selects a standard run
- **THEN** the game SHALL load their equipped inventory and upgrades and begin a single-player match against the AI

#### Scenario: Player moves the paddle on mobile

- **WHEN** the player drags within the designated paddle-control area
- **THEN** the paddle SHALL move vertically to the corresponding court position without requiring a keyboard

### Requirement: Core round mechanics

The game SHALL retain HP-based round progression, ball-and-paddle scoring, AI difficulty progression, power-ups, creatures, and an in-run coin total. The available power-ups SHALL include grow, multiball, slowmo, shield, and heart. The available creatures SHALL include ghost, demon, fairy, and blob.

#### Scenario: AI scores against an unshielded player

- **WHEN** a ball exits the player side while the player has no shield
- **THEN** the player SHALL lose one HP and the run SHALL end when HP reaches zero

#### Scenario: Player collects a multiball power-up

- **WHEN** a player-directed ball collides with a multiball power-up
- **THEN** the game SHALL create additional balls using the active run's seeded random sequence

### Requirement: Familiars and perk drafts

The game SHALL include three original 8-bit familiar mascots: Mossbit with a time-pool ability, Wispit with a helper-ball ability, and Cindlet with a ball-acceleration ability. An equipped familiar SHALL appear beside the player paddle, animate while idle and during rallies, and animate when using its ability. The game SHALL offer perk drafts between completed rounds. Perk selections SHALL affect only the current run unless an achievement explicitly records their use.

#### Scenario: Player uses Mossbit's ability

- **WHEN** the player activates an equipped Mossbit while its cooldown is ready
- **THEN** the game SHALL create Mossbit's time pool, play its ability animation, and start its cooldown

#### Scenario: Equipped familiar appears on court

- **WHEN** a player starts a run with Wispit equipped
- **THEN** Wispit SHALL appear beside the player paddle with an idle animation and react to rally events

#### Scenario: Player completes a round

- **WHEN** the player wins a round that does not end the current act or run
- **THEN** the game SHALL present a seeded set of eligible perk choices before the next round begins

### Requirement: Familiar previews

The game SHALL present an animated visual preview, display name, and ability summary for every familiar in the shop and equipment interface before the player purchases or equips it.

#### Scenario: Player opens a locked familiar in the shop

- **WHEN** the player views a locked Cindlet shop card
- **THEN** the interface SHALL show Cindlet's animated preview, name, ball-acceleration ability summary, price, and locked state

### Requirement: Replaceable presentation assets

Game rules SHALL reference stable semantic asset keys and SHALL NOT depend on specific Phaser textures, colors, or procedural drawing code. The initial release MAY render asset keys through Phaser Graphics.

#### Scenario: Cosmetic renderer is replaced

- **WHEN** an asset key is later mapped from a procedural renderer to a texture atlas frame
- **THEN** the corresponding gameplay behavior and item ownership rules SHALL remain unchanged
