# Approved Group Games Update — SPEC & PLAN

Status: implementation committed on the development branch; CI passed (52 tests). Remote D1 migration and Telegram live verification remain pending.
Target branch: feature/group-games-v1.
Runtime constraints: Cloudflare Workers + existing D1 database; Telegram messages and inline keyboards only; no private-chat game flow, Mini App, R2, paid service, or always-on server.
Do not deploy or modify main as part of this work.

## SPEC

### 1. Game menu
Replace the oversized flat game list with a compact category menu:
- Play against the Dictator (computer)
- Play with group members
- Solo games
- Leaderboards and achievements
- Weekly competitions

Keep all existing games and aliases unless the user explicitly approves a removal. Ludo remains hidden and its engine retained pending its separately requested proper redesign.

### 2. Hide-and-seek
Entirely in the group, using Telegram inline keyboards:
- Show numbered boxes in the group message.
- Each participant selects a numbered box by pressing its button in the group; the callback acknowledgement is visible only to that participant. No private-chat game flow.
- Store the player-to-box mapping in D1 without exposing it in the public board.
- Prevent two players from occupying the same box.
- After the hide phase, all participants search by selecting numbered boxes.
- Reveal a hidden player only when their box is found; update the same group message.
- Validate participant, phase, duplicate selections, attempts, and stale callbacks.
- End cleanly when all are found or the configured search phase ends.
- Do not leak the mapping through callback text, public messages, or logs.

### 3. Scoring, achievements, and leaderboards
- Award points for completed achievements and match outcomes.
- Human wins earn more than wins against the computer; draws have a separate reward.
- Prevent farming: a match may be scored only once, and computer matches cannot be replayed for repeated rewards.
- Maintain per-group rankings and a global top 10.
- Award distinct titles to global ranks 1, 2, and 3.
- Keep scoring values configurable and documented; do not silently reset existing wins/losses/draws.
- Use D1 transactions/unique constraints or equivalent idempotency protection for score awards.

### 4. Weekly competitions
- Weekly group competition with a defined week boundary.
- Track eligible match points for that week separately from lifetime scores.
- Show standings and winners; avoid duplicate match awards.
- No scheduled external service or paid infrastructure. Use request-time week calculation and D1 state.

### 5. Memory
- Enlarge and improve the memory board presentation within Telegram's message/button limits.
- Support solo play and human-vs-human.
- Keep each player's revealed/matched state and turn rules correct.
- Do not reveal hidden cards in public state before a valid selection.

### 6. Snakes and Ladders
- Animate movement step-by-step by editing the existing group message.
- Show the token reaching the ladder/snake square before showing the climb/descent.
- Preserve exact-roll-to-finish rules and turn ownership.
- Avoid overlapping updates/races; validate callbacks against current state.

### 7. Dominoes
- Add classic double-six dominoes.
- Support computer opponent and group human opponent(s) using the agreed game flow.
- Deal hands, keep opponent hands hidden, show the public chain and legal playable ends.
- Draw when no legal move exists, with a bounded draw pile.
- Determine blocked-game and normal-game winners and score consistently.
- Provide replay and exit controls after completion.

### 8. End-of-game controls
Every finished or drawn match gets:
- Replay
- Exit
Replay must create a fresh state and must not re-award the previous match. Exit closes the match cleanly.

## PLAN

1. Inspect current Worker handlers, game engine, D1 schema/migrations, callback encoding, and tests.
2. Design additive D1 migrations with safe defaults and idempotent scoring.
3. Implement menu routing and end-of-game controls without breaking existing aliases or games.
4. Implement scoring, achievements, global/local leaderboards, and weekly competition.
5. Implement group-only numbered-box hide-and-seek with concurrency-safe state transitions.
6. Expand Memory and implement stepwise Snakes and Ladders animation.
7. Implement Dominoes engine, renderer, AI, group invitation flow, and tests.
8. Add unit tests for state transitions, hidden information, replay/exit, score idempotency, weekly boundaries, and callback authorization.
9. Run syntax checks and full test suite; inspect migration compatibility and diff.
10. Review all changes, report CI evidence and remaining Telegram live-smoke checks. Do not deploy until the user separately approves shipping.

## Acceptance criteria
- No existing feature is silently removed or reset.
- Hide-and-seek works only in the group; no private chat or Mini App.
- A player cannot occupy multiple boxes or reveal their own hidden choice through public state.
- Score awards are idempotent.
- Global top 10 and local rankings are correct.
- Global top three receive distinct titles.
- Weekly standings are independent of lifetime totals.
- Memory supports solo and human play.
- Snakes/Ladders movement visibly progresses square by square.
- Dominoes supports human and computer play with hidden hands.
- All finished games expose replay and exit.
- CI passes; live Telegram verification is explicitly reported as pending until performed.
