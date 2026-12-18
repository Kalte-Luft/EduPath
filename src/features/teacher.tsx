import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Defs, Line, Polygon, Polyline, LinearGradient as ChartGradient, Stop } from 'react-native-svg';
import { db, read, useAction, useData } from './data';
import { directory } from './library';
import { Assignment, Completion, Course, Enrollment, Lesson, Review, Submission, Transaction, Withdrawal, amount, dateTime, day, percent, progress, uuid } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, CourseTile, Empty, ErrorText, Field, GradientPanel, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

type Metrics={ courses:Course[]; learners:Enrollment[]; lessons:Lesson[]; completions:Completion[]; assignments:Assignment[];
  submissions:Submission[]; reviews:Review[]; transactions:Transaction[]; withdrawals:Withdrawal[]; profiles:Awaited<ReturnType<typeof directory>> };
function useMetrics(me:string) {
  return useData<Metrics>(async()=>{
    const [courses,transactions,withdrawals,profiles]=await Promise.all([
      read<Course[]>(db.from('courses').select('*').eq('instructor_id',me).order('created_at',{ascending:false})),
      read<Transaction[]>(db.from('transactions').select('*').eq('instructor_id',me).order('created_at',{ascending:false})),
      read<Withdrawal[]>(db.from('withdrawals').select('*').eq('instructor_id',me).order('created_at',{ascending:false})),
      directory(),
    ]);
    if(!courses.length)return {courses,transactions,withdrawals,profiles,learners:[],lessons:[],completions:[],assignments:[],submissions:[],reviews:[]};
    const ids=courses.map(c=>c.id);
    const [learners,lessons,completions,assignments,reviews]=await Promise.all([
      read<Enrollment[]>(db.from('enrollments').select('*').in('course_id',ids).order('created_at',{ascending:false})),
      read<Lesson[]>(db.from('lessons').select('*').in('course_id',ids).order('position')),
      read<Completion[]>(db.from('completions').select('*').in('course_id',ids)),
      read<Assignment[]>(db.from('assignments').select('*').in('course_id',ids).order('due_at')),
      read<Review[]>(db.from('reviews').select('*').in('course_id',ids).order('created_at',{ascending:false})),
    ]);
    const submissions=assignments.length?await read<Submission[]>(db.from('submissions').select('*').in('assignment_id',assignments.map(a=>a.id)).order('submitted_at',{ascending:false})):[];
    return {courses,transactions,withdrawals,profiles,learners,lessons,completions,assignments,submissions,reviews};
  },[me]);
}
const saleTotal=(rows:Transaction[])=>rows.reduce((sum,row)=>sum+row.amount,0);
const available=(data:Metrics)=>saleTotal(data.transactions)-data.withdrawals.reduce((sum,row)=>sum+row.amount,0);
const avg=(items:Review[])=>items.length?(items.reduce((sum,row)=>sum+row.rating,0)/items.length).toFixed(1):'—';
const learnerCount=(rows:Enrollment[])=>new Set(rows.map(row=>row.user_id)).size;
const pending=(items:Submission[])=>items.filter(s=>s.grade===null).length;

function Trend({times,name,moneyValues=false,months=0}:{times:{created_at:string;value:number}[];name:string;moneyValues?:boolean;months?:number}) {
  const today=Date.parse(`${day()}T12:00:00+07:00`);
  const month=new Date(today);
  const monthStart=(offset:number)=>new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+offset,1,12)).getTime();
  const window=Array.from({length:months||5},(_,i)=>{
    const start=day(months?monthStart(i-months+1):today-(29-i*6)*86400000);
    const end=day(months?Math.min(today,monthStart(i-months+2)-86400000):today-(23-i*6)*86400000);
    const value=times.filter(row=>day(row.created_at)>=start&&day(row.created_at)<=end).reduce((sum,row)=>sum+row.value,0);
    return {start,end,value};
  });
  const max=Math.max(1,...window.map(x=>x.value));
  const plotted=window.map((b,i)=>({x:20+280*i/(window.length-1),y:100-77*b.value/max}));
  const sum=window.reduce((n,row)=>n+row.value,0);
  return <Card><Section title={name} /><Txt size={12} tone={C.muted}>{months?`Last ${months} months`:'Last 30 days'} · {moneyValues?amount(sum):`${sum} enrollments`}</Txt>
    <Svg width="100%" height={118} viewBox="0 0 320 115" accessibilityLabel={name}>
      {[23,49,74,100].map(y=><Line key={y} x1="12" y1={y} x2="310" y2={y} stroke={C.line} strokeDasharray="3 4" />)}
      <Defs><ChartGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.accent} stopOpacity={.25} /><Stop offset="1" stopColor={C.accent} stopOpacity={.02} /></ChartGradient></Defs>
      <Polygon points={'20,101 '+plotted.map(p=>p.x+','+p.y).join(' ')+' 300,101'} fill="url(#trend-fill)" />
      <Polyline points={plotted.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke={C.accent} strokeWidth={3} />
      {plotted.map((p,i)=><Circle key={i} cx={p.x} cy={p.y} r={4} fill={C.card} stroke={C.purple} strokeWidth={2} />)}
    </Svg>
    <View style={S.between}>{window.map(row=><Txt key={row.start} size={10} tone={C.muted}>{months?new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'Asia/Ho_Chi_Minh'}).format(Date.parse(row.start+'T12:00:00+07:00')):row.start.slice(5)}</Txt>)}</View>
  </Card>;
}
function Tile({label,value,sub,icon,onPress}:{label:string;value:string;sub:string;icon:string;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={{flexGrow:1,flexBasis:140,minWidth:0,alignSelf:'stretch'}}>
    <Card style={{flex:1,gap:7,padding:12}}>
      <View style={S.between}><Txt size={11} tone={C.muted} style={S.flexText}>{label}</Txt><View style={[S.iconBox,{width:32,height:32}]}><Icon name={icon} size={17} /></View></View>
      <Txt size={19} weight="heavy">{value}</Txt>
      <View style={[S.between,{marginTop:'auto'}]}><Txt size={10} weight="inter" tone={C.muted} style={S.flexText}>{sub}</Txt><Icon name="arrow-forward" size={14} /></View>
    </Card>
  </Pressable>;
}
export function TeacherDashboard() {
  const {profile}=useAuth();const me=profile!.id;
  const state=useMetrics(me);
  return <Screen title="Instructor Overview" tabs="dashboard" tools={<>
    <IconBtn label="Inbox" name="chat-bubble-outline" onPress={()=>go('inbox')} />
    <IconBtn label="Profile" name="person-outline" filled onPress={()=>go('teacher-profile')} />
  </>}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      const month=day().slice(0,7);
      const revenue=saleTotal(d.transactions.filter(t=>day(t.created_at).startsWith(month)));
      const recent=d.learners.filter(e=>day(e.created_at).startsWith(month));
      const monthLabel=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
      return <>
        <View style={S.between}><View style={{flex:1,minWidth:0,gap:5}}><Badge tone="green">APPROVED INSTRUCTOR</Badge>
          <Title size={22}>Welcome back, {profile!.name}</Title><View style={[S.row,{gap:5}]}><Icon name="calendar-today" size={13} /><Txt size={11} tone={C.muted} style={S.flexText}>{monthLabel} · Your teaching workspace</Txt></View></View><Avatar person={profile} size={56} /></View>
        <View style={S.wrap}>
          <Tile label="This Month’s Earnings" value={amount(revenue)} sub="Simulated sales" icon="payments" onPress={()=>go('revenue')} />
          <Tile label="New Enrolled Students" value={String(learnerCount(recent))} sub={`${learnerCount(d.learners)} unique learners across courses`} icon="groups" onPress={()=>go('roster')} />
          <Tile label="Average Rating" value={avg(d.reviews)} sub={`${d.reviews.length} reviews`} icon="star-outline" onPress={()=>go('review-management')} />
          <Tile label="Pending Grading" value={String(pending(d.submissions))} sub="Assignment submissions" icon="grading" onPress={()=>go('grading')} />
        </View>
        <Section title="Quick Actions" />
        <View style={[S.wrap,{alignItems:"stretch"}]}>
          <TeachingShortcut label="Create Course" detail="New curriculum" icon="add" tone="warm" onPress={()=>go('course-basics')} />
          <TeachingShortcut label="Grade" detail={pending(d.submissions)+' pending'} icon="grading" tone="brand" onPress={()=>go('grading')} />
          <TeachingShortcut label="Broadcast" detail="Send notice" icon="campaign" tone="soft" onPress={()=>go('announcement')} />
        </View>
        <Trend name="Enrollment Trend" times={d.learners.map(x=>({created_at:x.created_at,value:1}))} />
        <View style={{gap:2}}><Section title="Recent Student Activity" action="View All" onPress={()=>go('grading')} /><Txt size={11} tone={C.muted}>Recent submissions across your courses</Txt></View>
        {d.submissions.length?d.submissions.slice(0,4).map(s=><Card key={`${s.assignment_id}:${s.user_id}`}>
          <View style={S.row}><Avatar person={d.profiles.find(p=>p.id===s.user_id)} /><View style={{flex:1,minWidth:0}}>
            <Row title={d.profiles.find(p=>p.id===s.user_id)?.name??'Learner'} sub={d.assignments.find(a=>a.id===s.assignment_id)?.title??'Assignment'} onPress={()=>go('grading',{id:s.assignment_id,user:s.user_id})} /></View></View>
          <Badge warm={s.grade===null}>{s.grade===null?'PENDING GRADE':`GRADED ${s.grade}/100`}</Badge>
        </Card>):<Empty title="No submissions yet" />}
      </>;
    })()}</State>
  </Screen>;
}

function TeachingShortcut({label,detail,icon,tone,onPress}:{
  label:string;detail:string;icon:string;tone:'warm'|'brand'|'soft';onPress:()=>void;
}) {
  const text=tone==='soft'?C.ink:C.card;
  return <Pressable accessibilityRole="button" onPress={onPress} style={{flexBasis:96,flexGrow:1,minWidth:0,alignSelf:"stretch"}}>
    <GradientPanel tone={tone} style={{flex:1}}><View style={{flex:1,alignItems:'center',gap:5}}>
      <View style={[S.iconBox,{width:32,height:32,borderRadius:16,backgroundColor:tone==='soft'?C.blue:'#ffffff28'}]}><Icon name={icon} size={19} color={text} /></View>
      <View style={{flexGrow:1,justifyContent:"center"}}><Txt size={13} weight="bold" tone={text} style={{textAlign:'center'}}>{label}</Txt></View>
      <Txt size={10} tone={text} style={{textAlign:'center'}}>{detail}</Txt>
    </View></GradientPanel>
  </Pressable>;
}
export function TeacherCourses() {
  const {profile}=useAuth();
  const state=useMetrics(profile!.id);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('All Courses');
  return <Screen title="Course Management" tabs="teach-courses" tools={<IconBtn label="Create course" name="add" filled onPress={()=>go('course-basics')} />}>
    <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>ACADEMIC PORTFOLIO</Badge>
      {state.data?<Badge tone="neutral">{state.data.courses.length+' Total Courses'}</Badge>:null}
    </View>
    <Title sub="Manage, edit and publish your academic curricula.">Your courses</Title>
    <Field placeholder="Search your courses…" icon="search" value={query} onChangeText={setQuery} />
    <Chips rail items={['All Courses','Published','Drafts'].map(x=>({id:x,title:x}))} selected={filter} onSelect={setFilter} />
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      const list=d.courses.filter(c=>(filter==='All Courses'||(filter==='Published')===c.published)&&c.title.toLowerCase().includes(query.trim().toLowerCase()));
      return list.length?list.map(c=>{
        const reviews=d.reviews.filter(r=>r.course_id===c.id);
        const enrollment=d.learners.filter(e=>e.course_id===c.id);
        return <CourseTile key={c.id} course={c} compact onPress={()=>go('curriculum',{id:c.id})} action={<>
          <View style={S.wrap}><Badge tone={c.published?'green':'neutral'}>{c.published?'PUBLISHED':'DRAFT'}</Badge><Badge>{`${d.lessons.filter(l=>l.course_id===c.id).length} lessons`}</Badge></View>
          <View style={[S.wrap,{backgroundColor:C.pale,borderRadius:10,padding:9,gap:10}]}>
            {[['Enrolled',enrollment.length],['Rating',avg(reviews)],['Gross revenue',amount(saleTotal(d.transactions.filter(t=>t.course_id===c.id)))]].map(([name,value])=>
              <View style={{flexBasis:70,flexGrow:1}} key={name}><Txt size={10} tone={C.muted}>{name}</Txt><Txt size={13} weight="interBold" tone={C.purple}>{value}</Txt></View>)}
          </View>
          <View style={S.wrap}><Btn label="Edit course" kind="outline" onPress={()=>go('course-basics',{id:c.id})} />
            <Btn label="Analytics" kind="purple" onPress={()=>go('analytics',{id:c.id})} /><Btn label="Learner roster" kind="text" onPress={()=>go('roster',{id:c.id})} /></View>
        </>} />;
      }):<Empty title="No courses match" body="Create a course or choose a different filter." />;
    })()}</State>
    <Btn label="Create course" icon="add" onPress={()=>go('course-basics')} />
  </Screen>;
}

export function TeacherReporting({screen,id}:{screen:string;id?:string}) {
  const {profile}=useAuth();const state=useMetrics(profile!.id);
  const [selected,setSelected]=useState(id??'all');
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('All');
  const roster=screen==='roster';
  return <Screen title={roster?'Learner Roster':'Course Analytics'} tabs={roster&&!id?'roster':undefined} tabContext={!roster?'teach-courses':id?'roster':undefined}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      const list=d.learners.filter(e=>selected==='all'||e.course_id===selected);
      const course=d.courses.find(c=>c.id===selected);
      const metrics=list.map(e=>({e,person:d.profiles.find(p=>p.id===e.user_id),
        stats:progress(e.course_id,d.lessons,d.completions.filter(c=>c.user_id===e.user_id))}));
      const courseChoice=<Chips rail items={[{id:'all',title:'All Courses'},...d.courses.map(c=>({id:c.id,title:c.title}))]} selected={selected} onSelect={setSelected} />;
      if(roster){
        const statuses=['All','In Progress','Completed','Not Started'];
        const hasStatus=(value:string,stats:typeof metrics[number]['stats'])=>value==='All'||(value==='Completed'?stats.percent===100:value==='Not Started'?stats.count===0:stats.count>0&&stats.percent<100);
        const visible=metrics.filter(({person,stats})=>(person?.name??'').toLowerCase().includes(search.trim().toLowerCase())&&hasStatus(filter,stats));
        return <>
          <View style={S.wrap}><Badge warm>INSTRUCTOR PORTAL</Badge><Badge>{profile!.name}</Badge></View>
          <Card raised><Row title={course?.title??'All Courses'} sub={`Active course · ${learnerCount(list)} learners`} icon="school" />{courseChoice}</Card>
          <Field placeholder="Search by learner name…" icon="search" value={search} onChangeText={setSearch} />
          <Chips rail items={statuses.map(status=>({id:status,title:`${status} (${metrics.filter(row=>hasStatus(status,row.stats)).length})`}))} selected={filter} onSelect={setFilter} />
          <View style={S.between}><View style={S.flexColumn}><Section title="Student Directory" /></View><Txt size={11} tone={C.muted}>Newest enrollments first</Txt></View>
          {visible.map(({e,person,stats})=>{
            const complete=stats.total>0&&stats.percent===100;
            return <Card key={`${e.course_id}:${e.user_id}`}>
              <View style={S.row}><Avatar person={person} size={42} /><View style={S.flexColumn}><Txt weight="bold">{person?.name??'Learner'}</Txt><Txt tone={C.muted} size={12}>{d.courses.find(item=>item.id===e.course_id)?.title}</Txt></View></View>
              <View style={S.wrap}><Badge warm={!stats.count} tone={complete?'green':undefined}>{complete?'Completed':stats.count?'In Progress':'Not Started'}</Badge></View>
              <View style={S.between}><Txt weight="inter" size={11}>Course Progress</Txt><Txt size={12} weight="bold" tone={C.accent}>{stats.percent}%</Txt></View>
              <Bar value={stats.percent} orange={!stats.count} />
              <View style={S.wrap}><Txt size={11} tone={C.muted}>Enrolled {day(e.created_at)}</Txt><Txt size={11} tone={C.muted}>{stats.count}/{stats.total} lessons completed</Txt></View>
            </Card>;
          })}
          {!visible.length?<Empty title={list.length?'No learners match':'No enrolled learners'} />:<Badge tone="neutral">{`Showing ${visible.length} of ${metrics.length} enrollments`}</Badge>}
        </>;
      }
      const sales=d.transactions.filter(t=>selected==='all'||t.course_id===selected);
      const started=metrics.filter(row=>row.stats.count>0).length;
      const completed=metrics.filter(row=>row.stats.total>0&&row.stats.percent===100).length;
      const reviews=d.reviews.filter(r=>selected==='all'||r.course_id===selected);
      const courseLessons=course?d.lessons.filter(lesson=>lesson.course_id===course.id):[];
      const lessonReach=courseLessons.map(lesson=>({
        lesson,
        count:new Set(d.completions.filter(item=>item.lesson_id===lesson.id&&list.some(enrollment=>enrollment.user_id===item.user_id)).map(item=>item.user_id)).size,
      }));
      return <>
        <Card><Section title="Active Course" icon="calendar-today" />{courseChoice}</Card>
        <Card raised style={{borderTopWidth:3,borderTopColor:C.accent}}>
          <Badge>COURSE ANALYTICS</Badge><Title size={22}>{course?.title??'Teaching Portfolio'}</Title>
          <View style={S.wrap}>
            {[{label:'Enrolled Students',value:learnerCount(list)},{label:'Average Rating',value:avg(reviews)}].map(item=><View key={item.label} style={{backgroundColor:C.pale,borderRadius:10,padding:10,flexBasis:115,flexGrow:1}}><Txt size={11} tone={C.muted}>{item.label}</Txt><Txt size={20} weight="heavy">{item.value}</Txt></View>)}
          </View>
        </Card>
        <Card><Section title="Enrollment and Completion" icon="insights" />
          <Txt size={12} tone={C.muted}>Learning progress from enrollment to completion</Txt>
          {[{label:'Total Enrollments',value:list.length},{label:'Started Learning',value:started},{label:'Course Completion',value:completed}].map((item,index)=><View key={item.label} style={{backgroundColor:C.pale,padding:10,borderRadius:10,gap:7}}>
            <View style={S.between}><Txt size={13} weight="bold" style={S.flexText}>{item.label}</Txt><Badge>{String(item.value)}</Badge></View>
            <Bar value={percent(item.value,list.length)} orange={index===2} />
          </View>)}
        </Card>
        {lessonReach.length?<Card><Section title="Lesson Completion" icon="timeline" /><Txt size={12} tone={C.muted}>Learners who completed each lesson</Txt>
          {lessonReach.map(({lesson,count})=><View key={lesson.id} style={{gap:5}}>
            <View style={S.between}><Txt size={12} style={S.flexText}>{lesson.title}</Txt><Txt size={12} weight="bold">{count}/{list.length}</Txt></View><Bar value={percent(count,list.length)} />
          </View>)}
          <Btn label="Open Curriculum Builder" icon="edit-note" onPress={()=>go('curriculum',{id:course!.id})} />
        </Card>:null}
        <Trend name="Enrollment Trend" times={list.map(row=>({created_at:row.created_at,value:1}))} />
        <Trend name="Revenue Trend" moneyValues times={sales.map(row=>({created_at:row.created_at,value:row.amount}))} />
      </>;
    })()}</State>
  </Screen>;
}

export function Grading({id,user}:{id?:string;user?:string}) {
  const {profile}=useAuth();const state=useMetrics(profile!.id);
  const [filter,setFilter]=useState('Pending');
  const titles=id?'Grade Assignment':'Assignment Grading Queue';
  return <Screen title={titles} tabContext="roster"><State state={state}>{state.data&&(()=>{
    const d=state.data;
    const submission=d.submissions.find(s=>s.assignment_id===id&&s.user_id===user);
    if(id)return submission?<GradeForm key={`${id}:${user}`} submission={submission} assignment={d.assignments.find(a=>a.id===id)}
      person={d.profiles.find(p=>p.id===user)} course={d.courses.find(course=>course.id===d.assignments.find(a=>a.id===id)?.course_id)} />:<Empty title="Submission unavailable" />;
    const rows=d.submissions.filter(s=>filter==='All'||(filter==='Pending'?s.grade===null:s.grade!==null));
    return <><Title sub={`${pending(d.submissions)} submissions awaiting review`}>Submission Queue</Title>
      <Chips items={['Pending','Graded','All'].map(x=>({id:x,title:x}))} selected={filter} onSelect={setFilter} />
      {rows.length?rows.map(s=><Card key={`${s.assignment_id}:${s.user_id}`}><Badge warm={s.grade===null}>{s.grade===null?'PENDING':`${s.grade}/100`}</Badge>
        <Row title={d.assignments.find(a=>a.id===s.assignment_id)?.title??'Assignment'} sub={`${d.profiles.find(p=>p.id===s.user_id)?.name??'Learner'} · ${dateTime(s.submitted_at)}`}
          icon="grading" onPress={()=>go('grading',{id:s.assignment_id,user:s.user_id})} /></Card>):<Empty title="No submissions in this queue" />}
    </>;
  })()}</State></Screen>;
}
function GradeForm({submission,assignment,person,course}:{submission:Submission;assignment?:Assignment;person?:Metrics['profiles'][number];course?:Course}) {
  const [grade,setGrade]=useState(submission.grade===null?'':String(submission.grade));
  const [feedback,setFeedback]=useState(submission.feedback??'');
  const action=useAction();
  const onTime=assignment&&Date.parse(submission.submitted_at)<=Date.parse(assignment.due_at);
  return <>
    <Btn label="Queue" kind="text" icon="list" onPress={()=>go('grading',{},true)} />
    <Card raised>
      <View style={S.wrap}>{course?<Badge>{course.title}</Badge>:null}{assignment?<Badge warm={!onTime} tone={onTime?'green':undefined}>{onTime?'On Time':'Late'}</Badge>:null}</View>
      <Title size={21}>{assignment?.title??'Assignment'}</Title>
      <View style={S.row}><Avatar person={person} size={35} /><View style={S.flexColumn}><Txt weight="bold">{person?.name??'Learner'}</Txt><Txt tone={C.muted} size={12}>Submitted {dateTime(submission.submitted_at)} GMT+7</Txt></View></View>
    </Card>
    <Card><Section title="Learner Submission" icon="description" />
      <View style={{backgroundColor:C.pale,padding:13,borderRadius:10}}><Txt>{submission.body}</Txt></View>
    </Card>
    <GradientPanel><Txt size={11} weight="interBold" tone="#efedff">{submission.grade===null?'DRAFT SCORE':'GRADE ENTRY'}</Txt>
      <Txt size={29} weight="heavy" tone={C.card}>{grade===''?'—':grade} / 100</Txt><Bar value={Number(grade)||0} orange />
    </GradientPanel>
    <Card><Section title="Score" icon="fact-check" /><Field label="Score out of 100" keyboardType="number-pad" value={grade} onChangeText={setGrade} maxLength={3} /></Card>
    <Card><Section title="Instructor Evaluation Note" icon="rate-review" />
      <Field label="Feedback to learner" multiline maxLength={4000} value={feedback} onChangeText={setFeedback} />
    </Card>
    <ErrorText>{action.error}</ErrorText>
    <Btn label="Publish grade and feedback" icon="send" busy={action.busy} disabled={!/^\d{1,3}$/.test(grade)||Number(grade)>100||!feedback.trim()} onPress={()=>void action.run(async()=>{
      await read(db.from('submissions').update({grade:Number(grade),feedback:feedback.trim()}).eq('assignment_id',submission.assignment_id).eq('user_id',submission.user_id).select('assignment_id').single());
      go('grading',{},true);
    })} />
  </>;
}

export function TeacherIncome({withdraw=false}:{withdraw?:boolean}) {
  const {profile}=useAuth();const state=useMetrics(profile!.id);
  const action=useAction();
  const [request,setRequest]=useState(uuid);
  const [method,setMethod]=useState('Bank transfer');
  const [value,setValue]=useState('');
  const [course,setCourse]=useState('all');
  const [revenueRange,setRevenueRange]=useState('6 Months');
  return <Screen title={withdraw?'Withdraw Funds':'Revenue'} tabs={withdraw?undefined:'revenue'}>
    <State state={state}>{state.data&&(()=>{
      const data=state.data,balance=available(data);
      if(withdraw){
        const requested=Number(value);
        const canSubmit=/^\d+$/.test(value)&&requested>0&&requested<=balance;
        return <>
          <Badge warm>FACULTY DEMO PAYOUT</Badge>
          <Card raised><Txt size={12} tone={C.muted}>Available for Withdrawal</Txt><Txt size={28} weight="heavy" tone={C.purple}>{amount(balance)}</Txt>
            <View style={{backgroundColor:C.pale,padding:12,borderRadius:10,gap:9}}>
              <Field label="Transfer Amount (VND)" value={value} onChangeText={text=>{setValue(text.replace(/[^0-9]/g,''));setRequest(uuid());}} keyboardType="number-pad" editable={!action.busy} maxLength={9} />
              <View style={S.wrap}>{[25,50,75,100].map(ratio=><Btn key={ratio} label={ratio===100?'MAX':ratio+'%'} kind={ratio===100?'orange':'outline'} disabled={action.busy||balance<=0} onPress={()=>{setValue(String(Math.floor(balance*ratio/100)));setRequest(uuid());}} />)}</View>
            </View>
          </Card>
          <Section title="Payout Method" />
          <Card><Chips items={['Bank transfer','E-wallet'].map(item=>({id:item,title:item}))} selected={method} onSelect={item=>{if(!action.busy){setMethod(item);setRequest(uuid());}}} /></Card>
          <Card style={{backgroundColor:C.pale}}><Section title="Breakdown" icon="receipt" />
            <View style={S.between}><Txt style={S.flexText}>Gross Requested Amount</Txt><Txt>{amount(requested||0)}</Txt></View>
            <View style={S.between}><Txt style={S.flexText}>Net Requested Amount</Txt><Txt weight="heavy" tone={C.accent}>{amount(requested||0)}</Txt></View>
          </Card>
          <ErrorText>{action.error}</ErrorText>
          <Btn label="Confirm demo withdrawal" icon="arrow-forward" disabled={!canSubmit} busy={action.busy} onPress={()=>void action.run(async()=>{
            await read(db.rpc('withdraw',{p_id:request,p_amount:requested,p_method:method}));go('revenue',{},true);
          })} />
          <Txt size={12} tone={C.muted} style={{textAlign:'center'}}>The demo records a withdrawal and updates your simulated balance.</Txt>
          <Card><Section title="Recent Disbursals" />{data.withdrawals.length?data.withdrawals.slice(0,4).map(row=><Row key={row.id} title={row.method} sub={dateTime(row.created_at)} icon="payments" trailing={<Txt weight="bold">{amount(row.amount)}</Txt>} />):<Txt tone={C.muted}>No withdrawals recorded.</Txt>}</Card>
        </>;
      }
      const sales=data.transactions.filter(row=>course==='all'||row.course_id===course);
      return <>
        <LinearGradient colors={['#202052','#5e4166',C.accent]} style={{gap:10,borderRadius:16,padding:18}}>
          <Txt size={12} weight="interBold" tone={C.peach}>AVAILABLE BALANCE FOR PAYOUT</Txt><Txt size={33} weight="heavy" tone={C.card}>{amount(balance)}</Txt>
          <Txt size={13} tone={C.card}>Course sales and withdrawals · simulated ledger</Txt>
          <Btn label="Withdraw funds" icon="payments" disabled={balance<=0} onPress={()=>go('withdraw')} />
        </LinearGradient>
        <Chips items={['30 Days','6 Months'].map(item=>({id:item,title:item}))} selected={revenueRange} onSelect={setRevenueRange} />
        <Trend name="Revenue Trend" moneyValues months={revenueRange==='6 Months'?6:0} times={sales.map(row=>({created_at:row.created_at,value:row.amount}))} />
        <View style={S.between}><View style={S.flexColumn}><Section title="Earnings by Course" /></View><Badge>{data.courses.length+' courses'}</Badge></View>
        <Chips rail items={[{id:'all',title:'All Courses'},...data.courses.map(item=>({id:item.id,title:item.title}))]} selected={course} onSelect={setCourse} />
        {data.courses.filter(item=>course==='all'||item.id===course).map(item=>{
          const courseSales=sales.filter(row=>row.course_id===item.id);
          return <Card key={item.id}><Row title={item.title} sub={`${courseSales.length} course orders`} icon="menu-book" />
            <View style={{backgroundColor:C.pale,borderRadius:10,padding:10,gap:3}}><Txt size={11} tone={C.muted}>RECORDED COURSE SALES</Txt><Txt size={17} weight="heavy" tone={C.accent}>{amount(saleTotal(courseSales))}</Txt></View>
          </Card>;
        })}
        <Card><Section title="Sales Ledger" icon="receipt-long" />{sales.length?sales.map(row=><Row key={row.id} title={row.description} sub={`${dateTime(row.created_at)} · ${row.method}`} trailing={<Txt size={12} weight="bold">{amount(row.amount)}</Txt>} />):<Txt tone={C.muted}>No sales recorded.</Txt>}</Card>
        <Card><Section title="Withdrawals" icon="payments" />{data.withdrawals.length?data.withdrawals.map(row=><Row key={row.id} title={`−${amount(row.amount)}`} sub={`${row.method} · ${dateTime(row.created_at)}`} icon="payments" />):<Txt tone={C.muted}>No withdrawals recorded.</Txt>}</Card>
      </>;
    })()}</State>
  </Screen>;
}

export function InstructorMessages({announcement,id}:{announcement?:boolean;id?:string}) {
  const {profile}=useAuth();const state=useMetrics(profile!.id);
  const action=useAction();
  const [course,setCourse]=useState(id??'');
  const [title,setTitle]=useState('');
  const [body,setBody]=useState('');
  const [sent,setSent]=useState(false);
  const [reply,setReply]=useState<Record<string,string>>({});
  const [reviewFilter,setReviewFilter]=useState('All');
  const [replyTo,setReplyTo]=useState('');
  const notices=useData(()=>read<{id:string;course_id:string;title:string;body:string;created_at:string}[]>(db.from('announcements').select('*').order('created_at',{ascending:false})),[profile?.id]);
  return <Screen title={announcement?'Class Announcement':'Review Management'}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      if(announcement){
        const target=d.courses.find(item=>item.id===course);
        const recipients=d.learners.filter(enrollment=>enrollment.course_id===course).length;
        return <>
          <Badge warm>BROADCAST STUDIO</Badge>
          <Card><Section title="Target Audience" icon="groups" /><Txt size={12} tone={C.muted}>Select course</Txt>
            {d.courses.map(item=><Pressable key={item.id} accessibilityRole="radio" accessibilityState={{checked:course===item.id}} onPress={()=>{if(!action.busy)setCourse(item.id);}}
              style={[S.row,{padding:11,backgroundColor:course===item.id?C.peach:C.pale,borderRadius:9}]}>
              <Icon name={course===item.id?'radio-button-checked':'radio-button-unchecked'} /><Txt style={S.flexText} weight="semi">{item.title}</Txt>
            </Pressable>)}
            {target?<Badge warm>{recipients+' enrolled recipients'}</Badge>:null}
          </Card>
          <Card><Section title="Content & Details" icon="campaign" />
            <Field label="Title" value={title} onChangeText={setTitle} maxLength={140} />
            <Field label="Announcement" value={body} onChangeText={setBody} multiline maxLength={6000} style={{minHeight:128}} />
          </Card>
          <Card><Section title="Dispatch Delivery" icon="schedule" />
            <View style={{backgroundColor:C.pale,borderRadius:10,paddingHorizontal:10}}><Row title="Send Now" sub="In-app notice for enrolled learners" icon="notifications-active" /></View>
          </Card>
          <View style={S.between}><View style={S.flexColumn}><Section title="Learner Device Preview" /></View><Badge>IN-APP NOTICE</Badge></View>
          <LinearGradient colors={['#171c2a','#2d3255']} style={{gap:9,borderRadius:13,padding:14}}>
            <Txt size={11} tone="#e2dfff" weight="interBold">EDUPATH · NOW</Txt>
            <Txt size={16} weight="bold" tone={C.card}>{title.trim()||'Announcement title'}</Txt>
            <Txt tone={C.card} lines={4}>{body.trim()||'Your announcement text'}</Txt>
            {target?<Txt size={11} tone="#e2dfff">{target.title} · {recipients} learners</Txt>:null}
          </LinearGradient>
          <Btn label="Send announcement" icon="send" disabled={!target||!title.trim()||!body.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
            await read(db.from('announcements').insert({course_id:course,title:title.trim(),body:body.trim()}));setTitle('');setBody('');setSent(true);await notices.refresh();
          })} />
          <ErrorText>{action.error}</ErrorText>{sent?<Badge tone="green">Announcement sent</Badge>:null}
          <State state={notices}><Section title="Recent Announcements" />
            {notices.data?.filter(notice=>!course||notice.course_id===course).map(notice=><Card key={notice.id}><Badge>{dateTime(notice.created_at)}</Badge>
              <Txt weight="bold">{notice.title}</Txt><Txt>{notice.body}</Txt></Card>)}
          </State>
        </>;
      }
      const rows=d.reviews.filter(row=>!course||row.course_id===course);
      const filtered=rows.filter(row=>reviewFilter==='All'||(reviewFilter==='Unanswered'?!row.reply:row.rating===5));
      return <>
        <View style={S.wrap}><Badge warm>EDUPATH FACULTY</Badge><Badge>{rows.length+' total reviews'}</Badge></View>
        <Card raised>
          <View style={[S.wrap,{alignItems:'center'}]}>
            <View style={{flexBasis:91,flexGrow:1}}><Title size={24}>{avg(rows)} / 5</Title><Txt tone={C.orangeInk}>★★★★★</Txt></View>
            <View style={{flexBasis:165,flexGrow:2,gap:6}}>
              {[5,4,3,2,1].map(rating=>{
                const share=percent(rows.filter(row=>row.rating===rating).length,rows.length);
                return <View key={rating} style={S.row}><Txt size={11}>{rating} ★</Txt><View style={S.flexColumn}><Bar value={share} /></View><Txt size={11}>{share}%</Txt></View>;
              })}
            </View>
          </View>
          <Chips rail items={[{id:'All',title:`All (${rows.length})`},{id:'Unanswered',title:`Unanswered (${rows.filter(row=>!row.reply).length})`},{id:'5 Stars',title:`5 Stars (${rows.filter(row=>row.rating===5).length})`}]} selected={reviewFilter} onSelect={setReviewFilter} />
        </Card>
        <Chips rail items={[{id:'',title:'All Courses'},...d.courses.map(item=>({id:item.id,title:item.title}))]} selected={course} onSelect={setCourse} />
        <Section title="Recent Student Feedback" />
        {filtered.length?filtered.map(row=>{
          const key=`${row.course_id}:${row.user_id}`;
          const author=d.profiles.find(person=>person.id===row.user_id);
          const editing=replyTo===key;
          return <Card key={key}>
            <View style={S.row}><Avatar person={author} size={38} /><View style={S.flexColumn}><Txt weight="bold">{author?.name??'Learner'}</Txt><Txt size={11} tone={C.muted}>{dateTime(row.created_at)}</Txt></View><Badge warm>{`★ ${row.rating}/5`}</Badge></View>
            <View style={S.wrap}><Badge>{d.courses.find(item=>item.id===row.course_id)?.title??'Course'}</Badge>{!row.reply?<Badge warm>Needs Reply</Badge>:null}</View>
            <Txt>{row.body}</Txt>
            {editing?<View style={{backgroundColor:C.pale,borderRadius:10,padding:10,gap:8}}>
              <Field label="Instructor reply" multiline value={reply[key]??row.reply??''} onChangeText={value=>setReply(old=>({...old,[key]:value}))} maxLength={1200} />
              <View style={S.wrap}><Btn label="Discard" kind="text" disabled={action.busy} onPress={()=>{setReply(old=>({...old,[key]:row.reply??''}));setReplyTo('');}} />
                <Btn label="Save reply" icon="send" disabled={!(reply[key]??row.reply??'').trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
                  await read(db.from('reviews').update({reply:(reply[key]??row.reply??'').trim()}).eq('course_id',row.course_id).eq('user_id',row.user_id).select('course_id').single());
                  await state.refresh();
                  setReplyTo('');
                })} />
              </View>
            </View>:<>
              {row.reply?<View style={{backgroundColor:C.pale,borderRadius:10,padding:11,gap:6}}><Txt size={12} weight="bold" tone={C.accent}>Instructor Response</Txt><Txt>{row.reply}</Txt></View>:null}
              <Btn label={row.reply?'Edit reply':'Reply'} kind="text" icon="reply" disabled={action.busy} onPress={()=>setReplyTo(key)} />
            </>}
          </Card>;
        }):<Empty title={rows.length?'No matching reviews':'No reviews yet'} />}
        <ErrorText>{action.error}</ErrorText>
      </>;
    })()}</State>
  </Screen>;
}
