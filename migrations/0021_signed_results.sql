ALTER TABLE results ADD COLUMN account TEXT REFERENCES accounts (id) ON DELETE SET NULL;

CREATE UNIQUE INDEX results_by_account ON results (account, game, day) WHERE account IS NOT NULL;
