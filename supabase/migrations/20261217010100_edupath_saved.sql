begin;
create table public.saved_courses (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  created_at timestamptz not null default now(), primary key(user_id,course_id)
);
alter table public.saved_courses enable row level security;
revoke all on public.saved_courses from public,anon,authenticated;
grant select,delete,insert(course_id) on public.saved_courses to authenticated;
create policy saved_self on public.saved_courses to authenticated using (user_id=(select auth.uid()))
  with check (user_id=(select auth.uid()) and exists(select 1 from public.courses c where c.id=course_id and c.published));

create table public.dictionary (
  term text primary key, definition text not null, category_id text not null references public.categories
);
alter table public.dictionary enable row level security;
revoke all on public.dictionary from public,anon,authenticated;
grant select on public.dictionary to authenticated;
create policy dictionary_read on public.dictionary for select to authenticated using (true);
insert into public.dictionary values
  ('introduce','To tell someone your name or present a person.','english'),
  ('routine','Something you do regularly.','english'),
  ('greeting','Words you use when you meet or welcome someone.','english'),
  ('polite','Showing respect and consideration for someone else.','english'),
  ('list','An ordered collection of values in Python.','python'),
  ('dictionary','A collection of key–value pairs in Python.','python'),
  ('comprehension','An expression that builds a collection from another iterable.','python');
commit;
