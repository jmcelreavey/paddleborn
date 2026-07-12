## ADDED Requirements

### Requirement: Deterministic daily expedition

The system SHALL derive one daily seed from the UTC date and game ruleset version. The same date and ruleset version SHALL produce the same three-act expedition for every player in the r/paddleborn installation without requiring a scheduled job or stored random seed.

#### Scenario: Two players start today's daily challenge

- **WHEN** two authenticated players request the daily challenge on the same UTC date
- **THEN** both responses SHALL contain the same seed and expedition card sequence

#### Scenario: UTC date changes

- **WHEN** the UTC date changes
- **THEN** a daily challenge request SHALL produce the expedition associated with the new date

### Requirement: Curated expedition cards

Each daily act SHALL combine one curated arena rule, one enemy archetype, and one contract. The initial arena-rule pool SHALL contain Rune Bumpers, Warp Gates, Gravity Well, and Storm Court. The initial enemy-archetype pool SHALL contain Warden, Splitter, and Hexer. The initial contract pool SHALL contain Relic Hunter, Survivor, Speed Clear, and Glass Cannon.

#### Scenario: Daily act starts

- **WHEN** a player begins a daily act
- **THEN** the game SHALL display the act's arena rule, enemy archetype, and contract before play starts

#### Scenario: Player encounters an arena rule

- **WHEN** an arena rule triggers during an act
- **THEN** it SHALL change ball, court, or AI behavior according to that rule rather than only changing a numeric difficulty multiplier

### Requirement: Daily contracts and rewards

The system SHALL award server-authoritative coins only after a submitted daily run passes validation. Eligible rewards SHALL include act/run completion coins, contract completion coins, one first-clear bonus per player per UTC date, and a personal-best bonus for improving that date's score. Contracts other than Glass Cannon SHALL be bonus objectives and SHALL NOT end the run when failed.

#### Scenario: Player completes a contract for the first time today

- **WHEN** a validated submission includes a completed contract and no first-clear record exists for that player and date
- **THEN** the system SHALL award the contract reward and first-clear bonus exactly once

#### Scenario: Player fails a Survivor contract

- **WHEN** a player fails the Survivor objective but remains alive in the act
- **THEN** the game SHALL continue the run without the contract reward

### Requirement: Daily leaderboard

The system SHALL maintain a subreddit-scoped Redis sorted-set leaderboard per UTC date using each player's best validated daily score. The game SHALL display a bounded leaderboard view and the requesting player's rank when present.

#### Scenario: Player improves a daily score

- **WHEN** a player submits a validated score greater than their recorded score for the active date
- **THEN** the system SHALL update that player's leaderboard entry to the higher score

#### Scenario: Player submits a lower retry score

- **WHEN** a player submits a validated score not greater than their existing daily best
- **THEN** the leaderboard SHALL retain the existing higher score
