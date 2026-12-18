import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, Switch, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { categories, useCourse } from './library';
import { Course, Exercise, Lesson, Material, Question, money, questionKinds, youtubeId } from './model';
import { useAuth } from './session';
import { Badge, Bar, Btn, C, Card, Chips, Empty, ErrorText, Field, GradientPanel, Cover, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, back, go } from './ui';

type Details=Course&{subtitle:string;audience:string;outcomes:string};
const levels=['Beginner','Intermediate','Advanced'];
const steps=['Basics','Curriculum','Pricing'];
const questionType:Record<Question['kind'],string>={
  choice:'Multiple Choice',truefalse:'True / False',blank:'Fill in the Blank',reorder:'Reorder',pairs:'Matching',
  listening:'Listening',pronunciation:'Pronunciation',essay:'Written Response',code:'Coding',flashcard:'Flashcard',
};
const authorSteps=(selected:string,id:string)=> <Chips items={steps.map(x=>({id:x,title:x}))} selected={selected} onSelect={s=>{
  if(s===selected||(!id&&s!=='Basics'))return;
  go(s==='Basics'?'course-basics':s==='Curriculum'?'curriculum':'publishing',id?{id}:{},true);
}} />;
export function CourseBasics({id}:{id?:string}) {
  const {profile}=useAuth();
  const state=useData(async()=>{
    const [groups,course]=await Promise.all([categories(),id?read<Details|null>(db.from('courses').select('*').eq('id',id).eq('instructor_id',profile!.id).maybeSingle()):null]);
    return {groups,course};
  },[id,profile?.id]);
  return <Screen title={id?'Edit Course · Basics':'Course Creation Wizard'} tabContext="teach-courses">
    <State state={state}>{state.data?(id&&!state.data.course?<Empty title="Course unavailable" />:<BasicsForm key={id??'new'} id={id} course={state.data.course} groups={state.data.groups} />):null}</State>
  </Screen>;
}
function BasicsForm({id,course,groups}:{id?:string;course:Details|null;groups:Awaited<ReturnType<typeof categories>>}) {
  const [title,setTitle]=useState(course?.title??'');
  const [subtitle,setSubtitle]=useState(course?.subtitle??'');
  const [summary,setSummary]=useState(course?.summary??'');
  const [audience,setAudience]=useState(course?.audience??'');
  const [outcomes,setOutcomes]=useState(course?.outcomes??'');
  const [category,setCategory]=useState(course?.category_id??groups[0]?.id??'');
  const [level,setLevel]=useState(course?.level??levels[0]);
  const [cover,setCover]=useState(course?.cover??'');
  const action=useAction();
  const validCover=!cover.trim()||cover.trim().startsWith('https://')||['python','english','pandas'].includes(cover.trim());
  const valid=!!title.trim()&&!!summary.trim()&&!!category&&validCover;
  return <>
    <Card raised><View style={S.between}><View style={S.flexColumn}><Section title="Basic Information" icon="looks-one" /></View><Badge>33%</Badge></View><Bar value={33} />{authorSteps('Basics',id??'')}</Card>
    <Card><View style={S.between}><Txt weight="bold">Course Title</Txt><Badge>{title.length+'/120'}</Badge></View>
      <Field accessibilityLabel="Course title" placeholder="Give your course a clear name" value={title} onChangeText={setTitle} maxLength={120} />
      <Txt size={12} tone={C.muted}>Use a clear title that names the core skill or topic.</Txt>
    </Card>
    <Card><View style={S.between}><Txt weight="bold">Short Subtitle / Hook</Txt><Badge>{subtitle.length+'/200'}</Badge></View>
      <Field accessibilityLabel="Short subtitle" value={subtitle} onChangeText={setSubtitle} multiline maxLength={200} />
      <Txt size={12} tone={C.muted}>Introduce the course in one or two sentences.</Txt>
    </Card>
    <Card><Field label="Course description" value={summary} onChangeText={setSummary} multiline maxLength={2000} /></Card>
    <Card><Field label="Target audience" value={audience} onChangeText={setAudience} multiline maxLength={500} /><Txt size={12} tone={C.muted}>Describe who should enroll and what they should know first.</Txt></Card>
    <Card><Field label="Learning outcomes" value={outcomes} onChangeText={setOutcomes} multiline maxLength={1200} /><Txt size={12} tone={C.muted}>List the skills learners will be able to demonstrate.</Txt></Card>
    <Card><Section title="Category & Specialty" /><Chips rail items={groups} selected={category} onSelect={setCategory} /></Card>
    <Card><Section title="Difficulty Level" /><Chips items={levels.map(item=>({id:item,title:item}))} selected={level} onSelect={setLevel} /></Card>
    <Card><Section title="Course Cover Thumbnail" icon="image" />
      {cover.trim()&&validCover?<Cover course={{category_id:category,cover:cover.trim()}} height={142} />:null}
      <Field label="Cover image URL" placeholder="https://" value={cover} onChangeText={setCover} autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" multiline returnKeyType="done" submitBehavior="blurAndSubmit" style={{minHeight:48,maxHeight:130}} />
      <Txt size={12} tone={C.muted}>Recommended cover ratio 16:9.</Txt>
    </Card>
    <ErrorText>{action.error}</ErrorText>
    <Btn label="Save and open curriculum" icon="arrow-forward" busy={action.busy} disabled={!valid} onPress={()=>void action.run(async()=>{
      const values={title:title.trim(),subtitle:subtitle.trim(),summary:summary.trim(),audience:audience.trim(),outcomes:outcomes.trim(),
        category_id:category,level,cover:cover.trim()||null};
      const query=id?db.from('courses').update(values).eq('id',id):db.from('courses').insert(values);
      const saved=await read<{id:string}>(query.select('id').single());go('curriculum',{id:saved.id},true);
    })} />
  </>;
}

function DragHandle({label,onDrop}:{label:string;onDrop:(dy:number)=>void}) {
  const callback=useRef(onDrop);callback.current=onDrop;
  const drag=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onMoveShouldSetPanResponder:(_,gesture)=>Math.abs(gesture.dy)>7,
    onPanResponderTerminationRequest:()=>false,
    onPanResponderRelease:(_,gesture)=>{if(Math.abs(gesture.dy)>20)callback.current(gesture.dy);},
  }),[]);
  return <View accessibilityLabel={label} style={[S.iconBox,{backgroundColor:C.soft}]} {...drag.panHandlers}><Icon name="drag-indicator" /></View>;
}
export function Curriculum({id}:{id:string}) {
  const {profile}=useAuth();
  const state=useCourse(id,profile!.id);
  const action=useAction();
  const [name,setName]=useState('');
  const [editing,setEditing]=useState('');
  const [collapsed,setCollapsed]=useState<string[]>([]);
  const data=state.data;
  const move=(item:string,target:string|undefined,kind:string)=>{
    if(!target||item===target)return;
    void action.run(async()=>{await read(db.rpc('move_curriculum',{p_course:id,p_item:item,p_target:target,p_kind:kind}));await state.refresh();});
  };
  return <Screen title="Curriculum Management" tabContext="teach-courses">
    <State state={state}>{data&&data.course.instructor_id===profile?.id?<>
      <Card raised><View style={S.between}><Badge>STEP 2 OF 3</Badge><Txt weight="bold">Curriculum Structure</Txt></View>
        <Bar value={67} /><View style={S.wrap}><Badge>{data.modules.length+' sections'}</Badge><Badge>{data.lessons.length+' lessons'}</Badge>
          <Badge warm>{data.lessons.reduce((sum,l)=>sum+l.minutes,0)+' min'}</Badge></View>
        {authorSteps('Curriculum',id)}
      </Card>
      {data.modules.map((m,i)=>{
        const items=data.lessons.filter(l=>l.module_id===m.id);
        const hidden=collapsed.includes(m.id);
        return <Card key={m.id} style={{padding:0,overflow:'hidden',gap:6}}>
          <View style={[S.row,{backgroundColor:C.pale,paddingHorizontal:10,paddingVertical:4}]}><DragHandle label={`Drag module ${m.title}`} onDrop={dy=>move(m.id,data.modules[i+Math.sign(dy)]?.id,'module')} />
            <View style={{flex:1,minWidth:0}}><Row title={`${i+1}. ${m.title}`} sub={`${items.length} lessons · ${items.reduce((sum,lesson)=>sum+lesson.minutes,0)} min`}
              onPress={()=>setCollapsed(old=>hidden?old.filter(x=>x!==m.id):[...old,m.id])} /></View></View>
          <View style={[S.wrap,{paddingHorizontal:10}]}><IconBtn name="arrow-upward" label="Move module up" onPress={()=>move(m.id,data.modules[i-1]?.id,'module')} />
            <IconBtn name="arrow-downward" label="Move module down" onPress={()=>move(m.id,data.modules[i+1]?.id,'module')} />
            <Btn label="Rename module" kind="text" onPress={()=>{setEditing(m.id);setName(m.title);}} /></View>
          {!hidden?<>{items.map((l,j)=><View key={l.id} style={{backgroundColor:C.bg,borderRadius:10,paddingHorizontal:8,paddingVertical:4,marginHorizontal:8,marginBottom:5}}>
            <View style={S.row}><DragHandle label={`Drag lesson ${l.title}`} onDrop={dy=>move(l.id,items[j+Math.sign(dy)]?.id,'lesson')} />
              <View style={{flex:1,minWidth:0}}><Row title={l.title} sub={`${l.kind} · ${l.minutes} min`} icon={l.kind==='video'?'play-circle-outline':l.kind==='audio'?'headphones':l.kind==='slides'?'slideshow':'article'} onPress={()=>go('lesson-author',{id:l.id,course:id,module:m.id})} /></View>
            </View>
            <View style={[S.wrap,{alignItems:'center'}]}>
              <Badge tone={l.preview?'green':'neutral'}>{l.preview?'Free Preview On':'Free Preview Off'}</Badge>
              {j>0?<IconBtn name="arrow-upward" label="Move lesson up" onPress={()=>move(l.id,items[j-1]?.id,'lesson')} />:null}
              {j+1<items.length?<IconBtn name="arrow-downward" label="Move lesson down" onPress={()=>move(l.id,items[j+1]?.id,'lesson')} />:null}
            </View>
          </View>)}
          <View style={{padding:10,gap:8}}>
            {!items.length?<Empty title="Empty module" body="Add the first lesson to start this section." icon="playlist-add" />:null}
            <Btn label="Add lesson" icon="add" kind="outline" onPress={()=>go('lesson-author',{course:id,module:m.id})} />
          </View></>:null}
        </Card>;
      })}
      <Card><Field label={editing?'Edit module title':'New module title'} value={name} onChangeText={setName} maxLength={100} />
        <Btn label={editing?'Save module title':'Add module'} busy={action.busy} disabled={!name.trim()} onPress={()=>void action.run(async()=>{
          const title=name.trim();
          await read(editing?db.from('modules').update({title}).eq('id',editing).eq('course_id',id):
            db.from('modules').insert({course_id:id,title,position:Math.max(0,...data.modules.map(x=>x.position))+1}));
          setName('');setEditing('');await state.refresh();
        })} />
        {editing?<Btn label="Cancel rename" kind="text" onPress={()=>{setName('');setEditing('');}} />:null}</Card>
      <Card><Section title="Assessment and assignments" /><Row title="Create or edit quiz" icon="quiz" onPress={()=>go('quiz-author',{id})} />
        <Row title="Question bank" icon="inventory-2" onPress={()=>go('question-bank',{id})} />
        <Row title="Create assignment" icon="assignment" onPress={()=>go('assignment-author',{id})} /></Card>
      <ErrorText>{action.error}</ErrorText><Btn label="Continue to pricing" icon="arrow-forward" onPress={()=>go('publishing',{id})} />
    </>:<Empty title="Course unavailable" />}</State>
  </Screen>;
}

export function LessonAuthor({params}:{params:Record<string,string>}) {
  const {profile}=useAuth();const courseId=params.course,id=params.id;
  const state=useCourse(courseId,profile!.id);
  const material=useData(()=>id?read<Material|null>(db.from('lesson_materials').select('*').eq('lesson_id',id).maybeSingle()):Promise.resolve(null),[id]);
  const existing=state.data?.lessons.find(l=>l.id===id);
  return <Screen title={id?'Edit Lesson':'Add Lesson'} tabContext="teach-courses">
    <State state={state}><State state={material}>{state.data&&state.data.course.instructor_id===profile?.id&&(!id||existing)?
      <><LessonForm key={id??courseId} course={courseId} initialModule={params.module} modules={state.data.modules} initial={existing} material={material.data??null} />
        {id?<LessonResources lesson={id} />:null}</>
      :<Empty title="Course or lesson unavailable" />}</State></State>
  </Screen>;
}
function LessonResources({lesson}:{lesson:string}) {
  const state=useData(()=>read<{id:string;title:string;url:string}[]>(db.from('lesson_resources').select('id,title,url').eq('lesson_id',lesson).order('title')),[lesson]);
  const [title,setTitle]=useState('');
  const [url,setUrl]=useState('');
  const action=useAction();
  return <Card><Section title="Lesson Resources" /><State state={state}>
    {state.data?.map(r=><Row key={r.id} title={r.title} sub={r.url} icon="link" trailing={<IconBtn name="delete-outline" label={`Remove resource ${r.title}`}
      onPress={()=>void action.run(async()=>{await read(db.from('lesson_resources').delete().eq('id',r.id));await state.refresh();})} />}/>)}
  </State><Field label="Resource title" value={title} onChangeText={setTitle} maxLength={140} />
    <Field label="Resource URL" placeholder="https://" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" multiline returnKeyType="done" submitBehavior="blurAndSubmit" style={{minHeight:48,maxHeight:130}} />
    <Btn label="Add resource" kind="outline" disabled={!title.trim()||!/^https:\/\/[^\s]+$/.test(url.trim())} busy={action.busy} onPress={()=>void action.run(async()=>{
      await read(db.from('lesson_resources').insert({lesson_id:lesson,title:title.trim(),url:url.trim()}));setTitle('');setUrl('');await state.refresh();
    })} /><ErrorText>{action.error}</ErrorText>
    <Btn label="Preview saved lesson" kind="text" onPress={()=>go('lesson',{id:lesson,mode:'preview'})} />
  </Card>;
}
function LessonForm({course,initialModule,modules,initial,material}:{
  course:string;initialModule:string;modules:{id:string;title:string}[];initial?:Lesson;material:Material|null;
}) {
  const [module,setModule]=useState(initial?.module_id??initialModule??modules[0]?.id);
  const [title,setTitle]=useState(initial?.title??'');
  const [kind,setKind]=useState<Lesson['kind']>(initial?.kind??'video');
  const [preview,setPreview]=useState(initial?.preview??false);
  const [minutes,setMinutes]=useState(String(initial?.minutes??10));
  const [script,setScript]=useState(material?.body??'');
  const [media,setMedia]=useState(material?.media_url??'');
  const [slides,setSlides]=useState(material?.slides.join('\n\n')??'');
  const action=useAction();
  const valid=title.trim()&&module&&Number.isInteger(Number(minutes))&&Number(minutes)>=1&&Number(minutes)<=240
    &&(kind!=='video'||youtubeId(media.trim()))&&(kind!=='audio'||/^https:\/\//.test(media.trim())||(!media&&!!initial&&['Introducing yourself','Listening to daily routines'].includes(initial.title)))
    &&(kind!=='reading'||script.trim())&&(kind!=='slides'||slides.trim());
  return <>
    <Badge>CURRICULUM BUILDER</Badge>
    {kind==='video'?<Card raised><View style={S.row}><View style={S.iconBox}><Icon name="movie" /></View><View style={S.flexColumn}><Title size={19}>{title.trim()||'Video Lesson'}</Title><Txt size={12} tone={C.muted}>YouTube video source</Txt></View></View>
      <Badge tone={youtubeId(media.trim())?'green':'neutral'}>{youtubeId(media.trim())?'VIDEO LINK READY':'ADD A VIDEO LINK'}</Badge>
      <Field label="YouTube video URL" value={media} onChangeText={setMedia} placeholder="https://www.youtube.com/watch?v=…" autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" multiline returnKeyType="done" submitBehavior="blurAndSubmit" style={{minHeight:48,maxHeight:130}} />
      {media&&!youtubeId(media.trim())?<ErrorText>Use a valid HTTPS YouTube watch or share URL.</ErrorText>:null}
    </Card>:null}
    <Card>
    <Field label="Lesson title" value={title} onChangeText={setTitle} maxLength={120} />
    <Section title="Module" /><Chips items={modules} selected={module} onSelect={setModule} />
    <Section title="Lesson type" /><Chips items={['video','audio','reading','slides'].map(x=>({id:x,title:x[0].toUpperCase()+x.slice(1)}))} selected={kind} onSelect={v=>setKind(v as Lesson['kind'])} />
    <Field label="Estimated study time (min)" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={3} />
    {kind==='audio'?<Field label="Audio URL" value={media} onChangeText={setMedia} placeholder="https://" autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" multiline returnKeyType="done" submitBehavior="blurAndSubmit" style={{minHeight:48,maxHeight:130}} />:null}
  </Card>
  <Card><Section title="Lesson Notes & Preview" icon="subtitles" />
    <Field label={kind==='reading'?'Article text':'Transcript or lesson notes'} value={script} onChangeText={setScript} multiline maxLength={20000} />
    {kind==='slides'?<Field label="Slides · separate slides with an empty line" value={slides} onChangeText={setSlides} multiline maxLength={20000} />:null}
    <Row title="Available as a preview" trailing={<Switch value={preview} onValueChange={setPreview} />} />
  </Card><ErrorText>{action.error}</ErrorText>
    <Btn label="Save lesson" busy={action.busy} disabled={!valid} onPress={()=>void action.run(async()=>{
      await read(db.rpc('save_lesson',{p_id:initial?.id??null,p_course:course,p_module:module,p_title:title.trim(),p_kind:kind,
        p_minutes:Number(minutes),p_preview:preview,p_body:script.trim(),p_media:['video','audio'].includes(kind)?media.trim()||null:null,
        p_slides:kind==='slides'?slides.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean):[]}));
      back('teach-courses');
    })} /></>;
}

export function Publishing({id}:{id:string}) {
  const {profile}=useAuth();
  const state=useCourse(id,profile!.id);
  return <Screen title="Pricing & Publishing" tabContext="teach-courses"><State state={state}>
    {state.data?.course.instructor_id===profile?.id&&state.data?<PublishForm course={state.data.course} lessons={state.data.lessons} />:<Empty title="Course unavailable" />}
  </State></Screen>;
}
function PublishForm({course,lessons}:{course:Course;lessons:Lesson[]}) {
  const [price,setPrice]=useState(String(course.price));
  const action=useAction();
  const valid=/^\d{1,8}$/.test(price)&&Number(price)<=99900000;
  const save=(publish:boolean)=>void action.run(async()=>{
    await read(db.from('courses').update({price:Number(price),published:publish||course.published}).eq('id',course.id).select('id').single());
    go('teach-courses',{},true);
  });
  const checks=[{label:'Course Cover Thumbnail',ready:!!course.cover},{label:`Curriculum · ${lessons.length} lessons`,ready:lessons.length>0},{label:'Free Preview Lesson',ready:lessons.some(lesson=>lesson.preview)}];
  return <>
    <Card raised><Badge>WIZARD COMPLETION</Badge><Title size={19}>Step 3 of 3 · Pricing & Review</Title><Bar value={100} />{authorSteps('Pricing',course.id)}</Card>
    <Card><Section title="Enrollment Tier & Pricing" icon="payments" />
      <Chips items={[{id:'free',title:'Free Course'},{id:'paid',title:'Paid Course'}]} selected={price==='0'?'free':'paid'} onSelect={tier=>{if(!action.busy)setPrice(tier==='free'?'0':(course.price>0?String(course.price):''));}} />
      <View style={{backgroundColor:C.pale,borderRadius:10,padding:10,gap:6}}><Field label="Course price (VND)" value={price} onChangeText={setPrice} keyboardType="number-pad" maxLength={8} editable={!action.busy} />
        <Txt size={12} tone={C.muted}>{valid?`Learner price · ${money(Number(price))}`:'Enter a price in VND.'}</Txt>
      </View>
    </Card>
    <Section title="Publishing Checklist" icon="checklist" />
    {checks.map(check=><Card key={check.label}><Row title={check.label} icon={check.ready?'check-circle':'radio-button-unchecked'} trailing={<Badge tone={check.ready?'green':'neutral'}>{check.ready?'Ready':'Pending'}</Badge>} /></Card>)}
    <Card style={{backgroundColor:C.pale}}><Section title="Course Visibility" icon="verified-user" /><Txt>{course.published?'This course is published.':'Publish when your course has at least one lesson and a valid price.'}</Txt></Card>
    <ErrorText>{action.error}</ErrorText>
    <View style={[S.wrap,{alignItems:'stretch'}]}>
      {!course.published?<View style={{flexGrow:1,flexBasis:115,minWidth:0}}><Btn label="Save as draft" kind="outline" disabled={!valid||action.busy} onPress={()=>save(false)} /></View>:null}
      <View style={{flexGrow:2,flexBasis:155,minWidth:0}}><Btn label={course.published?'Save published course':'Publish course'} icon="arrow-forward" busy={action.busy} disabled={!valid||!lessons.length} onPress={()=>save(true)} /></View>
    </View>
  </>;
}

export function QuizAuthor({id,bank}:{id:string;bank?:boolean}) {
  const {profile}=useAuth();
  const course=useCourse(id,profile!.id);
  const action=useAction();
  const [title,setTitle]=useState('');
  const [instructions,setInstructions]=useState('');
  const [minutes,setMinutes]=useState('5');
  const [editing,setEditing]=useState('');
  const [search,setSearch]=useState('');
  const state=useData(async()=>{
    const exercises=await read<Exercise[]>(db.from('exercises').select('*').eq('course_id',id).order('title'));
    const items=exercises.length?await read<Question[]>(db.from('questions').select('*').in('exercise_id',exercises.map(e=>e.id)).order('position')):[];
    return {exercises,items};
  },[id]);
  const [format,setFormat]=useState('All');
  const rows=state.data?.items??[];
  const visible=rows.filter(question=>(format==='All'||question.kind===format)&&question.prompt.toLowerCase().includes(search.trim().toLowerCase()));
  return <Screen title={bank?'Question Bank':'Assessment Builder'} tabContext="teach-courses">
    <State state={course}><State state={state}>{course.data&&course.data.course.instructor_id===profile?.id&&state.data?<><Title size={21}>{course.data.course.title}</Title>
      {bank?<>
        <GradientPanel><Badge>COURSE QUESTION BANK</Badge><Txt size={18} weight="bold" tone={C.card}>{rows.length+' configured questions'}</Txt><Txt tone="#efedff">Search questions and open them for editing.</Txt></GradientPanel>
        <Field placeholder="Search question bank…" icon="search" value={search} onChangeText={setSearch} />
        <Chips rail items={[{id:'All',title:`All (${rows.length})`},...questionKinds.filter(kind=>rows.some(row=>row.kind===kind)).map(kind=>({id:kind,title:questionType[kind]}))]} selected={format} onSelect={setFormat} />
        {visible.length?<Section title={`${visible.length} ${visible.length===1?'Question':'Questions'}`} icon="inventory-2" />:<Empty title="No matching questions" />}
        {visible.map(question=><Card key={question.id}><Row title={question.prompt} icon="quiz" onPress={()=>go('question-author',{id:question.id,exercise:question.exercise_id,course:id,from:'question-bank'})} />
          <View style={S.wrap}><Badge>{questionType[question.kind]}</Badge><Badge tone="neutral">{state.data?.exercises.find(item=>item.id===question.exercise_id)?.title}</Badge></View>
        </Card>)}
        {state.data.exercises.length?<Card><Section title="Add to an Existing Quiz" />
          {state.data.exercises.map(exercise=><Row key={exercise.id} title={exercise.title} icon="add" onPress={()=>go('question-author',{exercise:exercise.id,course:id,from:'question-bank'})} />)}
        </Card>:null}
      </>:<>
        {state.data.exercises.map(exercise=>{
          const questions=rows.filter(question=>question.exercise_id===exercise.id);
          return <Card key={exercise.id} raised style={{borderTopWidth:3,borderTopColor:C.accent}}>
            <Section title={exercise.title} icon="quiz" />
            <View style={S.wrap}><Badge>{`${questions.length} questions`}</Badge><Badge warm>{`${exercise.minutes} min`}</Badge></View>
            {exercise.instructions?<Txt tone={C.muted}>{exercise.instructions}</Txt>:null}
            {questions.map(question=><View key={question.id} style={{backgroundColor:C.pale,borderRadius:9,paddingHorizontal:9}}>
              <Row title={question.prompt} sub={`#${question.position} · ${questionType[question.kind]}`} icon="quiz" onPress={()=>go('question-author',{id:question.id,exercise:exercise.id,course:id})} />
            </View>)}
            <View style={S.wrap}><Btn label="Add question" kind="outline" icon="add" onPress={()=>go('question-author',{exercise:exercise.id,course:id})} />
              <Btn label="Edit quiz" kind="text" onPress={()=>{setEditing(exercise.id);setTitle(exercise.title);setInstructions(exercise.instructions);setMinutes(String(exercise.minutes));}} />
            </View>
          </Card>;
        })}
        {!state.data.exercises.length?<Empty title="No quizzes yet" />:null}
        <Btn label="Question bank" icon="inventory-2" kind="outline" onPress={()=>go('question-bank',{id})} />
      </>}
      {!bank?<Card><Section title={editing?'Edit quiz information':'New quiz'} />
        <Field label="Quiz title" value={title} onChangeText={setTitle} maxLength={140} />
        <Field label="Instructions" value={instructions} onChangeText={setInstructions} multiline maxLength={1200} />
        <Field label="Time limit (min)" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" maxLength={3} />
        <Btn label={editing?'Save quiz':'Create quiz'} busy={action.busy} disabled={!title.trim()||!/^\d{1,3}$/.test(minutes)||Number(minutes)<1||Number(minutes)>240} onPress={()=>void action.run(async()=>{
          const values={title:title.trim(),instructions:instructions.trim(),minutes:Number(minutes)};
          await read(editing?db.from('exercises').update(values).eq('id',editing).eq('course_id',id):db.from('exercises').insert({...values,course_id:id}));
          setEditing('');setTitle('');setInstructions('');setMinutes('5');await state.refresh();
        })} /><ErrorText>{action.error}</ErrorText></Card>:null}
    </>:<Empty title="Course unavailable" />}</State></State>
  </Screen>;
}
export function QuestionAuthor({params}:{params:Record<string,string>}) {
  const {profile}=useAuth();
  const course=useCourse(params.course,profile!.id);
  const state=useData(()=>read<Question[]>(db.from('questions').select('*').eq('exercise_id',params.exercise).order('position')),[params.exercise]);
  const exercise=course.data?.exercises.find(e=>e.id===params.exercise);
  const q=state.data?.find(q=>q.id===params.id);
  return <Screen title={params.id?'Edit Question':'Add Question'} tabContext="teach-courses"><State state={course}><State state={state}>
    {exercise&&course.data?.course.instructor_id===profile?.id&&(!params.id||q)?<QuestionForm key={params.id??params.exercise} exercise={exercise.id} quizTitle={exercise.title} course={params.course} initial={q} fromBank={params.from==='question-bank'}
      position={Math.max(0,...(state.data??[]).map(q=>q.position))+1} />:<Empty title="Quiz or question unavailable" />}
  </State></State></Screen>;
}
function QuestionForm({exercise,quizTitle,course,initial,position,fromBank}:{exercise:string;quizTitle:string;course:string;initial?:Question;position:number;fromBank:boolean}) {
  const [prompt,setPrompt]=useState(initial?.prompt??'');
  const [kind,setKind]=useState<Question['kind']>(initial?.kind??'choice');
  const [options,setOptions]=useState(initial?.options.join('\n')??'');
  const [answer,setAnswer]=useState(initial?.answer??'');
  const [example,setExample]=useState(initial?.example??'');
  const [media,setMedia]=useState(initial?.media_url??'');
  const action=useAction();
  const list=options.split('\n').map(x=>x.trim()).filter(Boolean);
  const choices=['choice','listening'].includes(kind);
  const needsOptions=choices||['reorder','pairs'].includes(kind);
  const needsAnswer=!['essay','code','pronunciation'].includes(kind);
  const correct=kind==='pairs'?list.map(x=>x.replace('|','=')).join(';'):answer.trim();
  const valid=prompt.trim()&&(!needsAnswer||correct)&&(!needsOptions||list.length>=2)&&(!choices||list.includes(correct))
    &&(kind!=='pairs'||list.every(x=>/^[^|]+\|[^|]+$/.test(x)))&&(kind!=='truefalse'||['True','False'].includes(correct))
    &&(!media||/^https:\/\//.test(media));
  return <><Card style={{backgroundColor:C.pale}}><Badge>ASSESSMENT BUILDER</Badge><Title size={20}>{quizTitle}</Title><Badge>{'QUESTION '+(initial?.position??position)}</Badge></Card>
    <Card><Section title="Question Type" icon="quiz" /><Chips rail items={questionKinds.map(item=>({id:item,title:questionType[item]}))} selected={kind} onSelect={value=>setKind(value as Question['kind'])} />
      <Field label="Question prompt" value={prompt} onChangeText={setPrompt} multiline maxLength={2000} />
    </Card>
    <Card><Section title="Answer Options" icon="checklist" />
    {needsOptions?<Field label={kind==='pairs'?'Pairs · one phrase|match per line':'Options · one per line'} value={options} onChangeText={setOptions} multiline />:null}
    {kind==='truefalse'?<Chips items={['True','False'].map(x=>({id:x,title:x}))} selected={answer} onSelect={setAnswer} />
      :choices&&list.length?<Chips items={Array.from(new Set(list)).map(option=>({id:option,title:option}))} selected={answer} onSelect={setAnswer} />
      :needsAnswer&&kind!=='pairs'?<Field label="Expected answer" value={answer} onChangeText={setAnswer} multiline />:<Txt size={12} tone={C.muted}>{kind==='pairs'?'Each pair defines its own correct match.':'This question uses a free-text response.'}</Txt>}
    </Card>
    <Card style={{backgroundColor:C.pale}}><Section title="Feedback & Hints" icon="tips-and-updates" />
    <Field label={kind==='code'?'Prefilled Python code':'Example or hint'} value={example} onChangeText={setExample} multiline />
    {kind==='listening'||kind==='pronunciation'?<Field label="Audio URL" value={media} onChangeText={setMedia} autoCapitalize="none" autoCorrect={false} spellCheck={false} keyboardType="url" multiline returnKeyType="done" submitBehavior="blurAndSubmit" style={{minHeight:48,maxHeight:130}} placeholder="https://" />:null}
  </Card><ErrorText>{action.error}</ErrorText>
    <Btn label="Save question" disabled={!valid} busy={action.busy} onPress={()=>void action.run(async()=>{
      const values={kind,prompt:prompt.trim(),options:kind==='truefalse'?['True','False']:needsOptions?list:[],answer:needsAnswer?correct:'',
        example,media_url:kind==='listening'||kind==='pronunciation'?media||null:null};
      await read(initial?db.from('questions').update(values).eq('id',initial.id).eq('exercise_id',exercise):
        db.from('questions').insert({...values,exercise_id:exercise,position}));
      go(fromBank?'question-bank':'quiz-author',{id:course},true);
    })} />
  </>;
}
export function AssignmentAuthor({id}:{id:string}) {
  const {profile}=useAuth();const state=useCourse(id,profile!.id);
  const [title,setTitle]=useState('');
  const [instructions,setInstructions]=useState('');
  const [due,setDue]=useState('');
  const action=useAction();
  const deadline=Date.parse(due.replace(' ','T')+':00+07:00');
  return <Screen title="Create Assignment"><State state={state}>{state.data?.course.instructor_id===profile?.id?<Card>
    <Badge>{state.data?.course.title??''}</Badge><Field label="Title" value={title} onChangeText={setTitle} maxLength={140} />
    <Field label="Assignment instructions" value={instructions} onChangeText={setInstructions} multiline maxLength={6000} />
    <Field label="Due date · YYYY-MM-DD HH:mm (GMT+7)" value={due} onChangeText={setDue} maxLength={16} />
    <Btn label="Publish assignment" busy={action.busy} disabled={!title.trim()||!instructions.trim()||!Number.isFinite(deadline)||deadline<=Date.now()}
      onPress={()=>void action.run(async()=>{
        await read(db.from('assignments').insert({course_id:id,title:title.trim(),instructions:instructions.trim(),due_at:new Date(deadline).toISOString()}));back('teach-courses');
      })} /><ErrorText>{action.error}</ErrorText>
  </Card>:<Empty title="Course unavailable" />}</State></Screen>;
}
