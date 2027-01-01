CREATE TABLE assistant_skill (
  id          TEXT        PRIMARY KEY,
  owner_email TEXT        NOT NULL,
  name        TEXT        NOT NULL,
  description TEXT        NOT NULL,
  content     TEXT        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (owner_email, name)
);
