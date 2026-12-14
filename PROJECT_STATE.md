# PROJECT STATE — Dictator6bot

## Project boundaries
- Standalone Telegram group-games bot in this repository.
- No Tomvia or Dictator_gram code, integration, deletion, replacement, or modification.
- Runtime: Cloudflare Workers + D1. Free-tier services only; no R2, Mini App, private-chat game flow, or paid service.
- Never commit Telegram tokens, webhook secrets, or Cloudflare credentials.
- Development branch: `feature/group-games-v1`. Keep `main` untouched.

## Approved games
1. Chess
2. XO
3. Connect Four
4. Checkers
5. Dots and Boxes
6. Battleship
7. Hangman (المشنقة)
8. Snakes and Ladders (2–4 players)
9. Ludo (temporarily hidden; engine retained pending the cross-shaped redesign)
10. Minesweeper
11. Mastermind (فك الشفرة)
12. Memory (24 cards / 12 pairs)
13. 2048
14. Rock Paper Scissors
15. Dominoes (Double-Six)

Hide-and-seek is an additional group activity, not a replacement for any game.

## Implemented in the development branch
- Existing game engines and group play are preserved.
- Telegram webhook, D1 persistence, invitations, accept/cancel, per-group game state, expiry, and stale-game cleanup.
- Existing computer opponents and the Dictator persona are preserved; Dominoes and Memory also have computer play.
- Compact game menu categories: computer, group members, solo games, rankings/achievements, weekly competition.
- Dominoes: shuffled Double-Six set, seven tiles per player, private per-player tile inspection via callback popup, legal left/right ends, draw/pass flow, blocked-game pip comparison, computer opponent, replay/exit. A player can no longer be forced to play without seeing their own hand; draw/pass remains available when no legal tile exists.
- Hide-and-seek: group-only lobby, all players hide in unique numbered boxes, all players search, ephemeral callback acknowledgements, hidden assignments kept out of the public board, D1 compare-and-swap protection, replay/exit.
- Memory expanded from 16 to 24 cards; solo, human-vs-human and computer modes; matching keeps the turn, misses pass the turn.\n- Minesweeper uses a compact 6×6 grid with a separate flag-mode toggle instead of 12 tiny buttons per row.\n- Checkers board buttons distinguish kings from regular pieces.
- Snakes and Ladders: the engine now records each traversed square and ladder/snake transitions; human and computer rolls animate step by step. Dice control is outside the 10×10 board, preserving square 100; stale animation state is cleared safely.
- Points: human win 10, computer/solo win 5, draw 3, loss 0; each new achievement adds 5.
- Achievements: first win, five wins, ten matches, three draws.
- Local group leaderboard, global top 10 with distinct top-three titles, and weekly group standings using ISO UTC weeks.
- Duplicate score awards prevented by unique game/user award rows; computer and solo replays are non-rewarding.
- Every completed game exposes replay and exit controls.
- Existing Arabic normalization, game aliases, personality replies, and creator credit remain.
- Ludo remains hidden from new-game menus until its requested cross-shaped board is ready.

## Database
- Existing D1 binding: `DB`.
- Existing database: `dictator-group-games`.
- Existing schema: `migrations/0001_initial.sql`.
- New additive schema: `migrations/0002_competitions.sql` (points, idempotent score awards, weekly scores, achievements).
- Migration 0002 is committed but has not yet been applied to the remote D1 database. Do not deploy the new Worker code before applying pending migrations.

## Verification
- GitHub Actions run #185 passed on commit `be4c7a771ecea0115a166fdfd20bd0c3ffe5b02a`.
- `npm run check` passed.
- `npm test`: 52 passed, 0 failed.
- Telegram live smoke tests have not yet been performed for the new menu, Dominoes, hide-and-seek, scoring, replay/exit, and animated Snakes turns.

## Deployment and release
- Existing Worker: `dictator6bot`.
- Existing Telegram webhook and secrets `BOT_TOKEN`, `WEBHOOK_SECRET` are already configured.
- The latest development branch changes have not been deployed; the existing deployed Worker remains unchanged.
- No deployment performed by this update. `main` remains untouched.
- Before shipping: apply D1 migration 0002, deploy only after explicit approval, then run the Telegram group smoke-test checklist.

## Remaining work
- Live Telegram verification of every new callback and game flow.
- Verify D1 migration 0002 against the configured remote database before deployment.
- Ludo cross-shaped board/home areas remain pending.
- Review Dots and Boxes presentation and remaining edge cases during live testing.

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP.
