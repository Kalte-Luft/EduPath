import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, Share, Switch, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { db, read, useAction, useData } from './data';
import { useLearner } from './library';
import { Assignment, Course, Module, dateTime, day, percent, progress, streakFor, xpFor } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, CourseTile, Empty, ErrorText, Field, GradientPanel, Icon, IconBtn, Row, S, ScoreRing, Screen, SearchTrigger, Section, State, Title, Txt, back, go } from './ui';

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
  const studyDays=[...new Set(activeDays.map(day))].sort();
  let bestStreak=0;
  let run=0;
  let previous=NaN;
  for (const date of studyDays) {
    const current=Date.parse(date);
    run=current-previous===86_400_000?run+1:1;
    bestStreak=Math.max(bestStreak,run);
    previous=current;
  }
  const submittedToday=data.submissions.filter(x=>day(x.submitted_at)===today).length;
  const weekStart=(()=>{
    const date=new Date(`${today}T12:00:00+07:00`);
    const d=(date.getUTCDay()+6)%7;
    return day(date.getTime()-d*86_400_000);
  })();
  const lessonMinutes=(rows:typeof completions)=>rows.reduce((sum,x)=>sum+(lessons.find(l=>l.id===x.lesson_id)?.minutes??0),0);
  const exerciseMinutes=(rows:typeof attempts)=>rows.reduce((sum,x)=>sum+(data.exercises.find(e=>e.id===x.exercise_id)?.minutes??0),0);
  const xp=xpFor(completions,attempts);
  return {doneToday,attemptToday,submittedToday,activeDays,studyDays,bestStreak,weekStart,minutes:lessonMinutes(doneToday)+exerciseMinutes(attemptToday),
    totalMinutes:lessonMinutes(completions)+exerciseMinutes(attempts),
    weeklyMinutes:lessonMinutes(completions.filter(x=>day(x.created_at)>=weekStart))+exerciseMinutes(attempts.filter(x=>day(x.created_at)>=weekStart)),
    streak:streakFor(activeDays),xp,level:1+Math.floor(xp/100),
    completed:enrollments.filter(e=>{const p=progress(e.course_id,lessons,completions);return p.total>0&&p.count===p.total;})};
}
function dailyQuests(s:ReturnType<typeof stats>,goal:number) {
  return [
    {id:'study',title:'Study for '+goal+' minutes',current:s.minutes,target:goal,unit:'min',icon:'timer',screen:'today'},
    {id:'lesson',title:'Finish one lesson',current:s.doneToday.length,target:1,unit:'lesson',icon:'menu-book',screen:'my-courses'},
    {id:'quiz',title:'Complete one exercise',current:s.attemptToday.length,target:1,unit:'attempt',icon:'quiz',screen:'practice'},
    {id:'assignment',title:'Turn in one assignment',current:s.submittedToday,target:1,unit:'submission',icon:'assignment',screen:'assignments'},
  ];
}
const dueLabel=(a:Assignment)=>`Due ${dateTime(a.due_at)} GMT+7`;
const closeAt=(value:number)=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(value);

export function LearnerHome() {
  const {profile,preferences} = useAuth();
  const state=useLearner(profile!.id);
  return <Screen title="Learner Home" tabs="home" lead={<View style={[S.iconBox,{width:36,height:36,backgroundColor:C.accent}]}><Txt size={18} weight="bold" tone={C.card}>E</Txt></View>} tools={<>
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
        <View style={[S.wrap,{justifyContent:'space-between',gap:5}]}>
          <View style={{flexGrow:1,flexBasis:82}}><Txt size={22} weight="heavy">Hi, {profile!.name.split(' ')[0]}</Txt>
            <View style={[S.row,{gap:4}]}><View style={{width:7,height:7,borderRadius:4,backgroundColor:C.accent}} />
              <Txt size={11} tone={C.muted}>Level {s.level} Learner</Txt></View></View>
          <View style={[S.wrap,{gap:5}]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Study Streak" onPress={()=>go('streak')} style={[S.badge,S.row,{gap:4,backgroundColor:C.peach}]}><Icon name="home-streak" color={C.orangeInk} /><Txt size={10} weight="interBold" tone={C.orangeInk}>{s.streak} {s.streak===1?'day':'days'}</Txt></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Level and XP" onPress={()=>go('xp')} style={[S.badge,S.row,{gap:4,backgroundColor:C.soft}]}><Icon name="home-xp" /><Txt size={10} weight="interBold" tone={C.purple}>{s.xp} XP</Txt></Pressable>
            <IconBtn label="Inbox" name="home-message" onPress={()=>go('inbox')} />
          </View>
        </View>
        <SearchTrigger label="Search courses, topics, tutors…" onPress={()=>go('search')} />
        {active&&p?<Card style={{padding:0,overflow:'hidden',gap:0}}>
          <LinearGradient colors={[C.accent,C.orange,C.accent]} start={{x:0,y:0}} end={{x:1,y:0}} style={{height:4}} />
          <View style={{padding:14,gap:7}}>
          <View style={S.between}><View style={S.wrap}><Badge>IN PROGRESS</Badge><Txt size={11} tone={C.muted}>{data.groups.find(g=>g.id===active.category_id)?.title}</Txt></View>
            <Icon name={active.category_id==='english'?'translate':'terminal'} size={15} /></View>
          <View style={{gap:2}}><Txt size={16} weight="bold">{active.title}</Txt><Txt size={13} tone={C.muted}>{p.next?.title??'Syllabus'}</Txt></View>
          <View style={S.between}><Txt size={12} weight="semi">{p.percent}% completed</Txt><Txt size={12} tone={C.muted}>{p.count}/{p.total} lessons</Txt></View><Bar value={p.percent} />
          <Btn label="Continue learning" icon="play-arrow" onPress={()=>p.next?go('lesson',{id:p.next.id}):go('syllabus',{id:active.id})} />
          </View>
        </Card>:<Card><Title size={17}>Find your next course</Title><Btn label="Explore courses" onPress={()=>go('explore')} /></Card>}
        <Card><Section title="Today’s Plan" icon="home-calendar" action="View all" onPress={()=>go('today')} />
          <View style={[S.between,{backgroundColor:C.pale,borderRadius:8,paddingVertical:7,paddingHorizontal:10}]}>
            <Txt size={11} weight="interBold" tone={C.purple}>{s.minutes} / {goal} min</Txt>
            <Txt size={11} tone={C.muted}>{Math.max(0,goal-s.minutes)} mins remaining</Txt>
          </View><Bar value={percent(s.minutes,goal)} />
          {p?.next?<View style={{backgroundColor:C.bg,borderRadius:8,paddingHorizontal:9}}><Row title={p.next.title} sub={`${p.next.minutes} mins · Lesson`} icon="play-circle-outline" trailing={<Badge>+10 XP</Badge>}
            onPress={()=>go('lesson',{id:p.next!.id})} /></View>:null}
          {data.assignments.filter(a=>!data.submissions.some(item=>item.assignment_id===a.id)).slice(0,1).map(a=><View key={a.id} style={{backgroundColor:C.bg,borderRadius:8,paddingHorizontal:9}}><Row title={a.title} sub={dueLabel(a)} icon="assignment" onPress={()=>go('assignment',{id:a.id})} /></View>)}
          <View style={S.wrap}><Btn label="Study schedule" kind="text" onPress={()=>go('schedule')} /><Btn label="Weekly goals" kind="text" onPress={()=>go('weekly')} /></View>
        </Card>
        <Card><View style={S.wrap}><View style={{flexGrow:1}}><Section title="Daily Quests" icon="home-quests" /></View><Badge tone="neutral">Resets at midnight</Badge></View>
          {dailyQuests(s,goal).filter(quest=>quest.id==='study'||quest.id==='quiz').map(quest=><View key={quest.id} style={{backgroundColor:C.pale,borderRadius:12,padding:10,gap:8}}>
            <View style={S.wrap}><View style={{flexGrow:1,flexBasis:128,gap:3}}>
              <Txt size={13} weight="bold">{quest.title}</Txt>
              <Txt size={11} tone={C.accent}>{quest.current>=quest.target?'Completed':'Progress'} · {Math.min(quest.current,quest.target)} / {quest.target} {quest.unit}</Txt>
            </View>{quest.id==='study'?<Btn label="View daily quests" onPress={()=>go('quests')} />:<Badge tone="neutral">Quest progress</Badge>}</View>
            <Bar value={percent(quest.current,quest.target)} orange={quest.id==='study'} />
          </View>)}
        </Card>
        <Section title="Quick Categories" action="Explore all" onPress={()=>go('categories')} />
        <Chips rail items={data.groups} selected={preferences?.interests[0]} onSelect={category=>go('search',{category})} />
        <View style={{gap:2}}><Section title="Recommended for You" action="See more" onPress={()=>go('recommendations')} />
          <Txt size={11} tone={C.muted}>Curated based on your learning track</Txt>
        </View>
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
  const learner=profile.role==='learner';
  const profileContext=learner?'profile':undefined;
  if(screen==='edit-profile'){
    const dirty=name.trim()!==profile.name||bio.trim()!==profile.bio||avatar.trim()!==(profile.avatar?.startsWith('https://')?profile.avatar:'');
    const validAvatar=!avatar.trim()||avatar.trim().startsWith('https://');
    return <Screen title="Edit Profile" tabContext={profileContext}
      footer={<><ErrorText>{action.error}</ErrorText><Btn label="Save changes" icon="check-circle" busy={action.busy} disabled={!name.trim()||!validAvatar} onPress={()=>void action.run(async()=>{
        await read(db.from('profiles').update({name:name.trim(),bio:bio.trim(),avatar:avatar.trim()||(!profile.avatar?.startsWith('https://')?profile.avatar:null)}).eq('id',profile.id).select('id').single());
        auth.refresh();go(learner?'profile':'teacher-profile',{},true);
      })} /><Btn label="Cancel" kind="text" onPress={()=>back(learner?'profile':'teacher-profile')} /></>}>
      {dirty?<View style={[S.wrap,{backgroundColor:C.blue,borderRadius:12,padding:9}]}><Icon name="info-outline" size={16} /><Txt size={12} style={{flexGrow:1,flexShrink:1}}>You have unsaved profile changes</Txt><Badge>DRAFT</Badge></View>:null}
      <View style={{alignItems:'center',gap:7,paddingVertical:6}}>
        <View><Avatar person={{...profile,avatar:validAvatar&&avatar?avatar.trim():profile.avatar}} size={88} />
          <View style={[S.iconBox,{position:'absolute',bottom:0,right:0,width:29,height:29,backgroundColor:C.orange}]}><Icon name="photo-camera" color={C.card} size={16} /></View>
        </View><Txt size={12} weight="bold" tone={C.purple}>Profile Photo</Txt>
      </View>
      <Card><Section title="Personal Information" icon="badge" />
        <Field label="Full Name" icon="person-outline" value={name} onChangeText={setName} maxLength={80} />
        <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={12} weight="bold">Short Bio</Txt><Txt size={11} tone={C.muted}>{bio.length}/1000</Txt></View>
        <Field accessibilityLabel="Short bio" value={bio} onChangeText={setBio} multiline maxLength={1000} />
      </Card>
      <Card><Section title="Profile Photo" icon="image" /><Field label="Profile image URL" icon="link" value={avatar} onChangeText={setAvatar} placeholder="https://" autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" multiline returnKeyType="done" submitBehavior="blurAndSubmit" style={{minHeight:48,maxHeight:130}} />
        {!validAvatar?<ErrorText>Use an HTTPS image URL.</ErrorText>:null}
      </Card>
    </Screen>;
  }
  if(screen==='learning-settings'||screen==='reminder-settings'||screen==='display'){
    const track=prefs.interests[0]==='python'?'Python Programming':prefs.interests[0]==='english'?'English Communication':'Your selected interests';
    const switchTrack={true:C.accent,false:C.line};
    const validTime=/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(reminderTime);
    const doneFooter=(label:string)=> <><ErrorText>{action.error}</ErrorText>{saved&&!action.error?<Badge tone="green">Settings saved</Badge>:null}
      <Btn label={label} icon="check-circle" onPress={()=>go('profile')} /></>;
    return <Screen title={screen==='display'?'Display & Accessibility':screen==='reminder-settings'?'Study Reminders':'Learning Settings'} tabContext="profile"
      footer={screen==='learning-settings'?doneFooter('Done'):screen==='display'?doneFooter('Done'):<>
        <ErrorText>{action.error}</ErrorText>{saved&&!action.error?<Badge tone="green">Settings saved</Badge>:null}
        <Btn label="Save Reminder Schedule" icon="save" disabled={!validTime} busy={action.busy} onPress={()=>update({reminder_time:reminderTime})} />
      </>}>
      {screen==='learning-settings'?<>
        <GradientPanel tone="soft"><View style={S.row}>
          <View style={[S.iconBox,{backgroundColor:C.accent}]}><Icon name="school" color={C.card} /></View>
          <View style={{flex:1,minWidth:0,gap:3}}><Txt size={10} weight="interBold" tone={C.accent}>ACTIVE TRACK</Txt><Txt size={16} weight="bold">{track}</Txt>
            <Txt size={11} tone={C.muted}>{prefs.level+' · '+prefs.daily_minutes+' min/day'}</Txt></View>
        </View></GradientPanel>
        <Section title="Study Goals" icon="flag" />
        <Card><Txt weight="bold">Daily study goal</Txt><Chips items={[10,20,30,60].map(i=>({id:String(i),title:i+' min/day'}))} selected={String(prefs.daily_minutes)} onSelect={i=>update({daily_minutes:Number(i)})} /></Card>
        <Section title="Study Experience" icon="settings" />
        <Card><Txt weight="bold">Main interest</Txt>
          <Chips items={[{id:'english',title:'English'},{id:'python',title:'Python'},{id:'design',title:'UI/UX'}]} selected={prefs.interests[0]} onSelect={id=>update({interests:[id,...prefs.interests.filter(x=>x!==id)]})} />
          <Txt weight="bold">Experience level</Txt>
          <Chips items={['Beginner','Intermediate','Advanced'].map(i=>({id:i,title:i}))} selected={prefs.level} onSelect={level=>update({level})} />
        </Card>
        <Card>
          <Row title="Study reminders" icon="notifications-none" onPress={()=>go('reminder-settings')} />
          <Row title="Display & accessibility" icon="accessibility-new" onPress={()=>go('display')} />
          <Row title="Premium plan" icon="stars" onPress={()=>go('premium')} />
          <Row title="Transaction history" icon="receipt-long" onPress={()=>go('transactions')} />
        </Card>
      </>:screen==='reminder-settings'?<>
        <GradientPanel tone="soft"><View style={S.row}><View style={[S.iconBox,{backgroundColor:C.orange}]}><Icon name="alarm-on" color={C.orangeInk} /></View>
          <View style={{flex:1,minWidth:0,gap:5}}><Txt size={17} weight="bold">Build Consistency</Txt><Txt size={12} tone={C.muted}>Add a regular study reminder to your personal agenda.</Txt></View>
        </View></GradientPanel>
        <Card><Row title="Daily study reminder" icon="notifications-none" sub="Show in your study schedule"
          trailing={<Switch accessibilityLabel="Daily study reminder" trackColor={switchTrack} value={prefs.reminder} onValueChange={reminder=>update({reminder})} />} /></Card>
        <Card><View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={11} weight="interBold" tone={C.muted}>PRIMARY REMINDER TIME</Txt><Badge>UTC+07:00</Badge></View>
          <View style={{backgroundColor:C.pale,borderRadius:10,padding:10}}>
            <Field label="Reminder time" value={reminderTime} onChangeText={setReminderTime} placeholder="19:00" maxLength={5} />
          </View>
        </Card>
        <Card><Row title="Open Study Schedule" sub="See reminders and upcoming study tasks" icon="event" onPress={()=>go('schedule')} /></Card>
      </>:<>
        <GradientPanel><View style={S.row}><View style={[S.iconBox,{backgroundColor:'#ffffff30'}]}><Icon name="public" color={C.card} /></View>
          <View style={{flex:1,minWidth:0,gap:5}}><Txt size={10} weight="interBold" tone="#efedff">SDG 4 INCLUSIVE · QUALITY EDUCATION</Txt>
            <Txt size={17} weight="bold" tone={C.card}>Education for Everyone</Txt><Txt size={12} tone="#efedff">Personalize contrast and typography for your learning experience.</Txt>
          </View>
        </View></GradientPanel>
        <Section title="Appearance & Contrast" icon="contrast" />
        <Card><Row title="High Contrast Mode" icon="contrast" sub="Darken secondary text throughout EduPath."
          trailing={<Switch accessibilityLabel="High contrast mode" trackColor={switchTrack} value={prefs.high_contrast} onValueChange={high_contrast=>update({high_contrast})} />} /></Card>
        <Section title="Typography & Readability" icon="text-fields" />
        <Card><View style={[S.wrap,{justifyContent:'space-between'}]}><Txt weight="bold">Font Scaling</Txt><Badge>{prefs.large_text?'Larger':'Normal'}</Badge></View>
          <Chips items={[{id:'normal',title:'Aa · Normal'},{id:'large',title:'Aa · Larger'}]} selected={prefs.large_text?'large':'normal'} onSelect={id=>update({large_text:id==='large'})} />
          <View style={{backgroundColor:C.pale,padding:12,borderRadius:9,gap:6}}><Txt size={10} weight="interBold" tone={C.purple}>SAMPLE LESSON PREVIEW</Txt>
            <Txt tone={C.muted}>Python lists keep related items together. Read each line at your own pace.</Txt></View>
        </Card>
      </>}
    </Screen>;
  }
  return <Screen title="Personal Profile" tabs={learner?'profile':undefined}
    tools={learner?<IconBtn label="Notifications" name="figma-bell" onPress={()=>go('notifications')} />:undefined}>
    {learner?<State state={state}>{state.data&&(()=>{
      const data=state.data,s=stats(data);
      const current=data.courses.find(c=>data.enrollments.some(e=>e.course_id===c.id)&&progress(c.id,data.lessons,data.completions).percent<100);
      const courseProgress=current?progress(current.id,data.lessons,data.completions):null;
      const passed=data.attempts.find(a=>a.score>=60);
      return <>
        <Card style={{padding:12}}>
          <View style={[S.row,{alignItems:'flex-start'}]}>
            <View style={{alignItems:'center',gap:4}}><Avatar person={profile} size={67} /><Badge>{'Lv. '+s.level}</Badge></View>
            <View style={{flex:1,minWidth:0,gap:6}}><Txt size={19} weight="heavy">{profile.name}</Txt>
              {profile.bio?<Txt size={12} tone={C.muted}>{profile.bio}</Txt>:null}
              <View style={S.wrap}><Badge warm>{s.streak+'-day streak'}</Badge><Badge>{s.xp+' XP'}</Badge></View>
            </View>
          </View>
          <View style={[S.wrap,{backgroundColor:C.pale,borderRadius:10,paddingVertical:9}]}>
            {[['Courses',data.enrollments.length],['Study min',s.totalMinutes],['Certificates',s.completed.length]].map(([label,value])=>
              <View key={label} style={{flexBasis:75,flexGrow:1,alignItems:'center'}}><Txt size={19} weight="heavy" tone={C.purple}>{value}</Txt><Txt size={11} tone={C.muted}>{label}</Txt></View>)}
          </View>
        </Card>
        <Chips rail items={[{id:'statistics',title:'Activity'},{id:'certificates',title:'Certificates'},{id:'badges',title:'Badges'}]} onSelect={id=>go(id)} />
        {passed?<Card><Badge warm>MILESTONE REACHED</Badge>
          <Row title={data.exercises.find(e=>e.id===passed.exercise_id)?.title??'Assessment passed'} sub={passed.score+'% · '+dateTime(passed.created_at)} icon="military-tech" onPress={()=>go('result',{id:passed.id})} />
        </Card>:null}
        {current&&courseProgress?<Card><View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>CURRENT TRACK</Badge><Txt size={11} weight="interBold" tone={C.purple}>{courseProgress.percent+'% Complete'}</Txt></View>
          <Row title={current.title} sub={courseProgress.next?.title} icon="menu-book" onPress={()=>go('progress',{id:current.id})} />
          <Bar value={courseProgress.percent} /><Txt size={11} tone={C.muted}>{courseProgress.count+' of '+courseProgress.total+' lessons complete'}</Txt>
        </Card>:null}
        <Section title="Learning activity" />
        {activityRoutes.map(([id,title,icon])=><Card key={id} style={{paddingVertical:5}}><Row title={title} icon={icon} onPress={()=>go(id)} /></Card>)}
        <Section title="Learning preferences & tools" />
        <Card style={{paddingVertical:5}}><Row title="Edit Profile" sub="Personal information and profile photo" icon="badge" onPress={()=>go('edit-profile')} /></Card>
        <Card style={{paddingVertical:5}}><Row title="Assignments" sub="Track submissions and feedback" icon="assignment" onPress={()=>go('assignments')} /></Card>
        {settingsRoutes.map(([id,title,icon])=><Card key={id} style={{paddingVertical:5}}><Row title={title} icon={icon} onPress={()=>go(id)} /></Card>)}
        <Btn label="Edit profile details" icon="edit" onPress={()=>go('edit-profile')} />
      </>;
    })()}</State>:<>
      <GradientPanel tone="soft"><Row title={profile.name} sub={profile.bio} trailing={<Avatar person={profile} size={62} />} />
        <Btn label="Edit profile" kind="outline" icon="edit" onPress={()=>go('edit-profile')} />
      </GradientPanel>
      <Card><Row title="Payment and withdrawal history" icon="receipt-long" onPress={()=>go('revenue')} /><Row title="Help Center" icon="help-outline" onPress={()=>go('help')} /></Card>
    </>}
    <ErrorText>{action.error}</ErrorText><Btn label="Sign out" icon="logout" kind="outline" busy={action.busy} onPress={()=>void action.run(auth.logout)} />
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
  const [streakMonth,setStreakMonth]=useState(0);
  const [badgeFilter,setBadgeFilter]=useState('All');
  const [selectedBadge,setSelectedBadge]=useState('');
  const [selectedSkill,setSelectedSkill]=useState('');
  const [statisticsPeriod,setStatisticsPeriod]=useState('Week');
  const [expandedModules,setExpandedModules]=useState<string[]>([]);
  const modules=useData(()=>screen==='progress'&&id?read<Module[]>(db.from('modules').select('*').eq('course_id',id).order('position')):Promise.resolve([]),[screen,id]);
  const action=useAction();
  const goal=preferences?.daily_minutes??20;
  return <Screen title={headings[screen]} tabs={screen==='my-courses'?'my-courses':undefined} tabContext={screen==='today'||screen==='quests'?'home':screen==='progress'?'my-courses':screen==='recommendations'?'explore':'profile'}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data,s=stats(d);
      const mine=d.courses.filter(c=>d.enrollments.some(e=>e.course_id===c.id));
      const earned=[
        {title:'First Steps',description:'Finish your first lesson',done:d.completions.length>0,icon:'badge-first'},
        {title:'Lesson Explorer',description:'Finish five lessons',done:d.completions.length>=5,icon:'menu-book'},
        {title:'Focused Learner',description:'Log 60 minutes of study',done:s.totalMinutes>=60,icon:'timer'},
        {title:'Practice Ready',description:'Pass your first exercise',done:d.attempts.some(a=>a.score>=60),icon:'badge-quiz'},
        {title:'Perfect Score',description:'Score 100% on an exercise',done:d.attempts.some(a=>a.score===100),icon:'stars'},
        {title:'Steady Momentum',description:'Study three days in a row',done:s.bestStreak>=3,icon:'badge-streak'},
        {title:'Study Week',description:'Record seven active study days',done:s.studyDays.length>=7,icon:'event-available'},
        {title:'Bilingual Explorer',description:'Enroll in English and Python',done:['english','python'].every(category=>mine.some(c=>c.category_id===category)),icon:'translate'},
        {title:'Feedback Ready',description:'Receive your first assignment grade',done:d.submissions.some(item=>item.grade!==null),icon:'fact-check'},
        {title:'Course Finisher',description:'Complete an entire course',done:s.completed.length>0,icon:'badge-finish'},
      ];
      if(screen==='my-courses'||screen==='recommendations'){
        const owned=(c:Course)=>progress(c.id,d.lessons,d.completions);
        const saved=d.courses.filter(c=>d.saved.some(r=>r.course_id===c.id));
        const inProgress=mine.filter(c=>owned(c).percent<100), finished=mine.filter(c=>owned(c).percent===100);
        const list=screen==='recommendations'
          ? d.courses.filter(c=>!mine.some(m=>m.id===c.id)).sort((a,b)=>Number(b.category_id===preferences?.interests[0])-Number(a.category_id===preferences?.interests[0]))
          : tab==='saved'?saved:tab==='done'?finished:inProgress;
        const toggleSaved=(courseId:string,isSaved:boolean)=>void action.run(async()=>{
          if(isSaved)await read(db.from('saved_courses').delete().eq('course_id',courseId).eq('user_id',profile!.id));
          else await read(db.from('saved_courses').insert({course_id:courseId}));
          await state.refresh();
        });
        return <>{screen==='my-courses'?<GradientPanel tone="soft"><View style={S.between}><Txt size={17} weight="bold">{s.streak}-Day Streak</Txt><Badge warm>{percent(s.weeklyMinutes,goal*7)+'% of Goal'}</Badge></View>
            <View style={S.between}><Txt size={12} tone={C.muted}>Weekly Goal Progress</Txt><Txt size={12} weight="interBold">{s.weeklyMinutes}/{goal*7} min</Txt></View><Bar value={percent(s.weeklyMinutes,goal*7)} />
            <Txt size={11} tone={C.accent}>{Math.max(0,goal*7-s.weeklyMinutes)+' min remaining this week'}</Txt>
          </GradientPanel>:<><GradientPanel><Badge>BASED ON YOUR GOALS</Badge><Txt size={20} weight="bold" tone={C.card}>Recommended next steps</Txt>
            <Txt size={12} tone="#efedff">Explore courses based on your main interest and enrollments.</Txt>
          </GradientPanel><View style={S.between}><Section title="Top Recommended for You" /><Badge>{list.length+' matches'}</Badge></View></>}
          {screen==='my-courses'?<Chips rail items={[{id:'progress',title:'In Progress '+inProgress.length},{id:'done',title:'Completed '+finished.length},{id:'saved',title:'Saved '+saved.length}]} selected={tab} onSelect={setTab} />:null}
          {list.length?list.map(c=>{
            const detail=owned(c);
            const isOwned=mine.some(m=>m.id===c.id);
            const isSaved=saved.some(row=>row.id===c.id);
            return <CourseTile key={c.id} course={c} compact instructor={d.profiles.find(p=>p.id===c.instructor_id)?.name} action={isOwned?<>
              <View style={S.between}><Txt size={11} tone={C.muted}>Overall Progress</Txt><Txt size={11} weight="interBold">{detail.count}/{detail.total} lessons</Txt></View><Bar value={detail.percent} />
              {detail.next?<View style={{backgroundColor:C.pale,paddingHorizontal:8,borderRadius:9}}>
                <Row title={detail.next.title} sub={'UP NEXT · '+detail.next.minutes+' min'} icon="play-lesson" onPress={()=>go('lesson',{id:detail.next!.id})} />
              </View>:null}
              <View style={S.wrap}>{detail.next?<Btn label="Continue learning" icon="arrow-forward" onPress={()=>go('lesson',{id:detail.next!.id})} />:null}
                <Btn label="View progress" icon="list-alt" kind="outline" onPress={()=>go('progress',{id:c.id})} /></View>
            </>:screen==='recommendations'?<>
              <Badge warm={c.category_id===preferences?.interests[0]}>{c.category_id===preferences?.interests[0]?'Matches your main interest':'Explore a related track'}</Badge>
              <View style={S.wrap}><Btn label={isSaved?'Remove from Saved':'Save Course'} icon={isSaved?'bookmark':'bookmark-border'} busy={action.busy} onPress={()=>toggleSaved(c.id,isSaved)} />
                <Btn label="View course" kind="outline" onPress={()=>go('course',{id:c.id})} />
              </View>
            </>:undefined} />;
          }):<Empty title="No courses here yet" body={screen==='recommendations'?'Check Explore for published courses.':'Open Explore to find a course.'} />}
          {screen==='my-courses'&&tab!=='saved'&&saved.length?<GradientPanel tone="soft"><Row title={saved.length+' Saved Courses'} sub="Review your wishlist" icon="favorite" onPress={()=>setTab('saved')} /></GradientPanel>:null}
          <ErrorText>{action.error}</ErrorText><Btn label="Explore courses" kind="outline" onPress={()=>go('explore')} /></>;
      }
      if(screen==='progress'||screen==='certificates'||screen==='certificate'){
        const course=mine.find(c=>c.id===id);
        if(screen==='certificates')return s.completed.length?<>{s.completed.map(row=>{
          const c=d.courses.find(x=>x.id===row.course_id);
          return c?<Card key={c.id}><Row title={c.title} sub="Demo certificate of completion" icon="workspace-premium" onPress={()=>go('certificate',{id:c.id})} /></Card>:null;
        })}</>:<Empty title="No certificates yet" body="Finish every lesson in a course to earn a demo certificate." icon="workspace-premium" />;
        if(!course)return <Empty title="Course unavailable" />;
        const p=progress(course.id,d.lessons,d.completions);
        const courseCompletions=d.completions.filter(c=>c.course_id===course.id);
        if(screen==='certificate'){
          if(!p.total||p.count!==p.total)return <Empty title="Finish the course to receive your certificate" />;
          const completedAt=courseCompletions.reduce((last,c)=>c.created_at>last?c.created_at:last,'');
          return <>
            <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>EDUPATH COURSE COMPLETION</Badge><Badge warm>ISSUED RECORD</Badge></View>
            <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={11} tone={C.muted}>Issued by EduPath</Txt><Txt size={11} weight="interBold" tone={C.purple}>{day(completedAt)}</Txt></View>
            <Card raised style={{padding:10,backgroundColor:C.pale}}>
              <Card style={{alignItems:'center',padding:16,gap:11,borderWidth:1,borderColor:C.line}}>
                <View style={[S.iconButton,{width:62,height:62,backgroundColor:C.peach}]}><Icon name="certificate-medal" color={C.orangeInk} /></View>
                <Txt size={11} weight="interBold" tone={C.accent}>EDUPATH LEARNING PLATFORM</Txt>
                <Txt size={22} weight="heavy" style={{textAlign:'center'}}>Certificate of Completion</Txt>
                <Txt tone={C.muted}>Presented to</Txt>
                <View style={{backgroundColor:C.pale,alignSelf:'stretch',borderRadius:8,padding:8}}><Txt size={23} weight="heavy" tone={C.purple} style={{textAlign:'center'}}>{profile!.name}</Txt></View>
                <Txt size={12} tone={C.muted}>For completing</Txt>
                <Txt weight="bold" style={{textAlign:'center'}}>{course.title}</Txt>
                <Badge>{p.count+'/'+p.total+' lessons completed'}</Badge>
              </Card>
            </Card>
            <Card style={{backgroundColor:C.pale}}><Row title="Your Learning Achievement" icon="verified" sub="EduPath demo record of course completion." /></Card>
            <Btn label="Share certificate details" icon="share" onPress={()=>void action.run(async()=>{await Share.share({message:`EduPath Demo Certificate · ${profile!.name} · ${course.title} · ${dateTime(completedAt)} GMT+7`});})} />
            <ErrorText>{action.error}</ErrorText>
          </>;
        }
        const courseLessons=d.lessons.filter(l=>l.course_id===course.id);
        const completeIds=new Set(courseCompletions.map(c=>c.lesson_id));
        const studyMinutes=courseLessons.filter(l=>completeIds.has(l.id)).reduce((sum,l)=>sum+l.minutes,0);
        const courseAttempts=d.attempts.filter(a=>a.course_id===course.id);
        const grade=courseAttempts.length?Math.round(courseAttempts.reduce((sum,a)=>sum+a.score,0)/courseAttempts.length)+'%':'—';
        const chapters=modules.data??[];
        return <>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>COURSE LEARNING TRACK</Badge><Badge warm>{s.streak+'-Day Streak'}</Badge></View>
          <Title sub={course.subtitle||course.summary}>{course.title}</Title>
          <Card style={{alignItems:'center'}}>
            <ScoreRing value={p.percent} label={p.count+' of '+p.total+' lessons'} diameter={166} />
            <View style={[S.wrap,{backgroundColor:C.pale,borderRadius:8,padding:8,alignSelf:'stretch',justifyContent:'space-around'}]}>
              {[[studyMinutes+' min','Study Time','schedule'],[grade,'Avg. Quiz Score','quiz'],[chapters.length?String(chapters.length):'—','Chapters','menu-book']].map(([value,label,icon])=><View key={label} style={{flexGrow:1,alignItems:'center',gap:3,padding:3}}>
                <Icon name={icon} size={14} /><Txt size={12} weight="bold">{value}</Txt><Txt size={10} tone={C.muted}>{label}</Txt>
              </View>)}
            </View>
          </Card>
          {p.next?<GradientPanel><Txt size={11} weight="interBold" tone="#e3dfff">UP NEXT</Txt><Txt size={16} weight="bold" tone={C.card}>{p.next.title}</Txt>
            <Btn label="Resume lesson" onPress={()=>go('lesson',{id:p.next!.id})} /></GradientPanel>:null}
          {p.total?<Card><Section title="Certificate Requirements" icon="workspace-premium" /><Row title="Complete all course lessons" sub={p.count+' of '+p.total+' lessons completed'} icon="check-circle" />
            <Bar value={p.percent} />{p.count===p.total?<Btn label="View Certificate" kind="outline" onPress={()=>go('certificate',{id:course.id})} />:null}
          </Card>:null}
          <Section title="Course Curriculum & Modules" />
          {chapters.length?chapters.map(module=>{
            const lessons=courseLessons.filter(l=>l.module_id===module.id);
            const done=lessons.filter(l=>completeIds.has(l.id)).length;
            const expanded=expandedModules.includes(module.id);
            return <Card key={module.id}>
              <Row title={module.title} sub={done+' / '+lessons.length+' lessons completed'} icon={done===lessons.length&&done?'check-circle':'menu-book'}
                trailing={<Icon name={expanded?'expand-less':'expand-more'} />} onPress={()=>setExpandedModules(old=>expanded?old.filter(key=>key!==module.id):[...old,module.id])} />
              {expanded?lessons.map(l=><View key={l.id} style={{backgroundColor:C.pale,borderRadius:8,paddingHorizontal:7}}>
                <Row title={l.title} sub={l.minutes+' min'} icon={completeIds.has(l.id)?'check-circle':'play-circle-outline'} onPress={()=>go('lesson',{id:l.id})} />
              </View>):null}
            </Card>;
          }):<Card>{courseLessons.map(l=><Row key={l.id} title={l.title} sub={l.minutes+' min'} icon={completeIds.has(l.id)?'check-circle':'play-circle-outline'} onPress={()=>go('lesson',{id:l.id})} />)}</Card>}
          <Btn label="Syllabus and exercises" icon="arrow-forward" kind="outline" onPress={()=>go('syllabus',{id:course.id})} />
        </>;
      }
      if(screen==='badges'){
        const unlocked=earned.filter(b=>b.done).length;
        const visible=earned.filter(b=>badgeFilter==='All'||b.done===(badgeFilter==='Unlocked'));
        const active=earned.find(b=>b.title===selectedBadge)??earned.find(b=>!b.done)??earned[0];
        return <>
          <Card raised><View style={S.between}><View style={{flex:1,minWidth:0,gap:4}}>
            <Badge warm>ACHIEVEMENTS</Badge><Txt size={21} weight="heavy">{unlocked} of {earned.length} Badges</Txt>
            <Txt size={12} tone={C.muted}>You’ve unlocked {percent(unlocked,earned.length)}% of your milestones.</Txt>
          </View><ScoreRing label="Unlocked" value={percent(unlocked,earned.length)} warm /></View></Card>
          <Chips rail items={[['All',earned.length],['Unlocked',unlocked],['In Progress',earned.length-unlocked]].map(([label,count])=>({id:String(label),title:label+' ('+count+')'}))}
            selected={badgeFilter} onSelect={setBadgeFilter} />
          {visible.length?<View style={S.wrap}>{visible.map(b=><Pressable key={b.title} accessibilityRole="button" accessibilityState={{selected:active.title===b.title}} onPress={()=>setSelectedBadge(b.title)}
            style={{flexBasis:101,flexGrow:1,alignSelf:'stretch'}}>
            <Card style={{flex:1,alignItems:'center',padding:10,borderColor:active.title===b.title?C.accent:C.line}}>
              <View style={[S.iconBox,{width:47,height:47,borderRadius:24,backgroundColor:b.done?C.peach:C.pale}]}><Icon name={b.done?b.icon:'badge-lock'} color={b.done?C.orangeInk:C.faint} /></View>
              <Txt size={13} weight="bold" style={{textAlign:'center'}}>{b.title}</Txt>
              <Txt size={10} tone={C.muted} style={{textAlign:'center'}}>{b.done?'Unlocked':'In progress'}</Txt>
            </Card>
          </Pressable>)}</View>:<Empty title="No badges in this view" />}
          <Card raised>
            <Row title={active.title} sub={active.description} icon={active.icon} trailing={<Badge tone={active.done?'green':undefined} warm={!active.done}>{active.done?'Unlocked':'In Progress'}</Badge>} />
            <View style={{backgroundColor:C.pale,padding:10,borderRadius:9,gap:5}}><Txt size={11} tone={C.muted}>Milestone progress</Txt><Bar value={active.done?100:0} /></View>
            <Btn label="Share Achievement" icon="share" onPress={()=>go('achievements')} />
          </Card>
        </>;
      }
      if(screen==='achievements')return <>
        <View style={S.row}><View style={[S.iconBox,{backgroundColor:C.peach}]}><Icon name="verified" color={C.orangeInk} /></View>
          <Txt size={11} weight="interBold" tone={C.orangeInk}>MILESTONE UNLOCKED</Txt></View>
        <Title sub="Share a snapshot of your learning progress with friends and mentors.">Celebrate Your Milestone!</Title>
        <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={10} weight="interBold" tone={C.muted}>FORMAT PRESET</Txt><Txt size={10} weight="interBold" tone={C.accent}>Learning achievement card</Txt></View>
        <Chips rail items={[['Story','Story (9:16)'],['Square','Square (1:1)'],['Banner','Banner (16:9)'],['Minimalist','Minimalist']].map(([id,title])=>({id,title}))}
          selected={format} onSelect={setFormat} />
        <Card raised style={{padding:9}}>
          <LinearGradient colors={format==='Minimalist'?[C.ink,'#41366d']:[C.purple,C.accent,'#39365e']}
            style={{padding:14,borderRadius:12,gap:12,minHeight:format==='Story'?296:format==='Square'?230:178,justifyContent:'space-between'}}>
            <View style={[S.wrap,{justifyContent:'space-between'}]}>
              <View style={[S.row,{flexGrow:1,flexShrink:1}]}><View style={[S.iconBox,{backgroundColor:C.card,width:33,height:33}]}><Icon name="menu-book" size={17} /></View>
                <View style={{flexShrink:1,minWidth:0}}><Txt weight="interBold" tone={C.card}>EduPath</Txt><Txt size={10} tone="#efedff">{profile!.name+' · Level '+s.level}</Txt></View>
              </View><Badge tone="neutral">SDG 4</Badge>
            </View>
            <View style={{alignItems:'center',gap:6,paddingVertical:8}}>
              <View style={[S.iconButton,{width:63,height:63,backgroundColor:C.orange}]}><Icon name="achievement-flame" color={C.card} /></View>
              <Txt size={21} weight="bold" tone={C.card} style={{textAlign:'center'}}>{s.streak}-Day Study Streak!</Txt>
              <Txt size={12} tone="#efedff" style={{textAlign:'center'}}>Keep the momentum going.</Txt>
            </View>
            <View style={S.wrap}>{[[s.totalMinutes+' min','Study Time'],[s.completed.length,'Courses Finished'],[s.xp,'Total XP']].map(([number,label])=><View key={label}
              style={{flexGrow:1,flexBasis:74,backgroundColor:'#ffffff26',borderRadius:8,padding:7,alignItems:'center'}}>
              <Txt weight="bold" tone={C.card} style={{textAlign:'center'}}>{number}</Txt><Txt size={10} tone="#efedff" style={{textAlign:'center'}}>{label}</Txt>
            </View>)}</View>
          </LinearGradient>
          {format!=='Story'?<Btn label="Reset layout" kind="text" onPress={()=>setFormat('Story')} />:null}
        </Card>
        <Btn label="Share Now" icon="share" onPress={()=>void action.run(async()=>{await Share.share({message:`${profile!.name} reached level ${s.level} on EduPath with ${s.xp} XP and a ${s.streak}-day study streak!`});})} />
        <ErrorText>{action.error}</ErrorText></>;
      if(screen==='xp'){
        const passing=new Set<string>();
        const quizAwards=[...d.attempts].reverse().filter(attempt=>{
          if(attempt.score<60||passing.has(attempt.exercise_id))return false;
          passing.add(attempt.exercise_id);
          return true;
        });
        const events=[
          ...d.completions.map(c=>({id:c.lesson_id,title:d.lessons.find(l=>l.id===c.lesson_id)?.title??'Lesson completed',date:c.created_at,value:10,icon:'check-circle'})),
          ...quizAwards.map(a=>({id:a.id,title:d.exercises.find(e=>e.id===a.exercise_id)?.title??'Exercise passed',date:a.created_at,value:20,icon:'quiz'})),
        ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
        return <>
          <GradientPanel><View style={{alignItems:'center',gap:7,paddingVertical:7}}>
            <View style={[S.iconBox,{width:58,height:58,borderRadius:12,backgroundColor:C.peach}]}><Icon name="xp-medal" color={C.orangeInk} /></View>
            <Badge warm>ACTIVE</Badge>
            <Txt size={22} weight="heavy" tone={C.card}>Level {s.level}</Txt><Txt size={12} tone="#e3dfff">{profile!.name} · {s.streak}-day study streak</Txt>
          </View><View style={S.wrap}><Txt tone={C.card} style={{flexGrow:1}}>{s.xp%100} / 100 XP</Txt><Txt tone={C.peach} size={12}>{100-s.xp%100} XP to Level {s.level+1}</Txt></View><Bar value={s.xp%100} orange /></GradientPanel>
          <Card><Row title="Global Leaderboard" sub="Compare your study progress" icon="leaderboard" onPress={()=>go('leaderboard')} /></Card>
          <Section title="Earn XP" />
          <View style={S.wrap}>{[['Complete a Lesson','First completion','menu-book','+10 XP'],['Pass an Exercise','First passing attempt','quiz','+20 XP']].map(([title,sub,icon,value])=><View key={title} style={{flexGrow:1,flexBasis:136,alignSelf:'stretch'}}><Card style={{flex:1}}>
            <View style={[S.wrap,{justifyContent:'space-between'}]}><Icon name={icon} /><Badge warm>{value}</Badge></View>
            <Txt weight="bold">{title}</Txt><Txt size={11} tone={C.muted}>{sub}</Txt>
          </Card></View>)}</View>
          <Section title="Level Milestones" />
          <Card><Row title={'Level '+s.level+' unlocked'} sub={s.xp+' XP earned'} icon="verified" trailing={<Badge tone="green">Active</Badge>} />
            <Row title={'Level '+(s.level+1)} sub={(s.level*100)+' total XP required'} icon="lock-outline" /><Bar value={s.xp%100} /></Card>
          <Section title="Activity History" />
          {events.length?<Card>{events.map(event=><Row key={event.id} title={event.title} sub={dateTime(event.date)} icon={event.icon} trailing={<Badge warm={event.value===20}>{'+'+event.value+' XP'}</Badge>} />)}</Card>:<Empty title="No XP activity yet" />}
          <Btn label="View Global Leaderboard" icon="emoji-events" onPress={()=>go('leaderboard')} />
        </>;
      }
      if(screen==='streak'){
        const today=day();
        const [year,month]=today.split('-').map(Number);
        const start=new Date(Date.UTC(year,month-1+streakMonth,1));
        const firstWeekday=(start.getUTCDay()+6)%7;
        const daysInMonth=new Date(Date.UTC(year,month+streakMonth,0)).getUTCDate();
        const monthKey=start.toISOString().slice(0,7);
        const days=s.studyDays.filter(date=>date.startsWith(monthKey));
        const monthLabel=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(start);
        const milestone=3;
        return <><GradientPanel tone="soft"><View style={{alignItems:'center',gap:9,paddingVertical:4}}>
          <View style={[S.iconButton,{width:76,height:76,backgroundColor:C.orange,borderWidth:6,borderColor:C.peach}]}><Icon name="streak-flame" color={C.card} /></View>
          <Badge warm>ACTIVE MOMENTUM</Badge><Title size={28}>{s.streak} Day Study Streak</Title></View>
          <View style={[S.wrap,{backgroundColor:C.pale,padding:9,borderRadius:8}]}>
            {[['PERSONAL BEST',s.bestStreak+' days'],['TOTAL DAYS',s.studyDays.length+' days'],['TODAY’S ACTIVITY',s.minutes+' min']].map(([label,value])=><View key={label} style={{flexGrow:1,alignItems:'center',padding:3}}>
              <Txt size={10} weight="interBold" tone={C.muted}>{label}</Txt><Txt size={12} weight="bold">{value}</Txt></View>)}
          </View></GradientPanel>
          <Card><View style={S.between}><View style={{flex:1,minWidth:0}}><Section title={monthLabel} />
            <Txt size={11} tone={C.muted}>{days.length+' active study days'}</Txt></View>
            <IconBtn name="chevron-left" label="Previous month" onPress={()=>setStreakMonth(v=>v-1)} />
            {streakMonth<0?<IconBtn name="chevron-right" label="Next month" onPress={()=>setStreakMonth(v=>v+1)} />:null}
          </View>
          <View style={{flexDirection:'row',gap:4}}>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(label=><View key={label} style={{flex:1,alignItems:'center'}}><Txt size={10} tone={C.muted}>{label}</Txt></View>)}</View>
          {Array.from({length:Math.ceil((firstWeekday+daysInMonth)/7)},(_,week)=><View key={week} style={{flexDirection:'row',gap:4}}>
            {Array.from({length:7},(_,index)=>{
              const date=week*7+index-firstWeekday+1;
              const inMonth=date>=1&&date<=daysInMonth;
              const key=monthKey+'-'+String(date).padStart(2,'0');
              const active=days.includes(key);
              return <View key={index} style={{flex:1,minHeight:33,alignItems:'center',justifyContent:'center',backgroundColor:active?C.accent:!inMonth?C.bg:C.pale,borderRadius:7,borderWidth:key===today?1:0,borderColor:C.orange}}>
                {inMonth?<Txt size={11} weight="inter" tone={active?C.card:C.muted}>{date}</Txt>:null}</View>;
            })}
          </View>)}
          <View style={S.between}><Txt size={11} tone={C.muted}>Recent study activity</Txt><Badge>Active day</Badge></View>
          </Card>
          <Card><Section title="Today’s Activity" icon="event" />
            <View style={S.wrap}>{[[s.minutes+' min','Time studied','timer'],[s.doneToday.length+' lessons','Completed','menu-book'],[s.attemptToday.length+' quizzes','Attempts','quiz']].map(([value,label,icon])=><View key={label} style={{flexGrow:1,flexBasis:105,backgroundColor:C.pale,borderRadius:9,padding:8}}><Row title={value} sub={label} icon={icon} /></View>)}</View>
          </Card>
          {s.bestStreak<milestone?<GradientPanel tone="soft"><Row title="Steady Momentum" sub="Study three days in a row to unlock this badge." icon="badge-streak" /><Bar value={percent(s.bestStreak,milestone)} /></GradientPanel>:null}
          <Btn label="Share Streak Milestone" icon="share" onPress={()=>go('achievements')} /></>;
      }
      if(screen==='weekly'){
        const today=day();
        const weekLessons=d.completions.filter(c=>day(c.created_at)>=s.weekStart&&day(c.created_at)<=today).length;
        const weekAttempts=d.attempts.filter(a=>day(a.created_at)>=s.weekStart&&day(a.created_at)<=today).length;
        const remaining=Math.max(0,goal*7-s.weeklyMinutes);
        const dayIndex=(new Date(today).getUTCDay()+6)%7;
        const thursday=new Date(Date.parse(s.weekStart)+3*86_400_000);
        const weekNumber=Math.ceil(((thursday.getTime()-Date.UTC(thursday.getUTCFullYear(),0,1))/86_400_000+1)/7);
        return <>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><View>
            <Txt size={11} weight="interBold" tone={C.muted}>CURRENT CYCLE</Txt><Title size={19}>{'Week '+Math.max(1,weekNumber)}</Title>
          </View><Badge warm>{7-dayIndex+' days remaining'}</Badge></View>
          <View style={{backgroundColor:C.pale,borderRadius:14,padding:12}}><Row title="Pacing Insight" icon="local-fire-department"
            sub={remaining?remaining+' minutes to reach your weekly study goal.':'You’ve reached your weekly study goal.'} /></View>
          <Card><View style={S.between}><View style={{flex:1,minWidth:0}}><Row title="Study Time" sub="Active focused learning" icon="timer" /></View>
            <ScoreRing value={percent(s.weeklyMinutes,goal*7)} label="Weekly goal" /></View>
            <View style={S.between}><Txt size={12} tone={C.muted}>Progress</Txt><Txt size={15} weight="bold" tone={C.purple}>{s.weeklyMinutes} / {goal*7} min</Txt></View>
            <Bar value={percent(s.weeklyMinutes,goal*7)} />
          </Card>
          <Card><Row title="Lessons Completed" sub="Across your enrolled courses" icon="menu-book" trailing={<Badge>{weekLessons+' lessons'}</Badge>} /></Card>
          <Card><Row title="Quizzes Completed" sub="Practice attempts this week" icon="quiz" trailing={<Badge warm>{weekAttempts+' attempts'}</Badge>} /></Card>
          <Btn label="Change daily goal" onPress={()=>go('learning-settings')} /><Btn label="View Statistics" icon="arrow-forward" kind="outline" onPress={()=>go('statistics')} />
        </>;
      }
      if(screen==='statistics'){
        const today=day();
        const recentDays=statisticsPeriod==='Week'?7:statisticsPeriod==='Month'?30:365;
        const start=day(Date.parse(today+'T12:00:00+07:00')-(recentDays-1)*86400000);
        const within=(timestamp:string)=>{const date=day(timestamp);return date>=start&&date<=today;};
        const completed=d.completions.filter(c=>within(c.created_at));
        const attempts=d.attempts.filter(a=>within(a.created_at));
        const activity=[
          ...completed.map(c=>({date:day(c.created_at),course:c.course_id,minutes:d.lessons.find(l=>l.id===c.lesson_id)?.minutes??0})),
          ...attempts.map(a=>({date:day(a.created_at),course:a.course_id,minutes:d.exercises.find(e=>e.id===a.exercise_id)?.minutes??0})),
        ];
        const minutes=activity.reduce((sum,item)=>sum+item.minutes,0);
        const buckets=statisticsPeriod==='Week'?7:statisticsPeriod==='Month'?6:12;
        const timeline=Array.from({length:buckets},(_,i)=>{
          const startIndex=Math.floor(recentDays*i/buckets);
          const endIndex=Math.floor(recentDays*(i+1)/buckets);
          const first=day(Date.parse(start+'T12:00:00+07:00')+startIndex*86400000);
          const next=day(Date.parse(start+'T12:00:00+07:00')+endIndex*86400000);
          return {key:first,label:statisticsPeriod==='Year'?first.slice(5,7):first.slice(-2),minutes:activity.filter(row=>row.date>=first&&row.date<next).reduce((sum,row)=>sum+row.minutes,0)};
        });
        const max=Math.max(1,...timeline.map(x=>x.minutes));
        const accuracy=attempts.length?Math.round(attempts.reduce((sum,a)=>sum+a.score,0)/attempts.length):null;
        const scores=attempts.slice(0,6).reverse();
        const points=scores.map((a,i)=>[scores.length===1?150:14+i*272/(scores.length-1),106-a.score*0.86]);
        const topics=mine.map(c=>({course:c,minutes:activity.filter(row=>row.course===c.id).reduce((sum,row)=>sum+row.minutes,0)})).filter(t=>t.minutes>0).sort((a,b)=>b.minutes-a.minutes);
        const before=(date:string)=>day(date)<start;
        const gainedXp=xpFor(d.completions.filter(c=>day(c.created_at)<=today),d.attempts.filter(a=>day(a.created_at)<=today))-xpFor(d.completions.filter(c=>before(c.created_at)),d.attempts.filter(a=>before(a.created_at)));
        const palette=[C.purple,C.accent,C.orange];
        return <>
          <Chips items={['Week','Month','Year'].map(x=>({id:x,title:x}))} selected={statisticsPeriod} onSelect={setStatisticsPeriod} />
          <View style={S.wrap}>{[
            ['TOTAL TIME',minutes+' min','schedule'],['AVG DAILY',Math.round(minutes/recentDays)+' min','hourglass-empty'],
            ['ACCURACY',accuracy===null?'—':accuracy+'%','track-changes'],['GAINED XP','+'+gainedXp+' XP','bolt'],
          ].map(([label,value,icon])=><View key={label} style={{flexGrow:1,flexBasis:140,alignSelf:'stretch'}}><Card style={{flex:1}}>
            <View style={S.between}><Txt size={10} weight="interBold" tone={C.muted}>{label}</Txt><View style={[S.iconBox,{width:29,height:29}]}><Icon name={icon} size={15} /></View></View>
            <Txt size={21} weight="heavy">{value}</Txt>
          </Card></View>)}</View>
          <Card><Section title={statisticsPeriod==='Week'?'Daily Study Time':'Study Time'} icon="bar-chart" /><Txt tone={C.muted} size={12}>{start} – {today} · minutes</Txt>
            <View style={{flexDirection:'row',alignItems:'flex-end',gap:4,minHeight:120}}>
              {timeline.map(t=><View key={t.key} style={{flex:1,minWidth:0,alignItems:'center',gap:4}}>
                {t.minutes>0&&buckets<10?<Txt size={10} tone={C.muted}>{t.minutes}</Txt>:null}
                <View style={{width:'68%',minWidth:5,height:Math.max(3,80*t.minutes/max),borderRadius:4,backgroundColor:t.minutes?C.accent:C.line}} />
                <Txt size={10} style={{textAlign:'center'}}>{t.label}</Txt>
              </View>)}
            </View>
          </Card>
          <Card><Section title="Quiz Score Trajectory" icon="insights" />
            {scores.length?<><Svg width="100%" height={116} viewBox="0 0 300 116" preserveAspectRatio="none" accessibilityLabel="Recent assessment score trend">
              <Polyline points="12,107 288,107" fill="none" stroke={C.line} />
              {points.length>1?<Polyline points={points.map(point=>point.join(',')).join(' ')} fill="none" stroke={C.accent} strokeWidth={2.5} />:null}
              {points.map(([x,y],i)=><Circle key={scores[i].id} cx={x} cy={y} r={4} fill={C.card} stroke={i===points.length-1?C.orange:C.accent} strokeWidth={2} />)}
            </Svg>
            {scores.slice().reverse().map(a=><Row key={a.id} title={d.exercises.find(e=>e.id===a.exercise_id)?.title??'Exercise'} sub={dateTime(a.created_at)} trailing={<Badge>{a.score+'%'}</Badge>} onPress={()=>go('result',{id:a.id})} />)}</>:<Txt size={12} tone={C.muted}>No assessment attempts in this period.</Txt>}
          </Card>
          {topics.length?<Card><Section title="Topic Distribution" icon="donut-large" /><Txt size={12} tone={C.muted}>Study time by course</Txt>
            <View style={[S.wrap,{alignItems:'center'}]}>
              <View style={{width:114,height:114,alignItems:'center',justifyContent:'center'}}>
                <Svg width={114} height={114} viewBox="0 0 114 114" style={{position:'absolute'}}>
                  {topics.map((topic,i)=>{const circumference=2*Math.PI*47;
                    const share=topic.minutes/minutes*circumference;
                    const offset=topics.slice(0,i).reduce((sum,row)=>sum+row.minutes,0)/minutes*circumference;
                    return <Circle key={topic.course.id} cx={57} cy={57} r={47} fill="none" stroke={palette[i%palette.length]} strokeWidth={11}
                      strokeDasharray={[share,circumference-share]} strokeDashoffset={-offset} rotation={-90} originX={57} originY={57} />;})}
                </Svg><Txt size={20} weight="heavy">{topics.length}</Txt><Txt size={10} tone={C.muted}>COURSES</Txt>
              </View>
              <View style={{flexGrow:1,flexBasis:135,minWidth:0,gap:8}}>{topics.map((topic,i)=><View key={topic.course.id} style={S.row}>
                <View style={{width:7,height:7,borderRadius:4,backgroundColor:palette[i%palette.length]}} />
                <Txt size={11} style={{flex:1,minWidth:0}}>{topic.course.title}</Txt><Txt size={11} weight="bold">{percent(topic.minutes,minutes)}%</Txt>
              </View>)}</View>
            </View>
          </Card>:null}
          {scores.length?<Card><Row title="Growth Opportunity" icon="lightbulb-outline" sub="Review the feedback from your most recent assessment." />
            <Btn label="Analyze Weak Points" onPress={()=>go('result',{id:scores[scores.length-1].id,mode:'analysis'})} /></Card>:null}
        </>;
      }
      if(screen==='skills'){
        if(!mine.length)return <Empty title="Enroll in a course to start your skill tree" />;
        const nodes=mine.map(course=>({course,progress:progress(course.id,d.lessons,d.completions)}));
        const skill=nodes.find(({course})=>course.id===selectedSkill)??nodes.find(node=>node.progress.next)??nodes[0];
        const total=nodes.reduce((sum,node)=>sum+node.progress.total,0);
        const completed=nodes.reduce((sum,node)=>sum+node.progress.count,0);
        return <>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>LEARNING TRACK</Badge><Badge>{s.xp+' learning XP'}</Badge></View>
          <Card><View style={S.between}><Txt weight="bold">{'Level '+s.level+' Mastery'}</Txt><Txt size={11} weight="interBold" tone={C.accent}>{percent(completed,total)+'% Total Complete'}</Txt></View>
            <Bar value={percent(completed,total)} /><Txt size={11} tone={C.muted}>{completed+' of '+total+' lesson milestones reached'}</Txt>
          </Card>
          <View style={{backgroundColor:C.pale,borderRadius:14,padding:12,gap:7,alignItems:'center'}}>
            <View style={[S.iconButton,{width:53,height:53,backgroundColor:C.accent}]}><Icon name="account-tree" color={C.card} /></View>
            <Txt size={13} weight="bold">Your Learning Path</Txt><View style={{width:2,height:14,backgroundColor:C.accent}} />
            <View style={[S.wrap,{alignItems:'stretch',justifyContent:'center',width:'100%'}]}>{nodes.map(node=>{
              const selected=node.course.id===skill.course.id;
              return <Pressable key={node.course.id} accessibilityRole="button" accessibilityState={{selected}} onPress={()=>setSelectedSkill(node.course.id)}
                style={{flexGrow:1,flexBasis:125,minWidth:0,alignItems:'center',gap:6,backgroundColor:C.card,borderColor:selected?C.orange:C.line,borderWidth:1,borderRadius:11,padding:10}}>
                <View style={[S.iconButton,{backgroundColor:selected?C.peach:C.blue}]}><Icon name={node.progress.percent===100?'check-circle':node.course.category_id==='english'?'translate':'terminal'} color={selected?C.orangeInk:C.accent} /></View>
                <Txt size={12} weight="bold" style={{textAlign:'center'}}>{node.course.title}</Txt>
                <Txt size={11} weight="interBold" tone={C.accent}>{node.progress.percent+'% complete'}</Txt>
              </Pressable>;
            })}</View>
          </View>
          <Card raised>
            <Row title={skill.course.title} sub={skill.progress.count+' of '+skill.progress.total+' lessons completed'} icon="account-tree" trailing={<Badge warm>Selected</Badge>} />
            <View style={{backgroundColor:C.pale,borderRadius:9,padding:10,gap:6}}><Txt size={11} weight="interBold">MASTERY PROGRESS</Txt><Bar value={skill.progress.percent} /></View>
            {skill.progress.next?<View style={{backgroundColor:C.pale,borderRadius:9,paddingHorizontal:8}}>
              <Row title={skill.progress.next.title} sub={'Next lesson · '+skill.progress.next.minutes+' min'} icon="play-lesson" onPress={()=>go('lesson',{id:skill.progress.next!.id})} />
            </View>:null}
            <Btn label="Explore Course" icon="arrow-forward" onPress={()=>go('progress',{id:skill.course.id})} />
          </Card>
        </>;
      }
      const upcoming=mine.flatMap(c=>{const p=progress(c.id,d.lessons,d.completions);return p.next?[p.next]:[];});
      const pending=d.assignments.filter(a=>!d.submissions.some(x=>x.assignment_id===a.id));
      if(screen==='quests'){
        const quests=dailyQuests(s,goal);
        const done=quests.filter(q=>q.current>=q.target).length;
        return <>
          <View style={[S.wrap,{justifyContent:'space-between'}]}>
            <Badge>{'RESET: '+closeAt(Date.parse(day()+'T00:00:00+07:00')+86_400_000)+' GMT+7'}</Badge>
            <Pressable accessibilityRole="button" onPress={()=>go('streak')}><Badge warm>{s.streak+'-Day Streak ›'}</Badge></Pressable>
          </View>
          <GradientPanel tone="soft"><View style={S.row}><View style={[S.iconBox,{width:51,height:51,backgroundColor:C.orange}]}><Icon name="redeem" color={C.card} /></View>
            <View style={{flex:1,minWidth:0,gap:5}}><View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={16} weight="bold">Daily Quest Progress</Txt><Badge warm>{done+'/'+quests.length+' Done'}</Badge></View>
              <Txt size={12} tone={C.muted}>{done===quests.length?'All daily quests completed':'Complete your daily quests to finish the set.'}</Txt>
              <Bar value={percent(done,quests.length)} />
            </View>
          </View></GradientPanel>
          <View style={S.between}><Section title="Daily Quests" /><Txt size={11} weight="interBold" tone={C.muted}>{done+' of '+quests.length+' Completed'}</Txt></View>
          {quests.map(q=>{
            const complete=q.current>=q.target;
            return <Card raised key={q.id}>
              <Row title={q.title} icon={q.icon} sub={complete?'Completed today':'Available today'} trailing={<Badge warm={!complete} tone={complete?'green':undefined}>{complete?'Done':'Ready'}</Badge>} />
              <View style={S.between}><Txt size={11} tone={C.muted}>Progress</Txt><Txt size={11} weight="bold">{Math.min(q.current,q.target)+' / '+q.target+' '+q.unit}</Txt></View>
              <Bar value={percent(q.current,q.target)} orange={q.id==='quiz'} />
              {!complete?<Btn label="Open activity" kind={q.id==='quiz'?'orange':'outline'} icon="arrow-forward" onPress={()=>go(q.screen)} />:null}
            </Card>;
          })}
          <Btn label="View Study Streak" kind="text" icon="arrow-forward" onPress={()=>go('streak')} />
        </>;
      }
      const completedTasks=s.doneToday.length+s.attemptToday.length+s.submittedToday;
      const taskTotal=completedTasks+upcoming.length+pending.length;
      const nextTask=upcoming[0];
      const todayLabel=new Intl.DateTimeFormat('en-GB',{dateStyle:'full',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
      return <>
        <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={12} tone={C.muted} style={S.flexText}>{todayLabel+' · Goal: '+goal+' min'}</Txt><Badge warm>{s.streak+' day streak'}</Badge></View>
        <Card raised><View style={S.between}><View style={{flex:1,minWidth:0,gap:3}}>
          <Txt size={11} weight="interBold" tone={C.muted}>OVERALL PROGRESS</Txt>
          <Title size={20}>{completedTasks+' of '+taskTotal+' completed'}</Title>
          <Txt size={12} tone={C.muted}>{Math.max(goal-s.minutes,0)+' min remaining · '+s.minutes+' min studied'}</Txt>
        </View><ScoreRing value={percent(completedTasks,taskTotal)} label="Tasks" /></View></Card>
        <Section title={taskTotal+' tasks on your plan'} />
        {s.doneToday.map(done=>{
          const lesson=d.lessons.find(l=>l.id===done.lesson_id);
          return lesson?<Card key={done.lesson_id}><Row title={lesson.title} sub={lesson.minutes+' min · Lesson'} icon="check-circle" trailing={<Badge tone="green">Done</Badge>} onPress={()=>go('lesson',{id:lesson.id})} /></Card>:null;
        })}
        {upcoming.map((lesson,index)=><Card key={lesson.id} style={index===0?{borderLeftWidth:4,borderLeftColor:C.orange}:undefined}>
          {index===0?<Badge warm>UP NEXT</Badge>:null}
          <Row title={lesson.title} sub={lesson.minutes+' min · Lesson'} icon="play-circle-outline" onPress={()=>go('lesson',{id:lesson.id})} />
        </Card>)}
        {pending.map(a=><Card key={a.id}><Row title={a.title} sub={dueLabel(a)} icon="assignment" onPress={()=>go('assignment',{id:a.id})} /></Card>)}
        {nextTask?<Btn label={'Start Next Task ('+nextTask.minutes+' min)'} icon="arrow-forward" onPress={()=>go('lesson',{id:nextTask.id})} />:null}
        <Btn label="Adjust Study Schedule" kind="text" onPress={()=>go('schedule')} />
        {nextTask?<Btn label="Open focus timer" kind="outline" onPress={()=>go('lesson',{id:nextTask.id,mode:'focus'})} />:null}
      </>;
    })()}</State>
  </Screen>;
}

export function Leaderboard() {
  const {profile}=useAuth();
  const [period,setPeriod]=useState('Weekly');
  const state=useData(()=>read<{user_id:string;name:string;avatar:string|null;xp:number}[]>(
    db.rpc('ranked_learners',{p_period:period}),
  ),[period]);
  const rows=state.data??[];
  const myIndex=rows.findIndex(row=>row.user_id===profile?.id);
  const me=rows[myIndex];
  const above=rows[myIndex-1];
  const xpToAdvance=me&&above?Math.max(1,above.xp-me.xp+1):0;

  return <Screen title="Leaderboard & Rankings" tabContext="my-courses"
    tools={<IconBtn label="Profile" name="figma-account" filled onPress={()=>go('profile')} />}
    footer={me?<Card style={{padding:10}}><View style={S.wrap}>
      <Txt size={12} weight="bold" tone={C.accent}>{'Rank #'+(myIndex+1)}</Txt>
      <Txt size={12} style={{flexGrow:1,flexShrink:1}}>{me.name+' (You)'}</Txt>
      {above?<Txt size={11} tone={C.orangeInk}>{'+'+xpToAdvance+' XP to rank '+myIndex}</Txt>:null}
    </View><Bar value={above?percent(me.xp,me.xp+xpToAdvance):100} orange /></Card>:undefined}>
    <GradientPanel>
      <View style={S.wrap}><Icon name="military-tech" color={C.peach} /><Txt tone={C.card} size={12} weight="interBold">GLOBAL RANKINGS</Txt></View>
      <Txt tone={C.card} size={17} weight="bold">{me?'Your rank · #'+(myIndex+1):'Earn XP to climb the rankings'}</Txt>
      <Bar value={above&&me?percent(me.xp,me.xp+xpToAdvance):me?100:0} orange />
    </GradientPanel>
    <Chips items={['Weekly','Monthly','All-Time'].map(x=>({id:x,title:x}))} selected={period} onSelect={setPeriod} />
    <View style={S.wrap}><Badge warm>Global All</Badge></View>
    <State state={state}>{state.data&&<>
      {rows.length?<Card><Section title="Top Performers" />
        <View style={{flexDirection:'row',alignItems:'flex-end',gap:6}}>
          {[1,0,2].map(index=>{
            const person=rows[index];
            if(!person)return null;
            const champion=index===0;
            return <View key={person.user_id} style={{flex:1,minWidth:0,alignItems:'stretch',gap:5}}>
              <View style={{alignItems:'center',gap:4}}>
                {champion?<Icon name="emoji-events" color={C.orange} />:null}
                <Avatar person={person} size={champion?54:42} />
                <View><Badge warm={champion}>{String(index+1)}</Badge></View>
                <Txt size={12} weight="bold" style={{textAlign:'center'}}>{person.name}</Txt>
                <Txt size={11} weight="interBold" tone={champion?C.orangeInk:C.accent}>{person.xp+' XP'}</Txt>
              </View>
              <View style={{minHeight:[88,63,50][index],justifyContent:'center',alignItems:'center',gap:4,borderRadius:8,padding:5,backgroundColor:champion?C.soft:C.pale}}>
                <Txt size={10} weight="interBold" style={{textAlign:'center'}} tone={champion?C.orangeInk:C.muted}>{['Gold Champion','Silver','Bronze'][index]}</Txt>
                <Icon name="military-tech" color={champion?C.orange:C.faint} size={15} />
              </View>
            </View>;
          })}
        </View>
      </Card>:<Empty title="No learners in the rankings" />}
      {rows.length>3?<Section title="League Ladder" />:null}
      {rows.slice(3).map((row,i)=>{
        const current=row.user_id===profile?.id;
        return <Card key={row.user_id} style={{backgroundColor:current?C.accent:C.card}}>
          <View style={S.row}>
            <Badge warm={current}>{String(i+4)}</Badge><Avatar person={row} size={34} />
            <View style={{flex:1,minWidth:0,gap:2}}>
              <View style={S.wrap}><Txt weight="bold" tone={current?C.card:C.ink}>{row.name}</Txt>{current?<Badge warm>You</Badge>:null}</View>
              <Txt size={11} tone={current?C.card:C.muted}>{row.xp+' XP'}</Txt>
            </View>
          </View>
        </Card>;
      })}
    </>}</State>
  </Screen>;
}
