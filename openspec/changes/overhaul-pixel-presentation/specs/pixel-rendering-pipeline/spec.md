## ADDED Requirements

### Requirement: Crisp pixel rendering

The game SHALL render pixel assets without texture smoothing, SHALL round actor positions to display pixels, and SHALL preserve the complete logical viewport under desktop, full-screen, and narrow-mobile fit scaling.

#### Scenario: Full-screen game

- **WHEN** the game canvas expands beyond its logical resolution
- **THEN** pixel edges SHALL remain nearest-neighbor sharp and the court and controls SHALL remain fully visible

### Requirement: Custom in-repository assets

The game SHALL load its actor and effect sprites from custom atlases stored in the repository and SHALL not depend on a third-party sprite pack at runtime.

#### Scenario: Game preload completes

- **WHEN** the expanded game view starts
- **THEN** the required game atlases and frame metadata SHALL be available before an animated scene begins
