## ADDED Requirements

### Requirement: Cohesive arcade interface

All game scenes SHALL use a shared 8-bit palette, bitmap typography treatment, hard-edged panel language, and consistent focus and pressed states.

#### Scenario: Player moves between scenes

- **WHEN** the player navigates from home through run, draft, and result scenes
- **THEN** controls, panels, typography, and feedback SHALL read as one visual system

### Requirement: In-run information hierarchy

The run HUD SHALL keep HP, point progress, Rally Heat, daily contract progress, and ability controls legible without covering the primary ball lane.

#### Scenario: Narrow-mobile run

- **WHEN** the game is fitted into a narrow mobile Reddit WebView
- **THEN** all critical HUD labels and touch controls SHALL remain readable, visible, and usable

### Requirement: Accessible motion

Presentation animations SHALL honor reduced-motion preferences and SHALL not use rapid full-screen flashing.

#### Scenario: Reduced motion is enabled

- **WHEN** the operating system requests reduced motion
- **THEN** looping and camera motion SHALL be replaced by static frames or short opacity feedback

### Requirement: Inspectable achievement vault

Every achievement SHALL have a unique pixel badge. The trophy wall SHALL allow players to select locked and unlocked achievements and SHALL display the achievement name, unlock condition, category, and current status.

#### Scenario: Player selects a locked achievement

- **WHEN** the player selects a locked trophy badge
- **THEN** the vault SHALL explain what must be completed to unlock it

#### Scenario: Player selects an unlocked achievement

- **WHEN** the player selects an unlocked trophy badge
- **THEN** the vault SHALL show its unlock condition and mark it completed

### Requirement: Semantic achievement badges

Each achievement badge SHALL depict a symbol related to its unlock condition and SHALL remain distinguishable from other badges without relying on random decoration.

#### Scenario: Player compares achievement badges

- **WHEN** the trophy vault shows progression, combat, familiar, collection, daily, and streak achievements
- **THEN** their icons SHALL visually reference rounds, shields, companions, inventory, calendars, contracts, or streaks as appropriate

### Requirement: Fantasy-book home menu

The home menu SHALL present primary run choices, progression destinations, today's daily challenge, profile currency, and equipped loadout within a coherent custom pixel-art fantasy-book spread.

#### Scenario: Player opens the expanded game

- **WHEN** initialization completes
- **THEN** the home spread SHALL show all primary destinations and today's expedition without requiring scrolling

### Requirement: Book-based shop and equipment

The shop SHALL use bookmark category navigation, a selectable item grid, and a detail page containing an animated preview, description, ownership state, price, and contextual purchase or equip action.

#### Scenario: Player selects an item

- **WHEN** the player selects an item badge
- **THEN** the facing page SHALL update to show that item's details and available action

#### Scenario: Player changes category

- **WHEN** the player selects a category bookmark
- **THEN** the item grid and detail page SHALL update with a page-turn transition or an immediate reduced-motion fallback

#### Scenario: Shop is viewed on narrow mobile

- **WHEN** the logical game is fitted to a narrow Reddit WebView
- **THEN** category bookmarks, item slots, detail text, and purchase controls SHALL remain visible and usable

### Requirement: Paginated catalog spreads

Shop categories containing more than six entries SHALL show six entries per spread with previous/next page controls and a current page indicator. Page changes SHALL preserve category and use the page-turn transition.

#### Scenario: Player browses an expanded weapon catalog

- **WHEN** the weapon category contains more than six paddles
- **THEN** the player SHALL be able to reach every paddle through book page controls

### Requirement: Undistorted responsive presentation

Full-screen text SHALL render at increased internal resolution, and unused mobile viewport space SHALL use a themed backdrop. The canvas SHALL preserve its aspect ratio and SHALL NOT stretch fonts or sprites non-uniformly.

#### Scenario: Game opens on a tall mobile viewport

- **WHEN** the landscape game is centered within a portrait viewport
- **THEN** the remaining viewport SHALL display the game's themed backdrop instead of plain black bars
