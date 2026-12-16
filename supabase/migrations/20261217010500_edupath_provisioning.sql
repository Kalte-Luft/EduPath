begin;
-- Block public Auth registration for this dedicated demo project. Auth Admin
-- creates the approved accounts with trusted app_metadata before insertion.
create function edupath_internal.require_demo_provisioning() returns trigger
language plpgsql set search_path = '' as $$
declare tag text:=new.raw_app_meta_data->>'edupath_demo';
begin
  if tag is null or tag not in ('learner','instructor','elena','lucas')
    or new.email is distinct from tag || '@edupath-demo.example.com' then
    raise exception 'EduPath accounts are provisioned for the demo';
  end if;
  return new;
end $$;
revoke all on function edupath_internal.require_demo_provisioning() from public,anon,authenticated;
grant usage on schema edupath_internal to supabase_auth_admin;
grant execute on function edupath_internal.require_demo_provisioning() to supabase_auth_admin;
create trigger edupath_require_demo_provisioning before insert on auth.users
  for each row execute function edupath_internal.require_demo_provisioning();
commit;
