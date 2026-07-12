## ADDED Requirements

### Requirement: Deterministic run-engine regression checks

The project SHALL include automated checks for horizontal scoring, shield consumption, every power-up type, familiar ability outcomes, perk transition, and bounce-aware aim prediction using deterministic run state.

#### Scenario: Regression check encounters a slowmo pickup

- **WHEN** the automated run-engine checks simulate collecting slowmo
- **THEN** the check SHALL confirm that a timed slow effect becomes active

### Requirement: Desktop and mobile visual sign-off

Before this change is complete, the project SHALL capture and review one desktop and one narrow-mobile run screenshot against the DevHub reference. Evidence SHALL show the complete court, HUD, action controls, aim arrow during an eligible interception, and no clipped content.

#### Scenario: Narrow-mobile review

- **WHEN** the game is reviewed at the documented narrow-mobile viewport
- **THEN** the reviewer SHALL be able to verify that no court, HUD, or action control is cut off

### Requirement: Parity completion gate

The `complete-daily-expedition` change SHALL NOT begin implementation until this change's automated checks and visual sign-off are complete.

#### Scenario: Core parity is not signed off

- **WHEN** the parity verification evidence is incomplete or a required behavior check fails
- **THEN** daily-expedition implementation SHALL remain blocked
