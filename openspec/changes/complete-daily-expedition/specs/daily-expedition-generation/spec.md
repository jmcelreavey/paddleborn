## ADDED Requirements

### Requirement: Versioned deterministic expedition

The system SHALL derive the same ordered daily expedition from the UTC date and ruleset version for every player in the installation.

#### Scenario: Same date and ruleset

- **WHEN** two players start the daily mode on the same UTC date and ruleset version
- **THEN** both SHALL receive the same seed and act sequence
