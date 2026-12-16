import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { db, read, useAction, useData } from './data';
import { directory } from './library';
import { Assignment, Completion, Course, Enrollment, Lesson, Review, Submission, Transaction, Withdrawal, amount, dateTime, day, percent, progress, uuid } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, CourseTile, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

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

function Trend({times,name,moneyValues=false}:{times:{created_at:string;value:number}[];name:string;moneyValues?:boolean}) {
  const today=Date.parse(`${day()}T12:00:00+07:00`);
  const window=Array.from({length:5},(_,i)=>{
    const start=day(today-(29-i*6)*86400000);
    const end=day(today-(23-i*6)*86400000);
    const value=times.filter(row=>day(row.created_at)>=start&&day(row.created_at)<=end).reduce((sum,row)=>sum+row.value,0);
    return {start,end,value};
  });
  const max=Math.max(1,...window.map(x=>x.value));
  const plotted=window.map((b,i)=>({x:20+70*i,y:100-77*b.value/max}));
  const sum=window.reduce((n,row)=>n+row.value,0);
  return <Card><Section title={name} /><Txt size={12} tone={C.muted}>Last 30 days · {moneyValues?amount(sum):`${sum} enrollments`}</Txt>
    <Svg width="100%" height={118} viewBox="0 0 320 115" accessibilityLabel={name}>
      {[23,49,74,100].map(y=><Line key={y} x1="12" y1={y} x2="310" y2={y} stroke={C.line} strokeDasharray="3 4" />)}
      <Polyline points={plotted.map(p=>`${p.x},${p.y}`).join(' ')} fill="none" stroke={C.accent} strokeWidth={3} />
      {plotted.map((p,i)=><Circle key={i} cx={p.x} cy={p.y} r={4} fill={C.card} stroke={C.purple} strokeWidth={2} />)}
    </Svg>
    <View style={S.between}>{window.map(row=><Txt key={row.start} size={10} tone={C.muted}>{row.start.slice(5)}</Txt>)}</View>
  </Card>;
}
function Tile({label,value,sub,icon,onPress}:{label:string;value:string;sub:string;icon:string;onPress:()=>void}) {
  return <View style={{flexGrow:1,flexBasis:145,minWidth:0}}><Card>
    <View style={S.between}><Txt size={12} tone={C.muted} style={S.flexText}>{label}</Txt><Icon name={icon} size={18} /></View>
    <Txt size={20} weight="heavy">{value}</Txt><Txt size={11} tone={C.muted}>{sub}</Txt>
    <Btn label="View details" kind="text" onPress={onPress} />
  </Card></View>;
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
      return <>
        <View style={S.between}><View style={{flex:1,minWidth:0,gap:5}}><Badge tone="green">APPROVED INSTRUCTOR</Badge>
          <Title size={22} sub={`${month} · Your teaching workspace`}>Welcome back, {profile!.name}</Title></View><Avatar person={profile} size={56} /></View>
        <View style={S.wrap}>
          <Tile label="This Month’s Earnings" value={amount(revenue)} sub="Simulated sales" icon="payments" onPress={()=>go('revenue')} />
          <Tile label="New Enrolled Students" value={String(learnerCount(recent))} sub={`${learnerCount(d.learners)} unique learners across courses`} icon="groups" onPress={()=>go('roster')} />
          <Tile label="Average Rating" value={avg(d.reviews)} sub={`${d.reviews.length} reviews`} icon="star-outline" onPress={()=>go('review-management')} />
          <Tile label="Pending Grading" value={String(pending(d.submissions))} sub="Assignment submissions" icon="grading" onPress={()=>go('grading')} />
        </View>
        <Section title="Quick Actions" />
        <View style={S.wrap}><Btn label="Create Course" icon="add" onPress={()=>go('course-basics')} /><Btn label="Grade" icon="grading" kind="purple" onPress={()=>go('grading')} />
          <Btn label="Broadcast" icon="campaign" kind="outline" onPress={()=>go('announcement')} /></View>
        <Trend name="Enrollment Trend" times={d.learners.map(x=>({created_at:x.created_at,value:1}))} />
        <Section title="Recent Student Activity" action="Review queue" onPress={()=>go('grading')} />
        {d.submissions.length?d.submissions.slice(0,4).map(s=><Card key={`${s.assignment_id}:${s.user_id}`}>
          <View style={S.row}><Avatar person={d.profiles.find(p=>p.id===s.user_id)} /><View style={{flex:1,minWidth:0}}>
            <Row title={d.profiles.find(p=>p.id===s.user_id)?.name??'Learner'} sub={d.assignments.find(a=>a.id===s.assignment_id)?.title??'Assignment'} onPress={()=>go('grading',{id:s.assignment_id,user:s.user_id})} /></View></View>
          <Badge warm={s.grade===null}>{s.grade===null?'PENDING GRADE':`GRADED ${s.grade}/100`}</Badge>
        </Card>):<Empty title="No submissions yet" />}
      </>;
    })()}</State>
  </Screen>;
}

export function TeacherCourses() {
  const {profile}=useAuth();
  const state=useMetrics(profile!.id);
  const [query,setQuery]=useState('');
  const [filter,setFilter]=useState('All Courses');
  return <Screen title="Course Management" tabs="teach-courses" tools={<IconBtn label="Create course" name="add" filled onPress={()=>go('course-basics')} />}>
    <Badge>ACADEMIC PORTFOLIO</Badge><Title sub="Manage, edit and publish your academic curricula.">Your courses</Title>
    <Field placeholder="Search your courses…" icon="search" value={query} onChangeText={setQuery} />
    <Chips items={['All Courses','Published','Drafts'].map(x=>({id:x,title:x}))} selected={filter} onSelect={setFilter} />
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      const list=d.courses.filter(c=>(filter==='All Courses'||(filter==='Published')===c.published)&&c.title.toLowerCase().includes(query.trim().toLowerCase()));
      return list.length?list.map(c=>{
        const reviews=d.reviews.filter(r=>r.course_id===c.id);
        const enrollment=d.learners.filter(e=>e.course_id===c.id);
        return <CourseTile key={c.id} course={c} onPress={()=>go('curriculum',{id:c.id})} action={<>
          <View style={S.wrap}><Badge tone={c.published?'green':'neutral'}>{c.published?'PUBLISHED':'DRAFT'}</Badge><Badge>{`${enrollment.length} enrolled`}</Badge>
            <Badge warm>{`★ ${avg(reviews)} · ${reviews.length} reviews`}</Badge></View>
          <View style={S.wrap}><Btn label="Edit course" kind="outline" onPress={()=>go('course-basics',{id:c.id})} />
            <Btn label="Analytics" kind="outline" onPress={()=>go('analytics',{id:c.id})} /><Btn label="Learner roster" kind="text" onPress={()=>go('roster',{id:c.id})} /></View>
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
  return <Screen title={roster?'Learner Roster':'Course Analytics'} tabs={roster&&!id?'roster':undefined}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      const list=d.learners.filter(e=>selected==='all'||e.course_id===selected);
      const course=d.courses.find(c=>c.id===selected);
      const metrics=list.map(e=>({e,person:d.profiles.find(p=>p.id===e.user_id),
        stats:progress(e.course_id,d.lessons,d.completions.filter(c=>c.user_id===e.user_id))}));
      const courseChoice=<Chips items={[{id:'all',title:'All Courses'},...d.courses.map(c=>({id:c.id,title:c.title}))]} selected={selected} onSelect={setSelected} />;
      if(roster)return <><Badge>INSTRUCTOR PORTAL</Badge>{courseChoice}
        <Card><Title size={21}>{course?.title??'Learner directory'}</Title><Txt>{learnerCount(list)} unique learners · {list.length} enrollments</Txt></Card>
        <Field placeholder="Search by learner name…" icon="search" value={search} onChangeText={setSearch} />
        <Chips items={['All','In Progress','Completed','Not Started'].map(x=>({id:x,title:x}))} selected={filter} onSelect={setFilter} />
        {metrics.filter(({person,stats:s})=>(person?.name??'').toLowerCase().includes(search.trim().toLowerCase())
          &&(filter==='All'||(filter==='Completed'?s.percent===100:filter==='Not Started'?s.count===0:s.count>0&&s.percent<100))).map(({e,person,stats:s})=>
          <Card key={`${e.course_id}:${e.user_id}`}><View style={S.row}><Avatar person={person} /><View style={{flex:1,minWidth:0}}><Txt weight="bold">{person?.name??'Learner'}</Txt>
            <Txt tone={C.muted} size={12}>{d.courses.find(c=>c.id===e.course_id)?.title}</Txt></View><Badge>{`${s.percent}%`}</Badge></View>
            <Bar value={s.percent} /><Txt size={12}>{s.count}/{s.total} lessons complete</Txt></Card>)}
        {!list.length?<Empty title="No enrolled learners" />:null}
      </>;
      const sales=d.transactions.filter(t=>selected==='all'||t.course_id===selected);
      const completed=metrics.filter(x=>x.stats.percent===100).length;
      const reviews=d.reviews.filter(r=>selected==='all'||r.course_id===selected);
      return <>{courseChoice}<Title>{course?.title??'Teaching portfolio'}</Title>
        <Card><Row title={`${learnerCount(list)} unique learners`} sub={`${list.length} total course enrollments`} icon="groups" />
          <Row title={`${completed} completed enrollments`} sub={`${percent(completed,list.length)}% completion rate`} icon="task-alt" />
          <Row title={`Average rating ${avg(reviews)}`} sub={`${reviews.length} reviews`} icon="star-outline" />
          <Row title={amount(saleTotal(sales))} sub="Combined simulated course revenue" icon="payments" /></Card>
        <Trend name="Enrollment trend" times={list.map(x=>({created_at:x.created_at,value:1}))} />
        <Trend name="Revenue trend" moneyValues times={sales.map(x=>({created_at:x.created_at,value:x.amount}))} /></>;
    })()}</State>
  </Screen>;
}

export function Grading({id,user}:{id?:string;user?:string}) {
  const {profile}=useAuth();const state=useMetrics(profile!.id);
  const [filter,setFilter]=useState('Pending');
  const titles=id?'Grade Assignment':'Assignment Grading Queue';
  return <Screen title={titles}><State state={state}>{state.data&&(()=>{
    const d=state.data;
    const submission=d.submissions.find(s=>s.assignment_id===id&&s.user_id===user);
    if(id)return submission?<GradeForm key={`${id}:${user}`} submission={submission} assignment={d.assignments.find(a=>a.id===id)}
      name={d.profiles.find(p=>p.id===user)?.name??'Learner'} />:<Empty title="Submission unavailable" />;
    const rows=d.submissions.filter(s=>filter==='All'||(filter==='Pending'?s.grade===null:s.grade!==null));
    return <><Title sub={`${pending(d.submissions)} submissions awaiting review`}>Submission Queue</Title>
      <Chips items={['Pending','Graded','All'].map(x=>({id:x,title:x}))} selected={filter} onSelect={setFilter} />
      {rows.length?rows.map(s=><Card key={`${s.assignment_id}:${s.user_id}`}><Badge warm={s.grade===null}>{s.grade===null?'PENDING':`${s.grade}/100`}</Badge>
        <Row title={d.assignments.find(a=>a.id===s.assignment_id)?.title??'Assignment'} sub={`${d.profiles.find(p=>p.id===s.user_id)?.name??'Learner'} · ${dateTime(s.submitted_at)}`}
          icon="grading" onPress={()=>go('grading',{id:s.assignment_id,user:s.user_id})} /></Card>):<Empty title="No submissions in this queue" />}
    </>;
  })()}</State></Screen>;
}
function GradeForm({submission,assignment,name}:{submission:Submission;assignment?:Assignment;name:string}) {
  const [grade,setGrade]=useState(submission.grade===null?'':String(submission.grade));
  const [feedback,setFeedback]=useState(submission.feedback??'');
  const action=useAction();
  return <><Card><Badge>{name}</Badge><Title>{assignment?.title??'Assignment'}</Title>
    <Txt tone={C.muted} size={12}>Submitted {dateTime(submission.submitted_at)} GMT+7</Txt>
    <Txt>{submission.body}</Txt></Card>
    <Card><Section title="Score and Feedback" /><Field label="Score out of 100" keyboardType="number-pad" value={grade} onChangeText={setGrade} maxLength={3} />
      <Field label="Feedback to learner" multiline maxLength={4000} value={feedback} onChangeText={setFeedback} />
      <Btn label="Publish grade and feedback" busy={action.busy} disabled={!/^\d{1,3}$/.test(grade)||Number(grade)>100||!feedback.trim()} onPress={()=>void action.run(async()=>{
        await read(db.from('submissions').update({grade:Number(grade),feedback:feedback.trim()}).eq('assignment_id',submission.assignment_id).eq('user_id',submission.user_id).select('assignment_id').single());
        go('grading',{},true);
      })} /><ErrorText>{action.error}</ErrorText></Card>
  </>;
}

export function TeacherIncome({withdraw=false}:{withdraw?:boolean}) {
  const {profile}=useAuth();const state=useMetrics(profile!.id);
  const action=useAction();
  const [request,setRequest]=useState(uuid);
  const [method,setMethod]=useState('Bank transfer');
  const [value,setValue]=useState('');
  const [course,setCourse]=useState('all');
  return <Screen title={withdraw?'Withdraw Funds':'Revenue'} tabs={withdraw?undefined:'revenue'}>
    <State state={state}>{state.data&&(()=>{
      const data=state.data,balance=available(data);
      if(withdraw)return <><Card style={{backgroundColor:C.soft}}><Badge>DEMO PAYOUT</Badge><Title>{amount(balance)}</Title><Txt>Available balance</Txt></Card>
        <Card><Field label="Amount (VND)" value={value} onChangeText={v=>{setValue(v);setRequest(uuid());}} keyboardType="number-pad" editable={!action.busy} maxLength={9} />
          <Section title="Payout Method" /><Chips items={['Bank transfer','E-wallet'].map(x=>({id:x,title:x}))} selected={method} onSelect={m=>{if(!action.busy){setMethod(m);setRequest(uuid());}}} />
          <Txt tone={C.muted} size={12}>The demo records a withdrawal and updates your balance.</Txt></Card>
        <ErrorText>{action.error}</ErrorText><Btn label="Confirm demo withdrawal" disabled={!/^\d+$/.test(value)||Number(value)<=0||Number(value)>balance} busy={action.busy}
          onPress={()=>void action.run(async()=>{await read(db.rpc('withdraw',{p_id:request,p_amount:Number(value),p_method:method}));go('revenue',{},true);})} /></>;
      const sales=data.transactions.filter(t=>course==='all'||t.course_id===course);
      return <>
        <LinearGradient colors={[C.purple,C.accent]} style={{gap:10,borderRadius:16,padding:18}}>
          <Txt size={12} weight="interBold" tone={C.peach}>AVAILABLE BALANCE FOR PAYOUT</Txt><Txt size={33} weight="heavy" tone={C.card}>{amount(balance)}</Txt>
          <Txt tone={C.card}>Course sales and withdrawals · simulated ledger</Txt>
          <Btn label="Withdraw funds" icon="payments" disabled={balance<=0} onPress={()=>go('withdraw')} />
        </LinearGradient>
        <Trend name="Revenue Trend" moneyValues times={sales.map(r=>({created_at:r.created_at,value:r.amount}))} />
        <Section title="Earnings by Course" />
        <Chips items={[{id:'all',title:'All Courses'},...data.courses.map(c=>({id:c.id,title:c.title}))]} selected={course} onSelect={setCourse} />
        {data.courses.filter(c=>course==='all'||c.id===course).map(c=><Card key={c.id}>
          <Row title={c.title} sub={`${data.transactions.filter(t=>t.course_id===c.id).length} orders`} trailing={<Badge>{amount(saleTotal(data.transactions.filter(t=>t.course_id===c.id)))}</Badge>} />
        </Card>)}
        <Card><Section title="Sales Ledger" />{sales.length?sales.map(t=><Row key={t.id} title={t.description} sub={`${dateTime(t.created_at)} · ${t.method}`} trailing={<Txt size={12} weight="bold">{amount(t.amount)}</Txt>} />):<Txt tone={C.muted}>No sales recorded.</Txt>}</Card>
        <Card><Section title="Withdrawals" />{data.withdrawals.length?data.withdrawals.map(w=><Row key={w.id} title={`−${amount(w.amount)}`} sub={`${w.method} · ${dateTime(w.created_at)}`} icon="payments" />):<Txt tone={C.muted}>No withdrawals recorded.</Txt>}</Card>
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
  const notices=useData(()=>read<{id:string;course_id:string;title:string;body:string;created_at:string}[]>(db.from('announcements').select('*').order('created_at',{ascending:false})),[profile?.id]);
  return <Screen title={announcement?'Class Announcement':'Review Management'}>
    <State state={state}>{state.data&&(()=>{
      const d=state.data;
      if(announcement)return <>
        <Badge>BROADCAST TO ENROLLED LEARNERS</Badge><Title>New announcement</Title>
        <Card><Section title="Choose course" /><Chips items={d.courses.map(c=>({id:c.id,title:c.title}))} selected={course} onSelect={setCourse} />
          <Field label="Title" value={title} onChangeText={setTitle} maxLength={140} />
          <Field label="Announcement" value={body} onChangeText={setBody} multiline maxLength={6000} />
          <Btn label="Send announcement" icon="send" disabled={!course||!title.trim()||!body.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
            await read(db.from('announcements').insert({course_id:course,title:title.trim(),body:body.trim()}));setTitle('');setBody('');setSent(true);await notices.refresh();
          })} /><ErrorText>{action.error}</ErrorText>{sent?<Badge tone="green">Announcement sent</Badge>:null}
        </Card><State state={notices}><Section title="Recent announcements" />
          {notices.data?.filter(n=>!course||n.course_id===course).map(n=><Card key={n.id}><Badge>{dateTime(n.created_at)}</Badge>
            <Txt weight="bold">{n.title}</Txt><Txt>{n.body}</Txt></Card>)}</State>
      </>;
      const rows=d.reviews.filter(r=>!course||r.course_id===course);
      return <><Chips items={[{id:'',title:'All Courses'},...d.courses.map(c=>({id:c.id,title:c.title}))]} selected={course} onSelect={setCourse} />
        {rows.length?rows.map(r=>{
          const key=`${r.course_id}:${r.user_id}`;
          const author=d.profiles.find(p=>p.id===r.user_id)?.name??'Learner';
          return <Card key={key}><Badge warm>{`★ ${r.rating}/5 · ${author}`}</Badge>
            <Txt size={12} tone={C.muted}>{d.courses.find(c=>c.id===r.course_id)?.title}</Txt><Txt>{r.body}</Txt>
            <Field label="Instructor reply" multiline value={reply[key]??r.reply??''} onChangeText={v=>setReply(old=>({...old,[key]:v}))} maxLength={1200} />
            <Btn label="Save reply" kind="outline" disabled={!(reply[key]??r.reply??'').trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
              await read(db.from('reviews').update({reply:(reply[key]??r.reply??'').trim()}).eq('course_id',r.course_id).eq('user_id',r.user_id).select('course_id').single());
              await state.refresh();
            })} /></Card>;
        }):<Empty title="No reviews yet" />}
        <ErrorText>{action.error}</ErrorText>
      </>;
    })()}</State>
  </Screen>;
}
