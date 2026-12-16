import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { useLearner } from './library';
import { Attempt, Course, Exercise, Question, clock, dateTime, uuid } from './model';
import { PromptAudio } from './media';
import { useAuth } from './session';
import { Badge, Bar, Btn, C, Card, Chips, Empty, ErrorText, Field, Icon, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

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
  return <Screen title={!started?'Assessment':review?'Review Answers':timed?'Timed Exam':question?kindLabels[question.kind]:'Exercise'}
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
        <View style={S.between}><Badge>{`QUESTION ${step+1} OF ${data.questions.length}`}</Badge>{timed?<Badge warm>{clock(remaining)}</Badge>:null}</View>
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
  const [flipped,setFlipped]=useState(false);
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
  return <Card>
    <Title size={20}>{q.prompt}</Title>
    {q.kind==='choice'||q.kind==='truefalse'||q.kind==='listening'?<>
      {q.kind==='listening'?<PromptAudio source={q.media_url??q.example} />:null}
      {(q.kind==='truefalse'&&!q.options.length?['True','False']:q.options).map((option,i)=><Btn key={i} label={option} kind={value===option?'purple':'outline'} onPress={()=>answer(option)} />)}
    </>:q.kind==='blank'||q.kind==='essay'?<Field label={q.kind==='essay'?'Your response':'Answer'} value={value} onChangeText={answer} multiline={q.kind==='essay'} maxLength={4000} />
      :q.kind==='code'?<><Badge>PYTHON · DEMO SUBMISSION</Badge><Field label="main.py" value={value||q.example} onChangeText={answer} multiline autoCapitalize="none" autoCorrect={false} style={{fontFamily:'monospace'}} />
        <Txt size={12} tone={C.muted}>Submit your answer to complete the demo coding step.</Txt></>
      :q.kind==='reorder'?<>
        <Txt tone={C.muted}>Tap words in order.</Txt>
        <View style={S.wrap}>{q.options.map((word,i)=><Btn key={i} label={word} disabled={order.includes(i)} kind="outline" onPress={()=>{
          const picked=[...order,i];setOrder(picked);answer(picked.length===q.options.length?picked.map(n=>q.options[n]).join(' '):'');
        }} />)}</View>
        <Txt weight="bold">{order.length?order.map(i=>q.options[i]).join(' '):value||'Your sequence'}</Txt>
        <Btn label="Reset sequence" kind="text" onPress={()=>{setOrder([]);answer('');}} />
      </>:q.kind==='pairs'?<>
        <Txt tone={C.muted}>Choose a phrase, then choose its match.</Txt>
        {q.options.map((item,i)=>{
          const [phrase]=item.split('|');
          return <Btn key={i} label={pairs[i]?`${phrase} → ${pairs[i]}`:phrase} kind={left===i?'purple':'outline'} onPress={()=>setLeft(i)} />;
        })}
        <View style={S.wrap}>{[...q.options].reverse().map((item,i)=>{
          const match=item.split('|')[1]??item;
          return <Btn key={i} label={match} disabled={left===null} kind="outline" onPress={()=>{
            if(left===null)return;
            const next={...pairs,[left]:match};
            setPairs(next);setLeft(null);
            answer(Object.keys(next).length===q.options.length?q.options.map((row,n)=>`${row.split('|')[0]}=${next[n]}`).join(';'):'');
          }} />;
        })}</View>
      </>:q.kind==='flashcard'?<><Badge>ACTIVE RECALL</Badge><Pressable accessibilityRole="button" onPress={()=>setFlipped(b=>!b)}>
        <Card style={{minHeight:120,justifyContent:'center',backgroundColor:C.soft}}><Txt size={19} weight="bold">{flipped?q.answer:'Tap to flip'}</Txt></Card>
        </Pressable>{flipped?<Btn label="Reviewed this card" onPress={()=>answer(q.answer||'Reviewed')} />:null}
      </>:<>
        <PromptAudio source={q.media_url??q.example} /><View style={[S.row,{justifyContent:'center',padding:10}]}>
          <Icon name={recording?'graphic-eq':'mic-none'} size={34} color={recording?C.orange:C.purple} /><Txt size={23} weight="bold">{clock(duration)}</Txt>
        </View>
        <Btn label={recording?'Finish recording':recorded?'Record again':'Start recording'} icon={recording?'stop':'mic'} onPress={()=>{
          if(recording){setRecording(false);setRecorded(true);answer('Pronunciation demo complete');}
          else{setRecorded(false);setStarted(Date.now());setDuration(0);setRecording(true);answer('');}
        }} />
        {recorded?<Badge tone="green">Practice completed</Badge>:<Txt size={12} tone={C.muted}>Recording interface demo. Speech scoring is simulated.</Txt>}
      </>}
  </Card>;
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
  return <Screen title={analysis?'Practice Feedback':review?'Review Answers':'Assessment Results'}>
    <State state={state}>{state.data?(()=>{
      const {attempt,exercise,course,questions}=state.data;
      const pass=attempt.score>=60;
      const python=course?.category_id==='python';
      const advice=python?(pass?'Try a larger list and explain the filter in your own words.':'Review list indexing and practice a filter on a short example.')
        :(pass?'Try another greeting and say it aloud in a short conversation.':'Review the example dialogue, then try the vocabulary and listening questions again.');
      return <><Card style={{backgroundColor:pass?C.soft:C.warm}}><Badge tone={pass?'green':'neutral'}>{pass?'PASSED · 60% MINIMUM':'KEEP PRACTICING'}</Badge>
        <Title size={36}>{attempt.score}%</Title><Txt weight="bold">{exercise?.title??'Assessment'}</Txt>
        <Txt size={12} tone={C.muted}>{dateTime(attempt.created_at)} GMT+7</Txt><Bar value={attempt.score} />
      </Card>
      {review?questions.map(q=><Card key={q.id}><Badge>{kindLabels[q.kind]}</Badge><Txt weight="bold">{q.prompt}</Txt>
        <Txt tone={C.muted}>{attempt.answers[q.id]||'Unanswered'}</Txt>
        {q.answer&&q.kind!=='flashcard'?<Txt size={12} tone={C.accent}>Expected: {q.answer}</Txt>:null}</Card>):<Card><Section title={analysis?'Next practice step':'Feedback'} /><Txt>{advice}</Txt>
        <Txt tone={C.muted} size={12}>{pass?'20 XP for your first passing attempt on this exercise.':'Passing this exercise is worth 20 XP once.'}</Txt></Card>}
      {!analysis?<Btn label="Analyze practice needs" kind="outline" onPress={()=>go('result',{id,mode:'analysis'})} />:null}
      {!review?<Btn label="Review submitted answers" kind="outline" onPress={()=>go('result',{id,mode:'review'})} />:null}
      <Btn label="Practice again" onPress={()=>go('exercise',{id:attempt.exercise_id},true)} />
      <Btn label="Back to syllabus" kind="text" onPress={()=>go('syllabus',{id:attempt.course_id},true)} />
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
  const action=useAction();
  const state=useData(async()=>{
    const [words,dictionary]=await Promise.all([
      read<Word[]>(db.from('vocabulary').select('*').eq('user_id',me).order('due_at')),
      read<{term:string;definition:string;category_id:string}[]>(db.from('dictionary').select('*').order('term')),
    ]);
    return {words,dictionary};
  },[me]);
  const headings:Record<string,string>={dictionary:'Dictionary Lookup',vocabulary:'My Vocabulary',repetition:'Spaced Repetition','mini-game':'Review Mini Game'};
  return <Screen title={headings[screen]}><State state={state}>{state.data&&(()=>{
    const {words,dictionary}=state.data;
    if(screen==='dictionary')return <>
      <Field placeholder="Search for a word" value={query} onChangeText={setQuery} icon="search" />
      {dictionary.filter(w=>(query?true:!category||w.category_id===category)&&w.term.includes(query.trim().toLowerCase())).map(w=><Card key={w.term}>
        <Title size={17}>{w.term}</Title><Txt tone={C.muted}>{w.definition}</Txt>
        <Btn label={words.some(x=>x.term===w.term)?'Saved':'Save to My Vocabulary'} icon="bookmark-border" kind="outline" disabled={words.some(x=>x.term===w.term)} onPress={()=>void action.run(async()=>{
          await read(db.from('vocabulary').insert({term:w.term,definition:w.definition}));await state.refresh();
        })} />
      </Card>)}
      {!dictionary.some(w=>w.term.includes(query.trim().toLowerCase()))?<Empty title="No matching term" />:null}
      <Btn label="My Vocabulary" onPress={()=>go('vocabulary')} />
    </>;
    if(screen==='vocabulary')return <><View style={S.wrap}><Btn label="Dictionary" kind="outline" onPress={()=>go('dictionary')} /><Btn label="Review schedule" onPress={()=>go('repetition')} /></View>
      {words.length?words.map(w=><Card key={w.term}><Row title={w.term} sub={w.definition} icon="translate" /><Badge>{`Due ${dateTime(w.due_at)}`}</Badge>
        <Btn label="Remove word" kind="text" onPress={()=>void action.run(async()=>{await read(db.from('vocabulary').delete().eq('user_id',me).eq('term',w.term));await state.refresh();})} /></Card>):<Empty title="Your vocabulary list is empty" body="Save a word from the dictionary to practice it later." />}
    </>;
    const due=words.filter(w=>Date.parse(w.due_at)<=Date.now());
    const word=screen==='mini-game'?(words[mini%words.length]??dictionary[mini%dictionary.length]):due[0];
    const schedule=screen==='repetition';
    return <><Card><Badge>{schedule?`${due.length} DUE NOW`:'QUICK REVIEW'}</Badge><Title size={21}>{schedule?'Review due flashcards':'Guess the word'}</Title>
      {word?<>{schedule?<><Txt weight="bold" size={20}>{word.term}</Txt>
        {revealed?<><Txt>{word.definition}</Txt>
          <View style={S.wrap}>{[1,3,7].map(days=><Btn key={days} label={`Review in ${days}d`} kind={days===3?'purple':'outline'} onPress={()=>void action.run(async()=>{
            const current=due[0];if(!current)return;
            await read(db.from('vocabulary').update({reviewed:current.reviewed+1,due_at:new Date(Date.now()+days*86_400_000).toISOString()}).eq('user_id',me).eq('term',current.term));
            setRevealed(false);await state.refresh();
          })} />)}</View></>:<Btn label="Reveal definition" onPress={()=>setRevealed(true)} />}</>
        :<><Txt>{word.definition}</Txt><Field label="Your guess" value={guess} onChangeText={setGuess} autoCapitalize="none" />
          <Btn label={message?'Next word':'Check answer'} disabled={!guess.trim()&&!message} onPress={()=>{
            if(message){setMini(n=>n+1);setGuess('');setMessage('');}
            else setMessage(guess.trim().toLowerCase()===word.term.toLowerCase()?'Correct!':`Answer: ${word.term}`);
          }} />{message?<Badge tone="green">{message}</Badge>:null}</>}</>:<Txt tone={C.muted}>No cards are due right now.</Txt>}
    </Card>{schedule?<Card><Section title="Upcoming reviews" />{words.map(w=><Row key={w.term} title={w.term} sub={`${dateTime(w.due_at)} · ${w.reviewed} reviews`} />)}</Card>:null}</>;
  })()}</State><ErrorText>{action.error}</ErrorText></Screen>;
}

export function Assignments({screen,id}:{screen:string;id?:string}) {
  const {profile}=useAuth();const me=profile!.id;
  const state=useLearner(me),action=useAction();
  const [body,setBody]=useState('');
  const titles:Record<string,string>={assignments:'Assignment Queue',assignment:'Submit Assignment',grades:'Grades & Feedback',gradebook:'Gradebook'};
  return <Screen title={titles[screen]}><State state={state}>{state.data&&(()=>{
    const {assignments,submissions,courses}=state.data;
    const assignment=assignments.find(a=>a.id===id);
    const submission=submissions.find(s=>s.assignment_id===id);
    if(screen==='assignment'||screen==='grades'){
      if(!assignment)return <Empty title="Assignment unavailable" />;
      const overdue=Date.parse(assignment.due_at)<Date.now();
      return <><Card><Badge warm={overdue}>{overdue?'DUE DATE PASSED':`DUE ${dateTime(assignment.due_at)} GMT+7`}</Badge>
        <Title>{assignment.title}</Title><Txt>{assignment.instructions}</Txt></Card>
        {submission?<Card><Badge tone={submission.grade!==null?'green':'neutral'}>{submission.grade!==null?`${submission.grade}/100`:'SUBMITTED'}</Badge>
          <Section title="Your submission" /><Txt>{submission.body}</Txt><Txt tone={C.faint} size={12}>{dateTime(submission.submitted_at)}</Txt>
          <Section title="Instructor feedback" /><Txt>{submission.feedback??'Feedback will appear after grading.'}</Txt></Card>
        :<Card><Field label="Your response" placeholder="Write your response or include a link." value={body} onChangeText={setBody} maxLength={8000} multiline />
          <Btn label="Submit assignment" busy={action.busy} disabled={!body.trim()} onPress={()=>void action.run(async()=>{
            await read(db.from('submissions').insert({assignment_id:id,body:body.trim()}));setBody('');await state.refresh();
          })} /><ErrorText>{action.error}</ErrorText></Card>}
      </>;
    }
    const list=screen==='gradebook'?assignments.filter(a=>submissions.some(s=>s.assignment_id===a.id)):assignments;
    return <><View style={S.wrap}><Btn label="Assignment queue" kind={screen==='assignments'?'purple':'outline'} onPress={()=>go('assignments',{},true)} />
      <Btn label="Gradebook" kind={screen==='gradebook'?'purple':'outline'} onPress={()=>go('gradebook',{},true)} /></View>
      {list.length?list.map(a=>{
        const s=submissions.find(r=>r.assignment_id===a.id);
        return <Card key={a.id}><Badge>{courses.find(c=>c.id===a.course_id)?.title??'Course'}</Badge>
          <Row title={a.title} sub={s?s.grade===null?'Submitted · Awaiting grade':`${s.grade}/100 · Graded`:`Due ${dateTime(a.due_at)} GMT+7`} icon="assignment" onPress={()=>go(s?'grades':'assignment',{id:a.id})} />
        </Card>;
      }):<Empty title={screen==='gradebook'?'No submissions yet':'No assignments due'} />}
    </>;
  })()}</State></Screen>;
}
