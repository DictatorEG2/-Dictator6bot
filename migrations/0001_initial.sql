PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS groups (chat_id TEXT PRIMARY KEY, title TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS invitations (
 id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, message_id INTEGER, game_type TEXT NOT NULL,
 challenger_id TEXT NOT NULL, challenger_name TEXT NOT NULL, opponent_id TEXT NOT NULL, opponent_name TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','expired')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_invitations_chat_status ON invitations(chat_id,status);
CREATE TABLE IF NOT EXISTS games (
 id TEXT PRIMARY KEY, chat_id TEXT NOT NULL, message_id INTEGER, game_type TEXT NOT NULL,
 player1_id TEXT NOT NULL, player1_name TEXT NOT NULL, player2_id TEXT NOT NULL, player2_name TEXT NOT NULL,
 turn_id TEXT NOT NULL, state_json TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','finished','draw','cancelled')),
 winner_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_games_chat_status ON games(chat_id,status);
CREATE TABLE IF NOT EXISTS scores (
 chat_id TEXT NOT NULL, user_id TEXT NOT NULL, user_name TEXT NOT NULL,
 wins INTEGER NOT NULL DEFAULT 0, losses INTEGER NOT NULL DEFAULT 0, draws INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(chat_id,user_id)
);
CREATE INDEX IF NOT EXISTS idx_invitations_expiry ON invitations(status,created_at);
CREATE INDEX IF NOT EXISTS idx_games_message ON games(chat_id,message_id,status);
CREATE INDEX IF NOT EXISTS idx_games_stale ON games(chat_id,status,updated_at);
CREATE INDEX IF NOT EXISTS idx_scores_leaderboard ON scores(chat_id,wins DESC,losses ASC);
