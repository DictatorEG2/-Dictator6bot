ALTER TABLE scores ADD COLUMN points INTEGER NOT NULL DEFAULT 0;
ALTER TABLE scores ADD COLUMN games_played INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS score_awards (
 game_id TEXT NOT NULL, chat_id TEXT NOT NULL, user_id TEXT NOT NULL,
 points INTEGER NOT NULL, week_key TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(game_id,user_id)
);
CREATE TABLE IF NOT EXISTS weekly_scores (
 chat_id TEXT NOT NULL, week_key TEXT NOT NULL, user_id TEXT NOT NULL,
 user_name TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(chat_id,week_key,user_id)
);
CREATE TABLE IF NOT EXISTS achievements (
 chat_id TEXT NOT NULL, user_id TEXT NOT NULL, achievement_key TEXT NOT NULL,
 unlocked_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(chat_id,user_id,achievement_key)
);
