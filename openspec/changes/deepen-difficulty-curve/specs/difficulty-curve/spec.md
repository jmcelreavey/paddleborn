## ADDED Requirements

### Requirement: Depth-scaled round target

The run engine SHALL scale the points required to win a round with the number of
rounds already won in the run. The first three round wins SHALL each require three
points so early pacing is unchanged, and the requirement SHALL increase by one point
for every three additional rounds won, capped at seven points per round. The
requirement SHALL be derived solely from run state so it is identical under
deterministic replay.

#### Scenario: Early rounds keep the base target

- **WHEN** the player begins any of the first three rounds of a run
- **THEN** the points needed to win that round SHALL be three

#### Scenario: Deep rounds demand more points

- **WHEN** the player has already won six rounds in the current run
- **THEN** the points needed to win the next round SHALL be five

#### Scenario: Round target is bounded

- **WHEN** the player has won enough rounds that the unclamped target would exceed seven
- **THEN** the points needed to win the round SHALL be seven

### Requirement: Non-plateauing opponent

The AI SHALL gain a predictive interception factor that increases with rounds won so
that its aim keeps improving after its random aim error reaches its floor. At the start
of a run the predictive factor SHALL be zero so opening play matches the current
behavior, and the factor SHALL blend the AI target between the ball's current position
and its predicted crossing point at the AI paddle.

#### Scenario: Opening play is unchanged

- **WHEN** a run begins and no rounds have been won
- **THEN** the AI SHALL aim using only the ball's current position and its existing aim error

#### Scenario: Deep opponent predicts the ball

- **WHEN** the run has progressed well past the point where aim error floors
- **THEN** the AI SHALL bias its target toward the ball's predicted crossing point rather than plateauing

### Requirement: Endurance paddle pressure

The player paddle SHALL retain its full height through the early rounds and then shrink
gradually as the run goes deeper, down to a bounded floor, raising the precision demand
without ever removing the paddle. This endurance factor SHALL compose with existing
paddle-size effects (the big-racket perk and the grow power-up) rather than replace them,
and SHALL be derived from run state so it is identical under replay.

#### Scenario: Early paddle is unshrunk

- **WHEN** the player is within the first several rounds of a run
- **THEN** the base player paddle height SHALL equal its standard height before perks and power-ups

#### Scenario: Deep paddle tightens to a floor

- **WHEN** the run has progressed many rounds beyond the endurance threshold
- **THEN** the base player paddle height SHALL be reduced toward its floor and SHALL NOT fall below that floor

### Requirement: Heat-weighted run score

The deterministic run result SHALL weight accumulated Rally Heat score above ordinary
point value so that sustained, risky rallies rank higher than equivalent grinding. The
Heat coin economy SHALL be unchanged; only the run score used for ranking SHALL apply
the Heat weight. The weighting SHALL be part of the replayed result so client play and
server settlement agree.

#### Scenario: Heat outscores grinding

- **WHEN** two runs award the same coins and rounds but one accumulated more Heat score
- **THEN** the run with more Heat score SHALL have the higher run score

#### Scenario: Settlement matches play

- **WHEN** the same valid run trace is replayed twice
- **THEN** both results SHALL contain the same Heat-weighted run score
