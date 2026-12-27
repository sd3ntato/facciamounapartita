CREATE TABLE hands (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  at INTEGER NOT NULL,
  game TEXT NOT NULL,
  people INTEGER NOT NULL,
  bots TEXT NOT NULL,
  ended INTEGER NOT NULL,
  won INTEGER,
  data TEXT NOT NULL
) STRICT;

CREATE INDEX plays_by_view ON plays (view);
CREATE INDEX events_of_primers ON events (detail, view) WHERE kind = 'primer';
