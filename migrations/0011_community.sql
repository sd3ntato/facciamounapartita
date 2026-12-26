CREATE TABLE profiles (
  account TEXT PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  look TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  avatar TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('player', 'moderator', 'muted')),
  at INTEGER NOT NULL,
  seen INTEGER NOT NULL,
  busy INTEGER NOT NULL
) STRICT;

CREATE TABLE passwords (
  account TEXT PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
  salt TEXT NOT NULL,
  seal TEXT NOT NULL,
  recovery TEXT NOT NULL
) STRICT;

ALTER TABLE accounts ADD COLUMN version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE rations (
  mark TEXT PRIMARY KEY,
  day INTEGER NOT NULL,
  made INTEGER NOT NULL
) STRICT;

CREATE TABLE silenced (
  mark TEXT PRIMARY KEY
) STRICT;

CREATE TABLE barred (
  look TEXT PRIMARY KEY
) STRICT;

CREATE TABLE friendships (
  asker TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  asked TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  accepted INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (asker, asked)
) STRICT;

CREATE UNIQUE INDEX friendships_by_pair ON friendships (min(asker, asked), max(asker, asked));
CREATE INDEX friendships_by_asked ON friendships (asked);

CREATE TABLE blocks (
  blocker TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  blocked TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  PRIMARY KEY (blocker, blocked)
) STRICT;

CREATE INDEX blocks_by_blocked ON blocks (blocked);

CREATE TABLE invites (
  host TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  guest TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  game TEXT NOT NULL,
  code TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (guest, host)
) STRICT;

CREATE INDEX invites_by_host ON invites (host);

CREATE TABLE ratings (
  account TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  rating INTEGER NOT NULL,
  played INTEGER NOT NULL,
  PRIMARY KEY (account, game)
) STRICT;

CREATE INDEX ratings_by_game ON ratings (game, rating);

CREATE TABLE duels (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  game TEXT NOT NULL,
  one TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  other TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  seats INTEGER NOT NULL,
  winner TEXT REFERENCES accounts (id) ON DELETE CASCADE
) STRICT;

CREATE INDEX duels_by_pair ON duels (one, other, at);
CREATE INDEX duels_by_other ON duels (other);
CREATE INDEX duels_by_winner ON duels (winner);

CREATE TABLE cups (
  id TEXT PRIMARY KEY,
  host TEXT REFERENCES profiles (account) ON DELETE SET NULL,
  title TEXT NOT NULL,
  game TEXT NOT NULL,
  starts INTEGER NOT NULL,
  state TEXT NOT NULL CHECK (state IN ('open', 'playing', 'over', 'void')),
  champion TEXT REFERENCES profiles (account) ON DELETE SET NULL,
  warned INTEGER NOT NULL,
  checked INTEGER NOT NULL
) STRICT;

CREATE INDEX cups_by_start ON cups (state, starts);
CREATE INDEX cups_by_host ON cups (host);
CREATE INDEX cups_by_champion ON cups (champion);

CREATE TABLE entrants (
  cup TEXT NOT NULL REFERENCES cups (id) ON DELETE CASCADE,
  account TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  PRIMARY KEY (cup, account)
) STRICT;

CREATE INDEX entrants_by_account ON entrants (account);

CREATE TABLE ties (
  cup TEXT NOT NULL REFERENCES cups (id) ON DELETE CASCADE,
  round INTEGER NOT NULL,
  slot INTEGER NOT NULL,
  one TEXT REFERENCES profiles (account) ON DELETE SET NULL,
  other TEXT REFERENCES profiles (account) ON DELETE SET NULL,
  winner TEXT REFERENCES profiles (account) ON DELETE SET NULL,
  done INTEGER NOT NULL,
  code TEXT,
  at INTEGER NOT NULL,
  PRIMARY KEY (cup, round, slot)
) STRICT;

CREATE INDEX ties_by_one ON ties (one, done);
CREATE INDEX ties_by_other ON ties (other, done);
CREATE INDEX ties_by_winner ON ties (winner);

CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  parent INTEGER REFERENCES posts (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  game TEXT,
  cup TEXT REFERENCES cups (id) ON DELETE SET NULL,
  code TEXT,
  text TEXT NOT NULL,
  cleared INTEGER NOT NULL
) STRICT;

CREATE INDEX posts_by_parent ON posts (parent, id);
CREATE INDEX posts_by_account ON posts (account, at);
CREATE INDEX posts_by_cup ON posts (cup);

CREATE TABLE likes (
  post INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  account TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  PRIMARY KEY (post, account)
) STRICT;

CREATE INDEX likes_by_account ON likes (account);

CREATE TABLE reports (
  post INTEGER NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  account TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  PRIMARY KEY (post, account)
) STRICT;

CREATE INDEX reports_by_account ON reports (account);

CREATE TABLE complaints (
  account TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  player TEXT REFERENCES profiles (account) ON DELETE CASCADE,
  cup TEXT REFERENCES cups (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  UNIQUE (account, player),
  UNIQUE (account, cup)
) STRICT;

CREATE INDEX complaints_by_player ON complaints (player);
CREATE INDEX complaints_by_cup ON complaints (cup);

CREATE TABLE notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account TEXT NOT NULL REFERENCES profiles (account) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  kind TEXT NOT NULL,
  who TEXT REFERENCES profiles (account) ON DELETE CASCADE,
  post INTEGER REFERENCES posts (id) ON DELETE CASCADE,
  cup TEXT REFERENCES cups (id) ON DELETE CASCADE,
  game TEXT,
  read INTEGER NOT NULL
) STRICT;

CREATE INDEX notices_by_account ON notices (account, read);
CREATE INDEX notices_by_age ON notices (at);
CREATE INDEX notices_by_who ON notices (who);
CREATE INDEX notices_by_post ON notices (post);
CREATE INDEX notices_by_cup ON notices (cup);
