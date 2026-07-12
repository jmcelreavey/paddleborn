## ADDED Requirements

### Requirement: Horizontal scoring and directional collisions

The run engine SHALL score only when a ball exits the left or right edge of the court. It SHALL bounce a ball from the top and bottom walls only. It SHALL resolve a paddle collision only when the ball is travelling toward that paddle, and SHALL remove or reset a scoring ball exactly once.

#### Scenario: Player scores past the AI paddle

- **WHEN** a ball travelling right passes the AI side of the court without a valid AI paddle collision
- **THEN** the player score SHALL increase once and the next serve SHALL be scheduled

#### Scenario: Ball reaches the player side

- **WHEN** a ball travelling left reaches the player side outside the player paddle bounds
- **THEN** the player SHALL lose shield or HP and the ball SHALL NOT reflect from the horizontal court edge

### Requirement: Original control semantics

The game SHALL support keyboard paddle movement and pointer movement anywhere over the court on desktop. It SHALL support left-click familiar activation and held right-click slow mode on desktop. It SHALL support touch drag paddle movement and visible touch controls for familiar activation and held slow mode on touch devices.

#### Scenario: Desktop pointer moves over the court

- **WHEN** a desktop player moves the pointer over any unobscured court position
- **THEN** the player paddle target SHALL update to the pointer's logical vertical coordinate

#### Scenario: Touch player uses slow mode

- **WHEN** a touch player holds the visible slow control
- **THEN** slow mode SHALL remain active until the player releases or leaves the control, or the slow meter is depleted

### Requirement: Restored run effects and familiar behavior

The game SHALL implement grow, multiball, slowmo, shield, and heart power-ups with active effects. At maximum HP, a heart pickup SHALL award coins. The game SHALL implement ghost, demon, fairy, and blob creature effects. Mossbit's time pool SHALL slow balls only within its local area; Wispit and Cindlet SHALL retain their helper-ball and acceleration behavior.

#### Scenario: Player collects slowmo

- **WHEN** a player-directed ball collects a slowmo power-up
- **THEN** the game SHALL apply a visible timed global slow effect

#### Scenario: Player collects a heart at maximum HP

- **WHEN** the player collects a heart while current HP equals maximum HP
- **THEN** the player SHALL receive the configured coin reward instead of additional HP

### Requirement: Bounce-aware aim preview

The game SHALL display an aim arrow when an incoming ball can reach the player paddle. The arrow SHALL predict top and bottom wall bounces and show the outgoing direction calculated from the projected paddle hit position.

#### Scenario: Incoming ball reaches the player

- **WHEN** an incoming ball has a valid projected interception within the player paddle bounds
- **THEN** the game SHALL render an aim arrow at the predicted interception point

#### Scenario: Incoming ball misses the player

- **WHEN** an incoming ball's projected path does not overlap the player paddle
- **THEN** the game SHALL not render an aim arrow
