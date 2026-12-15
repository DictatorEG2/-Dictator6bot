# PROJECT STATE — Dictator6bot

## Project boundaries
- Standalone Telegram group-games bot in this repository.
- No Tomvia or Dictator_gram code, integration, deletion, replacement, or modification.
- Runtime: Cloudflare Workers + the existing D1 database. Free-tier services only; no R2, VPS, or paid service.
- Approved addition (2026-12-14): Dictator Mini App hosted as static assets on the existing Worker, with Telegram WebApp authentication and an additive Mini App game table in the existing D1 database.
- Never commit Telegram tokens, webhook secrets, or Cloudflare credentials.
- Development branch: `feature/dictator-mini-app`. Keep `main` untouched and do not merge PR #6 or deploy production without explicit approval.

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
- Dominoes is temporarily disabled in the existing bot's new-game menus and aliases at the user's request. Its engine remains in source only to avoid breaking any already-persisted match. The Mini App catalogue is a separate scope and includes a Dominoes card as requested.
- Hide-and-seek: group-only lobby, all players hide in unique numbered boxes, all players search, ephemeral callback acknowledgements, hidden assignments kept out of the public board, D1 compare-and-swap protection, replay/exit.
- Memory expanded from 16 to 24 cards; solo, human-vs-human and computer modes; matching keeps the turn, misses pass the turn.
- Minesweeper: compact 6×6 grid with a separate flag-mode toggle instead of 12 tiny buttons per row.
- Checkers: board buttons distinguish kings from regular pieces.
- Snakes and Ladders: engine records each traversed square and ladder/snake transitions; human and computer rolls animate step by step. The 10×10 board renders ladder foot/body/head and snake head/body segments on every route square, while player markers remain overlaid beside square numbers. Dice control remains outside the board.
- Points: human win 10, computer/solo win 5, draw 3, loss 0; each new achievement adds 5.
- Achievements: first win, five wins, ten matches, three draws.
- Local group leaderboard, global top 10 with distinct top-three titles, and weekly group standings using ISO UTC weeks.
- Duplicate score awards prevented by unique game/user award rows; computer and solo replays are non-rewarding.
- Every completed game exposes replay and exit controls.
- Existing Arabic normalization, game aliases, personality replies, and creator credit remain.
- Ludo remains hidden from new-game menus until its requested cross-shaped board is ready.
- Scoring schema is initialized additively by the Worker when needed, so missing migration 0002 tables/columns no longer silently break points, weekly standings, achievements, or leaderboards.

## Database
- Existing D1 binding: `DB`.
- Existing database: `dictator-group-games`.
- Existing schema: `migrations/0001_initial.sql`.
- New additive schema: `migrations/0002_competitions.sql` (points, idempotent score awards, weekly scores, achievements).
- Migration 0002 is committed but has not yet been applied to the remote D1 database. Do not deploy the new Worker code before applying pending migrations.

## Verification
- Previous GitHub Actions run #201 passed on commit `caef3f73e9465cd5e3e4c4d23950366a6507dc16`.
- Previous `npm run check` passed.
- Previous `npm test`: 62 passed, 0 failed, including Dominoes private reveal/draw/pass, Snakes movement paths/transitions, Minesweeper compact controls, and Checkers king controls.
- Automated tests do not replace live Telegram testing. New menu callbacks, private tile popups, actual D1 writes, and animation pacing still require a test bot/group.

## Deployment and release
- Existing Worker: `dictator6bot`.
- Existing Telegram webhook and secrets `BOT_TOKEN`, `WEBHOOK_SECRET` are already configured.
- The latest development branch changes have not been deployed to production; the existing deployed Worker remains unchanged.
- No production deployment performed by this update. `main` remains untouched.
- Before shipping: apply D1 migration 0002, deploy only after explicit approval, then run the Telegram group smoke-test checklist.

## Mini App addition — development branch
- `public/` contains the Telegram Mini App frontend; `src/miniapp.js` contains its API and server-authoritative Snakes and Ladders room state.
- Existing Worker serves the static assets and routes `/api/*` to the Mini App API.
- `/app` and `/start` in the private bot chat return a Telegram Web App launch button; the group games menu links users to the bot's private start flow.
- Mini App authentication validates Telegram `initData` with the existing `BOT_TOKEN`; game rooms and turns use the existing `DB` binding. No second database or separate server.
- BotFather short name and launch URL remain unchanged: `https://t.me/Dictator6bot/games`.
- Existing preview URL remains: `https://b1cd1559-dictator6bot.dictatoreg.workers.dev`.
- Home screen has now been redesigned with a restrained navy/blue-green palette, responsive cards, simplified copy, and clearer status labels.
- Removed emoji-only catalogue icons and added ten original SVG illustrations under `public/games/`.
- The Mini App catalogue now has playable entry points for all 21 listed games: Snakes and Ladders (server-authoritative 2–4 player rooms), XO, Connect Four, Memory, Water Sort, Penalty Shootout, Air Hockey, Chess, Checkers, Dominoes, UNO, Tug of War, and Quiz.
- Except for Snakes and Ladders, these are local single-player/versus-computer modes; they do not yet claim online multiplayer, cloud saves, or persistent Mini App scores.
- Existing game launch, Telegram initData validation, Worker routing, and D1 binding were preserved.
- The Mini App catalogue is a distinct surface from Telegram inline-keyboard games. A game is not complete in the Mini App until its actual graphical board, rules/actions, and multiplayer behavior where applicable are implemented and tested.
- Existing `src/games.js` has tested rule engines for Chess, XO, Connect Four, Checkers, Dots and Boxes, Battleship, Word, Snakes and Ladders, Minesweeper, Mastermind, Memory, 2048, Rock Paper Scissors, Ludo (hidden), and a retained Dominoes engine branch. Prefer reusing these rules where suitable, while keeping Mini App board UI and server-authoritative API separate.
- UNO, Tug of War, and Quiz need new Mini App rule engines.

## Mini App verification
- GitHub Actions CI run #362 passed on the visual redesign commit `6d9ce20efb020947d52fc0d7273db962c159b143`; `npm run check` and `npm test` both succeeded.
- CI verifies source syntax and existing game engine tests; it does not prove live Telegram rendering, image loading, D1 multiplayer behavior, or that upcoming games work.
- Live Telegram smoke testing of the redesigned screen is still required before release.

## Remaining work
- Live Telegram verification of every new callback and game flow.
- Verify D1 migration 0002 against the configured remote database before deployment.
- Ludo cross-shaped board/home areas remain pending.
- Review Dots and Boxes presentation and remaining edge cases during live testing.
- Upgrade XO and the local board/card games to server-authoritative multiplayer where requested.
- Review remaining official UNO edge cases, Domino block scoring refinements, and chess repetition/50-move draw rules.
- Add persistent local progress/settings and per-game results without introducing new services or schema changes.
- Add Mini App rankings and achievements without disrupting existing bot scoring.
- Run per-game rules tests, API tests, and live Telegram multi-account tests.

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP.


## Mini App refinement — 2026-12-15
- Removed the six experimental arcade prototypes (fishing, archery, bowling, runner, racing, fruit slicing) from the Mini App. They are not part of the approved playable catalogue.
- This earlier two-game-only catalogue state was superseded by the later playable-game implementation below; do not use it as the current status.
- Reworked the Mini App home screen with responsive image-led game cards using the repository's existing local game artwork, clearer availability labels, and a consistent navy/teal visual system.
- Reworked the Snakes and Ladders board overlay: ladder rails and rungs, snake bodies/heads, and player markers are rendered in one SVG layer. Player markers are drawn after routes so they remain visible above the board decorations.
- Fixed a client-side race condition: the 3.5-second room poll no longer overwrites the board while a dice movement/ladder/snake animation is in progress. The roll action is locked during a request and animation to prevent duplicate rolls.
- Improved XO feedback with a short computer-turn pause, input locking while the computer responds, depth-aware minimax scoring, and a persistent per-session score counter.
- Automated CI and a real Telegram WebView smoke test are still required. Do not claim production readiness until the preview is tested on mobile with two Telegram accounts.
- No production deployment, merge, D1 schema change, paid service, or external asset dependency was introduced.


## Mini App games added — 2026-12-15
- Added three new 2D Mini App games on the development branch: Water Sort (tube sorting puzzle), Penalty Shootout (directional kicks against a goalkeeper with a five-round score), and Air Hockey (touch-controlled paddle and puck against a simple computer opponent).
- Added original local SVG catalogue artwork and responsive game UI. No external game assets, paid services, new secrets, D1 schema changes, or production deployment.
- These games are implemented as local single-player arcade modes; they do not claim online multiplayer or persistent scores.
- Verify each game on the Cloudflare PR preview and in Telegram WebView before release; CI does not prove touch behavior on physical devices.


## Mini App playable-games rebuild — 2026-12-15
- Fixed a launch-breaking null DOM reference: openArcade() updated arcade-mode-pill, but the element was missing from public/index.html. The missing element is now present.
- Rebuilt Water Sort with progressive color counts, move history/undo, hints, and next-level progression.
- Rebuilt Penalty Shootout as a five-round duel: the player alternates between taking a shot and choosing a goalkeeper dive against the computer.
- Rebuilt Air Hockey with touch/pointer paddle control, a moving computer opponent, puck-wall/paddle collisions, goals, score tracking, and a five-point match.
- Added local versus-computer Chess, Checkers, Dominoes, and UNO, plus Tug of War and a 10-question Quiz.
- Chess supports legal movement, check/checkmate, stalemate, castling, en passant, and automatic queen promotion. Repetition and 50-move draw claims are not yet implemented.
- Checkers supports diagonal movement, mandatory captures, chained captures, and king promotion.
- Dominoes and UNO are two-player local-vs-computer implementations; they are not Telegram multiplayer rooms.
- Added responsive board/card styling, a depth-limited alpha-beta opponent for Connect Four, stricter UNO Wild Draw Four/draw-card handling, and a pass action for blocked Domino turns.
- Added an automated smoke test that loads each new game mode and verifies initial board rendering. This smoke test does not replace full move-by-move gameplay testing.
- The catalogue currently exposes 21 playable entry points. Only Snakes and Ladders has server-authoritative multiplayer rooms; the other 20 modes are local.
- No production deployment, PR merge, D1 migration, new secret, paid service, or external game asset was introduced.
- Remaining release gate: CI must pass, then each game must be manually tested in the Cloudflare preview and Telegram Android WebView. Do not claim physical-device verification until performed.


## Snakes room launch fixes — 2026-12-15
- Fixed the server response shape: game views now include hostId, which the frontend needs to show the host-only Start button. Previously the host could create a room but never receive the start control.
- Locked the dice action during the network request and token animation, then re-enabled it after completion; background room polling remains paused during the action.
- Latest CI on code commit e962b04f4534237215bbd669d51fe343451717f4 passed: npm install, npm run check, and npm test.
- The last confirmed Cloudflare preview deployment in the PR comment is commit 3e3d5b6; it predates the hostId/dice-lock fixes. Do not describe that preview as containing the latest fixes until Cloudflare reports a deployment for the current head.


## Gameplay hardening follow-up — 2026-12-15
- Checkers now forces chained captures to continue with the same piece for both player and computer.
- Connect Four now uses a depth-limited alpha-beta search opponent rather than only checking immediate wins/blocks.
- UNO now restricts Wild Draw Four when a matching-color card is held and allows a playable card drawn by the player to be played immediately.
- Domino now exposes a pass action only when the stock is empty and the player has no legal placement.
- The Snakes and Ladders host-start and duplicate-roll fixes are in the same development branch.

- Cloudflare's latest PR comment reports the newer preview build as Skipped / Not deployed (commit 90b975f). The last confirmed deployed preview is still the older commit 3e3d5b6 at https://b71b7468-dictator6bot.dictatoreg.workers.dev; it does not contain the latest gameplay and Snakes fixes.


## Eight additional 2D arcade games — 2026-12-15
- Added original 2D canvas games: Dark Forest Flight (BADLAND-inspired), Stickman Hook, Cut the Rope, Geometry Run, Doodle Jump, Territory Capture (Paper.io-inspired), Knife Hit, and Fruit Slice.
- Each game has its own input and game loop: tap-to-fly, rope swing/release, rope cutting and candy physics, timed jumping, platform bouncing, territory trail/capture, rotating target knife throws, and swipe-based fruit slicing with bombs.
- Added eight original local SVG catalogue illustrations and responsive touch-first canvas styling. No copied commercial game art, external game assets, paid services, or 3D rendering.
- Added smoke tests for all eight game initializers and included the action-game source in CI syntax checks.
- All eight are local arcade modes; none claims online multiplayer or cloud score persistence.

- The latest CI run also passed both action-game initializer smoke tests and the extra board/card game smoke tests.
- The current preview deployment has not advanced beyond commit 2556feb; it predates the action-game catalogue integration and later Snakes invitation fixes.


## Unified bot / Mini App launch routing — 2026-12-15
- New development branch: `feature/unified-game-launch`, based on `feature/group-games-v1`. No production deployment or merge.
- Removed Snakes and Ladders from all new Telegram inline-keyboard game menus and from bot game invitation routing. The existing Snakes and Ladders Mini App entry and API remain intact; existing legacy bot matches are not deleted.
- Added a reply-to-player game-name resolver with normalized Arabic aliases and conservative edit-distance tolerance. Ordinary conversation phrases are not treated as game commands.
- Games present in both surfaces (Chess, XO, Connect Four, Checkers, Memory) now show a choice: start the existing Telegram button-game invitation, open the Mini App, or cancel.
- Bot-only games continue directly into their existing bot invitation flow. Mini App-only games open the existing Mini App launch URL.
- Important limitation: Mini App multiplayer rooms are currently implemented only for Snakes and Ladders. The other Mini App game modes are local/single-player or versus-computer; selecting Mini App does not yet create an online match with the replied-to player. The chooser states this rather than pretending multiplayer is ready.
- Added automated tests for typo resolution, Mini App-only routing aliases, and rejection of ordinary chat text.
- Release gate: run CI, inspect the PR diff, and test reply flows in a Telegram test group. Do not deploy production until separately approved.

- Verification update: GitHub Actions CI passed on `5231fdc1ace98489fbe57fe4c3736aa2c6cfb506`; `npm run check` passed and `npm test` reported 94 passed, 0 failed.
- Cloudflare automatically deployed the PR preview for that commit at `https://47e5cde5-dictator6bot.dictatoreg.workers.dev`. This is a preview only; the production Worker/webhook was not changed.


## Realistic game animation phase — 2026-12-15
- Opened isolated branch `feature/realistic-penalty-animation` from the current game-launch branch; the existing PR #7 and its branch were not modified.
- Replaced the old button-based Penalty Shootout interaction with a dedicated 2D canvas scene: perspective pitch, stadium tiers/lights, goal net, illustrated shooter/goalkeeper, ball trajectory, drag gesture targeting, goalkeeper dive animation, score HUD, result overlay, and synthesized Web Audio cues.
- Penalty match is currently local pass-and-play on one device: player 1 shoots while player 2 controls the keeper, then roles reverse after every kick. First to 3 goals wins. This is not yet a remote Telegram multiplayer room; do not label it online multiplayer.
- Added isolated penalty rules helpers and automated tests for direction validation, scoring, alternating roles, and the 3-goal win condition.
- This is the first visual-quality implementation slice, not a claim that every catalogue game has already received the reference-video animation/audio treatment. Other games still require per-game animation and sound passes.
- No D1 schema, paid service, external asset, production deployment, or merge was introduced. Physical-device Telegram WebView testing remains outstanding.


## Shared animation and audio pass — 2026-12-15
- Added `public/game-fx.js`, a lightweight shared 2D interaction layer for Mini App games: event-driven synthesized UI/game feedback sounds, mute control, reduced-motion support, and entrance/press feedback for dynamically rendered game pieces/cards.
- Added shared depth/transition polish for card, board, tube, and disc elements, including UNO/Memory/Dominoes/Chess/Checkers/Connect Four/Water Sort board interactions. The action-game canvas titles continue to use their own animation loops and pointer controls.
- Loaded the shared FX module in the Mini App and included it in JavaScript syntax checks.
- Scope note: this is a cross-game baseline, not yet a full bespoke animation rebuild of every game to the reference video's quality. Per-game physics, richer character/scene animation, detailed sound design, and multiplayer networking still require individual implementation and testing. No claim that all 21 games now match the reference video.
