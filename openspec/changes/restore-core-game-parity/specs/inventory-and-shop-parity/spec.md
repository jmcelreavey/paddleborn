## ADDED Requirements

### Requirement: Complete v1 inventory catalogue

The shop SHALL present all six paddle skins, five ball skins, five court skins, three familiars, and three upgrades defined by the v1 catalogue. It SHALL NOT hide catalogue entries by slicing or omitting item categories.

#### Scenario: Player opens the shop

- **WHEN** the player opens the shop
- **THEN** the player SHALL be able to navigate to every cosmetic and upgrade category in the v1 catalogue

### Requirement: Purchase and equip every cosmetic category

The shop SHALL show each item's owned, equipped, purchasable, or unaffordable state. The player SHALL be able to purchase an affordable unowned item and equip any owned paddle, ball, court, or familiar.

#### Scenario: Player equips an owned ball skin

- **WHEN** the player selects an owned ball skin that is not currently equipped
- **THEN** the shop SHALL persist it as equipped and the next run SHALL render that ball skin

#### Scenario: Player views a locked familiar

- **WHEN** the player opens a locked familiar card
- **THEN** the card SHALL show its animated preview, name, ability summary, price, and purchase state
