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
- Group friend challenges are created by replying to the target player's message with the game name. The target can accept or decline.
- Private friend challenges: choose a game, enter `@username`, and the bot sends the registered friend an accept/decline invitation. Each player receives a separate private board; moves, turns, and results are synchronized through the `game_views` table.
- A friend must send `/start` after this feature is active so the bot can register their Telegram user ID and username before it can message them.
- Every current catalog game is available for private friend matches, including Ludo, plus private hide-and-seek. Dominoes is not in the active catalog.
- If a player tries to start another game while already playing, the bot shows a prompt with **End current game** or **Continue current game**. Ending cancels and cleans up the active board(s), then the player can choose the new game again; continuing leaves the current match untouched. This prompt is used for computer/solo games, group challenges, private friend challenges, and replay attempts where an active game is detected.
- Active-game detection remains scoped to the same group for group games; playing in another group is still allowed.
- Active games show a participant-only cancel button. On cancellation or completion, the bot deletes the old board messages where Telegram permits it; if deletion fails, it removes the inline buttons. A separate result message and optional result sticker remain.
- The game board, controls, turns, and results stay in ordinary Telegram messages and inline keyboards.

## Existing game engines
- Active catalog: Chess, XO, Connect Four, Checkers, Dots and Boxes, Battleship, Hangman, Ludo, Minesweeper, Mastermind, Memory, Rock Paper Scissors, and Penalty Shootout. 2048 and Snakes and Ladders are not in the active catalog. The Dominoes engine remains in source/tests but is not offered in the catalog.
- Hide-and-seek works in groups and in private friend matches.
- Ludo is available in private friend matches; it remains unavailable in group and computer menus.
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
- Latest feature work includes private friend matches, per-group active-game locks, participant-only cancellation, board cleanup, and neutral Connect Four empty cells.
- CI run `49946915979` (run 706) passed `npm run check` and `npm test` for the Worker changes at commit `8fd3cbd623b2f6350df14151992a727547af30cb`.
- The follow-up README documentation commit is `d9d74f007a0722dc3ab0c287f871a5f612dcb592`.
- No Telegram live-game verification or Cloudflare deployment is claimed by this work.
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
- On each completed penalty, the bot randomly sends a video from the matching outcome/direction category, waits 9 seconds, removes the clip, and restores the board. Empty categories simply produce no extra video.
- The owner can view category counts, test a random clip, list the latest clips, delete individual clips, and stop the upload session with `إنهاء`.
- Video tables are created lazily in the existing D1 database; no migration reset or static assets are required.


## Mafia integration — active work
- Work branch: `feature/mafia-dark-city`, created from `feature/group-games-v1`.
- Source repository: `DictatorEG-coder/MAFIA-BETRAYAL` (source branch `main`).
- The source game currently uses a Durable Object `RoomCoordinator` and per-room alarms, plus D1 persistence. The host Worker currently uses `BOT_TOKEN`, `WEBHOOK_SECRET`, and its existing D1 binding `DB`; it does not yet declare the Mafia Durable Object binding.
- Source Telegram config names differ (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`); integration must map to the host's existing secrets without adding duplicate secrets.
- Source README advertises 5–10 players, private role delivery, coordinated Mafia attacks, protection, investigation, spy monitoring, nominations, secret voting, avenger, gambler missions, event history, profile/stats, replay, and phase alarms.
- Source router already contains three Unsplash scene image URLs and a Pixabay sound-effects page; media handling must be optional and have text-only fallback.
- Next: finish mapping host webhook routing and all source module dependencies, then port the game under an isolated namespace with additive schema changes. Do not copy the source Wrangler config or D1 database ID.
- No game implementation files have been changed yet; no deployment or merge has occurred.


## Mafia integration — implementation progress
- Added isolated source modules under `src/mafia/` from `DictatorEG-coder/MAFIA-BETRAYAL`: Telegram router/API, room coordinator, role assignment, game engine, night/day actions, voting, win conditions, gambler missions, and event history.
- Added `MafiaRoomCoordinator` as a separate SQLite Durable Object binding `MAFIA_ROOMS`; each Telegram group receives its own Durable Object identity.
- The Mafia adapter maps Telegram calls to the host's existing `BOT_TOKEN` and `WEBHOOK_SECRET`. Mafia's optional D1 access is deliberately disabled inside its router/DO so its source tables cannot collide with the host's existing `games`, `groups`, and other D1 schema. Room/game state is held in Durable Object storage.
- Added Mafia command/callback routing to the host Worker and added a Mafia entry to the existing group-games menu. Existing game handlers remain in place.
- Added remote scene media for night/death/finale and retained text fallback when Telegram cannot send a scene photo; the source also links an external sound-effect resource.
- Added automated tests for role assignment across 5–10 players, strict-majority Mafia attack resolution, voting outcomes, and game initialization.
- Extended `npm run check` to syntax-check all Mafia modules.
- CI run `49952811494` passed `npm run check` and `npm test` at commit `866811c0c3a0b99704fb57c8d6c26f530a46eef6`.
- Later menu/finale-media commits are newer than that verified CI run and still need a fresh CI result.
- Not deployed, not merged, and `main` remains untouched.

- Follow-up hardening: reject /mafia and /join in private chats; historical per-player results are retained in each room's Durable Object storage (last 100 matches per player), so /profile works without adding or colliding with D1 tables. In private chats, /profile <group_id> targets the relevant group room.
- The finale now uses the optional closing scene image as well as the text role reveal.
- Added README usage instructions and documented that no additional bot token or webhook secret is required.
- Draft PR #11: https://github.com/DictatorEG2/-Dictator6bot/pull/11 — targets feature/group-games-v1; it is not merged.


## Mafia test Worker preparation — 2026-12-17
- User approved a separate test Worker only; production Worker, production webhook, `main`, and PR #11 remain untouched.
- Created isolated branch `feature/mafia-test-worker` from `feature/mafia-dark-city`.
- Updated `wrangler.test.toml` to use Worker `dictator6bot-mafia-test`, a separate D1 database named `dictator-group-games-test`, and the `MAFIA_ROOMS` Durable Object binding/migration.
- Rewrote `docs/TESTING.md` for a dedicated BotFather test bot, isolated D1, isolated Worker secrets, test-only webhook, and end-to-end Mafia scenarios.
- Fresh rerun of CI run `49953248945` completed successfully: `npm run check` and all `npm test` tests passed at head `b4737ede1f50e7fbe131efdef04ba0829f0a55d4`.
- Deployment is not yet performed: Cloudflare account access is not available through the connected tools, and the test D1 Database ID plus test bot token/secret must be configured in the user's Cloudflare account. Never ask the user to share bot tokens or secrets in chat.
- Required next input: the non-secret test D1 Database ID after the user creates `dictator-group-games-test`. The user should enter BOT_TOKEN and WEBHOOK_SECRET directly in the test Worker Secrets UI.
- Do not merge PR #11 or deploy `dictator6bot` production as part of this test authorization.
