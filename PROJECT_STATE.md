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


## Ludo interactive board refresh
- Replaced the old four-row numeric track display with a 10×10 tappable board rendered as Telegram inline-keyboard cells, staying within Telegram's 100-button inline-keyboard limit.
- The board visually groups four colored home yards, the 52-cell shared track, four colored home lanes, finish cells, and an in-board dice control.
- A player's legal token cells become tappable after rolling; existing Ludo movement, capture, safe-square, turn, and win rules remain in the existing game engine.
- This is a board-rendering change only; existing Ludo availability remains unchanged (private friend matches and existing lobby flow). No Mini App, external page, or image reload is introduced.
- Automated tests cover board dimensions/button count, dice placement, and legal current-player token controls.


## Group social features — approved implementation
- Added «مين المزيّف؟» as an in-group round: a group command starts a round, the host receives a question in private, submits an answer privately, and Workers AI generates two distractor answers. The group votes with inline buttons; the host alone reveals the result. One vote per member; the host cannot vote.
- Optional style learning is opt-in only. The bot asks the player after answering; only answers explicitly approved are retained (maximum 10 samples per player). No group chat history is read for style learning.
- Added a manual group memory archive: reply to a member's text/photo/video/document/animation with `/save`; use `/memories`, `/memory_search <word>`, `/memory_month`, and `/memory_delete <id>`. Each memory is isolated by chat ID. Only the original author or the member who saved it may delete it.
- Feature tables are created lazily in the existing D1 database; no migration reset, new paid service, Mini App, or automatic message collection.
- Automated tests cover command parsing and randomized fake-option integrity. Telegram live testing and Cloudflare deployment are not claimed.

- Added `/memory_quiz` («مين قال كده؟») with three possible authors and one answer per member, plus `/memory_today` for memories saved on this calendar day in previous years.


## Group memory display enhancement — approved
- Group memory entries retain the original Telegram message timestamp separately from the archive save timestamp, plus the saver display name.
- /memories, /memory_search, /memory_today, and /memory_month display the saved text/media note, original author, saver, message date, and save date/time.
- /memory_today filters entries saved on the current date; /memory_month lists entries saved since the start of the current month.
- Existing D1 tables are upgraded lazily by adding only the two missing columns; no reset or deletion. Legacy rows use their existing save timestamp as the best available message-date fallback and show an unknown saver name when the historical display name was not stored.
- Automated formatter coverage added. Live Telegram verification and Cloudflare deployment are not claimed.
- Memory retrieval aliases expanded: `/memories`, `/memories@Dictator6bot`, `المحفوظات`, `اعرض المحفوظات`, `ذكريات اليوم`, and `ذكريات الشهر` are parsed as retrieval commands; automated parser tests cover these forms.


## Group memory retrieval reliability fix
- Group memory listing now splits output into Telegram-safe message chunks instead of risking a rejected oversized message.
- Group feature sends inspect Telegram API responses and log failures; memory command exceptions are logged and return a visible fallback instead of silently disappearing.
- Existing archived memory rows are read only; no stored memories are modified or deleted.
- Automated CI verification is pending; no Cloudflare deployment is claimed.

## Interactive group memories and scheduled reminders — implementation in progress
- /memories opens an inline-button menu for today, this week, this month, and all saved memories; each view is paginated, with a return button and a search shortcut.
- The period filters use Africa/Cairo calendar boundaries; paginated views retain both the archived text and the original Telegram media attachments.
- Reply to a member's text message with تذكير (or /remind) to choose a quick delay (1 minute, 10 minutes, 1 hour, 1 day, 1 week, or 1 month) or a custom number plus minute/hour/day/week/month.
- A confirmation step shows the planned Cairo date/time before saving. /reminders lists pending reminders; the creator can cancel their own pending reminder from its button.
- Reminder drafts and scheduled reminders are stored in D1. A one-minute Cloudflare Cron invokes the Worker scheduled handler; due reminders are claimed atomically before delivery to prevent concurrent duplicate sends.
- Reminder delivery includes the creator's display name and the original message text in a quoted block, and replies to the original Telegram message when it is still available.
- Added pure helper tests for duration validation, unit conversion, and Cairo day/week/month ranges.
- Current feature commits: 98ffcf5432c1acca1e91993b273d63e12675821a (helpers), b35a40117083139e1811eac3719b3aab3c5e5971 (tests), 590da2e0dae5535e67f1a17c76e106af9bac7e98 (Worker).
- CI runs 770–774 passed `npm run check` and `npm test`; the follow-up media-preservation Worker change is awaiting its own CI run. No production deployment or live Telegram test is claimed.

 
## Reminder setup cleanup and formatting fix
- Reminder setup and delivery messages now render proper line breaks rather than visible literal backslash-n sequences.
- The reminder draft tracks the bot's setup prompt message IDs. After the reminder is saved, those setup messages are deleted where Telegram permits; the original member message and the saved reminder remain untouched.
- Existing reminder_drafts tables are upgraded lazily with a bot_message_ids column; no reminder or memory rows are deleted or reset.
- Changes are on feature/group-games-v1 only. CI and live deployment verification are pending.

 
## Explicit reminder confirmation cleanup
- The confirmation callback now explicitly adds its edited Telegram message ID to the cleanup list, deduplicates IDs, and logs Telegram deletion failures.
- This closes the case where the confirmation is the edited original setup prompt rather than a separately sent bot message.
- Branch: feature/group-games-v1. Production Worker is not deployed from this change; CI verification is pending.


## Private direct-message reminders — implementation added
- In a private chat, `/remind` (or `تذكير`) starts a personal reminder flow: enter the reminder text, choose a quick delay or custom amount/unit, review the Cairo-local due time, and confirm.
- Private reminders are stored separately in `private_reminders` and `private_reminder_drafts`; they do not share or alter group reminder records.
- `/reminders` (or `التذكيرات`) lists the user's pending private reminders and provides per-reminder cancellation.
- The existing one-minute scheduled handler now processes both group and private reminders. Delivery goes to the same user's private Telegram chat; Telegram must still allow the bot to message that user.
- Setup prompts are tracked and deleted after confirmation where Telegram permits. Existing group reminder behavior and data remain unchanged.
- Implementation commit: `8231fa2c26adb77249ee5c5a2987a5946cd4350d`; follow-up string/routing fix commit: `8231fa2c26adb77249ee5c5a2987a5946cd4350d`.
- Automated CI verification and live Telegram testing are pending. No Cloudflare deployment is claimed.

## Reminder destination and Google Calendar — implementation added
- Starting a group reminder by replying to a member's message now first asks whether delivery should happen in the group or in the creator's private chat.
- Group delivery continues through the existing `group_reminders` workflow. Choosing private transfers the quoted message text into the existing `private_reminder_drafts` flow and sends the user the timing choices in DM; the user must have started the bot and not blocked it.
- Both group and private reminder confirmations now send a separate success message with an **Add to Google Calendar** URL button. The URL pre-fills the reminder text and Cairo-selected due timestamp; the event is 30 minutes long by default. No Google account connection, OAuth credentials, paid service, or extra permissions are required; the user saves the event in Google Calendar.
- Pending reminder lists also include an Add to Google Calendar button alongside each reminder's cancel action.
- Existing reminder delivery, D1 records, and one-minute scheduled processing remain independent and unchanged. No schema reset or deletion was introduced.
- Implementation commits: `e0d984c9c8d30991b5cac3223979676e8ebea06e`, `4111fa69d23d2930e916c0cbbc7f2e4f31cd5b82`, `33de8436c9ea6c3a3ccfdf70dada6b273355ed84`.
- CI verification and live Telegram testing are pending. No Cloudflare deployment is claimed.



## Reminder handoff, private auto-delete, and anonymous group reminders
- When a group reminder is redirected to private delivery, the bot now creates a short-lived, user-bound deep link. The group notice includes a button to open the bot and continue setup; on /start with the matching token, the bot deletes the group notice and sends the private timing choices.
- If the user does not enter the bot, the notice expires after 30 seconds and is removed by the existing one-minute Cron cleanup on its next run. Therefore actual deletion may occur shortly after the 30-second expiry.
- Private reminder delivery messages are deleted 5 seconds after successful delivery; reminder records remain stored and are still marked sent.
- Group reminders now offer visible or anonymous delivery. Anonymous reminders omit the creator's display name in group delivery and in the pending-reminders list; the creator ID remains stored privately for ownership and cancellation checks.
- Existing D1 tables are upgraded lazily by adding the anonymous flags and creating a handoff table/index; no database reset or existing reminder deletion is performed.
- Implementation commit: b33f44f3744b906296797653c190b38b2aceb4a3. CI run 792 passed npm run check and npm test. No Cloudflare deployment or live Telegram verification is claimed.


## Group reminder message cleanup
- When a member starts a group reminder by replying to a source message with «تذكير», the draft records the ID of that command message separately from the replied-to source message.
- After the reminder is successfully inserted into `group_reminders`, the Worker attempts to delete only the member's «تذكير» command message and the bot's «🙃✅ تم حفظ التذكير في المجموعة.» confirmation message.
- The original replied-to source message is never targeted for deletion. Reminder delivery, private reminders, handoff, anonymous mode, and Google Calendar support remain unchanged.
- The new `trigger_message_id` draft column is added lazily with a guarded `PRAGMA table_info` check, preserving existing D1 data. Telegram deletion failures are logged and do not undo the saved reminder.
- Worker change commit: `6f59040808534ceb7ce59a69e0e0def98a17a979`. CI and live Telegram behavior must be verified separately; no Cloudflare deployment is claimed.


## Direct numbered group memory recall — added
- Members can type «ذكره 6» or «ذكرى 6» (also with an optional leading slash and optional # before the number) to retrieve one saved memory by its archive ID.
- The lookup is scoped to the current group, so an ID from another group cannot expose that group's archive.
- For text memories, the bot sends the exact stored text only, without a title, ID, author, saver, or extra formatting. Media-only memories are resent without a caption.
- Missing IDs receive a short not-found response. Existing save, browse, search, delete, and reminder flows are unchanged.
- Worker and parser changes are on feature/group-games-v1; automated parser tests were added. Initial CI runs exposed malformed literal newline escapes in the parser and routing code; those were corrected in commits 4245648 and 129e374. CI rerun and live Telegram verification are pending; no Cloudflare deployment is claimed.


## Group memory direct recall and save-message cleanup — reliability follow-up
- Numbered recall parsing strips invisible Unicode characters, normalizes Arabic/Persian digits, collapses whitespace, and accepts the bot-mention command form. «ذكره 12», «ذكرى 12», Arabic/Persian numerals, and «/ذكره@Dictator6bot 12» resolve to the same group-scoped memory lookup.
- After a memory is successfully inserted, the bot attempts to delete only the member's «حفظ» command message. The success confirmation remains visible for 3 seconds, then the bot attempts to delete it. The original replied-to message and saved archive row are never deleted.
- Duplicate-save and failed-save paths do not trigger this cleanup. Telegram deletion failures are logged and do not affect saved memory data.
