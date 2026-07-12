## ADDED Requirements

### Requirement: Gesture-safe original audio

The client SHALL synthesize original music and sound effects with the native Web Audio API, SHALL begin audio only after a user gesture, and SHALL not bundle third-party music or sound assets.

#### Scenario: Run starts before audio permission

- **WHEN** the run scene loads before the player interacts
- **THEN** gameplay SHALL continue silently until a gesture resumes the audio context

### Requirement: Adaptive music intensity

Run music SHALL provide at least four intensity tiers. Tempo and musical layers SHALL increase with run progress and Rally Heat without restarting the track.

#### Scenario: Rally reaches maximum Heat

- **WHEN** Rally Heat reaches its highest band during a later round
- **THEN** the music SHALL use a faster, denser tier than at the start of the run

### Requirement: Distinct satisfying feedback sounds

Player paddle contacts SHALL use weapon-family-specific timbres. Score, damage, familiar activation, critter collection, and menu actions SHALL have short bounded sounds that remain distinguishable from the music.

#### Scenario: Different weapons strike the ball

- **WHEN** a sword and shield each return a ball
- **THEN** the sword SHALL produce a bright slash-like sound and the shield SHALL produce a lower impact sound

### Requirement: Audio controls and cleanup

The client SHALL expose a mute control, persist the preference locally, and stop scheduled music and voices when their owning mode ends.

#### Scenario: Player mutes audio

- **WHEN** the player toggles mute
- **THEN** music and effects SHALL stop and remain muted after scene navigation
