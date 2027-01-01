-- JSON, not JSONB: it keeps the key order of tool calls, so the model sees an unchanged history
CREATE TABLE assistant_chat (
  id          TEXT        PRIMARY KEY,
  owner_email TEXT        NOT NULL,
  messages    JSON        NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
