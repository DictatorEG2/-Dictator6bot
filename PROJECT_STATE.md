# PROJECT STATE — Dictator6bot

## Project boundaries
- Standalone Telegram group-games bot in this repository.
- No Tomvia or Dictator_gram code, integration, deletion, replacement, or modification.
- Runtime: Cloudflare Workers. Persistent state: Cloudflare D1.
- Free-tier services only. No R2.
- Never commit Telegram bot tokens, webhook secrets, or Cloudflare credentials.

## Approved games (15)
1. Chess
2. XO
3. Connect Four
4. Checkers
5. Dots and Boxes
6. Battleship
7. Hangman (المشنقة)
8. Snakes and Ladders (2–4 player lobby supported)
9. Ludo (temporarily unavailable in the bot menu and new matches; engine retained for redesign)
10. Minesweeper
11. Mastermind (فك الشفرة)
12. Memory
13. 2048
14. Rock Paper Scissors\n15. Dominoes (new; double-six, hidden hands)

## Group interaction
- `العاب`, `ألعاب`, `الالعاب`, `/العاب`, and `games` open the game menu.
- Reply to another player's message with a game name or supported alias to challenge them.
- Opponents receive Accept / Cancel controls.
- Snakes and Ladders and Ludo open a joinable lobby after challenge acceptance; 2–4 human players can join, the host can add the Dictator bot, then the host starts the match.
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
- [x] Snakes and Ladders 10×10 square board, 100 buttons maximum, dice control integrated into the board; 2–4 player lobby with join, add-robot, and begin controls.
- [x] Ludo temporarily removed from the public menu and new-match entry points; its engine and existing code are retained pending a proper cross-shaped board redesign.
- [x] Minesweeper flags and zero-region reveal.
- [x] Hangman uses the full Arabic alphabet.
- [x] Computer strategies added for supported head-to-head games (solo puzzle modes are labelled individually).
- [x] Solo puzzle modes clearly labelled as individual games.
- [x] Automated syntax checks and unit tests.

## Verification
- Latest verified CI run #168: GitHub Actions completed successfully after the latest code and state-document commits. Syntax checks and all 42 then-existing unit tests passed; later refinements require a fresh CI run. Telegram live smoke tests remain pending.
- RPS now stores and displays the previous round choices and winner/tie; the match is first-to-three (best of five).
- Telegram live testing is still required for every new inline keyboard and game flow.
- Ultimate XO removed by user request. Checkers now enforces captures, multi-jumps and no-legal-move losses.
- Dots and Boxes presentation can still be improved.
- Ludo still needs the cross-shaped board/home areas requested by the user.
- Checkers still needs broader edge-case coverage (promotion during a chain and king movement) and live Telegram verification.
- Ludo cross-shaped board/home areas are still pending; current rendering is a simplified 52-space track.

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
- [x] Accepted player challenges for Snakes and Ludo open a lobby; host can add up to two more players or the Dictator bot and start when ready.
- [x] Removed Ultimate XO from menu, engine, AI, and aliases.
- [x] Improved Ludo player status with colored player markers and clearer move prompt.
- [x] Fixed RPS round feedback: preserve both moves, show the round winner or tie, and keep match score until first-to-three.
- [x] Reworked Dots and Boxes into a 7×7 dot/edge board, added Connect Four column labels, and colored Snakes player markers.
- [x] Checkers mandatory capture, chained jumps and no-legal-move victory rules added.\n- [x] Exact standalone trigger for “الديكتاتور” / “ديكتاتور” added with randomized replies; longer sentences do not trigger it.\n- [x] CI verification: 39 tests passed, 0 failed (run #148).\n- [ ] Ludo cross-shaped board/home areas pending.\n- [ ] Live Telegram verification pending.\n- [x] Scoring defaults and achievement thresholds documented in docs/SCORING.md.\n- [x] Dominoes double-six engine and group renderer with concealed tile values.\n- [x] Group-only hide-and-seek state machine: join, hide into unique numbered boxes, and group search.\n- [x] Wire dominoes and hide-and-seek into Worker callback routing (CI fixes still in progress).\n- [x] Add compact game categories, group/global rankings, weekly view, idempotent points, achievements, and replay/exit controls.\n- [x] Add 24-card memory board and turn ownership rules.\n- [x] Add stepwise Snakes and Ladders message updates.\n- [x] Add D1 migration for points, match-award idempotency, weekly scores, and achievements.

## Approved personality and creator callouts
- [x] Standalone `الديكتاتور` / `ديكتاتور` uses the five user-approved legacy lines; longer sentences do not trigger it.
- [x] Standalone `المطور` / `الصانع` praises and credits `@Dictator_EG` with varied playful, provocative replies.
- [x] Both callouts are sent as replies to the triggering message; the Worker contains no Telegram delete-message action, and these callouts do not delete the user's message.
- [ ] Recheck reports of disappearing messages in a live Telegram group; group auto-delete settings or other admins/bots may also be responsible.\n- [x] CI run #168 passed before the next refinement: syntax checks successful; 42 tests passed, 0 failed, including standalone `بوت` / `حرب` triggers. A fresh CI run is required after the current personality/checkers additions.
- [ ] Live Telegram smoke tests for personality replies (including boast/challenge/draw), game flows, and temporary Ludo block.


## Latest CI result
- Commit: `f0aaa6e711982c2b48f20d7bbc4a3cf25e3efa26` on `feature/group-games-v1`.
- GitHub Actions run #168 succeeded: `npm run check` passed and all 42 tests passed at that commit.
- Newer personality and checkers edge-case changes are being validated in a subsequent CI run.
- No deployment performed; `main` remains untouched.
