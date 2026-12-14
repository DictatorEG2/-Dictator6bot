# PROJECT STATE — Dictator6bot

## Project boundaries
- Standalone Telegram group-games bot in this repository.
- No Tomvia or Dictator_gram code, integration, deletion, replacement, or modification.
- Runtime: Cloudflare Workers + the existing D1 database. Free-tier services only; no R2, VPS, or paid service.
- Mini App is hosted as static assets on the existing Worker, with Telegram WebApp authentication and an additive Mini App game table in the existing D1 database.
- Never commit Telegram tokens, webhook secrets, or Cloudflare credentials.
- Current development branch: `feature/dictator-mini-app`. Keep `main` untouched; do not merge PR #6 or deploy production without explicit approval.

## Mini App approved game catalogue
1. Snakes and Ladders
2. XO
3. UNO
4. Dominoes
5. Chess
6. Checkers
7. Tug of War
8. Connect Four
9. Memory
10. Quiz

The Mini App catalogue is distinct from the Telegram inline-keyboard game menu. A game is not considered available in the Mini App until it has a real playable board and its rules/actions are implemented and tested there.

## Mini App current state
- Existing Mini App URL and BotFather short name remain unchanged: `https://t.me/Dictator6bot/games`.
- Worker preview URL remains: `https://b1cd1559-dictator6bot.dictatoreg.workers.dev`.
- The home screen has been redesigned with a restrained navy/blue-green palette, clean typography, responsive game cards, and clear availability labels.
- Removed emoji-only game icons from the catalogue and added ten original SVG game illustrations under `public/games/`.
- Snakes and Ladders has a server-authoritative D1 room flow for 2–4 players.
- XO currently works locally against the computer only; it is not online multiplayer yet.
- The remaining eight catalogue games are visibly marked as upcoming and are not falsely presented as playable.
- Existing game launch, Telegram initData validation, Worker routing, and D1 binding are preserved.
- Do not claim that the SVG catalogue artwork means the corresponding games are implemented.

## Existing game engine reuse
- `src/games.js` currently exports engines for Chess, XO, Connect Four, Checkers, Dots and Boxes, Battleship, Word, Snakes and Ladders, Minesweeper, Mastermind, Memory, 2048, Rock Paper Scissors, Ludo (hidden), and Dominoes (engine branch retained).
- Existing Telegram inline-keyboard game flows must not be changed as a side effect of Mini App work.
- Prefer reusing and adapting existing tested rule engines for Mini App boards where their rules match; implement separate Mini App UI and server-authoritative actions.
- UNO, Tug of War, and Quiz need new Mini App rule engines.

## Database and deployment
- Existing Worker: `dictator6bot`.
- Existing D1 binding: `DB`; database: `dictator-group-games`.
- No second database, R2, VPS, or paid services.
- Existing Mini App API creates `miniapp_games` additively in the existing D1 database.
- No production deployment performed by this update.
- PR #6 remains open and in draft; main remains untouched.

## Verification
- GitHub Actions CI run #362 passed on the Mini App visual redesign commit; `npm run check` and `npm test` both succeeded.
- CI verifies source syntax and existing engine tests, but it does not prove live Telegram rendering, image loading, D1 multiplayer behavior, or that upcoming games work.
- Live Telegram smoke testing is still required before calling the new UI release-ready.

## Remaining work
- Verify the redesigned UI in the Cloudflare preview inside Telegram.
- Build server-authoritative Mini App rooms/actions and real interactive boards for the eight upcoming games.
- Upgrade XO from local-only to online multiplayer.
- Add ranking and achievements across Mini App matches without disrupting existing bot scoring.
- Run per-game rules tests, API tests, and live Telegram multi-account tests.
- Keep Ludo out of the Mini App catalogue unless separately requested.

## Workflow
SPEC → PLAN → BUILD → TEST → REVIEW → SHIP.
