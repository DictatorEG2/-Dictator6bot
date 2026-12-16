# PROJECT STATE — Dictator6bot

## Current approved direction
- The bot is a normal Telegram bot. **No Mini App, no Web App, no external game website, and no static game frontend.**
- Every playable game must run inside ordinary Telegram chats/groups using Telegram Bot API messages and inline keyboard buttons.
- Runtime: Cloudflare Workers. Persistence: the existing Cloudflare D1 database `dictator-group-games`.
- Repository: `DictatorEG2/-Dictator6bot`.
- Cloudflare's connected deployment branch: `feature/group-games-v1`. Never assume `main` is the deployment branch.
- Keep `main` untouched. Do not manually trigger or claim a production deployment without explicit approval.
- Do not remove existing game engines, scoring, AI, bot replies, or database data without approval.
- Any game that existed only in the removed web frontend is not yet available in Telegram until its rules and button-based chat flow are ported and tested.

## Chat interaction
- `/العب`, `/play`, `العب`, `يلا نلعب`, and `العاب` open the play menu.
- The menu contains: play against Dictator, play against a friend, and game explanations.
- Playing against Dictator starts a supported game with the bot's computer player.
- Friend challenges are created in a group by replying to the target player's message with the game name. The target can accept or decline.
- Finished games keep the replay and exit buttons. Result stickers are optional and configured by the bot owner using `ملصق فوز`, `ملصق خسارة`, and `ملصق تعادل` while replying to a sticker or sending a sticker with that caption. Sticker file IDs are stored in D1.
- The game board, controls, turns, results, replay, and exit stay in Telegram messages and inline keyboards.
- Private-chat friend challenges show a prompt to use a Telegram group.

## Existing game engines
- Chess, XO, Connect Four, Checkers, Dots and Boxes, Battleship, Hangman, Snakes and Ladders, Minesweeper, Mastermind, Memory, Rock Paper Scissors, Penalty Shootout, and retained Ludo/Dominoes engines. 2048 has been removed from the playable catalog.
- Hide-and-seek is a group-only activity.
- Ludo and Dominoes remain unavailable in new-game menus until explicitly re-enabled.
- Preserve existing computer opponents, game persistence, invitation handling, score tracking, achievements, group/global leaderboards, and weekly standings.

## Cloudflare and database
- Worker: `dictator6bot`.
- Entry point: `src/worker.js`.
- Wrangler config: `wrangler.toml`.
- Required existing bindings/secrets: D1 `DB`, `BOT_TOKEN`, `WEBHOOK_SECRET`; AI binding remains as configured.
- The Worker handles Telegram Webhook requests only. No static asset binding or `/api/*` game API.
- Existing migrations: `migrations/0001_initial.sql` and `migrations/0002_competitions.sql`. Verify remote migration state before any deployment; do not reset or replace the database.

## Verification and release
- CI runs `npm run check` and `npm test` on pushes to feature branches.
- Latest chat-only cleanup commit: `11f270789ea88670c170f2fe7da50935e4ff5950`.
- Latest CI run for the cleanup series must be checked before release.
- No Telegram live-game verification is claimed unless tested in a real group.
- Telegram Bot API cannot trigger device vibration in ordinary chats; use native Telegram message/alert behavior only, without promising forced haptics.
- Chess now highlights legal destination squares after selecting a piece, marks the selected square, and lets the player switch or cancel selection without losing the turn.
- Checkers now highlights legal destinations and supports switching/cancelling a selected piece.
- Computer chess turns validate the selected action against chess.js legal moves and fall back to a legal move if the strategy output is invalid; no legal move is adjudicated as checkmate/draw where applicable.
- Automated tests cover chess/checkers move highlights, selection behavior, and the computer-turn legal move fallback path.
- No production deployment is claimed by this work.

## Latest requested game fixes
- Snakes and Ladders uses visible snake-head/body/tail symbols instead of obscuring them with square numbers; ladder routes use consistent ladder symbols and directional endpoints.
- Chess computer turns now apply a single legal chess.js move directly to the FEN state, avoiding a transient select-then-move state for the bot.
- Memory mismatch cards are shown briefly, then automatically hidden before the next turn; a short state lock prevents overlapping clicks during the reveal.
- Removed 2048 from the game catalog, creation, move engine, rendering, and new-game menu. Existing D1 data is not deleted.
- Added a 5-kick-per-player penalty shootout with arrow direction choices for shooting and goalkeeping, including a computer opponent.


## Penalty video library
- Private owner-only Telegram command `/penaltymedia` opens a category manager for goalkeeper saves (left/center/right) and goals (left/center/right).
- The owner selects a category, then sends multiple Telegram videos; the bot stores Telegram `file_id` values in D1, not video binaries in the repository.
- On each completed penalty, the bot randomly sends a video from the matching outcome/direction category. Empty categories simply produce no extra video.
- The owner can view category counts, test a random clip, list the latest clips, delete individual clips, and stop the upload session with `إنهاء`.
- Video tables are created lazily in the existing D1 database; no migration reset or static assets are required.
