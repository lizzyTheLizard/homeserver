-- Sign-in moves to the identity provider (VoidAuth): an account is linked to
-- the OIDC subject and carries the e-mail address from the token; Wichteln no
-- longer stores passwords. Existing accounts keep their groups, wishes and
-- selections but are marked legacy and have no subject, so nobody can sign in
-- to them (matching by name would let anyone inherit an old participant).
ALTER TABLE wichteln_accounts ADD COLUMN subject TEXT;
ALTER TABLE wichteln_accounts ADD COLUMN email TEXT;
ALTER TABLE wichteln_accounts ADD COLUMN legacy BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE wichteln_accounts SET legacy = TRUE;

ALTER TABLE wichteln_accounts DROP COLUMN password_hash;
ALTER TABLE wichteln_accounts DROP COLUMN must_change_password;

DROP INDEX wichteln_accounts_name_idx;
CREATE UNIQUE INDEX wichteln_accounts_name_idx ON wichteln_accounts (lower(name)) WHERE NOT legacy;
CREATE UNIQUE INDEX wichteln_accounts_subject_idx ON wichteln_accounts (subject) WHERE subject IS NOT NULL;
ALTER TABLE wichteln_accounts ADD CONSTRAINT wichteln_accounts_identity_check CHECK (legacy OR subject IS NOT NULL);
