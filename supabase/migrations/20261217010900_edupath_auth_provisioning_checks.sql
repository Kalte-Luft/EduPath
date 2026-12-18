begin;

-- Auth Admin inserts the user first, then applies trusted app_metadata in the
-- same transaction. Restrict the address immediately and enforce the tag at
-- commit, when the persisted row has its final app_metadata.
create or replace function edupath_internal.require_demo_provisioning() returns trigger
language plpgsql set search_path = '' as $$
declare alias text := case new.email
  when 'hoc@edu.test' then 'learner'
  when 'day@edu.test' then 'instructor'
  else split_part(new.email,'@',1)
end;
declare expected text := edupath_internal.demo_email(alias);
begin
  if expected is null or new.email is distinct from expected then
    raise exception 'EduPath accounts are provisioned for the demo';
  end if;
  return new;
end
$$;

create function edupath_internal.confirm_demo_provisioning() returns trigger
language plpgsql set search_path = '' as $$
declare address text;
declare expected text;
begin
  select u.email,edupath_internal.demo_email(u.raw_app_meta_data->>'edupath_demo')
    into address,expected from auth.users u where u.id=new.id;
  if expected is null or address is distinct from expected then
    raise exception 'EduPath accounts require a trusted demo provisioning tag';
  end if;
  return null;
end
$$;
revoke all on function edupath_internal.confirm_demo_provisioning() from public,anon,authenticated;
grant execute on function edupath_internal.confirm_demo_provisioning() to supabase_auth_admin;

create constraint trigger edupath_confirm_demo_provisioning
  after insert on auth.users
  deferrable initially deferred
  for each row execute function edupath_internal.confirm_demo_provisioning();

commit;
