## ADDED Requirements

### Requirement: Persistent inventory and equipment

The system SHALL persist player coins, owned and equipped paddle skins, ball skins, court skins, familiars, upgrades, best round, total runs, and total coins. The first release SHALL include six paddle skins, five ball skins, five court skins, three original familiars (Mossbit, Wispit, and Cindlet), and three upgrades.

#### Scenario: Player buys an unaffordable item

- **WHEN** a player attempts to buy an item costing more coins than their persisted balance
- **THEN** the system SHALL reject the purchase and SHALL NOT change inventory or coin balance

#### Scenario: Player equips an owned familiar

- **WHEN** a player selects a familiar they own
- **THEN** the system SHALL persist that familiar as equipped and use it in the next run

### Requirement: Short daily clear streak

The system SHALL track consecutive UTC days on which a player completes at least one validated daily run. The daily streak SHALL increment after a clear on the day following the player's previous clear, remain unchanged for additional same-day clears, and reset to one after a missed day.

#### Scenario: Player clears on consecutive days

- **WHEN** a player completes validated daily runs on two consecutive UTC dates
- **THEN** the persisted daily clear streak SHALL be two

#### Scenario: Player returns after missing a day

- **WHEN** a player completes a validated daily run after their previous clear was earlier than yesterday
- **THEN** the persisted daily clear streak SHALL reset to one

### Requirement: Run-local win streak

The game SHALL track consecutive round wins within one run and reset the value when the run ends. The player profile SHALL retain the highest win streak achieved across completed runs.

#### Scenario: Player loses a run after four consecutive wins

- **WHEN** a run ends after the player wins four consecutive rounds
- **THEN** the active win streak SHALL reset and the profile's best win streak SHALL be at least four

### Requirement: Achievement trophy wall

The system SHALL persist unlocked achievement IDs and display them as icon-based entries in a trophy wall. Achievements SHALL include short daily-streak milestones at two, three, and seven days; run-win-streak milestones at three, five, eight, and twelve rounds; and non-streak achievements across progression, combat, familiar mastery, collection, daily-card completion, and hidden goals.

#### Scenario: Player reaches a three-day daily streak

- **WHEN** a validated daily clear raises the player's streak to three
- **THEN** the system SHALL unlock the three-day daily-streak achievement if it is not already unlocked

#### Scenario: Player clears every arena rule

- **WHEN** the player has a validated daily clear recorded for every initial arena-rule type
- **THEN** the system SHALL unlock the corresponding daily-mastery achievement
