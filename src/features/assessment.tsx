import { useEffect, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { db, read, useAction, useData } from './data';
import { useLearner } from './library';
import { Attempt, Course, Exercise, Question, clock, dateTime, day, uuid } from './model';
import { PromptAudio } from './media';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, ChoiceRow, Empty, ErrorText, Field, GradientPanel, Icon, Row, S, ScoreRing, Screen, Section, State, Title, Txt, go } from './ui';

const kindLabels:Record<Question['kind'],string>={choice:'Multiple Choice',truefalse:'True or False',blank:'Fill in the Blank',
  reorder:'Reorder the Sequence',pairs:'Matching Pairs',listening:'Listening Comprehension',pronunciation:'Pronunciation',
  essay:'Written Practice',code:'Coding Exercise',flashcard:'Flashcard'};
export function PracticeHub() {
  const {profile}=useAuth();const state=useLearner(profile!.id);
  return <Screen title="Practice and Review"><Title sub="Choose an exercise from your enrolled courses.">Practice Library</Title>
    <State state={state}>{state.data?.exercises.length?state.data.exercises.map(e=><Card key={e.id}><Row title={e.title} sub={`${e.minutes} min · ${state.data?.courses.find(c=>c.id===e.course_id)?.title??''}`} icon="quiz" onPress={()=>go('exercise',{id:e.id})} />
      <Btn label="Start timed assessment" kind="outline" onPress={()=>go('exercise',{id:e.id,mode:'timed'})} /></Card>):<Empty title="No exercises yet" body="Enroll in a course to unlock its assessments." />}</State>
    <Card><Row title="My Vocabulary" icon="translate" onPress={()=>go('vocabulary')} /><Row title="Spaced Repetition" icon="event-repeat" onPress={()=>go('repetition')} /><Row title="Review Mini Game" icon="sports-esports" onPress={()=>go('mini-game')} /></Card>
  </Screen>;
}

export function ExerciseScreen({id,mode}:{id:string;mode?:string}) {
  const {profile}=useAuth();
  const me=profile!.id;
  const state=useData(async()=>{
    if(!id)return null;
    const [exercise,questions]=await Promise.all([
      read<Exercise|null>(db.from('exercises').select('*').eq('id',id).maybeSingle()),
      read<Question[]>(db.from('questions').select('*').eq('exercise_id',id).order('position')),
    ]);
    if(!exercise)return null;
    const owned=await read<{course_id:string}|null>(db.from('enrollments').select('course_id').eq('course_id',exercise.course_id).eq('user_id',me).maybeSingle());
    return {exercise,questions,owned};
  },[id,me]);
  const [step,setStep]=useState(0);
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [started,setStarted]=useState(false);
  const [review,setReview]=useState(false);
  const [deadline,setDeadline]=useState(0);
  const [remaining,setRemaining]=useState(0);
  const [attemptId]=useState(uuid);
  const action=useAction();
  const data=state.data;
  const question=data?.questions[step];
  const timed=mode==='timed';
  const expired=started&&timed&&remaining<=0;
  useEffect(()=>{
    if(!deadline)return;
    const tick=()=>setRemaining(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
    tick();const timer=setInterval(tick,1000);return()=>clearInterval(timer);
  },[deadline]);
  const start=()=>{
    if(!data?.questions.length)return;
    if(timed){const limit=data.exercise.minutes*60;setRemaining(limit);setDeadline(Date.now()+limit*1000);}
    setStarted(true);
  };
  const answer=(value:string)=>{if(question&&!expired)setAnswers(old=>({...old,[question.id]:value}));};
  const submit=()=>void action.run(async()=>{
    if(!data?.owned)return;
    const existing=await read<{id:string}|null>(db.from('attempts').select('id').eq('id',attemptId).maybeSingle());
    if(!existing)await read(db.from('attempts').insert({id:attemptId,course_id:data.exercise.course_id,exercise_id:id,answers}));
    go('result',{id:attemptId},true);
  });
  return <Screen scrollKey={`${started}:${step}:${review}:${expired}`} title={!started?'Assessment':review?'Review Answers':timed?'Timed Exam':question?kindLabels[question.kind]:'Exercise'}
    footer={data?.owned&&data.questions.length?<><ErrorText>{action.error}</ErrorText>
      {!started?<Btn label={timed?'Start timed exam':'Start exercise'} onPress={start} />
        :review||expired?<Btn label="Submit assessment" icon="check" busy={action.busy} onPress={submit} />
        :<Btn label={question?.kind==='code'?'Submit code':step+1>=data.questions.length?'Review answers':'Next question'} icon="arrow-forward" disabled={question?.kind!=='code'&&!answers[question?.id??'']?.trim()} onPress={()=>{
          if(question?.kind==='code'&&!answers[question.id])answer(question.example||'Demo submission');
          if(step+1>=data.questions.length)setReview(true);else setStep(i=>i+1);
        }} />}
    </>:undefined}>
    <State state={state}>{data?.owned&&data.questions.length?<>
      {!started?<><Card><Badge>{`${data.questions.length} QUESTIONS · ${data.exercise.minutes} MIN`}</Badge><Title>{data.exercise.title}</Title><Txt tone={C.muted}>{data.exercise.instructions}</Txt></Card>
        {!timed?<Btn label="Timed exam mode" kind="outline" icon="timer" onPress={()=>go('exercise',{id,mode:'timed'},true)} />:null}</>:<>
        {timed?<View style={S.between}><View style={{flex:1,minWidth:0,gap:4}}>
          <Txt size={10} weight="interBold" tone={C.accent}>FINAL COURSE EXAM</Txt><Txt size={12} weight="bold">{data.exercise.title}</Txt>
        </View><Badge warm>{clock(remaining)}</Badge></View>:null}
        <View style={S.between}><Badge>{`QUESTION ${step+1} OF ${data.questions.length}`}</Badge><Txt size={11} tone={C.muted} weight="inter">{Math.round((step+1)*100/data.questions.length)}%</Txt></View>
        <Bar value={(step+1)*100/data.questions.length} />
        {expired?<Card><Title size={19}>Time is up</Title><Txt>Submit the answers completed before the timer expired.</Txt></Card>
          : review?<><Title size={20}>Review your responses</Title>
            {data.questions.map((q,i)=><Card key={q.id}><Row title={`${i+1}. ${q.prompt}`} sub={answers[q.id]||'Unanswered'} icon={answers[q.id]?'check-circle':'help-outline'} onPress={()=>{setStep(i);setReview(false);}} /></Card>)}
          </>: question?<QuestionCard key={question.id} q={question} value={answers[question.id]??''} answer={answer} />:null}
        {step>0&&!review&&!expired?<Btn label="Previous question" kind="text" onPress={()=>setStep(i=>i-1)} />:null}
      </>}
    </>:<Empty title="This assessment is unavailable" body="Enroll in its course and check that the instructor has added questions." icon="quiz" />}</State>
  </Screen>;
}
function QuestionCard({q,value,answer}:{q:Question;value:string;answer:(v:string)=>void}) {
  const {width}=useWindowDimensions();
  const [flipped,setFlipped]=useState(false);
  const [showHint,setShowHint]=useState(false);
  const [recorded,setRecorded]=useState(!!value);
  const [recording,setRecording]=useState(false);
  const [started,setStarted]=useState(0);
  const [duration,setDuration]=useState(0);
  const [order,setOrder]=useState<number[]>([]);
  const [left,setLeft]=useState<number|null>(null);
  const [pairs,setPairs]=useState<Record<number,string>>({});
  useEffect(()=>{
    if(!recording)return;
    const timer=setInterval(()=>setDuration(Math.floor((Date.now()-started)/1000)),250);
    return()=>clearInterval(timer);
  },[recording,started]);
  const words=value.trim()?value.trim().split(/\s+/).length:0;
  const showPrompt=!['flashcard','truefalse','listening','pronunciation'].includes(q.kind);
  const hint=q.media_url||['listening','pronunciation','code','flashcard'].includes(q.kind)?'':q.example;
  return <View style={S.stack}>
    {showPrompt||q.kind==='truefalse'?<Card raised style={q.kind==='truefalse'?{minHeight:184,justifyContent:'space-between',borderRadius:22}:undefined}>
      <View style={S.between}><Badge>{q.kind==='truefalse'?'RAPID RECALL':kindLabels[q.kind].toUpperCase()}</Badge>{q.kind==='choice'?<Txt size={11} tone={C.muted}>Single Choice</Txt>:null}</View>
      {q.kind==='truefalse'?<Txt size={11} weight="interBold" tone={C.muted}>STATEMENT</Txt>:null}
      <Title size={20}>{q.prompt}</Title>
    </Card>:null}
    {q.kind==='listening'?<>
      <Title size={20} sub="Listen to the example and choose the option that matches.">Listen &amp; Answer the Question</Title>
      <PromptAudio source={q.media_url??q.example} />
      <Badge>COMPREHENSION CHECK</Badge><Txt size={18} weight="bold">{q.prompt}</Txt>
      {q.options.map((option,index)=><ChoiceRow key={index} marker={String.fromCharCode(65+index)} label={option} selected={value===option} onPress={()=>answer(option)} />)}
    </>:q.kind==='choice'?<>
      {q.options.map((option,index)=><ChoiceRow key={index} marker={String.fromCharCode(65+index)} label={option} selected={value===option} onPress={()=>answer(option)} />)}
    </>:q.kind==='truefalse'?<View style={[S.wrap,{alignItems:'stretch'}]}>
      {(q.options.length?q.options:['False','True']).slice().sort().map(option=><View key={option} style={{flexGrow:1,flexBasis:105}}>
        <Btn label={option} icon={option==='True'?'check':'close'} kind={value===option?'orange':'outline'} onPress={()=>answer(option)} />
      </View>)}
    </View>:q.kind==='blank'?<Card>
      <Section title="Complete the Definition" icon="edit-note" />
      {q.options.length?<Chips items={q.options.map((option,index)=>({id:String(index),title:option}))} selected={q.options.map((option,index)=>option===value?String(index):'').find(Boolean)} onSelect={index=>answer(q.options[Number(index)])} />:null}
      <Field label="Answer" value={value} onChangeText={answer} maxLength={4000} />
    </Card>:q.kind==='essay'?<Card raised>
      <View style={{padding:9,backgroundColor:C.pale,borderRadius:9}}><Section title="Your Response Draft" icon="edit-document" /></View>
      <Field label="Your response" value={value} onChangeText={answer} multiline maxLength={4000} style={{minHeight:195}} />
      <View style={S.wrap}><Badge>{`${words} ${words===1?'word':'words'}`}</Badge><Badge tone="neutral">{`${value.length}/4000 characters`}</Badge></View>
    </Card>
      :q.kind==='code'?<Card raised style={{padding:0,overflow:'hidden',gap:0}}>
        <View style={[S.wrap,{backgroundColor:C.ink,paddingHorizontal:10,paddingVertical:6}]}>
          <View style={[S.row,{gap:4}]}>{[C.red,C.orange,C.mint].map(color=><View key={color} style={{width:7,height:7,borderRadius:4,backgroundColor:color}} />)}</View>
          <Txt size={12} tone={C.card} style={{flexGrow:1}}>main.py</Txt>
          {q.example&&value&&value!==q.example?<Pressable accessibilityRole="button" onPress={()=>answer(q.example)} style={{padding:8}}><Txt size={11} tone={C.card}>Reset to Template</Txt></Pressable>:null}
        </View>
        <View style={{padding:10,gap:6}}><Badge>PYTHON · DEMO SUBMISSION</Badge>
          <Field dark accessibilityLabel="Python code" value={value||q.example} onChangeText={answer} multiline autoCapitalize="none" autoCorrect={false} style={{fontFamily:'monospace',minHeight:150}} />
          <Txt size={12} tone={C.muted}>Submit your answer to complete the demo coding step.</Txt>
        </View></Card>
      :q.kind==='reorder'?<>
        <View style={S.between}><Txt tone={C.muted} size={12} style={S.flexText}>Tap the entries in the correct order.</Txt><Btn label="Reset sequence" kind="text" icon="refresh" onPress={()=>{setOrder([]);answer('');}} /></View>
        {q.options.map((word,index)=>{
          const picked=order.indexOf(index);
          return <ChoiceRow key={index} marker={picked>=0?String(picked+1):'•'} label={word} selected={picked>=0} onPress={()=>{
            if(picked>=0)return;
            const next=[...order,index];setOrder(next);
            answer(next.length===q.options.length?next.map(item=>q.options[item]).join(' '):'');
          }} />;
        })}
        <Card style={{backgroundColor:C.pale}}><Section title="Your Sequence" icon="sort" /><Txt weight="bold">{order.length?order.map(index=>q.options[index]).join(' '):value||'Select the first entry'}</Txt></Card>
      </>:q.kind==='pairs'?<>
        <Card><Section title="Pairs matched" icon="link" action="Reset selection" onPress={()=>{setPairs({});setLeft(null);answer('');}} />
          <Txt size={12} tone={C.muted}>{Object.keys(pairs).length}/{q.options.length} linked</Txt>
          <Bar value={q.options.length?100*Object.keys(pairs).length/q.options.length:0} /></Card>
        <View style={{flexDirection:width<350?'column':'row',gap:8,alignItems:'stretch'}}>
          <View style={{flex:1,minWidth:0,gap:8}}><Txt size={10} weight="interBold">CONCEPT TERM</Txt>
            {q.options.map((item,i)=>{
              const [phrase]=item.split('|');
              return <ChoiceRow key={i} marker={String(i+1)} label={phrase} selected={left===i||!!pairs[i]} onPress={()=>setLeft(i)} />;
            })}
          </View>
          <View style={{flex:1,minWidth:0,gap:8}}><Txt size={10} weight="interBold">DEFINITION</Txt>
            {[...q.options].reverse().map((item,i)=>{
              const match=item.split('|')[1]??item;
              return <Btn key={i} label={match} disabled={left===null} kind={Object.values(pairs).includes(match)?'purple':'outline'} onPress={()=>{
                if(left===null)return;
                const next={...pairs};
                const previous=Object.keys(pairs).find(index=>pairs[Number(index)]===match);
                if(previous!==undefined)delete next[Number(previous)];
                next[left]=match;
                setPairs(next);setLeft(null);
                answer(Object.keys(next).length===q.options.length?q.options.map((row,n)=>row.split('|')[0]+'='+next[n]).join(';'):'');
              }} />;
            })}
          </View>
        </View>
      </>:q.kind==='flashcard'?<>
        <Badge>ACTIVE RECALL</Badge>
        <Pressable accessibilityRole="button" accessibilityLabel={flipped?'Show term':'Reveal definition'} onPress={()=>setFlipped(old=>!old)}>
          <Card raised style={{borderTopColor:C.accent,borderTopWidth:4,minHeight:212,justifyContent:'space-between'}}>
            <View style={S.between}><Badge>{flipped?'DEFINITION':'TERM'}</Badge><View style={S.row}><Icon name="flip" size={16} /><Txt size={12} tone={C.muted}>Flip</Txt></View></View>
            <Txt size={24} weight="heavy">{flipped?q.answer:q.prompt}</Txt>
            <View style={{padding:10,borderRadius:8,backgroundColor:C.pale}}>
              <Txt size={12} tone={C.muted}>{flipped?'Tap to show the term':q.example||'Recall the definition, then tap to flip.'}</Txt>
            </View>
          </Card>
        </Pressable>
        {flipped?<Btn label="Reviewed this card" icon="done-all" onPress={()=>answer(q.answer||'Reviewed')} />:null}
      </>:<>
        <Title size={20} sub="Listen to the example, then say the target phrase aloud.">Read Aloud &amp; Practice</Title>
        <Card><Section title="Target Sentence" icon="record-voice-over" /><Txt size={20} weight="bold">{q.prompt}</Txt></Card>
        <PromptAudio source={q.media_url??q.example} />
        <Card style={{backgroundColor:C.pale}}><View style={S.between}>
          <Badge warm={recording}>{recording?'RECORDING':recorded?'SESSION COMPLETE':'RECORDING DEMO'}</Badge>
          <Txt size={16} weight="bold">{clock(duration)}</Txt>
        </View>
        <View style={{alignItems:'center',padding:12,gap:8}}><Icon name={recording?'graphic-eq':'mic-none'} size={38} color={recording?C.orange:C.purple} /></View>
        <Btn label={recording?'Finish recording':recorded?'Record again':'Start recording'} icon={recording?'stop':'mic'} onPress={()=>{
          if(recording){setRecording(false);setRecorded(true);answer('Pronunciation demo complete');}
          else{setRecorded(false);setStarted(Date.now());setDuration(0);setRecording(true);answer('');}
        }} />
        {recorded?<Badge tone="green">Practice completed</Badge>:<Txt size={12} tone={C.muted}>Recording interface demo. Speech scoring is simulated.</Txt>}
        </Card>
      </>}
    {hint?<><View style={{alignSelf:'flex-start'}}><Btn label={showHint?'Hide Hint':'Hint'} icon="lightbulb-outline" kind="text" onPress={()=>setShowHint(old=>!old)} /></View>
      {showHint?<Card style={{backgroundColor:C.pale}}><Section title="Concept Hint" icon="lightbulb-outline" /><Txt>{hint}</Txt></Card>:null}
    </>:null}
  </View>;
}

export function ResultScreen({id,mode}:{id:string;mode?:string}) {
  const state=useData(async()=>{
    if(!id)return null;
    const attempt=await read<Attempt|null>(db.from('attempts').select('*').eq('id',id).maybeSingle());
    if(!attempt)return null;
    const [exercise,course,questions]=await Promise.all([
      read<Exercise|null>(db.from('exercises').select('*').eq('id',attempt.exercise_id).maybeSingle()),
      read<Course|null>(db.from('courses').select('*').eq('id',attempt.course_id).maybeSingle()),
      read<Question[]>(db.from('questions').select('*').eq('exercise_id',attempt.exercise_id).order('position')),
    ]);
    return {attempt,exercise,course,questions};
  },[id]);
  const analysis=mode==='analysis', review=mode==='review';
  const [answerFilter,setAnswerFilter]=useState('All Questions');
  const result=state.data;
  return <Screen title={analysis?'Practice Feedback':review?'Review Answers':'Assessment Results'} tabContext="my-courses"
    footer={result?<Btn label={review?'Back to Exam Summary':analysis?'Start Practice':'Continue Learning Track'} icon="arrow-forward"
      onPress={()=>review?go('result',{id},true):analysis?go('exercise',{id:result.attempt.exercise_id},true):go('syllabus',{id:result.attempt.course_id},true)} />:undefined}>
    <State state={state}>{state.data?(()=>{
      const {attempt,exercise,course,questions}=state.data;
      const pass=attempt.score>=60;
      const python=course?.category_id==='python';
      const advice=python?(pass?'Try a larger list and explain the filter in your own words.':'Review list indexing and practice a filter on a short example.')
        :(pass?'Try another greeting and say it aloud in a short conversation.':'Review the example dialogue, then try the vocabulary and listening questions again.');
      const answered=questions.filter(q=>!!attempt.answers[q.id]?.trim());
      const areas=[...new Set(questions.map(q=>q.kind))].map(kind=>{
        const total=questions.filter(q=>q.kind===kind).length;
        const done=answered.filter(q=>q.kind===kind).length;
        return {kind,total,done};
      });
      const visible=questions.filter(q=>answerFilter==='All Questions'||(answerFilter==='Answered')===Boolean(attempt.answers[q.id]?.trim()));
      return <>
        <GradientPanel tone="soft"><View style={{alignItems:'center',gap:10,paddingVertical:8}}>
          <Badge tone={pass?'green':'neutral'}>{pass?'PASSED · 60% MINIMUM':'KEEP PRACTICING'}</Badge>
          <ScoreRing value={attempt.score} label="Assessment score" diameter={review?122:156} warm={review} />
          <Txt size={18} weight="bold" style={{textAlign:'center'}}>{exercise?.title??'Assessment'}</Txt>
          <Txt size={12} tone={C.muted}>{dateTime(attempt.created_at)} GMT+7</Txt>
        </View>
        <View style={[S.wrap,{alignItems:'stretch'}]}>
          {[[answered.length,'Answered',C.mint],[questions.length-answered.length,'Unanswered',C.warm],[questions.length,'Questions',C.pale]].map(([value,label,color])=><View key={label}
            style={{flexGrow:1,flexBasis:73,backgroundColor:String(color),borderRadius:8,padding:8,alignItems:'center'}}>
            <Txt size={16} weight="bold">{value}</Txt><Txt size={10} tone={C.muted}>{label}</Txt>
          </View>)}
        </View></GradientPanel>
        {review?<><Chips rail items={['All Questions','Answered','Unanswered'].map(label=>({id:label,title:label}))} selected={answerFilter} onSelect={setAnswerFilter} />
          {visible.length?visible.map(q=><Card key={q.id}>
            <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>{'Q'+q.position+' · '+kindLabels[q.kind]}</Badge><Badge tone={attempt.answers[q.id]?'green':'neutral'}>{attempt.answers[q.id]?'Answered':'Unanswered'}</Badge></View>
            <Txt weight="bold">{q.prompt}</Txt>
            <View style={{backgroundColor:C.pale,padding:9,borderRadius:8,gap:3}}><Txt size={10} weight="interBold" tone={C.accent}>YOUR ANSWER</Txt><Txt>{attempt.answers[q.id]||'Unanswered'}</Txt></View>
            {q.answer&&q.kind!=='flashcard'?<View style={{backgroundColor:C.mint,padding:9,borderRadius:8,gap:3}}><Txt size={10} weight="interBold" tone={C.green}>EXPECTED ANSWER</Txt><Txt>{q.answer}</Txt></View>:null}
          </Card>):<Empty title="No questions in this view" />}
        </>:<>
          {areas.length?<Card><Section title={analysis?'Practice Areas':'Assessment Breakdown'} icon="insights" />
            <Txt size={12} tone={C.muted}>Questions answered by practice type</Txt>
            <View style={analysis?S.wrap:S.stack}>{areas.map(({kind,done,total})=><View key={kind}
              style={{backgroundColor:C.pale,borderRadius:9,padding:9,gap:5,flexGrow:1,flexBasis:analysis?126:undefined}}>
              <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={12} weight="bold" style={S.flexText}>{kindLabels[kind]}</Txt><Txt size={11} tone={C.accent}>{done+'/'+total}</Txt></View>
              <Bar value={100*done/total} orange={done<total} />
            </View>)}</View>
          </Card>:null}
          <Card style={{backgroundColor:C.pale}}><Row title={analysis?'Next practice step':'Feedback'} icon="lightbulb-outline" sub={advice} />
            <Txt tone={C.muted} size={12}>{pass?'20 XP for your first passing attempt on this exercise.':'Passing this exercise is worth 20 XP once.'}</Txt>
          </Card>
          <Section title="Next Actions" />
          <Card>
            {!analysis?<Row title="Analyze practice needs" sub="Review coverage and suggested practice" icon="insights" onPress={()=>go('result',{id,mode:'analysis'})} />:null}
            <Row title="Review submitted answers" icon="fact-check" onPress={()=>go('result',{id,mode:'review'})} />
            {!analysis?<Row title="Practice again" icon="replay" onPress={()=>go('exercise',{id:attempt.exercise_id},true)} />:null}
          </Card>
        </>}
      </>;
    })():<Empty title="Result unavailable" />}</State>
  </Screen>;
}

type Word={term:string;definition:string;due_at:string;reviewed:number;user_id:string};
export function Vocabulary({screen,category}:{screen:string;category?:string}) {
  const {profile}=useAuth();const me=profile!.id;
  const [query,setQuery]=useState('');
  const [revealed,setRevealed]=useState(false);
  const [message,setMessage]=useState('');
  const [guess,setGuess]=useState('');
  const [mini,setMini]=useState(0);
  const [correct,setCorrect]=useState(0);
  const [filter,setFilter]=useState('All Terms');
  const action=useAction();
  const state=useData(async()=>{
    const [words,dictionary]=await Promise.all([
      read<Word[]>(db.from('vocabulary').select('*').eq('user_id',me).order('due_at')),
      read<{term:string;definition:string;category_id:string}[]>(db.from('dictionary').select('*').order('term')),
    ]);
    return {words,dictionary};
  },[me]);
  const headings:Record<string,string>={dictionary:'Dictionary Lookup',vocabulary:'My Vocabulary',repetition:'Spaced Repetition','mini-game':'Review Mini Game'};
  const words=state.data?.words??[];
  const today=day();
  const due=words.filter(word=>Date.parse(word.due_at)<=Date.now());
  const termQuery=query.trim().toLowerCase();
  const matches=(word:{term:string;definition:string})=>(word.term+' '+word.definition).toLowerCase().includes(termQuery);
  const dueFooter=screen==='vocabulary'&&due.length>0
    ?<Btn label={`Review Due Words (${due.length})`} icon="bolt" onPress={()=>go('repetition')} />:undefined;
  return <Screen title={headings[screen]} tabContext={screen==='mini-game'?undefined:'my-courses'} footer={dueFooter}>
    <State state={state}>{state.data&&(()=>{
      const {dictionary}=state.data;
      if(screen==='dictionary'){
        const terms=dictionary.filter(word=>matches(word)&&(termQuery||!category||word.category_id===category));
        return <>
          <Section title="Contextual Dictionary" icon="menu-book" />
          <Field placeholder="Search for a word" value={query} onChangeText={setQuery} icon="search" />
          {!terms.length?<Empty title="No matching term" body="Try a different word or definition." />:null}
          {terms.map(word=>{
            const saved=words.some(item=>item.term===word.term);
            return <Card key={word.term} raised>
              <View style={S.wrap}><Badge>{word.category_id.toUpperCase()}</Badge>{saved?<Badge tone="green">WORD SAVED</Badge>:null}</View>
              <Title size={25}>{word.term}</Title>
              <View style={{backgroundColor:C.pale,borderRadius:9,padding:12,gap:5}}>
                <Txt size={11} weight="inter" tone={C.accent}>DEFINITION</Txt>
                <Txt>{word.definition}</Txt>
              </View>
              <Btn label={saved?'Saved':'Add to Vocabulary Deck'} icon={saved?'check':'bookmark-add'} disabled={saved||action.busy} onPress={()=>void action.run(async()=>{
                await read(db.from('vocabulary').insert({term:word.term,definition:word.definition}));
                await state.refresh();
              })} />
            </Card>;
          })}
          <Btn label="My Vocabulary" icon="bookmarks" kind="outline" onPress={()=>go('vocabulary')} />
        </>;
      }
      if(screen==='vocabulary'){
        const visible=words.filter(word=>matches(word)&&(filter!=='Needs Review'||due.includes(word)));
        return <>
          <View style={S.between}><View style={S.flexColumn}><Title size={23} sub="Spaced repetition storage & mastery">My Vocabulary Bank</Title></View><Badge>{words.length+' Terms'}</Badge></View>
          <Field placeholder="Search terms and definitions…" value={query} onChangeText={setQuery} icon="search" />
          <Chips rail items={[{id:'All Terms',title:`All Terms (${words.length})`},{id:'Needs Review',title:`Needs Review (${due.length})`}]} selected={filter} onSelect={setFilter} />
          <Section title="Quick Workouts" />
          <View style={[S.wrap,{alignItems:'stretch'}]}>
            <Card style={{flexGrow:1,flexBasis:140,minWidth:0}}><Icon name="bolt" color={C.accent} /><Title size={16}>Review Due ({due.length})</Title><Txt size={12} tone={C.muted}>Spaced repetition drill</Txt><View style={{marginTop:'auto'}}><Btn label="Review schedule" minHeight={64} kind="outline" onPress={()=>go('repetition')} /></View></Card>
            <Card style={{flexGrow:1,flexBasis:140,minWidth:0}}><Icon name="sports-esports" color={C.accent} /><Title size={16}>Word Review Game</Title><Txt size={12} tone={C.muted}>Recall words from definitions</Txt><View style={{marginTop:'auto'}}><Btn label="Review mini game" minHeight={64} kind="outline" onPress={()=>go('mini-game')} /></View></Card>
          </View>
          <View style={S.between}><Section title="Saved Terms" /><Btn label="Dictionary" kind="text" onPress={()=>go('dictionary')} /></View>
          {!visible.length?<Empty title={words.length?'No matching saved terms':'Your vocabulary list is empty'} body={words.length?'Change your search or the review filter.':'Save a word from the dictionary to practice it later.'} />:null}
          {visible.map(word=><Card key={word.term}>
            <Title size={19}>{word.term}</Title>
            <Txt tone={C.muted}>{word.definition}</Txt>
            <View style={S.wrap}><Badge warm={due.includes(word)}>{due.includes(word)?'Needs review':`Due ${day(word.due_at)}`}</Badge><Badge tone="neutral">{word.reviewed+' reviews'}</Badge></View>
            <Btn label="Remove word" kind="text" disabled={action.busy} onPress={()=>void action.run(async()=>{
              await read(db.from('vocabulary').delete().eq('user_id',me).eq('term',word.term));
              await state.refresh();
            })} />
          </Card>)}
        </>;
      }
      if(screen==='mini-game'){
        const deck=words.length?words:dictionary;
        const word=deck.length?deck[mini%deck.length]:undefined;
        return <>
          <Card><View style={S.wrap}><Badge>{correct+' Correct'}</Badge><Badge warm>{`Round ${mini+1}`}</Badge></View><Txt size={12} tone={C.muted}>Recall the term that matches the definition.</Txt></Card>
          {word?<Card raised style={{borderTopWidth:3,borderTopColor:C.accent}}>
            <View style={S.wrap}><Badge>WORD REVIEW</Badge><Badge tone="neutral">{deck.length+' terms'}</Badge></View>
            <Title size={22}>Guess the word</Title>
            <View style={{padding:13,borderRadius:10,backgroundColor:C.pale}}><Txt>{word.definition}</Txt></View>
            <Field label="Your guess" value={guess} onChangeText={setGuess} autoCapitalize="none" editable={!message} />
            {message?<Badge warm={message!=='Correct!'} tone={message==='Correct!'?'green':undefined}>{message}</Badge>:null}
            <Btn label={message?'Next word':'Check answer'} disabled={!guess.trim()&&!message} onPress={()=>{
              if(message){setMini(number=>number+1);setGuess('');setMessage('');return;}
              const isCorrect=guess.trim().toLowerCase()===word.term.toLowerCase();
              if(isCorrect)setCorrect(number=>number+1);
              setMessage(isCorrect?'Correct!':`Answer: ${word.term}`);
            }} />
          </Card>:<Empty title="No words to review" />}
          <Card style={{backgroundColor:C.pale}}><Section title="Round Performance" icon="leaderboard" />
            <View style={S.wrap}><Badge>{`${correct} correct`}</Badge><Badge tone="neutral">{`${mini+Number(Boolean(message))} answered`}</Badge></View>
          </Card>
          <Btn label="Return to Vocabulary Bank" icon="menu-book" onPress={()=>go('vocabulary')} />
          <Btn label="Play Again" icon="refresh" kind="outline" onPress={()=>{setMini(0);setCorrect(0);setGuess('');setMessage('');}} />
        </>;
      }
      const todayStamp=Date.parse(today+'T12:00:00+07:00');
      const forecast=Array.from({length:7},(_,index)=>{
        const date=day(todayStamp+index*86_400_000);
        return {date,count:words.filter(word=>day(word.due_at)===date).length};
      });
      const peak=Math.max(1,...forecast.map(item=>item.count));
      const first=due[0];
      return <>
        <GradientPanel>
          <Badge>MEMORY RETENTION FORECAST</Badge>
          <Txt size={26} weight="heavy" tone={C.card}>{due.length} cards</Txt>
          <Txt size={13} tone={C.card}>Ready to review today</Txt>
          <Txt size={12} tone="#e3dfff">Choose a review interval to schedule your next session.</Txt>
        </GradientPanel>
        <View style={S.wrap}>
          {[{label:'TODAY',count:due.length},{label:'TOMORROW',count:forecast[1].count},{label:'NEXT 7 DAYS',count:forecast.slice(1).reduce((sum,item)=>sum+item.count,due.length)}].map((item,index)=>
            <Card key={item.label} style={{flexGrow:1,flexBasis:89,alignItems:'center',backgroundColor:index===0?C.orange:C.card}}>
              <Txt size={11} weight="inter">{item.label}</Txt><Txt size={22} weight="heavy">{item.count}</Txt><Txt size={11}>Cards Due</Txt>
            </Card>)}
        </View>
        <Card><Section title="Upcoming 7-Day Review Load" icon="bar-chart" />
          <View style={{flexDirection:'row',alignItems:'flex-end',gap:6,minHeight:100}}>
            {forecast.map(({date,count},index)=><View key={date} style={{flex:1,alignItems:'center',gap:5}}>
              <Txt size={10} tone={C.muted}>{count}</Txt>
              <View style={{width:'70%',height:Math.max(3,65*count/peak),backgroundColor:index===0?C.orange:C.soft,borderRadius:4}} />
              <Txt size={10} weight="inter">{date.slice(-2)}</Txt>
            </View>)}
          </View>
        </Card>
        <Card raised><Section title="Today’s Review" icon="style" />
          {first?<><Title size={21}>{first.term}</Title>{revealed?<><Txt>{first.definition}</Txt>
            <View style={S.wrap}>{[1,3,7].map(days=><Btn key={days} label={`Review in ${days}d`} kind={days===3?'purple':'outline'} disabled={action.busy} onPress={()=>void action.run(async()=>{
              await read(db.from('vocabulary').update({reviewed:first.reviewed+1,due_at:new Date(Date.now()+days*86_400_000).toISOString()}).eq('user_id',me).eq('term',first.term));
              setRevealed(false);
              await state.refresh();
            })} />)}</View>
          </>:<Btn label="Reveal definition" onPress={()=>setRevealed(true)} />}</>:<Txt tone={C.muted}>No cards are due right now.</Txt>}
        </Card>
        {words.length?<Card><Section title="Upcoming Reviews" />{words.map(word=><Row key={word.term} title={word.term} sub={`${dateTime(word.due_at)} · ${word.reviewed} reviews`} />)}</Card>:null}
        <Btn label="Browse Full Vocabulary Bank" icon="menu-book" kind="outline" onPress={()=>go('vocabulary')} />
      </>;
    })()}</State><ErrorText>{action.error}</ErrorText>
  </Screen>;
}

export function Assignments({screen,id}:{screen:string;id?:string}) {
  const {profile}=useAuth();const me=profile!.id;
  const state=useLearner(me),action=useAction();
  const [body,setBody]=useState('');
  const [query,setQuery]=useState('');
  const [queueFilter,setQueueFilter]=useState('All');
  const [courseFilter,setCourseFilter]=useState('all');
  const titles:Record<string,string>={assignments:'Assignment Queue',assignment:'Submit Assignment',grades:'Grades & Feedback',gradebook:'Gradebook'};
  const selectedAssignment=state.data?.assignments.find(a=>a.id===id);
  const selectedSubmission=state.data?.submissions.find(s=>s.assignment_id===id);
  const submit=()=>void action.run(async()=>{
    await read(db.from('submissions').insert({assignment_id:id,body:body.trim()}));
    setBody('');
    await state.refresh();
  });
  return <Screen title={titles[screen]} tabContext="my-courses"
    footer={selectedAssignment&&!selectedSubmission?<><ErrorText>{action.error}</ErrorText>
      <Btn label="Submit Assignment" icon="arrow-forward" busy={action.busy} disabled={!body.trim()} onPress={submit} />
    </>:screen==='grades'&&selectedSubmission?<Btn label="Back to Assignments" icon="arrow-forward" onPress={()=>go('assignments',{},true)} />:undefined}>
    <State state={state}>{state.data&&(()=>{
      const {assignments,submissions,courses,profiles}=state.data;
      const courseName=(courseId:string)=>courses.find(c=>c.id===courseId)?.title??'Course';
      if(screen==='assignment'||screen==='grades'){
        if(!selectedAssignment)return <Empty title="Assignment unavailable" />;
        const assignment=selectedAssignment,submission=selectedSubmission;
        const course=courses.find(c=>c.id===assignment.course_id);
        const instructor=profiles.find(p=>p.id===course?.instructor_id);
        const overdue=Date.parse(assignment.due_at)<Date.now();
        return <>
          <Card style={{borderTopWidth:3,borderTopColor:overdue?C.orange:C.accent}}><View style={[S.wrap,{justifyContent:'space-between'}]}>
            <Badge>{courseName(assignment.course_id)}</Badge><Badge tone="neutral">{submission?'Submission':'Assignment'}</Badge>
          </View><Title size={20}>{assignment.title}</Title></Card>
          {!submission?<><Card><Row title="Due date" sub={dateTime(assignment.due_at)+' GMT+7'} icon="event" trailing={overdue?<Badge warm>Past due</Badge>:undefined} /></Card>
            <Card><Section title="Submission Deliverables" icon="assignment" /><View style={{backgroundColor:C.pale,borderRadius:9,padding:10}}><Txt>{assignment.instructions}</Txt></View></Card>
            <Card><View style={[S.wrap,{justifyContent:'space-between'}]}><Section title="Your Response" icon="edit-note" /><Txt size={11} tone={C.muted}>{body.length} / 8000</Txt></View>
              <Field accessibilityLabel="Your response" placeholder="Write your response or include a link." value={body} onChangeText={setBody} maxLength={8000} multiline />
            </Card>
          </>:<>
            <Card raised><View style={[S.wrap,{justifyContent:'space-between',alignItems:'center'}]}>
              {submission.grade!==null?<ScoreRing value={submission.grade} label="Assignment grade" diameter={108} />:null}
              <View style={{flexGrow:1,flexBasis:140,gap:7}}><Badge tone={submission.grade!==null?'green':'neutral'}>{submission.grade!==null?'RESULTS PUBLISHED':'AWAITING GRADE'}</Badge>
                <Txt size={12} tone={C.muted}>{'Submitted '+dateTime(submission.submitted_at)}</Txt></View>
            </View>{submission.grade!==null?<Bar value={submission.grade} />:null}</Card>
            <Card><View style={[S.row,{alignItems:'flex-start'}]}><Avatar person={instructor} size={37} /><View style={{flex:1,minWidth:0,gap:4}}><Txt weight="bold">{instructor?.name??'Instructor'}</Txt><Txt size={11} tone={C.muted}>Instructor Feedback</Txt></View></View>
              <View style={{backgroundColor:C.pale,padding:10,borderRadius:9}}><Txt>{submission.feedback??'Feedback will appear after grading.'}</Txt></View>
            </Card>
            <Card><Section title="Your Submission" icon="assignment" /><Txt>{submission.body}</Txt></Card>
          </>}
        </>;
      }
      const gradebook=screen==='gradebook';
      const data=assignments.map(assignment=>({assignment,submission:submissions.find(row=>row.assignment_id===assignment.id)}));
      const pending=data.filter(row=>!row.submission).length;
      const submitted=data.filter(row=>row.submission&&row.submission.grade===null).length;
      const graded=data.filter(row=>row.submission?.grade!=null).length;
      const marks=submissions.flatMap(row=>row.grade===null?[]:[row.grade]);
      const visible=data.filter(({assignment,submission})=>(gradebook?!!submission:queueFilter==='All'||(queueFilter==='Due Soon'?!submission:queueFilter==='Submitted'?submission?.grade===null:submission?.grade!=null))
        &&(courseFilter==='all'||assignment.course_id===courseFilter)
        &&[assignment.title,courseName(assignment.course_id)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
      return <>
        {gradebook?<><View style={S.wrap}><Badge>ACADEMIC RECORD</Badge><Badge warm>EDUPATH</Badge></View>
          <Title sub="Review scores and feedback from your courses.">Academic Gradebook</Title>
          <Card raised>
            <Txt size={11} weight="interBold" tone={C.muted}>AVERAGE ASSIGNMENT SCORE</Txt><Txt size={27} weight="heavy" tone={C.purple}>{marks.length?Math.round(marks.reduce((sum,grade)=>sum+grade,0)/marks.length)+' / 100':'—'}</Txt>
            <View style={S.wrap}>{[[graded,'Graded'],[submitted,'Awaiting feedback']].map(([count,label])=><View key={label} style={{flexGrow:1,backgroundColor:C.pale,padding:8,borderRadius:8}}><Txt size={16} weight="bold">{count}</Txt><Txt size={11} tone={C.muted}>{label}</Txt></View>)}</View>
          </Card>
          <Section title="Filter Records" icon="filter-list" /><Chips rail items={[{id:'all',title:'All Courses'},...courses.filter(c=>submissions.some(s=>assignments.some(a=>a.id===s.assignment_id&&a.course_id===c.id))).map(c=>({id:c.id,title:c.title}))]}
            selected={courseFilter} onSelect={setCourseFilter} />
          <Section title="Assessment Log" />
        </>:<>
          <Title sub="Track pending submissions, grading progress and feedback.">My Assignments</Title>
          <Field placeholder="Filter by course or keyword…" icon="search" value={query} onChangeText={setQuery} />
          <Chips rail items={[{id:'All',title:'All'},{id:'Due Soon',title:'Due Soon '+pending},{id:'Submitted',title:'Submitted '+submitted},{id:'Graded',title:'Graded '+graded}]}
            selected={queueFilter} onSelect={setQueueFilter} />
        </>}
        {visible.length?visible.map(({assignment,submission})=><Card key={assignment.id} raised style={{borderLeftWidth:3,borderLeftColor:submission?C.accent:C.orange}}>
          <View style={[S.wrap,{justifyContent:'space-between'}]}>
            <Badge tone={submission?.grade!=null?'green':undefined} warm={!submission}>{submission?submission.grade===null?'IN REVIEW':submission.grade+' / 100':'DUE '+day(assignment.due_at)}</Badge>
            <Txt size={10} tone={C.muted}>{dateTime(submission?.submitted_at??assignment.due_at)}</Txt>
          </View>
          <Txt size={11} weight="interBold" tone={C.purple}>{courseName(assignment.course_id)}</Txt>
          <Txt size={16} weight="bold">{assignment.title}</Txt>
          {submission?.feedback?<View style={{backgroundColor:C.pale,borderRadius:8,padding:8}}><Txt size={12} tone={C.muted} lines={2}>{submission.feedback}</Txt></View>:null}
          <Btn label={submission?submission.grade===null?'View Submission Details':'View Grades & Feedback':'Submit Solution'}
            kind={submission?'outline':'orange'} icon="arrow-forward" onPress={()=>go(submission?'grades':'assignment',{id:assignment.id})} />
        </Card>):<Empty title={gradebook?'No submissions in this view':'No assignments in this view'} />}
        <View style={S.wrap}>
          <Btn label={gradebook?'Assignment queue':'Gradebook'} kind="outline" onPress={()=>go(gradebook?'assignments':'gradebook',{},true)} />
          {gradebook?<Btn label="View Certificates" onPress={()=>go('certificates')} />:null}
        </View>
      </>;
    })()}</State>
  </Screen>;
}
