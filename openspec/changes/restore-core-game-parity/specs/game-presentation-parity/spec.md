## ADDED Requirements

### Requirement: Readable court and cosmetic differentiation

The game SHALL render each court skin with its configured background, grid, and centre-line treatment. Paddle skins SHALL use their weapon silhouette and configured color/glow. Ball skins with trails SHALL render an ordered multi-sample trail rather than a single offset circle.

#### Scenario: Player changes court skin

- **WHEN** the player starts a run with a different equipped court skin
- **THEN** the court background, grid, and line treatment SHALL change according to that skin

### Requirement: Type-specific interactive visuals

Power-ups and creatures SHALL use distinct color and silhouette treatments by type. Timed effects, shields, familiar abilities, and arena-independent game events SHALL provide visible feedback while active.

#### Scenario: Different power-ups appear together

- **WHEN** a grow power-up and a slowmo power-up are both visible on court
- **THEN** the player SHALL be able to distinguish their types from their rendered visual treatment

### Requirement: Distinct familiar mascots

Mossbit, Wispit, and Cindlet SHALL each have a distinct 8-bit silhouette and idle animation. The court companion, shop preview, and HUD portrait SHALL identify the same equipped familiar.

#### Scenario: Player changes familiar

- **WHEN** the player equips Wispit after using Mossbit
- **THEN** the shop preview, HUD portrait, and court companion SHALL change to Wispit's distinct visual

### Requirement: Product branding

The submitted Devvit post title and game document title SHALL identify the product as Paddleborn and SHALL NOT display template placeholders or Phaser template branding.

#### Scenario: Moderator creates a post

- **WHEN** the app creates its custom post
- **THEN** the post title SHALL be Paddleborn and SHALL NOT contain `"<% name %>"`
