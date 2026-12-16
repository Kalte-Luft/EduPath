begin;
grant select on public.conversation_members to edupath_actions;
create policy action_membership on public.conversation_members for select to edupath_actions using (user_id=(select auth.uid()));
grant create on schema edupath_internal to edupath_actions;
create function edupath_internal.chat_member(chat uuid) returns boolean
  language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.conversation_members m where m.conversation_id=chat and m.user_id=(select auth.uid()));
$$;
alter function edupath_internal.chat_member(uuid) owner to edupath_actions;
revoke create on schema edupath_internal from edupath_actions;
revoke all on function edupath_internal.chat_member(uuid) from public,anon;
grant execute on function edupath_internal.chat_member(uuid) to authenticated;
-- Peers are visible in a shared conversation. Personal read timestamps stay private.
revoke select on public.conversation_members from authenticated;
grant select(conversation_id,user_id) on public.conversation_members to authenticated;
create policy member_directory on public.conversation_members for select to authenticated
  using (edupath_internal.chat_member(conversation_id));
grant create on schema edupath_internal to edupath_actions;
create function edupath_internal.chat_reads() returns table(conversation_id uuid,read_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select m.conversation_id,m.read_at from public.conversation_members m where m.user_id=(select auth.uid());
$$;
alter function edupath_internal.chat_reads() owner to edupath_actions;
revoke create on schema edupath_internal from edupath_actions;
revoke all on function edupath_internal.chat_reads() from public,anon;
create function public.my_chat_reads() returns table(conversation_id uuid,read_at timestamptz)
  language sql stable security invoker set search_path = '' as $$
  select * from edupath_internal.chat_reads();
$$;
revoke all on function public.my_chat_reads() from public,anon;
grant execute on function edupath_internal.chat_reads(),public.my_chat_reads() to authenticated;
grant create on schema edupath_internal to edupath_actions;
grant update(read_at) on public.conversation_members to edupath_actions;
create policy action_chat_read on public.conversation_members for update to edupath_actions
  using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create function edupath_internal.mark_read(chat uuid, latest timestamptz) returns void
  language sql security definer set search_path = '' as $$
  update public.conversation_members set read_at=least(latest,now())
  where conversation_id=chat and user_id=(select auth.uid()) and (read_at is null or read_at<least(latest,now()));
$$;
alter function edupath_internal.mark_read(uuid,timestamptz) owner to edupath_actions;
revoke create on schema edupath_internal from edupath_actions;
create function public.mark_chat_read(chat uuid,latest timestamptz) returns void
  language sql set search_path = '' as $$ select edupath_internal.mark_read(chat,latest); $$;
revoke all on function edupath_internal.mark_read(uuid,timestamptz),public.mark_chat_read(uuid,timestamptz) from public,anon;
grant execute on function edupath_internal.mark_read(uuid,timestamptz),public.mark_chat_read(uuid,timestamptz) to authenticated;
commit;
