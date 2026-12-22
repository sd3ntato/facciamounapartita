CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  day TEXT NOT NULL,
  at INTEGER NOT NULL,
  view TEXT NOT NULL,
  page TEXT NOT NULL,
  device TEXT NOT NULL,
  kind TEXT NOT NULL,
  detail TEXT NOT NULL,
  value INTEGER NOT NULL
) STRICT;

CREATE INDEX events_by_day ON events (day, kind);
