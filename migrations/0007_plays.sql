CREATE TABLE plays (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  at INTEGER NOT NULL,
  view TEXT NOT NULL,
  page TEXT NOT NULL,
  device TEXT NOT NULL,
  data TEXT NOT NULL
) STRICT;

CREATE INDEX plays_by_day ON plays (day);
