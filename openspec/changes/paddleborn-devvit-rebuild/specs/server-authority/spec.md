## ADDED Requirements

### Requirement: Authenticated server profile

The server SHALL identify players using the authenticated Reddit identity and SHALL reject profile, inventory, run, reward, and leaderboard mutations when no authenticated identity is available.

#### Scenario: Unauthenticated request starts a run

- **WHEN** a request without an authenticated Reddit user attempts to start a run
- **THEN** the server SHALL reject the request without creating a run or profile mutation

### Requirement: Server-issued run sessions

The server SHALL issue a short-lived run identifier when an authenticated player starts a standard or daily run. A reward submission SHALL require an unexpired identifier belonging to the submitting player and mode.

#### Scenario: Player submits another player's run identifier

- **WHEN** a player submits a run identifier issued to a different authenticated player
- **THEN** the server SHALL reject the submission without awarding rewards or updating a leaderboard

### Requirement: Bounded reward validation

The server SHALL validate submission timing, reported act and round bounds, maximum rewards and score for the run definition, claimed daily contract eligibility, and one-time daily rewards before mutating persistent state. The server SHALL treat the client as untrusted and SHALL NOT award coins solely from a client-provided balance.

#### Scenario: Client claims an impossible coin reward

- **WHEN** a run submission claims coins exceeding the maximum for its run definition
- **THEN** the server SHALL reject the submission and SHALL NOT change the player's persistent balance

#### Scenario: Valid daily run is submitted

- **WHEN** a submission belongs to the authenticated player, is within its allowed time and score bounds, and has not been finalized
- **THEN** the server SHALL atomically persist the earned rewards, progression changes, daily metadata, and leaderboard update

### Requirement: Redis concurrency safety

The system SHALL use Redis atomic operations or transactions for profile mutations that depend on current state, including purchases, reward claims, streak updates, achievement unlocks, and first-clear bonuses.

#### Scenario: Two reward submissions arrive concurrently

- **WHEN** concurrent requests attempt to claim the same player's first-clear bonus for the same date
- **THEN** the system SHALL award that bonus at most once
