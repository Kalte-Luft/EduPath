import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAction, useData, read, db } from './data';
import { Course, Preferences } from './model';
import { useAuth } from './session';
import { Badge, Bar, Btn, C, Card, Chips, CourseTile, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, State, Title, Txt, brandLogo, screenHref } from './ui';

export function LoadingAccount() {
  return <Screen noScroll><ActivityIndicator color={C.purple} size="large" style={{flex:1}} /></Screen>;
}
export function FailedAccount() {
  const auth = useAuth();
  const action = useAction();
  return <Screen title="EduPath" noBack><Card>
    <ErrorText>{auth.error}</ErrorText>
    <Btn label="Try again" onPress={auth.refresh} />
    <Btn label="Sign out" kind="outline" busy={action.busy} onPress={()=>void action.run(auth.logout)} />
    <ErrorText>{action.error}</ErrorText>
  </Card></Screen>;
}
const goals = [
  ['Exam & Certificate Prep','Prepare for standardized tests and credentials.','school'],
  ['Career Skills Advancement','Build in-demand skills for your next role.','trending-up'],
  ['Learn a Foreign Language','Gain confidence in everyday conversations.','translate'],
  ['School & Academic Support','Build a foundation for your coursework.','menu-book'],
  ['Personal Hobby & Curiosity','Explore a new topic at your own pace.','lightbulb-outline'],
];
const interests = [
  {id:'english',title:'English Communication',icon:'translate'}, {id:'python',title:'Python Programming',icon:'terminal'},
  {id:'design',title:'UI/UX Design',icon:'brush'}, {id:'marketing',title:'Digital Marketing',icon:'campaign'},
  {id:'web',title:'Web Development',icon:'language'}, {id:'mobile',title:'Mobile App Development',icon:'smartphone'},
  {id:'data',title:'Machine Learning',icon:'insights'},
];
const levels = [
  ['Beginner','Starting with the basics','school'],['Intermediate','Familiar with the fundamentals','trending-up'],
  ['Advanced','Ready for advanced practice','workspace-premium'],
];
const englishQuestions = [
  ['Choose a greeting for someone you are meeting for the first time.', ['Nice to meet you','See you later','Good night'], 0],
  ['Complete the sentence: She ___ in Hanoi.', ['live','lives','living'], 1],
  ['“I usually take the bus.” What does “usually” mean?', ['Never','Only today','Most of the time'], 2],
] as const;
const pythonQuestions = [
  ['What does len([2, 4, 6]) return?', ['2','3','6'], 1],
  ['Which value does scores[0] return for scores = [5, 10, 15]?', ['5','10','15'], 0],
  ['What is the output of [n for n in [1, 2, 3, 4] if n % 2 == 0]?', ['[1, 3]','[1, 2, 3, 4]','[2, 4]'], 2],
] as const;

export function Entry() {
  const auth = useAuth();
  const [stage,setStage] = useState<'splash'|'intro'|'login'>('splash');
  useEffect(()=>{
    if(stage!=='splash')return;
    const t=setTimeout(()=>setStage('intro'),1600);
    return()=>clearTimeout(t);
  },[stage]);
  if (!auth.ready && stage !== 'splash') return <LoadingAccount />;
  if (auth.error) return <FailedAccount />;
  if (auth.profile) {
    if (auth.onboarding) return <Onboarding key={auth.profile.id} />;
    return <Redirect href={screenHref(auth.profile.role==='instructor'?'dashboard':'home')} />;
  }
  if (stage==='splash') return <LinearGradient colors={['#4338ca','#2a14b4']} style={{flex:1}}>
    <SafeAreaView style={{flex:1}}>
      <StatusBar style="light" />
      <Pressable onPress={()=>setStage('intro')} accessibilityRole="button" accessibilityLabel="Open EduPath" style={{flex:1,alignItems:'center',justifyContent:'center',gap:14}}>
        <Image source={require('../../assets/edupath/splash-1.svg')} contentFit="cover" style={{position:'absolute',width:'100%',height:'100%',opacity:0.42}} />
        <Image source={brandLogo} style={{width:96,height:96}} contentFit="contain" />
        <Txt size={32} weight="heavy" tone={C.card}>EduPath</Txt>
      </Pressable>
    </SafeAreaView>
  </LinearGradient>;
  if(stage==='intro')return <Screen light footer={<Btn label="Sign in" icon="arrow-forward" onPress={()=>setStage('login')} />}>
    <LinearGradient colors={[C.soft,C.blue]} style={{padding:30,borderRadius:24,alignItems:'center',gap:16}}>
      <Image source={brandLogo} style={{width:80,height:80}} contentFit="contain" />
      <Txt size={30} weight="heavy" style={{textAlign:'center'}}>Make learning a daily habit</Txt>
      <Txt tone={C.muted} style={{textAlign:'center'}}>Choose your goals and follow a path that fits your pace.</Txt>
    </LinearGradient>
    <Card><Row icon="intro-0" title="Personalized learning paths" sub="Build a plan for English or Python." />
      <Row icon="intro-1" title="Practice what you learn" sub="Review with lessons, quizzes, and flashcards." />
      <Row icon="intro-2" title="Learn together" sub="Talk with classmates and your instructor." /></Card>
  </Screen>;
  return <Login onBack={()=>setStage('intro')} />;
}
function Login({ onBack }: {onBack:()=>void}) {
  const { login }=useAuth();
  const action=useAction();
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [visible,setVisible]=useState(false);
  const valid=email.trim().includes('@') && password.length>0;
  const submit=()=>{ if(valid)void action.run(()=>login(email,password)); };
  return <Screen title="Shared sign-in" onBack={onBack} light>
    <Txt weight="inter" size={12} tone={C.purple}>EDUPATH</Txt>
    <Title size={27}>Welcome back</Title>
    <Txt tone={C.muted}>One account for learning and teaching. Access is based on your approved permissions.</Txt>
    <Field label="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} placeholder="minh.nguyen@example.com" />
    <Field label="Password" autoCapitalize="none" autoComplete="current-password" secureTextEntry={!visible} value={password} onChangeText={setPassword} onSubmitEditing={submit} />
    <Btn kind="outline" label={visible?'Hide password':'Show password'} onPress={()=>setVisible(v=>!v)} />
    <ErrorText>{action.error}</ErrorText>
    <Btn label="Sign in" disabled={!valid} busy={action.busy} onPress={submit} />
    <Txt size={12} tone={C.muted}>Your assigned role determines your workspace.</Txt>
  </Screen>;
}

function Onboarding() {
  const auth=useAuth();
  const action=useAction();
  const saved=auth.preferences!;
  const [step,setStep]=useState(0);
  const [goal,setGoal]=useState(saved.goal || '');
  const [selected,setSelected]=useState(saved.interests);
  const [level,setLevel]=useState(saved.level);
  const [minutes,setMinutes]=useState(saved.daily_minutes);
  const [number,setNumber]=useState(0);
  const [answers,setAnswers]=useState<Record<number,number>>({});
  const [score,setScore]=useState<number|null>(null);
  const topic=selected[0];
  const check=topic==='english'?englishQuestions:topic==='python'?pythonQuestions:null;
  const question=check?.[number];
  const subject=topic==='english'?'English':topic==='python'?'Python':interests.find(item=>item.id===topic)?.title ?? 'Your interests';
  const result=score==null ? level : score>=100?'Intermediate':'Beginner';
  const roadmap=useData(async()=>{
    if(!['english','python'].includes(topic))return [];
    return read<Course[]>(db.from('courses').select('*').eq('published',true).eq('category_id',topic).order('created_at'));
  },[topic,step]);
  const save=()=>void action.run(async()=>{
    const changes:Partial<Preferences>={goal,interests:selected,level:result,daily_minutes:minutes,placement_score:score};
    await auth.finishOnboarding(changes);
  });
  const next=()=>{
    if(step===4){
      if(!check){setStep(5);return;}
      if(number===check.length-1){
        setScore(Math.round(check.filter((row,i)=>answers[i]===row[2]).length*100/check.length));setStep(5);
      }else setNumber(n=>n+1);
    } else if(step===6)save();
    else setStep(s=>s+1);
  };
  const title=['What is your main learning goal?','What topics interest you most?','What is your current level?','Set your daily learning goal',`${subject} Placement Test`,'Placement results','Your Learning Roadmap'][step];
  const helper=['Choose one goal so we can tailor your daily curriculum and adaptive milestones.',
    'Choose one or more topics. Your first selection is your main interest.','Select the description that matches your experience.',
    'Choose a manageable daily goal. You can change your pace in Learning Settings.',check?'Choose the best answer.':'There is no assessment for this topic yet.',
    'Use this starting point to choose your first courses.',`Suggested for ${subject} at ${minutes} min/day.`][step];
  return <Screen footer={<>
    <ErrorText>{action.error}</ErrorText>
    <Btn label={step===6?'Start learning':step===4&&check?(number===check.length-1?'See results':'Next question'):'Continue'} icon="arrow-forward" busy={action.busy}
      disabled={(step===0&&!goal)||(step===1&&!topic)||(step===4&&!!check&&answers[number]===undefined)} onPress={next} />
    {step===4&&check ? <Btn label="Use my selected level" kind="text" onPress={()=>{setScore(null);setStep(5);}} /> : null}
  </>}>
    <View style={S.between}>
      <IconBtn name="arrow-back" label={step===0?'Return to sign-in':'Previous step'} onPress={()=>{if(step===0)void action.run(auth.logout);else if(step===4&&number>0)setNumber(n=>n-1);else setStep(s=>s-1);}} />
      <View style={{flexBasis:174,flexShrink:1,gap:5}}>
        <Txt size={11} weight="inter" tone={C.accent}>{step<4?`Step ${step+1} of 4`:['Placement','Results','Roadmap'][step-4]}</Txt>
        <Bar value={step<4?(step+1)*25:100} />
      </View>
    </View>
    <Badge>{step<4?'PERSONALIZED SETUP':step===4?'ASSESSMENT':step===5?'CALIBRATED STARTING LEVEL':'YOUR STUDY PLAN'}</Badge>
    <Title sub={helper}>{title}</Title>
    {step===0?goals.map(([label,sub,icon])=><Option key={label} title={label} sub={sub} icon={icon} active={goal===label} press={()=>setGoal(label)} />):null}
    {step===1?<><Chips items={interests} selected={selected} onSelect={id=>{setSelected(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);setNumber(0);setAnswers({});setScore(null);}} /><Card><Txt tone={C.muted}>{topic?`Main interest · ${subject}`:'Select at least one interest.'}</Txt></Card></>:null}
    {step===2?levels.map(([label,sub,icon])=><Option key={label} title={label} sub={sub} icon={icon} active={level===label} press={()=>setLevel(label)} />):null}
    {step===3?[10,20,30,60].map((m,i)=><Option key={m} title={`${m} min/day`} sub={['Casual pace','Recommended pace','Focused study','Intensive study'][i]} icon="schedule" active={minutes===m} press={()=>setMinutes(m)} />):null}
    {step===4&&question?<Card><Badge>{`QUESTION ${number+1} OF ${check?.length}`}</Badge><Bar value={(number+1)*100/(check?.length??1)} />
      <Txt weight="bold" size={18}>{question[0]}</Txt>
      {question[1].map((item,i)=><Btn key={item} label={item} kind={answers[number]===i?'purple':'outline'} onPress={()=>setAnswers(old=>({...old,[number]:i}))} />)}
    </Card>:null}
    {step===5?<Card style={{backgroundColor:C.soft}}><Icon name="workspace-premium" size={32} /><Title>{result}</Title>
      <Txt>{score==null?'Based on the level you selected.':`${score}% correct in the ${subject} placement check.`}</Txt></Card>:null}
    {step===6?<State state={roadmap}>{roadmap.data?.length?roadmap.data.map((course,i)=><CourseTile key={course.id} course={course} compact staticCard action={<Txt size={11} tone={C.muted}>{i===0?'Start here':'Continue your track'} · Open in Explore after setup</Txt>} />)
      : <Empty title="No courses for this interest yet" body="Your preferences are saved when you start learning. Explore all available courses from the home screen." icon="route" />}</State>:null}
  </Screen>;
}
function Option({ title,sub,icon,active,press }: {title:string;sub:string;icon:string;active:boolean;press:()=>void}) {
  return <Pressable onPress={press} accessibilityRole="radio" accessibilityState={{checked:active}}>
    <Card style={active?{backgroundColor:C.warm}:undefined}><Row title={title} sub={sub} icon={icon} trailing={<Icon name={active?'check-circle':'radio-button-unchecked'} color={active?C.orange:C.line} />} /></Card>
  </Pressable>;
}
