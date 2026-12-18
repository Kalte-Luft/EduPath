begin;
-- Run only in the EduPath development project before reapplying seed.sql.
-- Preserve Auth users and their credentials. Refuse to cascade into non-demo activity.
lock table public.profiles in share row exclusive mode;
do $$
begin
  if (select count(distinct raw_app_meta_data->>'edupath_demo') from auth.users
      where email = edupath_internal.demo_email(raw_app_meta_data->>'edupath_demo')) <> 11 then
    raise exception 'Reset stopped: provision the 11 tagged demo Auth accounts first';
  end if;
  if exists(select 1 from public.profiles where not demo) then
    raise exception 'Reset stopped: this database includes non-demo profiles';
  end if;
  if exists (
    select 1 from public.profiles p join auth.users u on u.id=p.id
    where p.demo and u.email is distinct from edupath_internal.demo_email(u.raw_app_meta_data->>'edupath_demo')
  ) then raise exception 'Reset stopped: a demo profile does not match an EduPath Auth account'; end if;
end $$;
delete from public.conversations where id in (
  select distinct m.conversation_id from public.conversation_members m join public.profiles p on p.id=m.user_id where p.demo
);
delete from public.courses where instructor_id in (select id from public.profiles where demo);
delete from public.profiles where demo;
commit;
