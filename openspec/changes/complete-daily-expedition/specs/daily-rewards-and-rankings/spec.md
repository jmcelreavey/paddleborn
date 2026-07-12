## ADDED Requirements

### Requirement: Server-replayed daily settlement

The server SHALL derive daily reached progress, score, coins, counters, and contract completion by replaying a versioned input trace from the server-issued run seed. It SHALL ignore client-reported daily result values when awarding coins, updating a streak, unlocking daily achievements, or writing the leaderboard.

#### Scenario: Daily trace reaches a terminal score

- **WHEN** a client submits a valid terminal trace
- **THEN** the server SHALL award and rank only the score derived from replaying that trace

### Requirement: Idempotent run settlement

The server SHALL settle each run ID at most once. Concurrent or retried submissions SHALL return the same stored settlement result and SHALL NOT award additional coins, increment streaks, or create duplicate leaderboard changes.

#### Scenario: Duplicate daily submission

- **WHEN** the same valid daily run ID is submitted more than once
- **THEN** the first settlement SHALL be retained and later requests SHALL return that settlement without additional mutation

### Requirement: Bounded trace validation

The server SHALL reject daily traces with unsupported ruleset versions, out-of-order simulation ticks, durations outside the session bounds, or more events than the configured cap.

#### Scenario: Trace tick is invalid

- **WHEN** an input trace contains an event at an earlier simulation tick than its preceding event
- **THEN** the server SHALL reject the submission without writing rewards or leaderboard state
