import { useState } from 'react';
import { View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { useLearner } from './library';
import { Assignment, Submission, dateTime, day, shortTime } from './model';
import { useAuth } from './session';
import { Badge, Btn, C, Card, Chips, Empty, ErrorText, Field, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

type Reminder={id:string;title:string;starts_at:string;done:boolean};
type Notice={ key:string; title:string; body:string; time:string; topic:string; screen:string; id:string };
type Announcement={id:string;course_id:string;title:string;body:string;created_at:string};
function dateFromFields(date:string,time:string) {
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
  const parsed=Date.parse(`${date}T${time}:00+07:00`);
  if(!Number.isFinite(parsed)||day(parsed)!==date)return null;
  return new Date(parsed).toISOString();
}
function datum(key:string) {return Date.parse(`${key}T12:00:00+07:00`);}
function monthName(timestamp:number) {
  return new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(timestamp);
}
export function StudySchedule({id}:{id?:string}) {
  const {profile,preferences}=useAuth();
  const me=profile!.id;
  const learner=useLearner(me);
  const [picked,setPicked]=useState(day());
  const [span,setSpan]=useState('Week');
  const [adding,setAdding]=useState(false);
  const [title,setTitle]=useState('');
  const [date,setDate]=useState(day());
  const [time,setTime]=useState('19:00');
  const state=useData(()=>read<Reminder[]>(db.from('reminders').select('id,title,starts_at,done').eq('user_id',me).order('starts_at')),[me]);
  const action=useAction();
  const stamp=datum(picked);
  const monday=stamp-((new Date(stamp).getUTCDay()+6)%7)*86400000;
  const monthStart=datum(picked.slice(0,7)+'-01');
  const selectedReminder=state.data?.find(r=>r.id===id);
  const local=dateFromFields(date,time);
  const setDone=(r:Reminder)=>void action.run(async()=>{await read(db.from('reminders').update({done:!r.done}).eq('id',r.id));await state.refresh();});
  const monthDays=new Date(Date.UTC(Number(picked.slice(0,4)),Number(picked.slice(5,7)),0)).getUTCDate();
  const displayDays=Array.from({length:span==='Week'?7:monthDays},(_,i)=>day((span==='Week'?monday:monthStart)+i*86400000));
  if(id)return <Screen title="Reminder Details"><State state={state}>{selectedReminder?<Card><Badge>{selectedReminder.done?'COMPLETE':'STUDY REMINDER'}</Badge>
    <Title>{selectedReminder.title}</Title><Txt>{dateTime(selectedReminder.starts_at)} GMT+7</Txt>
    <Btn label={selectedReminder.done?'Mark as pending':'Mark complete'} onPress={()=>setDone(selectedReminder)} busy={action.busy} />
    <Btn label="Delete reminder" kind="text" onPress={()=>void action.run(async()=>{await read(db.from('reminders').delete().eq('id',id));go('schedule',{},true);})} /><ErrorText>{action.error}</ErrorText>
  </Card>:<Empty title="Reminder unavailable" />}</State></Screen>;
  return <Screen title="Study Schedule" tools={<IconBtn label="Add reminder" name="add" onPress={()=>{setDate(picked);setAdding(v=>!v);}} />}>
    {adding?<Card><Section title="Add Personal Reminder" /><Field label="Reminder" value={title} onChangeText={setTitle} maxLength={100} />
      <Field label="Date · YYYY-MM-DD" value={date} onChangeText={setDate} maxLength={10} /><Field label="Time · HH:mm (GMT+7)" value={time} onChangeText={setTime} maxLength={5} />
      <Btn label="Save reminder" busy={action.busy} disabled={!title.trim()||!local} onPress={()=>void action.run(async()=>{
        await read(db.from('reminders').insert({title:title.trim(),starts_at:local}));setAdding(false);setTitle('');setPicked(date);await state.refresh();
      })} /><ErrorText>{action.error}</ErrorText></Card>:null}
    <Card><View style={S.between}><IconBtn name="chevron-left" label="Previous dates" onPress={()=>setPicked(day(span==='Week'?stamp-7*86400000:monthStart-86400000))} />
      <Txt size={17} weight="bold" style={S.flexText}>{monthName(stamp)}</Txt>
      <IconBtn name="chevron-right" label="Next dates" onPress={()=>setPicked(day(span==='Week'?stamp+7*86400000:monthStart+monthDays*86400000))} /></View>
      <Chips items={['Month','Week'].map(x=>({id:x,title:x}))} selected={span} onSelect={setSpan} />
      <Chips items={displayDays.map(d=>({id:d,title:d.slice(8)}))} selected={picked} onSelect={setPicked} />
    </Card>
    <Section title={picked===day()?'Today’s Agenda':`Agenda · ${picked}`} />
    <State state={state}><State state={learner}>{(()=>{
      const reminders=state.data?.filter(r=>day(r.starts_at)===picked)??[];
      const assignments=learner.data?.assignments.filter(a=>day(a.due_at)===picked)??[];
      const daily=preferences?.reminder&&dateFromFields(picked,preferences.reminder_time.slice(0,5));
      return <>
        {daily?<Card><Badge>DAILY GOAL</Badge><Row title={`Study for ${preferences!.daily_minutes} minutes`} sub={`${shortTime(daily)} GMT+7`} icon="alarm" onPress={()=>go('today')} /></Card>:null}
        {assignments.map(a=><Card key={a.id}><Badge warm>ASSIGNMENT DUE</Badge><Row title={a.title} sub={`${shortTime(a.due_at)} GMT+7`} icon="assignment" onPress={()=>go('assignment',{id:a.id})} /></Card>)}
        {reminders.map(r=><Card key={r.id}><Badge tone={r.done?'green':'neutral'}>{r.done?'COMPLETE':'PERSONAL REMINDER'}</Badge>
          <Row title={r.title} sub={`${shortTime(r.starts_at)} GMT+7`} icon="event" onPress={()=>go('reminder',{id:r.id})} /></Card>)}
        {!daily&&!assignments.length&&!reminders.length?<Empty title="No tasks scheduled" body="Choose another day or add a personal reminder." icon="event" />:null}
      </>;
    })()}</State></State>
    <Btn label="Add personal reminder" kind="outline" icon="add" onPress={()=>{setDate(picked);setAdding(true);}} />
  </Screen>;
}

export function Notifications() {
  const {profile}=useAuth();const me=profile!.id;
  const action=useAction();
  const [filter,setFilter]=useState('All');
  const state=useData(async()=>{
    const [announcements,submissions,assignments,reads]=await Promise.all([
      read<Announcement[]>(db.from('announcements').select('*').order('created_at',{ascending:false})),
      read<Submission[]>(db.from('submissions').select('*').eq('user_id',me).not('graded_at','is',null)),
      read<Assignment[]>(db.from('assignments').select('*')),
      read<{notice_key:string}[]>(db.from('notice_reads').select('notice_key').eq('user_id',me)),
    ]);
    const notices:Notice[]=[
      ...announcements.map(a=>({key:`announcement:${a.id}`,title:a.title,body:a.body,time:a.created_at,topic:'Course',screen:'syllabus',id:a.course_id})),
      ...submissions.map(s=>({key:`grade:${s.assignment_id}:${s.graded_at}`,title:assignments.find(a=>a.id===s.assignment_id)?.title??'Assignment graded',
        body:`Grade ${s.grade}/100${s.feedback?` · ${s.feedback}`:''}`,time:s.graded_at!,topic:'Academic',screen:'grades',id:s.assignment_id})),
    ];
    return {notices:notices.sort((a,b)=>b.time.localeCompare(a.time)),reads:new Set(reads.map(r=>r.notice_key))};
  },[me]);
  const unread=state.data?.notices.filter(n=>!state.data?.reads.has(n.key))??[];
  const mark=(rows:Notice[])=>read(db.from('notice_reads').upsert(rows.map(n=>({user_id:me,notice_key:n.key})),{onConflict:'user_id,notice_key',ignoreDuplicates:true}));
  return <Screen title="Notifications"><State state={state}>
    <View style={S.wrap}><Badge>{`${unread.length} UNREAD`}</Badge><Btn label="Mark all as read" kind="text" disabled={!unread.length} onPress={()=>void action.run(async()=>{await mark(unread);await state.refresh();})} /></View>
    <Chips items={['All','Academic','Course'].map(i=>({id:i,title:i}))} selected={filter} onSelect={setFilter} />
    {state.data?.notices.filter(n=>filter==='All'||n.topic===filter).map(n=><Card key={n.key}><View style={S.wrap}><Badge warm={!state.data?.reads.has(n.key)}>{n.topic.toUpperCase()}</Badge>
      <Txt size={11} tone={C.muted}>{dateTime(n.time)}</Txt></View>
      <Title size={17}>{n.title}</Title><Txt tone={C.muted}>{n.body}</Txt>
      <Btn label={n.topic==='Academic'?'View grade and feedback':'Open course syllabus'} kind="outline" onPress={()=>void action.run(async()=>{
        await mark([n]);go(n.screen,{id:n.id});
      })} />
    </Card>)}
    {!state.data?.notices.some(n=>filter==='All'||n.topic===filter)?<Empty title="No notifications" />:null}
    <ErrorText>{action.error}</ErrorText>
  </State></Screen>;
}
