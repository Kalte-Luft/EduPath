-- Private RPCs call auth.uid() under this non-login, RLS-bound role.
-- Schema lookup does not grant access to any Auth tables.
grant usage on schema auth to edupath_actions;
