## 1. Deterministic Replay

- [x] 1.1 Move the pure run simulation into shared code usable by client and server.
- [x] 1.2 Record compact daily input traces for paddle movement, familiar activation, and slow mode.
- [x] 1.3 Replay and validate daily traces server-side; derive settlement values instead of trusting submitted results.

## 2. Idempotent Settlement

- [x] 2.1 Atomically claim each run before profile, reward, streak, or leaderboard mutation.
- [x] 2.2 Persist and return a single settlement result for duplicate run submissions.

## 3. Daily Presentation

- [x] 3.1 Render and telegraph every arena rule and enemy archetype.
- [x] 3.2 Display contract progress and result breakdowns.

## 4. Verification

- [x] 4.1 Add replay, idempotency, and daily-card behavior checks.
- [x] 4.2 Run validation, type checks, automated checks, and real Devvit visual QA.
