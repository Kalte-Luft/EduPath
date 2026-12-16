begin;
create or replace function edupath_internal.require_demo_provisioning() returns trigger
language plpgsql set search_path = '' as $$
declare tag text:=new.raw_app_meta_data->>'edupath_demo';
        expected text;
begin
  expected := case tag when 'learner' then 'hoc@edu.test' when 'instructor' then 'day@edu.test'
    when 'elena' then 'elena@edupath-demo.example.com' when 'lucas' then 'lucas@edupath-demo.example.com' end;
  if expected is null or new.email is distinct from expected then
    raise exception 'EduPath accounts are provisioned for the demo';
  end if;
  return new;
end $$;
commit;
