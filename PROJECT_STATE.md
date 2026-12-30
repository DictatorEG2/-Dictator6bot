# PROJECT STATE — Dictator6bot

## Project boundaries
- Standalone Telegram group-games bot in this repository.
- No Tomvia or Dictator_gram code, integration, deletion, replacement, or modification.
- Runtime: Cloudflare Workers + D1. Free-tier services only; no R2, Mini App, private-chat game flow, or paid service.
- Never commit Telegram tokens, webhook secrets, or Cloudflare credentials.
- Development branch: `feature/snakes-ai-personality` (based on `feature/group-games-v1`). Keep `main` untouched; changes are held in a draft PR.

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
- Dominoes is temporarily disabled in all new-game menus and aliases at the user’s request. Its engine remains in source only to avoid breaking any already-persisted match.
- Hide-and-seek: group-only lobby, all players hide in unique numbered boxes, all players search, ephemeral callback acknowledgements, hidden assignments kept out of the public board, D1 compare-and-swap protection, replay/exit.
- Memory expanded from 16 to 24 cards; solo, human-vs-human and computer modes; matching keeps the turn, misses pass the turn.
- Minesweeper: compact 6×6 grid with a separate flag-mode toggle instead of 12 tiny buttons per row.
- Checkers: board buttons distinguish kings from regular pieces.
- Snakes and Ladders: engine records each traversed square and ladder/snake transitions; human and computer rolls animate step by step. The 10×10 board renders each ladder and snake as multiple cell segments, preserves overlapping decorations independently, overlays player markers, and lets players tap cells to inspect them. Animation status is visible during each step.
- Points: human win 10, computer/solo win 5, draw 3, loss 0; each new achievement adds 5.
- Achievements: first win, five wins, ten matches, three draws.
- Local group leaderboard, global top 10 with distinct top-three titles, and weekly group standings using ISO UTC weeks.
- Duplicate score awards prevented by unique game/user award rows; computer and solo replays are non-rewarding.
- Every completed game exposes replay and exit controls.
- Existing Arabic normalization, game aliases, and creator credit remain; fixed conversational reply pools were removed so addressed conversational triggers use Workers AI instead.
- Dictator AI: Cloudflare Workers AI using `@cf/meta/llama-3.1-8b-instruct-fast`, triggered by direct address and conversational triggers in groups and available to the creator in private chat.\n- AI output budget increased, greeting slogan removed, and casual greetings are no longer forced into canned correction replies.\n- Creator-managed `ai_knowledge` base supports adding, listing and deleting titled facts; relevant entries are retrieved into AI context by keyword overlap.\n- Group memories use `group_memories` with a `(chat_id, memory_no)` key and an atomic per-group counter; each group starts at #1, has isolated list/search/show/edit/delete operations, and memories can be supplied as relevant AI context.\n- Saved Telegram messages use a separate per-group archive and independent counter; users can save a replied-to message or plain text, list, show, and delete entries.\n- One-time legacy cleanup deletes rows from prior D1 tables whose table names contain `memor`, `saved`, or the Arabic memory marker, then records completion; the new memory tables are excluded.
- Creator-only training controls store approved question/answer examples and extra persona instructions in D1; short conversation context is stored separately per user and group.
- AI customization is prompt/example-based, not fine-tuning of model weights. The AI binding is declared in `wrangler.toml`; no extra API key is required.
- Ludo remains hidden from new-game menus until its requested cross-shaped board is ready.
- Scoring schema is initialized additively by the Worker when needed, so missing migration 0002 tables/columns no longer silently break points, weekly standings, achievements, or leaderboards.

## Database
- Existing D1 binding: `DB`.
- AI tables (`ai_training`, `ai_history`, `ai_settings`, `ai_knowledge`) and group memory tables/counters are created lazily by the Worker and require no additional migration.
- Existing database: `dictator-group-games`.
- Existing schema: `migrations/0001_initial.sql`.
- New additive schema: `migrations/0002_competitions.sql` (points, idempotent score awards, weekly scores, achievements).
- Migration 0002 is committed but has not yet been applied to the remote D1 database. Do not deploy the new Worker code before applying pending migrations.

## Verification
- GitHub Actions CI passed on head commit `0549ac527ad2f796227719f6b9c79f1d5be660af`.
- `npm run check` passed.
- GitHub Actions CI passed on head commit `1490991dbc295ef43c915adf02671cc45dbbb390`. `npm run check` passed, and `npm test`: 79 passed, 0 failed, including AI greetings, group memories, saved-message commands, knowledge-base commands, and Connect Four tactical choices.
- Automated tests do not replace live Telegram testing. New menu callbacks, private tile popups, actual D1 writes, and animation pacing still require a test bot/group.

## Deployment and release
- Existing Worker: `dictator6bot`.
- Existing Telegram webhook and secrets `BOT_TOKEN`, `WEBHOOK_SECRET` are already configured.
- The latest development branch changes have not been deployed; the existing deployed Worker remains unchanged. Draft PR #1 is open for review; no merge or production deployment has occurred.
- No deployment performed by this update. `main` remains untouched.
- Before shipping: apply D1 migration 0002, deploy only after explicit approval, then run the Telegram group smoke-test checklist.

## Remaining work
- Live Telegram verification of every new callback and game flow.
- Verify D1 migration 0002 against the configured remote database before deployment.
- Ludo cross-shaped board/home areas remain pending.
- Review Dots and Boxes presentation and remaining edge cases during live testing.\n- Run CI for the AI/memory/game-opponent changes and validate the one-time legacy-memory cleanup against the actual D1 schema before production deployment.

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP.
