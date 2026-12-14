# Points, achievements and weekly competition

All points are scoped to a Telegram group for local rankings and are summed across groups for the global top 10.

| Result | Points |
|---|---:|
| Win against a human | 10 |
| Win against the Dictator computer | 5 |
| Solo puzzle completion | 5 |
| Draw | 3 |
| Each newly unlocked achievement | 5 |
| Loss | 0 |

Achievement thresholds (each unlocked once per player per group):
- First win: 1 win.
- Five wins: 5 wins.
- Ten matches: 10 completed matches.
- Three draws: 3 draws.

Weekly scores use ISO-8601 UTC weeks and reset by changing the week key; lifetime scores are not reset. A unique (game_id, user_id) award row prevents duplicate match scoring. Replays against the computer and solo-puzzle replays are marked as non-rewarding. Human-vs-human rematches are new matches and are scored as such.

The values above are centralized in the Worker scoring routine and can be adjusted in a reviewed code change. No scheduled service is required.
