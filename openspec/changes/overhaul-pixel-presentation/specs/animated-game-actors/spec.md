## ADDED Requirements

### Requirement: Distinct weapon animation

Each equippable paddle weapon SHALL have a distinct pixel silhouette and SHALL provide idle, strike/contact, recovery, slow-mode, and familiar-ability frames without changing its simulation collision box. Ability animation SHALL be specific to the equipped weapon.

#### Scenario: Player returns a ball

- **WHEN** a ball contacts the player paddle
- **THEN** the equipped weapon SHALL play its strike and recovery animation aligned with the contact

#### Scenario: Player activates slow mode

- **WHEN** the player begins slow mode
- **THEN** the equipped weapon SHALL play its own slow-mode animation

#### Scenario: Player activates a familiar

- **WHEN** a familiar ability activates successfully
- **THEN** the equipped weapon SHALL play its own familiar-ability cast animation

### Requirement: Detailed material-specific weapon motion

Each weapon family SHALL communicate its material and action through authored pixel detail and motion. Blades SHALL visibly sweep, shields SHALL thrust outward, heavy weapons SHALL impact and recoil, and magical weapons SHALL cast rather than reuse one generic transform.

#### Scenario: Shield returns the ball

- **WHEN** the player returns a ball with the Aegis Shield equipped
- **THEN** the shield SHALL push toward the contact and recoil without changing collision geometry

#### Scenario: Sword returns the ball

- **WHEN** the player returns a ball with a sword equipped
- **THEN** the sword SHALL display a readable sweep across multiple presentation frames

### Requirement: Unique familiar behavior

Mossbit, Wispit, and Cindlet SHALL occupy a court-side perch and SHALL each have visually distinct idle, point-cheer, sad/miss, and ability-activation animations.

#### Scenario: Player scores with a familiar equipped

- **WHEN** the player wins a point
- **THEN** the equipped familiar SHALL play its unique cheer without covering the active ball lane

#### Scenario: Familiar ability activates

- **WHEN** the player successfully activates the familiar ability
- **THEN** the familiar SHALL play its unique activation animation and the corresponding effect SHALL remain readable

#### Scenario: Player loses a point

- **WHEN** the player takes damage or misses a ball
- **THEN** the equipped familiar SHALL play its unique sad animation

### Requirement: Emotional roaming pickups

Power-ups and creatures SHALL appear as distinct small roaming critters. Their visual wandering SHALL not change authoritative collision geometry, and collection SHALL play a happy reaction for helpful effects or an angry reaction for hostile effects before removal.

#### Scenario: Helpful critter is collected

- **WHEN** a ball collects a helpful power-up or creature
- **THEN** that critter SHALL play its happy activation reaction before disappearing

#### Scenario: Hostile critter is collected

- **WHEN** a ball collects a hostile Demon or Blob creature
- **THEN** that critter SHALL play its angry activation reaction before disappearing

### Requirement: Species-specific critter art

Every power-up and creature SHALL have a recognizable species-specific silhouette, face, material detail, and emotional reaction rather than sharing a generic body template.

#### Scenario: Different critters roam together

- **WHEN** two different pickup or creature types are visible
- **THEN** the player SHALL be able to distinguish their effect family by silhouette before reading color

### Requirement: Gameplay feedback effects

Ball contact, scoring, damage, Rally Heat thresholds, and contract outcomes SHALL have brief pixel-art feedback that does not alter deterministic simulation.

#### Scenario: Rally Heat crosses a band

- **WHEN** Heat reaches 3, 6, 9, or 12
- **THEN** the HUD and court SHALL show a brief escalating threshold effect without obscuring play
