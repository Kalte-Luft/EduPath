import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAction, useData, read, db } from './data';
import { Course, Preferences } from './model';
import { useAuth } from './session';
import { Badge, Bar, Btn, C, Card, ChoiceRow, CourseTile, Empty, ErrorText, Field, GradientPanel, Icon, IconBtn, Row, S, ScoreRing, Screen, Section, State, Title, Txt, brandLogo, screenHref } from './ui';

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
  ['Exam & Certificate Prep','Prepare for standardized tests and credentials.','goal-exam'],
  ['Career Skills Advancement','Build in-demand skills for your next role.','goal-career'],
  ['Learn a Foreign Language','Gain confidence in everyday conversations.','goal-language'],
  ['School & Academic Support','Build a foundation for your coursework.','goal-academic'],
  ['Personal Hobby & Curiosity','Explore a new topic at your own pace.','goal-hobby'],
];
const interests = [
  {id:'english',title:'English Communication',icon:'translate'}, {id:'python',title:'Python Programming',icon:'terminal'},
  {id:'design',title:'UI/UX Design',icon:'brush'}, {id:'marketing',title:'Digital Marketing',icon:'campaign'},
  {id:'web',title:'Web Development',icon:'language'}, {id:'mobile',title:'Mobile App Development',icon:'smartphone'},
  {id:'data',title:'Machine Learning',icon:'insights'},
];
const levels = [
  ['Beginner','Starting with the basics','level-beginner','Build familiarity with the first concepts and everyday examples.','Foundation'],
  ['Intermediate','Familiar with the fundamentals','level-intermediate','Practice applying the basics in new situations.','Optimal Start'],
  ['Advanced','Ready for advanced practice','level-advanced','Go deeper with more demanding exercises and projects.','Specialized'],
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
  if (stage==='splash') return <LinearGradient colors={[C.purple,C.accent,'#694294']} locations={[0,.62,1]} style={{flex:1}}>
    <SafeAreaView style={{flex:1}}>
      <StatusBar style="light" />
      <Pressable onPress={()=>setStage('intro')} accessibilityRole="button" accessibilityLabel="Open EduPath"
        style={{flex:1,alignItems:'center',justifyContent:'space-between',paddingVertical:26,paddingHorizontal:16}}>
        <Image source={require('../../assets/edupath/splash-1.svg')} contentFit="cover" style={{position:'absolute',width:'110%',height:'100%',opacity:.42}} />
        <SplashLabel label="NEXT-GEN ADAPTIVE LEARNING" />
        <View style={{alignItems:'center',gap:8}}>
          <Image source={brandLogo} style={{width:100,height:100,marginBottom:6}} contentFit="contain" />
          <Txt size={28} weight="bold" tone={C.card}>EduPath</Txt>
          <Txt size={16} tone="#e3dfff">Learn on your own path</Txt>
          <SplashLabel label="SELF-DIRECTED RIGOR" />
        </View>
        <View style={{alignItems:'center',gap:12,marginBottom:32}}>
          <View style={[S.row,{paddingHorizontal:13,paddingVertical:5,borderRadius:30,backgroundColor:'#ffffff22'}]}>
            <View style={{width:21,height:21,alignItems:'center',justifyContent:'center',borderRadius:11,backgroundColor:C.red}}><Txt size={11} weight="bold" tone={C.card}>4</Txt></View>
            <Txt size={11} weight="inter" tone="#efedff" style={{flexShrink:1}}>SDG 4: Quality Education for All</Txt>
          </View>
          <View style={{backgroundColor:C.orange,width:96,height:4,borderRadius:4}} />
        </View>
      </Pressable>
    </SafeAreaView>
  </LinearGradient>;
  if(stage==='intro')return <Screen footer={<Btn label="Sign in" onPress={()=>setStage('login')} />}>
    <View style={S.between}><View style={S.row}><View style={{width:10,height:10,borderRadius:5,backgroundColor:C.orange}} /><Txt weight="bold">EduPath</Txt></View>
      <Btn label="Skip intro" kind="text" onPress={()=>setStage('login')} /></View>
    <View style={{marginTop:40,gap:22}}>
      <Card raised style={{padding:0}}>
        <GradientPanel tone="soft">
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>Your Learning Path</Badge><Badge warm>Daily streak</Badge></View>
          <View style={{height:166,justifyContent:'center',alignItems:'center'}}>
            <View style={{position:'absolute',height:86,width:'85%',maxWidth:241,top:44}}>
              <Image source={require('../../assets/edupath/restored/intro-track-muted.svg')} contentFit="fill" style={{width:'100%',height:86}} />
              <Image source={require('../../assets/edupath/restored/intro-track-active.svg')} contentFit="fill" style={{position:'absolute',width:'51.45%',height:86}} />
            </View>
            <View style={{width:'100%',maxWidth:309,flexDirection:'row',justifyContent:'space-between',alignItems:'flex-start'}}>
              {[
                {label:'Foundations',icon:'intro-foundation',bg:C.accent,offset:89},
                {label:'Practice',icon:'intro-active',bg:C.orange,offset:4},
                {label:'Mastery',icon:'intro-locked',bg:C.line,offset:89},
              ].map(item=><View key={item.label} style={{flex:1,alignItems:'center',gap:5,marginTop:item.offset}}>
                <View style={[S.iconButton,{backgroundColor:item.bg,borderWidth:2,borderColor:C.card}]}><Icon name={item.icon} color={item.label==='Mastery'?C.faint:C.card} /></View>
                <Txt size={10} weight="inter" tone={item.label==='Practice'?C.purple:C.muted}>{item.label}</Txt>
              </View>)}
            </View>
          </View>
          <View style={[S.row,{padding:9,borderRadius:12,backgroundColor:C.pale}]}>
            <View style={S.iconBox}><Icon name="intro-2" /></View>
            <View style={{flex:1,gap:4}}><View style={S.between}><Txt size={12} weight="bold">Daily Study Goal</Txt><Txt size={10} tone={C.purple} weight="interBold">20 min/day</Txt></View><Bar value={75} /></View>
          </View>
        </GradientPanel>
      </Card>
      <View style={{alignItems:'center',gap:8,paddingHorizontal:8}}>
        <Txt size={22} weight="heavy" style={{textAlign:'center'}}>A path built around you</Txt>
        <Txt tone={C.muted} style={{textAlign:'center'}}>Choose your goals, current level and daily pace. Build a learning path that fits your life.</Txt>
      </View>
    </View>
  </Screen>;
  return <Login onBack={()=>setStage('intro')} />;
}
function SplashLabel({label}:{label:string}) {
  return <View style={{paddingHorizontal:14,paddingVertical:5,borderRadius:40,backgroundColor:'#ffffff22'}}>
    <Txt size={11} tone="#efedff" weight="inter">{label}</Txt>
  </View>;
}

function Login({ onBack }: {onBack:()=>void}) {
  const { login }=useAuth();
  const action=useAction();
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [visible,setVisible]=useState(false);
  const valid=email.trim().includes('@') && password.length>0;
  const submit=()=>{ if(valid&&!action.busy)void action.run(()=>login(email,password)); };
  return <Screen title="Shared sign-in" onBack={onBack} light>
    <Txt weight="inter" size={12} tone={C.purple}>EDUPATH</Txt>
    <Title size={27}>Welcome back</Title>
    <Txt tone={C.muted}>One account for learning and teaching. Access is based on your approved permissions.</Txt>
    <Field label="Email" autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} placeholder="minh.nguyen@example.com" editable={!action.busy} />
    <Field label="Password" autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="current-password" secureTextEntry={!visible} value={password} onChangeText={setPassword} onSubmitEditing={submit} editable={!action.busy} returnKeyType="go" />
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
  const [reminder,setReminder]=useState(saved.reminder);
  const [number,setNumber]=useState(0);
  const [hint,setHint]=useState(false);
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
    const changes:Partial<Preferences>={goal,interests:selected,level:result,daily_minutes:minutes,reminder,placement_score:score};
    await auth.finishOnboarding(changes);
  });
  const next=()=>{
    if(step===4){
      if(!check){setStep(5);return;}
      if(number===check.length-1){
        setScore(Math.round(check.filter((row,i)=>answers[i]===row[2]).length*100/check.length));setStep(5);
      }else {setNumber(n=>n+1);setHint(false);}
    } else if(step===6)save();
    else setStep(s=>s+1);
  };
  const title=['What is your main learning goal?','What topics interest you most?','What is your current level?','Set your daily learning goal',`${subject} Placement Test`,'Placement results','Your Learning Roadmap'][step];
  const helper=['Choose one goal so we can tailor your daily curriculum and adaptive milestones.',
    'Choose one or more topics. Your first selection is your main interest.','Select the description that matches your experience.',
    'Choose a manageable daily goal. You can change your pace in Learning Settings.',check?'Choose the best answer.':'There is no assessment for this topic yet.',
    'Use this starting point to choose your first courses.',`Suggested for ${subject} at ${minutes} min/day.`][step];
  return <Screen scrollKey={step===4?`placement-${number}`:step} footer={<>
    <ErrorText>{action.error}</ErrorText>
    <Btn label={step===6?'Start learning':step===4&&check?(number===check.length-1?'See results':'Next question'):'Continue'} icon="arrow-forward" busy={action.busy}
      disabled={(step===0&&!goal)||(step===1&&!topic)||(step===4&&!!check&&answers[number]===undefined)} onPress={next} />
    {step===4&&check ? <Btn label="Use my selected level" kind="text" onPress={()=>{setScore(null);setStep(5);}} /> : null}
  </>}>
    <View style={S.between}>
      <IconBtn name="arrow-back" label={step===0?'Return to sign-in':'Previous step'} onPress={()=>{setHint(false);if(step===0)void action.run(auth.logout);else if(step===4&&number>0)setNumber(n=>n-1);else setStep(s=>s-1);}} />
      <View style={{flexBasis:176,flexGrow:step>=2?1:0,flexShrink:1,gap:5}}>
        <View style={S.between}><Txt size={11} weight="inter" tone={C.muted}>{step<4?`STEP ${step+1} OF 4`:['Placement','Results','Roadmap'][step-4]}</Txt>
          {step<4?<Txt size={10} weight="interBold" tone={C.accent}>{['GOAL','50%','75%','100%'][step]}</Txt>:null}</View>
        <Bar value={step<4?(step+1)*25:100} />
      </View>
    </View>
    <View style={[S.wrap,{justifyContent:'space-between'}]}>
      <Badge warm={step===3}>{['PERSONALIZED SETUP','TAILORED EXPERIENCE','PERSONALIZED SETUP','DAILY HABIT BUILDER','ASSESSMENT','CALIBRATED STARTING LEVEL','YOUR STUDY PLAN'][step]}</Badge>
      {step===1?<Badge tone="green">{selected.length+' selected'}</Badge>:null}
    </View>
    <Title size={step===2?26:22} sub={helper}>{title}</Title>
    {step===0?<><View style={S.stack}>{goals.map(([label,sub,icon])=><Option key={label} title={label} sub={sub} icon={icon} active={goal===label} note={label==='Career Skills Advancement'?'Popular':undefined} press={()=>setGoal(label)} />)}</View>
      <SetupTip icon="goal-tip">Your goals guide your learning path and can be changed at any time.</SetupTip></>:null}
    {step===1?<><View style={{gap:8,alignItems:'flex-start'}}>{interests.map(item=>{
      const active=selected.includes(item.id);
      return <Pressable key={item.id} accessibilityRole="checkbox" accessibilityState={{checked:active}}
        onPress={()=>{setSelected(old=>old.includes(item.id)?old.filter(x=>x!==item.id):[...old,item.id]);setNumber(0);setAnswers({});setScore(null);}}
        style={[S.row,{maxWidth:'100%',minHeight:40,borderRadius:12,paddingHorizontal:12,paddingVertical:8,backgroundColor:active?C.accent:C.card}]}>
        <Icon name={item.icon} size={16} color={active?C.card:C.faint} />
        <Txt weight="semi" style={S.flexText} tone={active?C.card:C.ink}>{item.title}</Txt>
        <Icon name={active?'check':'add'} size={16} color={active?C.card:C.faint} />
      </Pressable>;
    })}</View><SetupTip icon="lightbulb-outline">{topic?`Main interest · ${subject}. You can adjust your topics in Learning Settings.`:'Select at least one interest.'}</SetupTip></>:null}
    {step===2?<>{levels.map(([label,sub,icon,details,end],i)=><Option key={label} title={label} sub={sub} icon={icon}
      active={level===label} note={label==='Intermediate'&&level===label?'Recommended':undefined} press={()=>setLevel(label)} details={<>
        <Txt tone={C.muted}>{details}</Txt>
        <View style={S.between}><Txt size={10} weight="interBold" tone={C.purple}>{label}</Txt><Txt size={10} weight="inter" tone={C.muted}>{end}</Txt></View>
        <Bar value={[20,50,80][i]} />
      </>} />)}<SetupTip icon="level-tip">You can adjust your difficulty or take a placement test in the next step.</SetupTip></>:null}
    {step===3?<><GradientPanel tone="soft"><View style={S.between}>
      <View style={{flex:1,gap:5}}><Txt tone={C.orangeInk} size={11} weight="interBold">BUILD A STUDY HABIT</Txt>
        <Txt size={15} weight="bold">Small daily bursts build enduring retention</Txt><Txt size={12} tone={C.muted}>Short, regular sessions can fit your everyday schedule.</Txt></View>
      <View style={[S.iconBox,S.raised,{width:58,height:58,backgroundColor:C.card}]}><Icon name="pace-timer" /></View>
    </View></GradientPanel><Txt weight="bold">Target pace</Txt>
      <View style={S.stack}>{[10,20,30,60].map((m,i)=><Option key={m} title={`${m} min/day`} sub={['1 quick bite-sized lesson','2 interactive lessons + 1 checkpoint quiz','Structured lessons and applied practice','Full mastery sprint and project labs'][i]}
        note={['Casual','Recommended','Serious','Intensive'][i]} icon={`pace-${m}`} active={minutes===m} press={()=>setMinutes(m)} />)}</View>
      <Card><Row title="Daily Reminder" sub={reminder?saved.reminder_time.slice(0,5)+' GMT+7':'Off'} icon="notifications-none"
        trailing={<Switch accessibilityLabel="Daily reminder" value={reminder} onValueChange={setReminder} />} /></Card>
    </>:null}
    {step===4&&question?<><View style={S.between}><Txt size={12} weight="inter">Assessment Progress</Txt><Badge>{`Question ${number+1} of ${check?.length}`}</Badge></View><Bar value={(number+1)*100/(check?.length??1)} />
      <Card raised><Badge>{topic==='python'?'DATA STRUCTURES & SYNTAX':'EVERYDAY ENGLISH'}</Badge>
        <Txt weight="bold" size={18}>{question[0]}</Txt>
        {topic==='python'?<View style={{padding:12,backgroundColor:C.ink,borderRadius:9,gap:8}}><Txt size={11} weight="inter" tone="#ddd9ff">SCRIPT.PY</Txt>
          <Txt tone={C.card} style={{fontFamily:'monospace'}}>{['len([2, 4, 6])','scores = [5, 10, 15]\nscores[0]','[n for n in [1, 2, 3, 4] if n % 2 == 0]'][number]}</Txt>
        </View>:null}
      </Card>
      <View accessibilityRole="radiogroup" style={S.stack}>
        {question[1].map((item,i)=><ChoiceRow key={item} marker={String.fromCharCode(65+i)} label={item} selected={answers[number]===i}
          onPress={()=>setAnswers(old=>({...old,[number]:i}))} />)}
      </View>
      <View style={{alignItems:'flex-start'}}><Btn label={hint?'Hide Hint':'Hint'} icon="lightbulb-outline" kind="outline" onPress={()=>setHint(value=>!value)} /></View>
      {hint?<SetupTip icon="lightbulb-outline">{topic==='python'?['Think about what a list contains.','Python list positions start at zero.','The condition keeps items whose remainder is zero.'][number]:['Think about what you say at the start of an introduction.','Look at how the subject changes the verb.','Think about how often a usual routine happens.'][number]}</SetupTip>:null}
    </>:null}
    {step===5?<><SetupTip icon="placement-award">MILESTONE REACHED · ASSESSMENT COMPLETE</SetupTip>
      <Card style={{alignItems:'center',gap:14}}><Badge>CALIBRATED STARTING LEVEL</Badge>
        <Txt size={16} weight="bold" tone={C.accent}>{subject} · {result}</Txt>
        {score!==null?<ScoreRing value={score} label="Placement score" />:null}
        <View style={{width:'100%',height:94,overflow:'hidden',borderRadius:12,justifyContent:'flex-end'}}>
          <Image source={require('../../assets/edupath/restored/placement-insights.jpg')} contentFit="cover" style={{position:'absolute',width:'100%',height:94}} />
          <LinearGradient colors={['#4338ca00',C.accent]} style={{padding:10}}><Txt weight="interBold" size={11} tone={C.card}>PRACTICE INSIGHTS</Txt></LinearGradient>
        </View>
      </Card><Card><Section title="Diagnostic Insights" icon="placement-insight" />
        {check&&score!==null?check.map((item,index)=>{
          const correct=answers[index]===item[2];
          const areas=topic==='python'?['List Basics','List Indexes','List Comprehensions']:['Greetings','Subject–Verb Agreement','Daily Routines'];
          return <View key={areas[index]} style={{backgroundColor:correct?C.pale:C.peach,borderRadius:10,paddingHorizontal:9}}>
            <Row icon={correct?'check-circle':'lightbulb-outline'} title={areas[index]} sub={correct?'Answered correctly':'Review this topic in practice.'} />
          </View>;
        }):<Txt tone={C.muted}>Based on the level you selected.</Txt>}
      </Card>
      {check&&score!==null?<Btn label="Retake Assessment" icon="refresh" kind="text" onPress={()=>{setNumber(0);setAnswers({});setScore(null);setHint(false);setStep(4);}} />:null}
    </>:null}
    {step===6?<State state={roadmap}>{roadmap.data?.length?<>
      <Card raised><Section title="Target Trajectory" icon="route" />
        <View style={[S.wrap,{alignItems:"stretch"}]}>{[{label:'Courses',value:String(roadmap.data.length)},{label:'Daily Pace',value:`${minutes} min`},{label:'Starting Level',value:result}].map(item=>
          <View key={item.label} style={{flexGrow:1,flexBasis:item.label==='Starting Level'?125:74,minWidth:0,backgroundColor:C.pale,borderRadius:9,padding:9,gap:3}}>
            <Txt size={11} tone={C.muted}>{item.label}</Txt><Txt weight="heavy">{item.value}</Txt>
          </View>)}</View>
      </Card><Section title="Milestones Roadmap" />
      <View style={{gap:14,borderLeftWidth:2,borderLeftColor:C.line,marginLeft:10,paddingLeft:16}}>
        {roadmap.data.map((course,i)=><View key={course.id}>
          <View style={{width:14,height:14,borderRadius:7,backgroundColor:i===0?C.accent:C.line,borderWidth:2,borderColor:C.bg,position:'absolute',top:16,left:-24}} />
          <CourseTile course={course} compact staticCard action={<Badge warm={i===0}>{i===0?'Current Milestone':`Milestone ${i+1}`}</Badge>} />
        </View>)}
      </View>
    </>:<Empty title="No courses for this interest yet" body="Your preferences are saved when you start learning. Explore all available courses from the home screen." icon="route" />}</State>:null}
  </Screen>;
}
function SetupTip({icon,children}:{icon:string;children:string}) {
  return <View style={[S.row,{backgroundColor:C.pale,padding:14,borderRadius:12}]}>
    <View style={[S.iconBox,{width:32,height:32,backgroundColor:'#e3dfff',borderRadius:16}]}><Icon name={icon} /></View>
    <Txt size={13} tone={C.muted} style={{flex:1,minWidth:0}}>{children}</Txt>
  </View>;
}
function Option({title,sub,icon,active,press,details,note}:{
  title:string;sub:string;icon:string;active:boolean;press:()=>void;details?:ReactNode;note?:string;
}) {
  return <Pressable onPress={press} accessibilityRole="radio" accessibilityState={{checked:active}}>
    <Card raised={active} style={active?(details?{borderWidth:1.5,borderColor:C.orange}:{backgroundColor:C.warm}):undefined}>
      <View style={S.row}>
        <View style={[S.iconBox,{width:44,height:44},active&&{backgroundColor:details?C.peach:C.orange}]}><Icon name={icon} color={active&&!details?C.card:C.accent} /></View>
        <View style={{flex:1,minWidth:0,gap:3}}><View style={S.wrap}><Txt weight="semi" size={16} style={S.flexText}>{title}</Txt>{note?<Badge warm={active}>{note}</Badge>:null}</View>
          <Txt size={13} tone={C.muted}>{sub}</Txt></View>
        <Icon name={active?'check-circle':'circle'} size={22} color={active?C.orange:C.line} />
      </View>
      {details}
    </Card>
  </Pressable>;
}
