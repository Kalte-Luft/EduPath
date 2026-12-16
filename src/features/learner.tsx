import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Share, Switch, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { useLearner } from './library';
import { Assignment, Course, dateTime, day, percent, progress, streakFor, xpFor } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, CourseTile, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

const activityRoutes=[['streak','Study Streak','local-fire-department'],['weekly','Weekly Goals','flag'],['statistics','Learning Statistics','insert-chart-outlined'],
  ['badges','Badges','military-tech'],['xp','Level and XP','stars'],['quests','Daily Quests','emoji-events'],['skills','Skill Tree','account-tree'],
  ['achievements','Share achievement','share'],['leaderboard','Leaderboard','leaderboard']];
const settingsRoutes=[['learning-settings','Learning Settings','settings'],['reminder-settings','Study Reminders','alarm'],['display','Display & Accessibility','visibility'],
  ['schedule','Study Schedule','event'],['certificates','Certificates','workspace-premium'],['gradebook','Gradebook','fact-check'],
  ['premium','EduPath Premium','auto-awesome'],['transactions','Transaction History','receipt-long'],
  ['invite','Invite Friends','person-add-alt'],['help','Help Center','help-outline']];

function stats(data: NonNullable<ReturnType<typeof useLearner>['data']>) {
  const {lessons,completions,attempts,enrollments}=data;
  const today=day();
  const doneToday=completions.filter(x=>day(x.created_at)===today);
  const attemptToday=attempts.filter(x=>day(x.created_at)===today);
  const activeDays=[...completions,...attempts].map(x=>x.created_at);
  const weekStart=(()=>{
    const date=new Date(`${today}T12:00:00+07:00`);
    const d=(date.getUTCDay()+6)%7;
    return day(date.getTime()-d*86_400_000);
  })();
  const lessonMinutes=(rows:typeof completions)=>rows.reduce((sum,x)=>sum+(lessons.find(l=>l.id===x.lesson_id)?.minutes??0),0);
  const exerciseMinutes=(rows:typeof attempts)=>rows.reduce((sum,x)=>sum+(data.exercises.find(e=>e.id===x.exercise_id)?.minutes??0),0);
  const xp=xpFor(completions,attempts);
  return {doneToday,attemptToday,activeDays,weekStart,minutes:lessonMinutes(doneToday)+exerciseMinutes(attemptToday),
    totalMinutes:lessonMinutes(completions)+exerciseMinutes(attempts),
    weeklyMinutes:lessonMinutes(completions.filter(x=>day(x.created_at)>=weekStart))+exerciseMinutes(attempts.filter(x=>day(x.created_at)>=weekStart)),
    streak:streakFor(activeDays),xp,level:1+Math.floor(xp/100),
    completed:enrollments.filter(e=>{const p=progress(e.course_id,lessons,completions);return p.total>0&&p.count===p.total;})};
}
const dueLabel=(a:Assignment)=>`Due ${dateTime(a.due_at)} GMT+7`;
const closeAt=(value:number)=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(value);

export function LearnerHome() {
  const {profile,preferences} = useAuth();
  const state=useLearner(profile!.id);
  return <Screen title="Learner Home" tabs="home" lead={<View style={[S.iconBox,{width:36,height:36,backgroundColor:C.accent}]}><Txt size={18} weight="bold" tone={C.card}>E</Txt></View>} tools={<>
    <IconBtn label="Inbox" name="chat-bubble-outline" onPress={()=>go('inbox')} />
    <IconBtn label="Notifications" name="figma-bell" onPress={()=>go('notifications')} />
    <IconBtn label="Profile" name="figma-account" filled onPress={()=>go('profile')} />
  </>}>
    <State state={state}>{state.data&&(()=>{
      const data=state.data;const s=stats(data);
      const owned=new Set(data.enrollments.map(x=>x.course_id));
      const active=data.courses.find(c=>owned.has(c.id)&&progress(c.id,data.lessons,data.completions).percent<100);
      const p=active?progress(active.id,data.lessons,data.completions):null;
      const goal=preferences?.daily_minutes??20;
      const available=data.courses.filter(c=>!owned.has(c.id)).sort((a,b)=>Number(b.category_id===preferences?.interests[0])-Number(a.category_id===preferences?.interests[0]));
      return <>
        <View style={[S.wrap,{justifyContent:'space-between'}]}>
          <Title size={23} sub={`Level ${s.level} Learner`}>Hi, {profile!.name.split(' ')[0]}</Title>
          <View style={S.wrap}><Badge warm>{`🔥 ${s.streak} days`}</Badge><Badge>{`✦ ${s.xp} XP`}</Badge></View>
        </View>
        <Btn label="Search courses, topics, tutors…" icon="search" kind="outline" onPress={()=>go('search')} />
        {active&&p?<Card style={{borderTopWidth:3,borderTopColor:C.accent}}>
          <Badge>IN PROGRESS</Badge><Txt size={17} weight="bold">{active.title}</Txt><Txt tone={C.muted}>{p.next?.title??'Syllabus'}</Txt>
          <View style={S.between}><Txt size={12} weight="semi">{p.percent}% completed</Txt><Txt size={12} tone={C.muted}>{p.count}/{p.total} lessons</Txt></View><Bar value={p.percent} />
          <Btn label="Continue learning" icon="play-arrow" onPress={()=>p.next?go('lesson',{id:p.next.id}):go('syllabus',{id:active.id})} />
        </Card>:<Card><Title size={17}>Find your next course</Title><Btn label="Explore courses" onPress={()=>go('explore')} /></Card>}
        <Card><Section title="Today’s Plan" action="View all" onPress={()=>go('today')} />
          <Txt size={12} tone={C.muted}>{s.minutes} min studied · {goal} min daily goal</Txt><Bar value={percent(s.minutes,goal)} />
          {data.assignments.slice(0,1).map(a=><Row key={a.id} title={a.title} sub={dueLabel(a)} icon="assignment" onPress={()=>go('assignment',{id:a.id})} />)}
          <View style={S.wrap}><Btn label="Study schedule" kind="text" onPress={()=>go('schedule')} /><Btn label="Weekly goals" kind="text" onPress={()=>go('weekly')} /></View>
        </Card>
        <Card><Section title="Daily Quests" action="View quests" onPress={()=>go('quests')} />
          <Row title={`Study for ${goal} minutes`} sub={`${Math.min(s.minutes,goal)}/${goal} min`} icon="timer" /><Bar value={percent(s.minutes,goal)} orange />
          <Row title="Complete 1 quiz" sub={s.attemptToday.length?'Completed':'0/1 completed'} icon="quiz" /></Card>
        <Section title="Quick Categories" action="Explore all" onPress={()=>go('categories')} />
        <Chips items={data.groups} selected={preferences?.interests[0]} onSelect={category=>go('search',{category})} />
        <Section title="Recommended for You" action="See more" onPress={()=>go('recommendations')} />
        {available.length?available.map(c=><CourseTile key={c.id} compact course={c} instructor={data.profiles.find(p=>p.id===c.instructor_id)?.name} />):<Empty title="You’re enrolled in every available course" />}
      </>;
    })()}</State>
  </Screen>;
}

export function LearnerProfile({screen}: {screen:string}) {
  const auth=useAuth(), profile=auth.profile!, prefs=auth.preferences!;
  const state=useLearner(profile.id);
  const action=useAction();
  const [name,setName]=useState(profile.name);
  const [bio,setBio]=useState(profile.bio);
  const [avatar,setAvatar]=useState(profile.avatar?.startsWith('https://')?profile.avatar:'');
  const [reminderTime,setReminderTime]=useState(prefs.reminder_time.slice(0,5));
  const [saved,setSaved]=useState(false);
  const update=(changes:Parameters<typeof auth.savePreferences>[0])=>void action.run(async()=>{await auth.savePreferences(changes);setSaved(true);});
  if(screen==='edit-profile')return <Screen title="Edit Profile" footer={<><ErrorText>{action.error}</ErrorText><Btn label="Save profile" busy={action.busy} disabled={!name.trim() || (!!avatar&&!avatar.startsWith('https://'))} onPress={()=>void action.run(async()=>{
    await read(db.from('profiles').update({name:name.trim(),bio:bio.trim(),avatar:avatar.trim()||(!profile.avatar?.startsWith('https://')?profile.avatar:null)}).eq('id',profile.id).select('id').single());
    auth.refresh();go(profile.role==='instructor'?'teacher-profile':'profile',{},true);
  })} /></>}>
    <Avatar person={profile} size={84} /><Field label="Full name" value={name} onChangeText={setName} maxLength={80} />
    <Field label="About you" value={bio} onChangeText={setBio} multiline maxLength={1000} /><Field label="Profile image URL" value={avatar} onChangeText={setAvatar} placeholder="https://" autoCapitalize="none" />
  </Screen>;
  if(screen==='learning-settings'||screen==='reminder-settings'||screen==='display'){
    return <Screen title={screen==='display'?'Display & Accessibility':screen==='reminder-settings'?'Study Reminders':'Learning Settings'}>
      {screen==='learning-settings'?<><Card><Section title="Daily study goal" /><Chips items={[10,20,30,60].map(i=>({id:String(i),title:`${i} min/day`}))} selected={String(prefs.daily_minutes)} onSelect={i=>update({daily_minutes:Number(i)})} /></Card>
        <Card><Section title="Track and level" /><Chips items={['Beginner','Intermediate','Advanced'].map(i=>({id:i,title:i}))} selected={prefs.level} onSelect={level=>update({level})} />
          <Chips items={[{id:'english',title:'English'},{id:'python',title:'Python'},{id:'design',title:'UI/UX'}]} selected={prefs.interests[0]} onSelect={id=>update({interests:[id,...prefs.interests.filter(x=>x!==id)]})} /></Card>
      </>:screen==='reminder-settings'?<Card>
        <Row title="Daily study reminder" sub="Show in your study schedule" trailing={<Switch value={prefs.reminder} onValueChange={reminder=>update({reminder})} />} />
        <Field label="Reminder time · GMT+7" value={reminderTime} onChangeText={setReminderTime} placeholder="19:00" maxLength={5} />
        <Btn label="Save reminder time" disabled={!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(reminderTime)} onPress={()=>update({reminder_time:reminderTime})} />
      </Card>:<Card>
        <Row title="Larger app text" sub="Increase the size of reading and interface text." trailing={<Switch value={prefs.large_text} onValueChange={large_text=>update({large_text})} />} />
        <Row title="Higher contrast" sub="Darken secondary text." trailing={<Switch value={prefs.high_contrast} onValueChange={high_contrast=>update({high_contrast})} />} />
      </Card>}
      <ErrorText>{action.error}</ErrorText>{saved&&!action.error?<Badge tone="green">Settings saved</Badge>:null}
    </Screen>;
  }
  return <Screen title="Personal Profile" tabs={profile.role==='learner'?'profile':undefined}>
    <Card style={{alignItems:'center',paddingVertical:22}}><Avatar person={profile} size={82} /><Title>{profile.name}</Title>
      <Txt tone={C.muted} style={{textAlign:'center'}}>{profile.bio}</Txt>
      <Btn label="Edit profile" kind="outline" icon="edit" onPress={()=>go('edit-profile')} />
    </Card>
    {profile.role==='learner'?<State state={state}>{state.data&&(()=>{
      const s=stats(state.data);
      return <><View style={S.wrap}><Badge warm>{`${s.streak}-day streak`}</Badge><Badge>{`${s.xp} XP`}</Badge><Badge>{`Lv. ${s.level}`}</Badge></View>
      <Card><Section title="Learning activity" />{activityRoutes.map(([id,title,icon])=><Row key={id} title={title} icon={icon} onPress={()=>go(id)} />)}</Card>
      <Card><Section title="Settings and account" />{settingsRoutes.map(([id,title,icon])=><Row key={id} title={title} icon={icon} onPress={()=>go(id)} />)}</Card></>;
    })()}</State>:<Card><Row title="Payment and withdrawal history" icon="receipt-long" onPress={()=>go('revenue')} /><Row title="Help Center" icon="help-outline" onPress={()=>go('help')} /></Card>}
    <ErrorText>{action.error}</ErrorText><Btn label="Sign out" kind="outline" busy={action.busy} onPress={()=>void action.run(auth.logout)} />
  </Screen>;
}

export function LearningActivity({screen,id}: {screen:string;id?:string}) {
  const {profile,preferences}=useAuth();
  const state=useLearner(profile!.id);
  const headings:Record<string,string>={today:'Today’s Study Plan',streak:'Study Streak',weekly:'Weekly Goals',statistics:'Learning Statistics',
    badges:'Badges',xp:'Level and XP',quests:'Daily Quests',skills:'Skill Tree',achievements:'Share Achievement',
    certificates:'Certificates',certificate:'Demo Certificate','my-courses':'My Courses',recommendations:'Recommended Next Steps',progress:'Course Progress'};
  const [tab,setTab]=useState('progress');
  const [format,setFormat]=useState('Story');
  const action=useAction();
  const goal=preferences?.daily_minutes??20;
  return <Screen title={headings[screen]} tabs={screen==='my-courses'?'my-courses':undefined}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data,s=stats(d);
      const mine=d.courses.filter(c=>d.enrollments.some(e=>e.course_id===c.id));
      const earned=[
        {title:'First Steps',description:'Complete your first lesson',done:d.completions.length>0,icon:'school'},
        {title:'Practice Ready',description:'Pass an exercise',done:d.attempts.some(a=>a.score>=60),icon:'quiz'},
        {title:'Consistent Learner',description:'Study on three consecutive days',done:s.streak>=3,icon:'local-fire-department'},
        {title:'Course Finisher',description:'Complete an entire course',done:s.completed.length>0,icon:'workspace-premium'},
      ];
      if(screen==='my-courses'||screen==='recommendations'){
        const owned=(c:Course)=>progress(c.id,d.lessons,d.completions);
        const list=screen==='recommendations'
          ? d.courses.filter(c=>!mine.some(m=>m.id===c.id)).sort((a,b)=>Number(b.category_id===preferences?.interests[0])-Number(a.category_id===preferences?.interests[0]))
          : tab==='saved'?d.courses.filter(c=>d.saved.some(r=>r.course_id===c.id))
            : mine.filter(c=>tab==='done'?owned(c).percent===100:owned(c).percent<100);
        return <>{screen==='my-courses'?<Chips items={[{id:'progress',title:'In Progress'},{id:'done',title:'Completed'},{id:'saved',title:'Saved'}]} selected={tab} onSelect={setTab} />:<Title sub="Recommendations based on your main interest and current enrollments.">Recommended for you</Title>}
          {screen==='my-courses'?<Card><View style={S.wrap}><Badge warm>{`${s.streak}-day streak`}</Badge><Badge>{`${s.weeklyMinutes}/${goal*7} min this week`}</Badge></View><Bar value={percent(s.weeklyMinutes,goal*7)} /></Card>:null}
          {list.length?list.map(c=><CourseTile key={c.id} course={c} instructor={d.profiles.find(p=>p.id===c.instructor_id)?.name} action={mine.some(m=>m.id===c.id)?<>
            <Txt weight="semi" size={12}>{owned(c).count}/{owned(c).total} lessons · {owned(c).percent}%</Txt><Bar value={owned(c).percent} />
            <Btn label="View progress" kind="outline" onPress={()=>go('progress',{id:c.id})} />
            {owned(c).next?<Btn label="Continue learning" onPress={()=>go('lesson',{id:owned(c).next!.id})} />:null}
          </>:undefined} />):<Empty title="No courses here yet" body="Open Explore to find a course." />}
          <Btn label="Explore courses" kind="outline" onPress={()=>go('explore')} /></>;
      }
      if(screen==='progress'||screen==='certificates'||screen==='certificate'){
        const course=mine.find(c=>c.id===id);
        if(screen==='certificates')return s.completed.length?<>{s.completed.map(row=>{
          const c=d.courses.find(x=>x.id===row.course_id);
          return c?<Card key={c.id}><Row title={c.title} sub="Demo certificate of completion" icon="workspace-premium" onPress={()=>go('certificate',{id:c.id})} /></Card>:null;
        })}</>:<Empty title="No certificates yet" body="Finish every lesson in a course to earn a demo certificate." icon="workspace-premium" />;
        if(!course)return <Empty title="Course unavailable" />;
        const p=progress(course.id,d.lessons,d.completions);
        if(screen==='certificate'){
          if(!p.total||p.count!==p.total)return <Empty title="Finish the course to receive your certificate" />;
          const completedAt=d.completions.filter(x=>x.course_id===course.id).sort((a,b)=>b.created_at.localeCompare(a.created_at))[0].created_at;
          return <Card style={{borderWidth:2,borderColor:C.accent,padding:22}}><Badge>EDUPATH DEMO</Badge><Icon name="workspace-premium" size={44} />
            <Title>Certificate of Completion</Title><Txt>Presented to</Txt><Txt size={22} weight="bold">{profile!.name}</Txt>
            <Txt>{course.title}</Txt><Txt tone={C.muted}>{dateTime(completedAt)} GMT+7</Txt>
            <Btn label="Share certificate details" kind="outline" onPress={()=>void action.run(async()=>{await Share.share({message:`EduPath Demo Certificate · ${profile!.name} · ${course.title} · ${dateTime(completedAt)} GMT+7`});})} />
            <ErrorText>{action.error}</ErrorText></Card>;
        }
        return <><Card><Badge>OVERALL PROGRESS</Badge><Title>{course.title}</Title><Bar value={p.percent} />
          <Txt weight="bold">{p.count}/{p.total} completed · {p.percent}%</Txt></Card>
          <Card>{d.lessons.filter(l=>l.course_id===course.id).map(l=><Row key={l.id} title={l.title} sub={`${l.minutes} min`} icon={d.completions.some(c=>c.lesson_id===l.id)?'check-circle':'play-circle-outline'} onPress={()=>go('lesson',{id:l.id})} />)}</Card>
          <Btn label="Syllabus and exercises" onPress={()=>go('syllabus',{id:course.id})} /></>;
      }
      if(screen==='badges')return <><Title sub={`${earned.filter(x=>x.done).length} of ${earned.length} earned`}>Your Badges</Title>
        {earned.map(b=><Card key={b.title}><Row title={b.title} sub={b.description} icon={b.icon} trailing={<Badge tone={b.done?'green':'neutral'}>{b.done?'Earned':'Locked'}</Badge>} /></Card>)}</>;
      if(screen==='achievements')return <><Title sub="Share a snapshot of your learning progress.">Celebrate Your Milestone!</Title>
        <Chips items={['Story','Square','Banner','Minimalist'].map(x=>({id:x,title:x}))} selected={format} onSelect={setFormat} />
        <LinearGradient colors={[C.purple,C.accent]} style={{padding:20,borderRadius:18,gap:12,minHeight:format==='Story'?230:format==='Square'?175:115,justifyContent:'center'}}>
          <Txt weight="interBold" tone={C.peach}>EduPath · {format}</Txt><Txt weight="bold" tone={C.card} size={22}>{profile!.name} · Level {s.level}</Txt>
          <Txt tone={C.card}>{s.streak}-day study streak · {s.xp} XP · {s.totalMinutes} min studied</Txt>
        </LinearGradient>
        <Btn label="Share achievement" icon="share" onPress={()=>void action.run(async()=>{await Share.share({message:`${profile!.name} reached level ${s.level} on EduPath with ${s.xp} XP and a ${s.streak}-day study streak!`});})} />
        <ErrorText>{action.error}</ErrorText></>;
      if(screen==='xp')return <><Card><Badge>LEARNER LEVEL</Badge><Title size={30}>Level {s.level}</Title><Bar value={s.xp%100} /><Txt>{s.xp} XP total · {100-s.xp%100} XP until level {s.level+1}</Txt></Card>
        <Card><Row title="Finish a lesson" sub="10 XP for the first completion" icon="play-lesson" /><Row title="Pass an exercise" sub="20 XP for the first passing attempt" icon="quiz" /></Card><Btn label="View leaderboard" onPress={()=>go('leaderboard')} /></>;
      if(screen==='streak')return <><Card style={{backgroundColor:C.warm}}><Icon name="local-fire-department" color={C.orange} size={42} />
        <Title size={30}>{s.streak} Day Study Streak</Title><Txt>Finish a lesson or exercise to record a study day.</Txt></Card><Card><Section title="Last 7 days" />
        <View style={S.wrap}>{Array.from({length:7},(_,i)=>{
          const key=day(Date.parse(`${day()}T12:00:00+07:00`)-(6-i)*86_400_000);
          return <Badge key={key} tone={s.activeDays.some(x=>day(x)===key)?'green':'neutral'}>{key.slice(5)}</Badge>;
        })}</View></Card></>;
      if(screen==='weekly')return <><Card><Badge>{`WEEK OF ${s.weekStart}`}</Badge><Title>{s.weeklyMinutes} / {goal*7} min</Title><Bar value={percent(s.weeklyMinutes,goal*7)} /><Txt>{Math.max(0,goal*7-s.weeklyMinutes)} min remaining in this week’s goal</Txt></Card><Btn label="Change daily goal" kind="outline" onPress={()=>go('learning-settings')} /></>;
      if(screen==='statistics')return <><Card><Row title={`${s.totalMinutes} minutes studied`} sub={`${s.weeklyMinutes} min this week`} icon="schedule" />
        <Row title={`${d.completions.length} lessons completed`} sub={`${s.completed.length} courses completed`} icon="menu-book" />
        <Row title={`${d.attempts.length} exercise attempts`} sub={d.attempts.length?`Average ${Math.round(d.attempts.reduce((sum,a)=>sum+a.score,0)/d.attempts.length)}%`:'No attempts yet'} icon="quiz" /></Card><Section title="Recent results" />
        {d.attempts.slice(0,8).map(a=><Card key={a.id}><Row title={d.exercises.find(e=>e.id===a.exercise_id)?.title??'Exercise'} sub={`${a.score}% · ${dateTime(a.created_at)}`} onPress={()=>go('result',{id:a.id})} /></Card>)}</>;
      if(screen==='skills')return <><Title sub="Progress across your enrolled courses">Your learning path</Title>{mine.length?mine.map(c=>{
        const p=progress(c.id,d.lessons,d.completions);
        return <Card key={c.id}><Badge>{c.category_id.toUpperCase()}</Badge><Row title={c.title} sub={`${p.count} of ${p.total} milestones`} icon="account-tree" onPress={()=>go('progress',{id:c.id})} /><Bar value={p.percent} /></Card>;
      }):<Empty title="Enroll in a course to start your skill tree" />}</>;
      const upcoming=mine.flatMap(c=>{const p=progress(c.id,d.lessons,d.completions);return p.next?[p.next]:[];});
      const pending=d.assignments.filter(a=>!d.submissions.some(x=>x.assignment_id===a.id));
      return <><Card><Badge>{screen==='quests'?`RESETS AT ${closeAt(Date.parse(`${day()}T00:00:00+07:00`)+86_400_000)} GMT+7`:`TODAY · ${day()}`}</Badge>
        <Title size={20}>Study for {goal} minutes</Title><Bar value={percent(s.minutes,goal)} orange /><Txt>{s.minutes}/{goal} min · {s.doneToday.length} lessons · {s.attemptToday.length} attempts</Txt></Card>
        {screen==='quests'?<Card><Row title="Complete 1 quiz" sub={s.attemptToday.length?'Quest completed':'0/1 complete'} icon="quiz" /><Btn label="Go to practice" onPress={()=>go('practice')} /></Card>:<>
          <Section title={`${upcoming.length+pending.length} tasks on your plan`} />
          {upcoming.map(l=><Card key={l.id}><Row title={l.title} sub={`${l.minutes} min · Lesson`} icon="play-circle-outline" onPress={()=>go('lesson',{id:l.id})} /></Card>)}
          {pending.map(a=><Card key={a.id}><Row title={a.title} sub={dueLabel(a)} icon="assignment" onPress={()=>go('assignment',{id:a.id})} /></Card>)}
          <Btn label="Open study schedule" kind="outline" onPress={()=>go('schedule')} /></>}
      </>;
    })()}</State>
  </Screen>;
}

export function Leaderboard() {
  const [period,setPeriod]=useState('All-Time');
  const state=useData(async()=>{
    const [rows,totals]=await Promise.all([
      read<{user_id:string;name:string;avatar:string|null;xp:number}[]>(db.rpc('ranked_learners',{p_period:period})),
      read<{user_id:string;xp:number}[]>(db.rpc('leaderboard')),
    ]);
    return {rows,totals};
  },[period]);
  return <Screen title="Leaderboard"><LinearGradient colors={[C.purple,C.accent]} style={{padding:20,borderRadius:18,gap:8}}>
    <Txt tone={C.card} size={23} weight="bold">Top Performers</Txt><Txt tone={C.card}>Global · {period} XP</Txt>
  </LinearGradient><Chips items={['Weekly','Monthly','All-Time'].map(x=>({id:x,title:x}))} selected={period} onSelect={setPeriod} /><State state={state}>
    {state.data?.rows.map((row,i)=><Card key={row.user_id}><Row title={`#${i+1}  ${row.name}`} sub={`Level ${1+Math.floor((state.data?.totals.find(x=>x.user_id===row.user_id)?.xp??0)/100)}`} trailing={<View style={S.wrap}><Avatar person={row} size={32} /><Badge warm={i===0}>{`${row.xp} XP`}</Badge></View>} /></Card>)}
  </State></Screen>;
}
