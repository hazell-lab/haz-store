-- an account is only a number: no name, email or password. the passkey is the way in
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL
);

-- the public half of a passkey, the private half never leaves the customer's device
CREATE TABLE passkeys (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  algorithm INTEGER NOT NULL,
  public_key TEXT NOT NULL
);

CREATE INDEX passkeys_user_id ON passkeys (user_id);

-- only a hash of each sign-in token, so a copy of this table signs nobody in
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE INDEX sessions_user_id ON sessions (user_id);

-- random values a passkey has to sign, each works once
CREATE TABLE challenges (
  value TEXT PRIMARY KEY,
  expires_at TEXT NOT NULL
);

-- empty for orders placed without an account
ALTER TABLE orders ADD COLUMN user_id TEXT REFERENCES users (id) ON DELETE CASCADE;

CREATE INDEX orders_user_id ON orders (user_id, created_at);
