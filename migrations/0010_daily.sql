CREATE TABLE dailies (
  game TEXT NOT NULL,
  day TEXT NOT NULL,
  seed TEXT NOT NULL,
  PRIMARY KEY (game, day)
) STRICT;

CREATE TABLE results (
  id TEXT PRIMARY KEY,
  game TEXT NOT NULL,
  day TEXT NOT NULL,
  at INTEGER NOT NULL,
  name TEXT,
  own INTEGER NOT NULL,
  other INTEGER NOT NULL,
  margin INTEGER NOT NULL
) STRICT;

CREATE INDEX results_by_day ON results (game, day, margin);
