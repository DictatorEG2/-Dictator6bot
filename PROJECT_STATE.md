# PROJECT STATE — Dictator Games Bot

## Project boundaries
- Standalone new Telegram group-games bot in this repository.
- No Tomvia code, integration, deletion, replacement, or modification.
- Runtime target: Cloudflare Workers; persistent data: Cloudflare D1.
- Never commit Telegram tokens, webhook secrets, or Cloudflare credentials.

## Approved games
1. Chess
2. XO
3. Connect Four (four in a row)
4. Checkers
5. Dots and Boxes
6. Battleship
7. Word Guess
8. Snakes and Ladders (1–4 total participants)

## Approved group interaction
- A user writes `العاب` (or `/العاب`) to display the game list and short rules.
- A user replies to another player's message with a game name to challenge them.
- The opponent receives Accept / Cancel buttons.
- The match starts in the group after acceptance.
- Boards use Telegram inline keyboards and update the game message.
- Each group has isolated match data and scores.

## Implemented in the development branch
- [x] Cloudflare Worker entry point and indexed D1 schema
- [x] Shared invite / accept / decline flow
- [x] Per-group records, match persistence, and score table
- [x] XO rules and board rendering
- [x] Connect Four gravity and four-in-a-row detection
- [x] Chess legal-move validation through chess.js
- [x] Basic checkers movement, captures, and promotion
- [x] Dots and Boxes edge/box scoring and extra turn after completing a box
- [x] Battleship with independently generated fleets and hit/miss tracking
- [x] Word guessing with alternating turns and limited mistakes
- [x] Snakes and Ladders with a 2–4 player lobby, dice, snakes, ladders, and exact finish
- [x] Multiplayer turn rotation and per-player loss scoring for the group game
- [x] Optimistic state update guard against simultaneous move overwrites
- [x] Per-group leaderboard with wins, losses, and draws
- [x] Invitation expiration after 15 minutes
- [x] Automatic cancellation of inactive games after 24 hours
- [x] Automated test cases authored for all eight game types
- [x] CI workflow added

- [x] Computer-opponent mode and automatic automatic turns implemented for all eight games: chess, XO, Connect Four, checkers, Dots and Boxes, Battleship, Word Guess, and Snakes and Ladders
- [x] Snakes and Ladders supports a solo human vs computer match and a computer seat in group lobbies

## Not yet verified / remaining
- [x] GitHub Actions CI passes on the development branch (18 tests green)
- [x] Execute all 18 automated tests successfully, including a real human-turn → computer-turn simulation for every game
- [ ] Complete full official checkers rules (forced captures and multi-jumps)
- [ ] Verify Snakes and Ladders lobby and four-player gameplay in a live Telegram group
- [ ] Improve Dots and Boxes board presentation
- [ ] Test Telegram callback behavior and message edit limits in a real test group

- [ ] Create D1 database, configure secrets, set Telegram webhook
- [ ] Deploy and perform end-to-end testing

## Deployment status
Not deployed. `wrangler.toml` still has a placeholder D1 database ID.
Connect the repository to Cloudflare after the current code/test pass is stable; do not enable production deployment until D1 and secrets are configured and end-to-end tests pass.

## Required secrets
- `BOT_TOKEN`
- `WEBHOOK_SECRET`

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP. Do not call the bot production-ready until the outstanding checks pass.