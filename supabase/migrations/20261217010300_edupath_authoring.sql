begin;
alter table public.courses add column subtitle text not null default '',
  add column audience text not null default '', add column outcomes text not null default '';
grant insert(subtitle,audience,outcomes),update(subtitle,audience,outcomes) on public.courses to authenticated;

create function public.save_lesson(
  p_id uuid,p_course uuid,p_module uuid,p_title text,p_kind text,p_minutes integer,p_preview boolean,
  p_body text,p_media text,p_slides text[]
) returns uuid language plpgsql set search_path = '' as $$
declare target uuid;
begin
  if not edupath_internal.owns(p_course) then raise exception 'Course access required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_course::text,1));
  if p_id is null then
    insert into public.lessons(course_id,module_id,title,kind,position,minutes,preview)
    values(p_course,p_module,trim(p_title),p_kind,
      (select coalesce(max(position),0)+1 from public.lessons where course_id=p_course),p_minutes,p_preview)
    returning id into target;
  else
    update public.lessons set module_id=p_module,title=trim(p_title),kind=p_kind,minutes=p_minutes,preview=p_preview
      where id=p_id and course_id=p_course returning id into target;
    if target is null then raise exception 'Lesson unavailable'; end if;
  end if;
  insert into public.lesson_materials(lesson_id,body,media_url,slides)
    values(target,p_body,p_media,p_slides)
    on conflict(lesson_id) do update set body=excluded.body,media_url=excluded.media_url,slides=excluded.slides;
  return target;
end $$;

create function public.move_curriculum(p_course uuid,p_item uuid,p_target uuid,p_kind text) returns void
language plpgsql set search_path = '' as $$
declare first integer; second integer; first_module uuid; second_module uuid;
begin
  if not edupath_internal.owns(p_course) then raise exception 'Course access required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_course::text,1));
  if p_kind='module' then
    select position into first from public.modules where id=p_item and course_id=p_course;
    select position into second from public.modules where id=p_target and course_id=p_course;
    if first is null or second is null then raise exception 'Module unavailable'; end if;
    update public.modules set position=case when id=p_item then second else first end
      where course_id=p_course and id in (p_item,p_target);
  elsif p_kind='lesson' then
    select position,module_id into first,first_module from public.lessons where id=p_item and course_id=p_course;
    select position,module_id into second,second_module from public.lessons where id=p_target and course_id=p_course;
    if first is null or second is null or first_module<>second_module then raise exception 'Lessons must be in the same module'; end if;
    update public.lessons set position=case when id=p_item then second else first end
      where course_id=p_course and id in (p_item,p_target);
  else raise exception 'Unsupported curriculum type';
  end if;
end $$;
revoke all on function public.save_lesson(uuid,uuid,uuid,text,text,integer,boolean,text,text,text[]),
  public.move_curriculum(uuid,uuid,uuid,text) from public,anon;
grant execute on function public.save_lesson(uuid,uuid,uuid,text,text,integer,boolean,text,text,text[]),
  public.move_curriculum(uuid,uuid,uuid,text) to authenticated;
commit;
