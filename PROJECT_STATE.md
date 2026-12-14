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
7. Word Guess\n8. Snakes and Ladders (1–4 total participants)

## Approved group interaction
- A user writes \`العاب\` (or \`/العاب\`) to display the game list and short rules.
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
- [x] Word guessing with alternating turns and limited mistakes\n- [x] Snakes and Ladders with a 2–4 player lobby, dice, snakes, ladders, and exact finish\n- [x] Multiplayer turn rotation and per-player loss scoring for the group game
- [x] Optimistic state update guard against simultaneous move overwrites
- [x] Per-group leaderboard with wins, losses, and draws
- [x] Invitation expiration after 15 minutes
- [x] Automatic cancellation of inactive games after 24 hours
- [x] Automated test cases authored for all seven game types
- [x] CI workflow added

- [x] Computer-opponent mode and automatic turns for supported games\n- [x] Snakes and Ladders supports a solo human vs computer match and a computer seat in group lobbies\n\n## Not yet verified / remaining
- [ ] Confirm GitHub Actions CI actually runs and passes (no run result confirmed yet)
- [ ] Execute all game tests and fix failures
- [ ] Complete full official checkers rules (forced captures and multi-jumps)\n- [ ] Verify Snakes and Ladders lobby and four-player gameplay in a live Telegram group
- [ ] Improve Dots and Boxes board presentation
- [ ] Test Telegram callback behavior and message edit limits in a real test group

- [ ] Add invitation expiry and stale-game cleanup
- [ ] Create D1 database, configure secrets, set Telegram webhook
- [ ] Deploy and perform end-to-end testing

## Deployment status
Not deployed. \`wrangler.toml\` still has a placeholder D1 database ID.
Connect the repository to Cloudflare after the current code/test pass is stable; do not enable production deployment until D1 and secrets are configured and end-to-end tests pass.

## Required secrets
- \`BOT_TOKEN\`
- \`WEBHOOK_SECRET\`

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP. Do not call the bot production-ready until the outstanding checks pass.