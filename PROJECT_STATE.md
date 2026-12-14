# PROJECT STATE — Dictator6bot

## Project boundaries
- Standalone Telegram group-games bot in this repository.
- No Tomvia or Dictator_gram code, integration, deletion, replacement, or modification.
- Runtime: Cloudflare Workers. Persistent state: Cloudflare D1.
- Free-tier services only. No R2.
- Never commit Telegram bot tokens, webhook secrets, or Cloudflare credentials.

## Approved games (14)
1. Chess
2. XO
3. Connect Four
4. Checkers
5. Dots and Boxes
6. Battleship
7. Hangman (المشنقة)
8. Snakes and Ladders (2–4 players)
9. Ludo (2–4 players)
10. Minesweeper
11. Mastermind (فك الشفرة)
12. Memory
13. 2048
14. Rock Paper Scissors

## Group interaction
- `العاب`, `ألعاب`, `الالعاب`, `/العاب`, and `games` open the game menu.
- Reply to another player's message with a game name or supported alias to challenge them.
- Opponents receive Accept / Cancel controls.
- Snakes and Ladders and Ludo support 2–4 player lobbies.
- Boards use Telegram inline keyboards and update the original game message.
- Each group has isolated match state and leaderboards.
- Computer seats are excluded from human leaderboard entries.

## Implemented in development branch
- [x] Worker webhook and D1 persistence.
- [x] Per-group games, invitations, scores, expiry and stale-game cleanup.
- [x] Arabic command normalization: alef/hamza variants, yaa/alef maqsura, taa marbuta, and tashkeel.
- [x] Expanded Arabic and English game aliases.
- [x] Existing eight games retained.
- [x] Added Ludo, Minesweeper, Mastermind, Memory, 2048, and Rock Paper Scissors.
- [x] Battleship and Dots and Boxes retained and integrated in the same menu.
- [x] Snakes and Ladders 10×10 square board, 100 buttons maximum, dice control integrated into the board.
- [x] Ludo 52-square track, 2–4 player lobby, token movement, safe squares, captures, extra turns and exact finish.
- [x] Minesweeper flags and zero-region reveal.
- [x] Hangman uses the full Arabic alphabet.
- [x] Computer strategies added for supported head-to-head games (solo puzzle modes are labelled individually).
- [x] Solo puzzle modes clearly labelled as individual games.
- [x] Automated syntax checks and unit tests.

## Verification
- Latest recorded CI run #128: 31 tests passed, 0 failed, including the refreshed game boards. CI runs #131 and #132 both completed successfully after the activation-helper and Worker changes. The latest 31-test run passed with 0 failures; Telegram live smoke tests are still pending.
- A new CI run is required for the final board-control refinement.
- Telegram live testing is still required for every new inline keyboard and game flow.
- Ultimate XO removed by user request. Full official Checkers rules (forced captures and multi-jumps) remain outstanding.
- Dots and Boxes presentation can still be improved.

## Deployment
- Existing Worker: `dictator6bot`.
- Existing D1 binding: `DB`.
- Existing secrets: `BOT_TOKEN`, `WEBHOOK_SECRET`.
- Existing Telegram webhook is connected to the Worker URL.
- Production branch configured as `feature/group-games-v1`; `main` must remain untouched.
- Do not claim the new game set is production-ready until final CI and live Telegram smoke tests pass.

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP.


## Latest approved refinement
- [x] Computer opponent display/name changed to "الديكتاتور 🤖".
- [x] Added randomized playful dictator win/loss taunts.
- [x] Accepted player challenges for Snakes and Ludo start immediately (started=true).
- [x] Removed Ultimate XO from menu, engine, AI, and aliases.
- [x] Improved Ludo player status with colored player markers and clearer move prompt.\n- [x] Reworked Dots and Boxes into a 7×7 dot/edge board, added Connect Four column labels, and colored Snakes player markers.
- [ ] CI and live Telegram verification pending.
