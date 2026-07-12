## ADDED Requirements

### Requirement: Per-rally Heat progression

The shared run engine SHALL start each rally with zero Heat, increment Heat by one for each confirmed player paddle return, and cap Heat at 12. It SHALL reset Heat to zero whenever either side ends the point.

#### Scenario: Player returns the ball repeatedly

- **WHEN** the player makes seven confirmed paddle returns without either side scoring
- **THEN** the current Rally Heat SHALL be seven

#### Scenario: A point ends

- **WHEN** either side scores while Rally Heat is nonzero
- **THEN** the next served rally SHALL start at zero Heat

### Requirement: Bounded Heat risk and payout

The engine SHALL use Heat bands at 3, 6, 9, and 12. Each active band SHALL increase the outgoing ball speed after a player return by 5 percent and increase the player point-award multiplier by 25 percent, with the multiplier capped at 2x.

#### Scenario: Heat reaches the third band

- **WHEN** Rally Heat reaches nine before the player scores the point
- **THEN** the player point award SHALL use a 1.75x multiplier and subsequent player returns SHALL apply the third speed increase

#### Scenario: Player concedes a heated rally

- **WHEN** the opponent scores while Rally Heat is nonzero
- **THEN** the engine SHALL not award a Heat payout for that rally

### Requirement: Deterministic Heat settlement

The shared engine SHALL include cumulative Heat-derived score and coin awards in its replay result. Daily settlement SHALL derive those values solely from replaying the versioned input trace and server-issued run configuration.

#### Scenario: Daily replay settles Heat rewards

- **WHEN** the same valid daily trace is replayed twice
- **THEN** both replay results SHALL contain identical Heat-derived rewards and total score

### Requirement: Visible Heat feedback

The in-run HUD SHALL display the current Heat, active payout multiplier, and progress to the next Heat band while a rally is active. The results presentation SHALL distinguish Heat-derived rewards from ordinary point rewards.

#### Scenario: Player crosses a Heat threshold

- **WHEN** Rally Heat reaches a new band
- **THEN** the HUD SHALL show the increased payout multiplier and the newly active band
