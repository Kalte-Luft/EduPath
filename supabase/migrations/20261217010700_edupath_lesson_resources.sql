begin;
create table public.lesson_resources (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons on delete cascade,
  title text not null check (length(trim(title)) between 1 and 140),
  url text not null check (url ~ '^https://'),
  unique (lesson_id,url)
);
alter table public.lesson_resources enable row level security;
revoke all on public.lesson_resources from public,anon,authenticated;
grant select,insert(title,url,lesson_id),delete on public.lesson_resources to authenticated;
create policy resource_read on public.lesson_resources for select to authenticated using (
  exists(select 1 from public.lesson_materials m where m.lesson_id=lesson_resources.lesson_id)
);
create policy resource_author on public.lesson_resources to authenticated using (
  exists(select 1 from public.lessons l where l.id=lesson_resources.lesson_id and edupath_internal.owns(l.course_id))
) with check (
  exists(select 1 from public.lessons l where l.id=lesson_resources.lesson_id and edupath_internal.owns(l.course_id))
);

create function edupath_internal.order_course_lessons(p_course uuid) returns void
language sql set search_path = '' as $$
  with ordered as (
    select l.id, row_number() over(order by m.position,m.id,l.position,l.id)::integer as position
    from public.lessons l join public.modules m on m.id=l.module_id
    where l.course_id=p_course and edupath_internal.owns(p_course)
  )
  update public.lessons l set position=ordered.position from ordered
  where l.id=ordered.id and l.position<>ordered.position;
$$;
revoke all on function edupath_internal.order_course_lessons(uuid) from public,anon;
grant execute on function edupath_internal.order_course_lessons(uuid) to authenticated;

create function edupath_internal.order_after_curriculum_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  if pg_trigger_depth()=1 then perform edupath_internal.order_course_lessons(new.course_id); end if;
  return null;
end $$;
revoke all on function edupath_internal.order_after_curriculum_change() from public,anon;
-- An authoring sequence updates or adds a lesson within the selected module.
create trigger order_curriculum_modules after insert or update of position on public.modules
  for each row execute function edupath_internal.order_after_curriculum_change();
create trigger order_curriculum_lessons after insert or update of module_id on public.lessons
  for each row execute function edupath_internal.order_after_curriculum_change();

insert into public.lesson_resources(lesson_id,title,url)
select l.id,v.title,v.url from (values
  ('p-video','Python tutorial · An introduction','https://docs.python.org/3/tutorial/introduction.html'),
  ('p-reading','Python tutorial · Data structures','https://docs.python.org/3/tutorial/datastructures.html'),
  ('d-video','pandas getting started','https://pandas.pydata.org/docs/getting_started/index.html')
) v(slug,title,url) join public.lessons l on l.id=md5('edupath/demo/v1/'||v.slug)::uuid
on conflict do nothing;
commit;
