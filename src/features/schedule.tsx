import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { useLearner } from './library';
import { Assignment, Submission, dateTime, day, shortTime } from './model';
import { useAuth } from './session';
import { Badge, Btn, C, Card, Chips, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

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
  const offset=span==='Month'?(new Date(monthStart).getUTCDay()+6)%7:0;
  const cells=[...Array.from({length:offset},()=>null),...displayDays];
  if(id)return <Screen title="Reminder Details" tabContext="forum">
    <State state={state}>{selectedReminder?<>
      <Card style={{backgroundColor:selectedReminder.done?C.pale:C.orange}}><View style={S.row}>
        <Icon name={selectedReminder.done?'check-circle':'alarm'} color={C.ink} /><Txt weight="bold" style={S.flexText}>{selectedReminder.done?'Reminder completed':'Personal study reminder'}</Txt>
      </View></Card>
      <Card raised><Badge>{selectedReminder.done?'COMPLETE':'STUDY REMINDER'}</Badge>
        <Title size={23}>{selectedReminder.title}</Title><View style={S.row}><Icon name="calendar-today" color={C.accent} size={18} /><Txt tone={C.muted} style={S.flexText}>{dateTime(selectedReminder.starts_at)} GMT+7</Txt></View>
      </Card>
      <Btn label={selectedReminder.done?'Mark as pending':'Mark complete'} icon={selectedReminder.done?'undo':'check'} onPress={()=>setDone(selectedReminder)} busy={action.busy} />
      <Card><Section title="Reminder Overview" icon="event-note" />
        <Row title="Scheduled study time" sub={`${shortTime(selectedReminder.starts_at)} GMT+7`} icon="schedule" />
        <Btn label="Delete reminder" kind="text" disabled={action.busy} onPress={()=>void action.run(async()=>{
          await read(db.from('reminders').delete().eq('id',id));
          go('schedule',{},true);
        })} />
      </Card>
      <Btn label="Back to Schedule" kind="text" icon="arrow-back" onPress={()=>go('schedule',{},true)} />
      <ErrorText>{action.error}</ErrorText>
    </>:<Empty title="Reminder unavailable" />}</State>
  </Screen>;
  return <Screen title="Study Schedule" tabContext="forum" tools={<IconBtn label="Add reminder" name="add" onPress={()=>{setDate(picked);setAdding(v=>!v);}} />}>
    {adding?<Card><Section title="Add Personal Reminder" /><Field label="Reminder" value={title} onChangeText={setTitle} maxLength={100} />
      <Field label="Date · YYYY-MM-DD" value={date} onChangeText={setDate} maxLength={10} /><Field label="Time · HH:mm (GMT+7)" value={time} onChangeText={setTime} maxLength={5} />
      <Btn label="Save reminder" busy={action.busy} disabled={!title.trim()||!local} onPress={()=>void action.run(async()=>{
        await read(db.from('reminders').insert({title:title.trim(),starts_at:local}));setAdding(false);setTitle('');setPicked(date);await state.refresh();
      })} /><ErrorText>{action.error}</ErrorText></Card>:null}
    <Card><View style={S.between}><IconBtn name="chevron-left" label="Previous dates" onPress={()=>setPicked(day(span==='Week'?stamp-7*86400000:monthStart-86400000))} />
      <Txt size={17} weight="bold" style={S.flexText}>{monthName(stamp)}</Txt>
      <IconBtn name="chevron-right" label="Next dates" onPress={()=>setPicked(day(span==='Week'?stamp+7*86400000:monthStart+monthDays*86400000))} /></View>
      <Chips items={['Month','Week'].map(x=>({id:x,title:x}))} selected={span} onSelect={setSpan} />
      <View style={{flexDirection:'row',flexWrap:'wrap',rowGap:5}}>
        {['M','T','W','T','F','S','S'].map((text,i)=><View key={i} style={{width:'14.28%',alignItems:'center'}}><Txt size={10} weight="inter" tone={C.faint}>{text}</Txt></View>)}
        {cells.map((key,i)=>{
          const reminder=state.data?.some(r=>day(r.starts_at)===key);
          const assignment=learner.data?.assignments.some(a=>day(a.due_at)===key);
          return key?<View key={key} style={{width:'14.28%',paddingHorizontal:2}}>
            <Pressable accessibilityRole="button" accessibilityLabel={key} accessibilityState={{selected:picked===key}} onPress={()=>setPicked(key)}
              style={{alignItems:'center',justifyContent:'center',minHeight:38,paddingVertical:5,gap:3,borderRadius:10,backgroundColor:picked===key?C.accent:C.pale}}>
              <Txt size={12} weight="inter" tone={picked===key?C.card:C.ink}>{key.slice(8)}</Txt>
              <View style={{height:5,flexDirection:'row',gap:3}}>
                {assignment?<View style={{width:5,height:5,borderRadius:3,backgroundColor:C.orange}} />:null}
                {reminder?<View style={{width:5,height:5,borderRadius:3,backgroundColor:picked===key?C.card:C.accent}} />:null}
              </View>
            </Pressable>
          </View>:<View key={'lead-'+i} style={{width:'14.28%'}} />;
        })}
      </View>
    </Card>
    <View style={S.wrap}><Badge warm>Due Date</Badge><Badge>Study Reminder</Badge>{preferences?.reminder?<Badge tone="neutral">Daily Goal</Badge>:null}</View>
    <State state={state}><State state={learner}>{(()=>{
      const reminders=state.data?.filter(r=>day(r.starts_at)===picked)??[];
      const assignments=learner.data?.assignments.filter(a=>day(a.due_at)===picked)??[];
      const daily=preferences?.reminder&&dateFromFields(picked,preferences.reminder_time.slice(0,5));
      const agendaTotal=reminders.length+assignments.length+Number(Boolean(daily));
      const agendaDate=new Intl.DateTimeFormat('en-GB',{weekday:'long',month:'short',day:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(stamp);
      return <>
        <View style={S.between}><View style={S.flexColumn}><Title size={20} sub={agendaDate}>{picked===day()?'Today’s Agenda':'Agenda'}</Title></View><Badge tone="neutral">{`${agendaTotal} ${agendaTotal===1?'event':'events'}`}</Badge></View>
        {assignments.map(assignment=><Card key={assignment.id} style={{borderLeftWidth:4,borderLeftColor:C.orange}}>
          <View style={S.wrap}><Badge warm>ASSIGNMENT DUE</Badge><Txt size={12} tone={C.muted}>{shortTime(assignment.due_at)} GMT+7</Txt></View>
          <Title size={18}>{assignment.title}</Title>
          <Btn label="Review assignment" kind="text" icon="assignment" onPress={()=>go('assignment',{id:assignment.id})} />
        </Card>)}
        {reminders.map(reminder=><Card key={reminder.id} style={{borderLeftWidth:4,borderLeftColor:C.accent}}>
          <View style={S.wrap}><Badge tone={reminder.done?'green':'neutral'}>{reminder.done?'COMPLETE':'PERSONAL REMINDER'}</Badge><Txt size={12} tone={C.muted}>{shortTime(reminder.starts_at)} GMT+7</Txt></View>
          <Row title={reminder.title} icon="event" onPress={()=>go('reminder',{id:reminder.id})} />
        </Card>)}
        {daily?<Card style={{borderLeftWidth:4,borderLeftColor:C.accent}}><Badge>DAILY GOAL</Badge><Row title={`Study for ${preferences!.daily_minutes} minutes`} sub={`${shortTime(daily)} GMT+7`} icon="alarm" onPress={()=>go('today')} /></Card>:null}
        {!daily&&!assignments.length&&!reminders.length?<Empty title="No tasks scheduled" body="Choose another day or add a personal reminder." icon="event" />:null}
      </>;
    })()}</State></State>
    <Card raised><Btn label="Add personal reminder" kind="text" icon="add-circle" onPress={()=>{setDate(picked);setAdding(true);}} /></Card>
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
  return <Screen title="Notifications" tabContext="home" tools={<IconBtn label="Profile" name="figma-account" filled onPress={()=>go('profile')} />}><State state={state}>
    <View style={[S.wrap,{justifyContent:'space-between'}]}><View style={S.wrap}><Title size={17}>Inbox</Title><Badge>{`${unread.length} UNREAD`}</Badge></View><Btn label="Mark all as read" icon="done-all" kind="text" disabled={!unread.length} onPress={()=>void action.run(async()=>{await mark(unread);await state.refresh();})} /></View>
    <Chips items={['All','Academic','Course'].map(i=>({id:i,title:i}))} selected={filter} onSelect={setFilter} />
    {state.data?.notices.filter(n=>filter==='All'||n.topic===filter).map(n=><Card key={n.key}><View style={[S.wrap,{gap:6}]}><View style={S.iconBox}><Icon name={n.topic==='Academic'?'workspace-premium':'campaign'} /></View>
      <Badge warm={!state.data?.reads.has(n.key)}>{n.topic.toUpperCase()}</Badge><Txt size={11} tone={C.muted}>{dateTime(n.time)}</Txt>
      {!state.data?.reads.has(n.key)?<View style={{marginLeft:'auto',width:7,height:7,borderRadius:4,backgroundColor:C.purple}} />:null}</View>
      <Title size={17}>{n.title}</Title><Txt tone={C.muted}>{n.body}</Txt>
      <Btn label={n.topic==='Academic'?'View grade and feedback':'Open course syllabus'} icon={n.topic==='Academic'?'fact-check':'menu-book'} kind="outline" onPress={()=>void action.run(async()=>{
        await mark([n]);go(n.screen,{id:n.id});
      })} />
    </Card>)}
    {!state.data?.notices.some(n=>filter==='All'||n.topic===filter)?<Empty title="No notifications" />:null}
    <ErrorText>{action.error}</ErrorText>
  </State></Screen>;
}
