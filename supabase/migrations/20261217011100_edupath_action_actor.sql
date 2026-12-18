begin;

-- The managed Auth schema is unavailable to the non-login action role.
-- Resolve the same PostgREST JWT subject without querying the Auth schema.
create function edupath_internal.action_actor() returns uuid
language sql stable set search_path = ''
return coalesce(
  nullif(current_setting('request.jwt.claim.sub', true), ''),
  nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
)::uuid;

revoke all on function edupath_internal.action_actor() from public, anon, authenticated;
grant execute on function edupath_internal.action_actor() to edupath_actions;

-- Keep each RPC's current logic, owner, grants and RLS context.
do $$
declare
  signature text;
  definition text;
begin
  foreach signature in array array[
    'chat_reads()',
    'mark_read(uuid,timestamptz)',
    'create_group(text,text,text)',
    'join_group(uuid)',
    'purchase(uuid,text,text,text,integer)',
    'withdraw(uuid,integer,text)',
    'leaderboard()',
    'chat_member(uuid)',
    'ranked_learners(text)'
  ] loop
    select pg_get_functiondef(p.oid) into strict definition
    from pg_proc p
    where p.oid = ('edupath_internal.' || signature)::regprocedure
      and p.proowner = 'edupath_actions'::regrole
      and p.prosecdef;
    if strpos(definition, 'auth.uid()') = 0 then
      raise exception 'Unexpected actor lookup in %', signature;
    end if;
    execute replace(definition, 'auth.uid()', 'edupath_internal.action_actor()');
  end loop;
end;
$$;

commit;
