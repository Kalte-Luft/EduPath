begin;
create table public.study_groups (
  conversation_id uuid primary key references public.conversations on delete cascade,
  owner_id uuid not null references public.profiles on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  description text not null check (length(trim(description)) between 1 and 500),
  category_id text not null references public.categories,
  created_at timestamptz not null default now()
);
alter table public.study_groups enable row level security;
revoke all on public.study_groups from public,anon,authenticated;
grant select on public.study_groups to authenticated;
create policy group_directory on public.study_groups for select to authenticated using (true);
grant select,insert on public.study_groups to edupath_actions;
grant insert on public.conversations,public.conversation_members to edupath_actions;
create policy action_group_directory on public.study_groups for select to edupath_actions using ((select auth.uid()) is not null);
create policy action_create_group on public.study_groups for insert to edupath_actions with check (owner_id=(select auth.uid()));
create policy action_create_conversation on public.conversations for insert to edupath_actions with check (kind='group' and (select auth.uid()) is not null);
create policy action_join_group on public.conversation_members for insert to edupath_actions with check (
  user_id=(select auth.uid()) and exists(select 1 from public.study_groups g where g.conversation_id=conversation_members.conversation_id)
);

create function edupath_internal.create_group(p_title text,p_description text,p_category text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid(); chat uuid:=gen_random_uuid();
begin
  if not exists(select 1 from public.profiles where id=actor) then raise exception 'EduPath account required'; end if;
  insert into public.conversations(id,title,description,kind) values(chat,trim(p_title),trim(p_description),'group');
  insert into public.study_groups(conversation_id,owner_id,title,description,category_id)
    values(chat,actor,trim(p_title),trim(p_description),p_category);
  insert into public.conversation_members(conversation_id,user_id) values(chat,actor);
  return chat;
end $$;
create function edupath_internal.join_group(chat uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid:=auth.uid();
begin
  if not exists(select 1 from public.profiles where id=actor) then raise exception 'EduPath account required'; end if;
  if not exists(select 1 from public.study_groups where conversation_id=chat) then raise exception 'Study group unavailable'; end if;
  insert into public.conversation_members(conversation_id,user_id) values(chat,actor) on conflict do nothing;
  return chat;
end $$;
create function edupath_internal.ranked_learners(p_period text) returns table(user_id uuid,name text,avatar text,xp bigint)
language sql stable security definer set search_path = '' as $$
  with cutoff as (
    select case p_period
      when 'Weekly' then date_trunc('week',now(),'Asia/Ho_Chi_Minh')
      when 'Monthly' then date_trunc('month',now(),'Asia/Ho_Chi_Minh')
      else '-infinity'::timestamptz end as starts
  ), earned as (
    select user_id,created_at,10 as value from public.completions
    union all
    select user_id,min(created_at),20 from public.attempts where score>=60 group by user_id,exercise_id
  )
  select p.id,p.name,p.avatar,coalesce(sum(earned.value),0)::bigint
  from public.profiles p cross join cutoff
  left join earned on earned.user_id=p.id and earned.created_at>=cutoff.starts
  where p.role='learner' and (select auth.uid()) is not null
  group by p.id order by 4 desc,p.name,p.id;
$$;
grant create on schema edupath_internal to edupath_actions;
alter function edupath_internal.create_group(text,text,text) owner to edupath_actions;
alter function edupath_internal.join_group(uuid) owner to edupath_actions;
alter function edupath_internal.ranked_learners(text) owner to edupath_actions;
revoke create on schema edupath_internal from edupath_actions;

create function public.create_study_group(p_title text,p_description text,p_category text) returns uuid language sql set search_path = ''
as $$ select edupath_internal.create_group(p_title,p_description,p_category); $$;
create function public.join_study_group(chat uuid) returns uuid language sql set search_path = ''
as $$ select edupath_internal.join_group(chat); $$;
create function public.ranked_learners(p_period text) returns table(user_id uuid,name text,avatar text,xp bigint)
language sql stable set search_path = '' as $$ select * from edupath_internal.ranked_learners(p_period); $$;
revoke all on function edupath_internal.create_group(text,text,text),edupath_internal.join_group(uuid),edupath_internal.ranked_learners(text),
  public.create_study_group(text,text,text),public.join_study_group(uuid),public.ranked_learners(text) from public,anon;
grant execute on function edupath_internal.create_group(text,text,text),edupath_internal.join_group(uuid),edupath_internal.ranked_learners(text),
  public.create_study_group(text,text,text),public.join_study_group(uuid),public.ranked_learners(text) to authenticated;
commit;
