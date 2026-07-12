## ADDED Requirements

### Requirement: Replay and card verification

The project SHALL test deterministic replay settlement, duplicate submission handling, and each initial arena rule, enemy archetype, and contract cue.

#### Scenario: Replay verification runs

- **WHEN** a recorded daily input trace is replayed twice
- **THEN** both replays SHALL produce the same derived settlement
