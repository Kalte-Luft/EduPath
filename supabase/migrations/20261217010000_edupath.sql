begin;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('learner','instructor')),
  name text not null check (length(trim(name)) between 1 and 80),
  bio text not null default '', avatar text, demo boolean not null default false
);
create table public.preferences (
  user_id uuid primary key references public.profiles on delete cascade,
  goal text not null default '', interests text[] not null default '{}',
  level text not null default 'Beginner', daily_minutes integer not null default 20 check (daily_minutes between 5 and 120),
  placement_score integer check (placement_score between 0 and 100),
  timezone text not null default 'Asia/Ho_Chi_Minh',
  reminder boolean not null default false, reminder_time time not null default '19:00',
  large_text boolean not null default false, high_contrast boolean not null default false
);
create table public.categories (
  id text primary key, title text not null, icon text not null, position integer not null unique
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  instructor_id uuid not null default auth.uid() references public.profiles,
  category_id text not null references public.categories,
  title text not null check (length(trim(title)) between 1 and 120),
  summary text not null default '', level text not null default 'Beginner', cover text,
  price integer not null default 0 check (price between 0 and 99900000),
  published boolean not null default false, created_at timestamptz not null default now()
);
create index courses_instructor_idx on public.courses(instructor_id);
create table public.modules (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  title text not null check (trim(title) <> ''), position integer not null default 1,
  unique(id, course_id)
);
create index modules_course_idx on public.modules(course_id, position);
create table public.lessons (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  module_id uuid not null, foreign key(module_id, course_id) references public.modules(id, course_id) on delete cascade,
  title text not null check (trim(title) <> ''), kind text not null check (kind in ('video','audio','reading','slides')),
  position integer not null default 1, minutes integer not null default 10 check (minutes between 1 and 240),
  preview boolean not null default false, unique(id, course_id)
);
create index lessons_course_idx on public.lessons(course_id, position);
create table public.lesson_materials (
  lesson_id uuid primary key references public.lessons on delete cascade,
  body text not null default '', media_url text, slides text[] not null default '{}',
  check (media_url is null or media_url ~ '^https://')
);
create table public.enrollments (
  user_id uuid not null references public.profiles on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  created_at timestamptz not null default now(), primary key(user_id, course_id)
);
create index enrollments_course_idx on public.enrollments(course_id);
create table public.completions (
  user_id uuid not null default auth.uid(), course_id uuid not null, lesson_id uuid not null,
  created_at timestamptz not null default now(), primary key(user_id,lesson_id),
  foreign key(user_id,course_id) references public.enrollments on delete cascade,
  foreign key(lesson_id,course_id) references public.lessons(id,course_id) on delete cascade
);
create index completions_course_idx on public.completions(course_id);
create table public.notes (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  lesson_id uuid not null references public.lessons on delete cascade, seconds integer not null default 0 check (seconds >= 0),
  body text not null check (length(trim(body)) between 1 and 2000), created_at timestamptz not null default now()
);
create table public.vocabulary (
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  term text not null, definition text not null, due_at timestamptz not null default now(),
  reviewed integer not null default 0, primary key(user_id,term)
);
create table public.exercises (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  title text not null check (trim(title) <> ''), instructions text not null default '',
  minutes integer not null default 5 check (minutes between 1 and 240),
  unique (id,course_id)
);
create index exercises_course_idx on public.exercises(course_id);
create table public.questions (
  id uuid primary key default gen_random_uuid(), exercise_id uuid not null references public.exercises on delete cascade,
  position integer not null default 1,
  kind text not null check (kind in ('choice','truefalse','blank','reorder','pairs','listening','pronunciation','essay','code','flashcard')),
  prompt text not null check (trim(prompt) <> ''), options text[] not null default '{}',
  answer text not null default '', example text not null default '', media_url text,
  check (media_url is null or media_url ~ '^https://')
);
create index questions_exercise_idx on public.questions(exercise_id,position);
create table public.attempts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid(),
  course_id uuid not null, exercise_id uuid not null, answers jsonb not null check (jsonb_typeof(answers) = 'object'),
  score integer not null, created_at timestamptz not null default now(),
  foreign key(user_id,course_id) references public.enrollments on delete cascade,
  foreign key(exercise_id,course_id) references public.exercises(id,course_id) on delete cascade
);
create index attempts_user_idx on public.attempts(user_id, created_at desc);
create table public.assignments (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  title text not null, instructions text not null, due_at timestamptz not null
);
create table public.submissions (
  assignment_id uuid references public.assignments on delete cascade,
  user_id uuid default auth.uid() references public.profiles on delete cascade,
  body text not null check (length(trim(body)) between 1 and 8000),
  grade integer check (grade between 0 and 100), feedback text,
  submitted_at timestamptz not null default now(), graded_at timestamptz,
  primary key(assignment_id,user_id)
);
create index submissions_user_idx on public.submissions(user_id);
create table public.reviews (
  course_id uuid references public.courses on delete cascade, user_id uuid default auth.uid() references public.profiles on delete cascade,
  rating integer not null check (rating between 1 and 5), body text not null check (length(trim(body)) between 1 and 1200),
  reply text, created_at timestamptz not null default now(), primary key(course_id,user_id)
);
create table public.conversations (
  id uuid primary key default gen_random_uuid(), title text not null, description text not null default '',
  kind text not null check (kind in ('group','direct')), created_at timestamptz not null default now()
);
create table public.conversation_members (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references public.profiles on delete cascade, read_at timestamptz,
  primary key(conversation_id,user_id)
);
create index conversation_members_user_idx on public.conversation_members(user_id);
create table public.messages (
  id uuid primary key default gen_random_uuid(), conversation_id uuid not null,
  sender_id uuid not null default auth.uid(), body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  foreign key(conversation_id,sender_id) references public.conversation_members on delete cascade
);
create index messages_conversation_idx on public.messages(conversation_id,created_at);
create table public.posts (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  category_id text not null references public.categories, title text not null check (length(trim(title)) between 1 and 140),
  body text not null check (length(trim(body)) between 1 and 6000), created_at timestamptz not null default now()
);
create table public.comments (
  id uuid primary key default gen_random_uuid(), post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (length(trim(body)) between 1 and 4000), created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments(post_id,created_at);
create table public.announcements (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  title text not null check (length(trim(title)) between 1 and 140), body text not null check (length(trim(body)) between 1 and 6000),
  created_at timestamptz not null default now()
);
create table public.notice_reads (
  user_id uuid default auth.uid() references public.profiles on delete cascade, notice_key text, read_at timestamptz not null default now(),
  primary key(user_id,notice_key)
);
create table public.reminders (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (length(trim(title)) between 1 and 100), starts_at timestamptz not null, done boolean not null default false
);
create table public.feedback (
  id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  topic text not null, body text not null check (length(trim(body)) between 1 and 4000), created_at timestamptz not null default now()
);
create table public.plans (
  id text primary key, title text not null, description text not null, price integer not null check (price > 0)
);
create table public.promos (
  code text primary key, percent integer not null check (percent between 1 and 100),
  description text not null, expires_at timestamptz
);
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  course_id uuid references public.courses on delete cascade, plan_id text references public.plans,
  instructor_id uuid references public.profiles,
  description text not null,
  amount integer not null check (amount >= 0),
  method text not null check (method in ('Card','Bank transfer','E-wallet','Free')),
  created_at timestamptz not null default now(),
  check (num_nonnulls(course_id, plan_id) = 1),
  check ((course_id is null) = (instructor_id is null)),
  unique(user_id,course_id), unique(user_id,plan_id)
);
create index transactions_instructor_idx on public.transactions(instructor_id,created_at);
create table public.withdrawals (
  id uuid primary key, instructor_id uuid not null references public.profiles on delete cascade,
  amount integer not null check (amount > 0), method text not null check (method in ('Bank transfer','E-wallet')),
  created_at timestamptz not null default now()
);
create index withdrawals_instructor_idx on public.withdrawals(instructor_id,created_at);
create table public.payout_locks (
  instructor_id uuid primary key references public.profiles on delete cascade
);

-- Permissions and RLS for the Data API.
do $$
declare t text;
begin
  foreach t in array array['profiles','preferences','categories','courses','modules','lessons','lesson_materials',
    'enrollments','completions','notes','vocabulary','exercises','questions','attempts','assignments','submissions',
    'reviews','conversations','conversation_members','messages','posts','comments','announcements','notice_reads',
    'reminders','feedback','plans','promos','transactions','withdrawals','payout_locks'] loop
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('alter table public.%I enable row level security',t);
    if t <> 'payout_locks' then execute format('grant select on public.%I to authenticated',t); end if;
  end loop;
end $$;

create policy directory on public.profiles for select to authenticated using (true);
create policy edit_profile on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
grant update(name,bio,avatar) on public.profiles to authenticated;
create policy preferences_self on public.preferences to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant insert,update on public.preferences to authenticated;
create policy categories_read on public.categories for select to authenticated using (true);
create policy catalog_read on public.courses for select to authenticated using (published or instructor_id = (select auth.uid()));
create policy author_courses on public.courses for all to authenticated using (
  instructor_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'instructor')
) with check (
  instructor_id = (select auth.uid()) and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'instructor')
);
grant insert(category_id,title,summary,level,cover,price,published), update(category_id,title,summary,level,cover,price,published) on public.courses to authenticated;
create policy enrollment_read on public.enrollments for select to authenticated using (
  user_id = (select auth.uid()) or exists(select 1 from public.courses c where c.id=course_id and c.instructor_id=(select auth.uid()))
);
create policy completion_read on public.completions for select to authenticated using (
  user_id = (select auth.uid()) or exists(select 1 from public.courses c where c.id=course_id and c.instructor_id=(select auth.uid()))
);
create policy completion_insert on public.completions for insert to authenticated with check (
  user_id=(select auth.uid()) and exists(select 1 from public.enrollments e where e.course_id=completions.course_id and e.user_id=(select auth.uid()))
);
grant insert(course_id, lesson_id) on public.completions to authenticated;

create schema edupath_internal;
revoke all on schema edupath_internal from public;
grant usage on schema edupath_internal to authenticated;

create function edupath_internal.owns(course uuid) returns boolean language sql stable set search_path = '' as $$
  select exists(select 1 from public.courses where id=course and instructor_id=(select auth.uid()));
$$;
create function edupath_internal.enrolled(course uuid) returns boolean language sql stable set search_path = '' as $$
  select exists(select 1 from public.enrollments where course_id=course and user_id=(select auth.uid()));
$$;
create policy syllabus on public.modules for select to authenticated using (exists(select 1 from public.courses where id=course_id));
create policy lesson_list on public.lessons for select to authenticated using (exists(select 1 from public.courses where id=course_id));
create policy material_read on public.lesson_materials for select to authenticated using (
  exists(select 1 from public.lessons l where l.id=lesson_id and (l.preview or edupath_internal.enrolled(l.course_id) or edupath_internal.owns(l.course_id)))
);
do $$
declare t text;
begin
  foreach t in array array['modules','lessons','exercises','assignments','announcements'] loop
    execute format('create policy author on public.%I for all to authenticated using (edupath_internal.owns(course_id)) with check (edupath_internal.owns(course_id))', t);
    execute format('grant insert,update on public.%I to authenticated',t);
  end loop;
end $$;
create policy author_material on public.lesson_materials for all to authenticated using (
  exists(select 1 from public.lessons where id=lesson_id and edupath_internal.owns(course_id))
) with check (exists(select 1 from public.lessons where id=lesson_id and edupath_internal.owns(course_id)));
grant insert,update on public.lesson_materials to authenticated;
create policy exercises_enrolled on public.exercises for select to authenticated using (edupath_internal.enrolled(course_id));
create policy questions_visible on public.questions for select to authenticated using (exists(select 1 from public.exercises where id=exercise_id));
create policy author_questions on public.questions for all to authenticated using (
  exists(select 1 from public.exercises where id=exercise_id and edupath_internal.owns(course_id))
) with check (exists(select 1 from public.exercises where id=exercise_id and edupath_internal.owns(course_id)));
grant insert,update,delete on public.questions to authenticated;
create policy attempt_read on public.attempts for select to authenticated using (user_id=(select auth.uid()) or edupath_internal.owns(course_id));
create policy attempt_create on public.attempts for insert to authenticated with check (user_id=(select auth.uid()) and edupath_internal.enrolled(course_id));
grant insert(id,course_id,exercise_id,answers) on public.attempts to authenticated;

create function edupath_internal.score_attempt() returns trigger language plpgsql set search_path = '' as $$
declare total integer; correct integer;
begin
  select count(*), count(*) filter (where
    case when kind in ('pronunciation','code') then new.answers ? id::text
         when kind in ('essay','flashcard') then length(trim(coalesce(new.answers ->> id::text,''))) > 0
         else lower(trim(coalesce(new.answers ->> id::text,''))) = lower(trim(answer)) and trim(answer)<>''
    end)
    into total, correct from public.questions where exercise_id=new.exercise_id;
  if total=0 then raise exception 'This exercise has no questions'; end if;
  new.score := round(100.0*correct/total);
  return new;
end $$;
create trigger score_attempt before insert on public.attempts for each row execute function edupath_internal.score_attempt();

create policy assignments_read on public.assignments for select to authenticated using (edupath_internal.enrolled(course_id));
create policy submissions_read on public.submissions for select to authenticated using (
  user_id=(select auth.uid()) or exists(select 1 from public.assignments where id=assignment_id and edupath_internal.owns(course_id))
);
create policy submit_assignment on public.submissions for insert to authenticated with check (
  user_id=(select auth.uid()) and exists(select 1 from public.assignments where id=assignment_id and edupath_internal.enrolled(course_id))
);
create policy grade_assignment on public.submissions for update to authenticated using (
  exists(select 1 from public.assignments where id=assignment_id and edupath_internal.owns(course_id))
) with check (exists(select 1 from public.assignments where id=assignment_id and edupath_internal.owns(course_id)));
grant insert(assignment_id,body),update(grade,feedback) on public.submissions to authenticated;
create function edupath_internal.grade_timestamp() returns trigger language plpgsql set search_path = '' as $$
begin new.graded_at:=now(); return new; end $$;
create trigger grade_timestamp before update of grade, feedback on public.submissions for each row execute function edupath_internal.grade_timestamp();
create policy reviews_read on public.reviews for select to authenticated using (exists(select 1 from public.courses where id=course_id));
create policy review_enrolled on public.reviews for insert to authenticated with check (user_id=(select auth.uid()) and edupath_internal.enrolled(course_id));
create policy reply_review on public.reviews for update to authenticated using (edupath_internal.owns(course_id)) with check (edupath_internal.owns(course_id));
grant insert(course_id,rating,body),update(reply) on public.reviews to authenticated;

create policy own_membership on public.conversation_members for select to authenticated using (user_id=(select auth.uid()));
create policy read_receipt on public.conversation_members for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
grant update(read_at) on public.conversation_members to authenticated;
create policy conversation_read on public.conversations for select to authenticated using (exists(select 1 from public.conversation_members where conversation_id=id and user_id=(select auth.uid())));
create policy message_read on public.messages for select to authenticated using (exists(select 1 from public.conversation_members m where m.conversation_id=messages.conversation_id and m.user_id=(select auth.uid())));
create policy message_send on public.messages for insert to authenticated with check (
  sender_id=(select auth.uid()) and exists(select 1 from public.conversation_members m where m.conversation_id=messages.conversation_id and m.user_id=(select auth.uid()))
);
grant insert(id,conversation_id,body) on public.messages to authenticated;
alter publication supabase_realtime add table public.messages;

do $$
declare t text;
begin
  foreach t in array array['notes','vocabulary','notice_reads','reminders'] loop
    execute format('create policy owned on public.%I to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',t);
    execute format('grant insert,update,delete on public.%I to authenticated',t);
  end loop;
end $$;
create policy posts_read on public.posts for select to authenticated using (true);
create policy comments_read on public.comments for select to authenticated using (true);
create policy post_write on public.posts for insert to authenticated with check (user_id=(select auth.uid()));
create policy comment_write on public.comments for insert to authenticated with check (user_id=(select auth.uid()));
grant insert(category_id,title,body) on public.posts to authenticated;
grant insert(post_id,body) on public.comments to authenticated;
create policy announcements_enrolled on public.announcements for select to authenticated using (edupath_internal.enrolled(course_id));
create policy feedback_write on public.feedback for insert to authenticated with check (user_id=(select auth.uid()));
create policy feedback_own on public.feedback for select to authenticated using (user_id=(select auth.uid()));
grant insert(topic,body) on public.feedback to authenticated;
create policy plans_read on public.plans for select to authenticated using (true);
create policy promos_read on public.promos for select to authenticated using (expires_at is null or expires_at>now());
create policy ledger_read on public.transactions for select to authenticated using (user_id=(select auth.uid()) or instructor_id=(select auth.uid()));
create policy payouts_read on public.withdrawals for select to authenticated using (instructor_id=(select auth.uid()));

-- Narrow operation role, with RLS enforced and no client role membership.
create role edupath_actions nologin noinherit nobypassrls;
grant edupath_actions to postgres;
grant usage on schema public,auth,edupath_internal to edupath_actions;
grant execute on function auth.uid() to edupath_actions;
grant select on public.profiles,public.courses,public.plans,public.promos,public.enrollments,
  public.transactions,public.withdrawals,public.payout_locks,public.completions,public.attempts to edupath_actions;
grant insert on public.enrollments,public.transactions,public.withdrawals,public.payout_locks to edupath_actions;
grant update(instructor_id) on public.payout_locks to edupath_actions;
create policy action_profile_read on public.profiles for select to edupath_actions using ((select auth.uid()) is not null);
create policy action_catalog_read on public.courses for select to edupath_actions using (published);
create policy action_plans on public.plans for select to edupath_actions using (true);
create policy action_promos on public.promos for select to edupath_actions using (expires_at is null or expires_at>now());
create policy action_enrollment_read on public.enrollments for select to edupath_actions using (user_id=(select auth.uid()));
create policy action_enrollment_insert on public.enrollments for insert to edupath_actions with check (user_id=(select auth.uid()));
create policy action_ledger_read on public.transactions for select to edupath_actions using (user_id=(select auth.uid()) or instructor_id=(select auth.uid()));
create policy action_ledger_insert on public.transactions for insert to edupath_actions with check (user_id=(select auth.uid()));
create policy action_withdrawals_read on public.withdrawals for select to edupath_actions using (instructor_id=(select auth.uid()));
create policy action_withdrawals_insert on public.withdrawals for insert to edupath_actions with check (instructor_id=(select auth.uid()));
create policy action_lock on public.payout_locks to edupath_actions using (instructor_id=(select auth.uid())) with check (instructor_id=(select auth.uid()));
create policy action_completion_aggregates on public.completions for select to edupath_actions using ((select auth.uid()) is not null);
create policy action_attempt_aggregates on public.attempts for select to edupath_actions using ((select auth.uid()) is not null);

create function edupath_internal.purchase(p_course uuid,p_plan text,p_method text,p_promo text,p_quote integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); total integer; seller uuid; label text; receipt uuid; discount integer;
begin
  if not exists(select 1 from public.profiles where id=actor and role='learner') or num_nonnulls(p_course,p_plan)<>1 then
    raise exception 'A learner and one item are required';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text || ':' || coalesce(p_course::text,p_plan),0));
  select id into receipt from public.transactions where user_id=actor and (course_id=p_course or plan_id=p_plan);
  if receipt is not null then return receipt; end if;
  if p_course is not null then
    select price,instructor_id,title into total,seller,label from public.courses where id=p_course and published;
    if exists(select 1 from public.enrollments where course_id=p_course and user_id=actor) then
      raise exception 'This course is already in My Courses';
    end if;
  else
    select price,title into total,label from public.plans where id=p_plan;
  end if;
  if total is null then raise exception 'This item is unavailable'; end if;
  if nullif(trim(p_promo),'') is not null then
    select percent into discount from public.promos where code=upper(trim(p_promo));
    if discount is null then raise exception 'The promo code is unavailable'; end if;
    total := total * (100-discount) / 100;
  end if;
  if total is distinct from p_quote then raise exception 'The price changed. Refresh checkout and try again'; end if;
  if total>0 and (p_method is null or p_method not in ('Card','Bank transfer','E-wallet')) then raise exception 'Select a payment method'; end if;
  insert into public.transactions(user_id,course_id,plan_id,instructor_id,description,amount,method)
    values(actor,p_course,p_plan,seller,label,total,case when total=0 then 'Free' else p_method end) returning id into receipt;
  if p_course is not null then insert into public.enrollments(user_id,course_id) values(actor,p_course); end if;
  return receipt;
end $$;
create function edupath_internal.withdraw(p_id uuid,p_amount integer,p_method text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); balance bigint;
begin
  if not exists(select 1 from public.profiles where id=actor and role='instructor') then raise exception 'Instructor access required'; end if;
  insert into public.payout_locks(instructor_id) values(actor) on conflict do nothing;
  perform 1 from public.payout_locks where instructor_id=actor for update;
  if exists(select 1 from public.withdrawals where id=p_id and instructor_id=actor) then return p_id; end if;
  select coalesce((select sum(amount) from public.transactions where instructor_id=actor),0)
    - coalesce((select sum(amount) from public.withdrawals where instructor_id=actor),0) into balance;
  if p_amount is null or p_amount<=0 or p_amount>balance then raise exception 'Enter an amount within your available balance'; end if;
  insert into public.withdrawals(id,instructor_id,amount,method) values(p_id,actor,p_amount,p_method);
  return p_id;
end $$;
create function edupath_internal.leaderboard() returns table(user_id uuid, name text, avatar text, xp bigint)
language sql stable security definer set search_path = '' as $$
  with points as (
    select user_id, count(*)*10 as xp from public.completions group by user_id
    union all
    select user_id, count(distinct exercise_id)*20 from public.attempts where score>=60 group by user_id
  )
  select p.id,p.name,p.avatar,coalesce(sum(points.xp),0)::bigint from public.profiles p left join points on points.user_id=p.id
  where p.role='learner' and (select auth.uid()) is not null group by p.id order by 4 desc,p.name,p.id;
$$;

grant create on schema edupath_internal to edupath_actions;
alter function edupath_internal.purchase(uuid,text,text,text,integer) owner to edupath_actions;
alter function edupath_internal.withdraw(uuid,integer,text) owner to edupath_actions;
alter function edupath_internal.leaderboard() owner to edupath_actions;
revoke create on schema edupath_internal from edupath_actions;
revoke all on all functions in schema edupath_internal from public,anon;
grant execute on function edupath_internal.owns(uuid),edupath_internal.enrolled(uuid),
  edupath_internal.purchase(uuid,text,text,text,integer),edupath_internal.withdraw(uuid,integer,text),edupath_internal.leaderboard() to authenticated;

create function public.purchase(p_course uuid,p_plan text,p_method text,p_promo text,p_quote integer) returns uuid
language sql set search_path = '' as $$ select edupath_internal.purchase(p_course,p_plan,p_method,p_promo,p_quote); $$;
create function public.withdraw(p_id uuid,p_amount integer,p_method text) returns uuid
language sql set search_path = '' as $$ select edupath_internal.withdraw(p_id,p_amount,p_method); $$;
create function public.leaderboard() returns table(user_id uuid,name text,avatar text,xp bigint)
language sql stable set search_path = '' as $$ select * from edupath_internal.leaderboard(); $$;
revoke all on function public.purchase(uuid,text,text,text,integer),public.withdraw(uuid,integer,text),public.leaderboard() from public,anon;
grant execute on function public.purchase(uuid,text,text,text,integer),public.withdraw(uuid,integer,text),public.leaderboard() to authenticated;

insert into public.categories(id,title,icon,position) values
  ('python','Programming','code',1),('english','Languages','translate',2),('design','UI/UX','brush',3),
  ('data','Data Science','insights',4),('business','Business','work-outline',5),('science','Science','science',6);
insert into public.plans values ('premium','EduPath Premium','A one-time demo plan for the Premium learning track and achievement recognition.',199000);
insert into public.promos values ('EDUPATH10',10,'10% off your simulated order',null);
commit;
