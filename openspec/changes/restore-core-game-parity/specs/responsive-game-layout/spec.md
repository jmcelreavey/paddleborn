## ADDED Requirements

### Requirement: Fixed logical game viewport

The game SHALL use an 800 by 500 logical viewport for all Phaser scenes and SHALL scale it with aspect-ratio-preserving fit behavior inside the available WebView. Scene placement SHALL use shared logical dimensions or derived layout values.

#### Scenario: Game opens in a narrow mobile WebView

- **WHEN** the WebView width is narrower than the logical game width
- **THEN** the complete game viewport SHALL be visible through fit scaling without horizontal or vertical content clipping

### Requirement: Reachable mobile action controls

The familiar and slow touch controls SHALL remain fully visible, reachable, and non-overlapping with required HUD information at every supported fitted viewport size.

#### Scenario: Player views the run on a narrow viewport

- **WHEN** a run is rendered in the narrow-mobile verification viewport
- **THEN** the court, HUD, familiar control, and slow control SHALL all be fully visible
