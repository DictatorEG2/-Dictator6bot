# PROJECT STATE — Dictator Games Bot
## Scope
New standalone Telegram group-games bot in this repository. No Tomvia code, integration, deletion, replacement, or modification.
## Approved games
Chess, XO, Connect Four, Checkers, Dots and Boxes, Battleship, Word Guess.
## Interaction
- \`العاب\` shows all games with short instructions.
- Reply to a player's message with the game name to challenge them.
- Invitee can accept or decline.
- Games render as Telegram messages with inline keyboards.
- Group records, game state and wins are stored in D1.
## Status
- [x] Worker and D1 foundation
- [x] Shared invite/accept/decline flow
- [x] XO and Connect Four logic
- [x] Chess legal-move validation via chess.js
- [x] Basic checkers moves and captures
- [x] Basic dots, battleship and word-guess state
- [ ] Complete rules/UI validation for every game
- [ ] Full automated test coverage and integration tests
- [ ] Cloudflare D1 creation, webhook setup and deployment
## Deployment
Set Worker secrets BOT_TOKEN and WEBHOOK_SECRET. Create D1 and apply migrations/0001_initial.sql. Replace database_id in wrangler.toml. Never commit secrets.
Do not claim production readiness until all tests pass.