## ADDED Requirements

### Requirement: Visible arena rules

Each arena rule SHALL render its active court objects or telegraph before changing ball behavior. Rune Bumpers SHALL render bumpers, Warp Gates SHALL render both gates, Gravity Well SHALL render its field, and Storm Court SHALL render a strike warning.

#### Scenario: Warp Gates act is active

- **WHEN** a daily act uses Warp Gates
- **THEN** the court SHALL display the paired gates before a ball can teleport between them
