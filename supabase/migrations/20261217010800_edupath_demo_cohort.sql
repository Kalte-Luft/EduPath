begin;

-- Match an exact, bounded list of demo identities. The Auth trigger still
-- requires a trusted admin-supplied application metadata tag.
create function edupath_internal.demo_email(tag text) returns text
language sql immutable set search_path = '' as $$
  select case
    when tag = 'learner' then 'hoc@edu.test'
    when tag = 'instructor' then 'day@edu.test'
    when tag in ('elena','lucas','aisha','quang','mei','sofia','david','hana','omar')
      then tag || '@edupath-demo.example.com'
  end
$$;
revoke all on function edupath_internal.demo_email(text) from public,anon,authenticated;
grant execute on function edupath_internal.demo_email(text) to supabase_auth_admin;

create or replace function edupath_internal.require_demo_provisioning() returns trigger
language plpgsql set search_path = '' as $$
declare expected text := edupath_internal.demo_email(new.raw_app_meta_data->>'edupath_demo');
begin
  if expected is null or new.email is distinct from expected then
    raise exception 'EduPath accounts are provisioned for the demo';
  end if;
  return new;
end
$$;

commit;
