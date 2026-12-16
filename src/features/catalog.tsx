import { useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { db, read, useAction, useData } from './data';
import { catalog, categories, directory, useCourse } from './library';
import { Course, dateTime, money } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, CourseTile, Cover, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

const levels = ['All levels','Beginner','Intermediate','Advanced'];
const prices = ['Any price','Free','Paid'];
const sorts = ['Recommended','Newest','Price: Low to High'];
export function Catalog({screen, params}:{screen:string;params:Record<string,string>}) {
  const {preferences}=useAuth();
  const [query,setQuery]=useState(params.query??'');
  const [category,setCategory]=useState(params.category??'all');
  const [level,setLevel]=useState(params.level??levels[0]);
  const [price,setPrice]=useState(params.price??prices[0]);
  const [sort,setSort]=useState(params.sort??sorts[0]);
  const [chosen,choose]=useState<string[]>([params.id,params.other].filter(Boolean));
  const {width}=useWindowDimensions();
  const state=useData(async()=>{
    const [courses,groups,people]=await Promise.all([catalog(),categories(),directory()]);
    return {courses,groups,people};
  },[]);
  const filters={query,category,level,price,sort};
  const explore=screen==='explore';
  const showResults=screen==='search-results'||screen==='search';
  const title:Record<string,string>={explore:'EduPath',categories:'Course Categories',search:'Search',filters:'Advanced Filters','search-results':'Search Results',compare:'Compare Courses','instructor-public':'Instructor Profile'};
  return <Screen title={title[screen]} lead={explore?<View style={[S.iconBox,{width:36,height:36,backgroundColor:C.purple}]}><Icon name="school" color={C.card} /></View>:undefined} tabs={explore?'explore':undefined} tools={explore?<><IconBtn name="notifications-none" label="Notifications" onPress={()=>go('notifications')} /><IconBtn name="person-outline" label="Profile" filled onPress={()=>go('profile')} /></>:undefined}
    footer={screen==='filters'?<Btn label="Show results" icon="search" onPress={()=>go('search-results',filters,true)} />:undefined}>
    <State state={state}>{state.data&&(()=>{
      const {courses,groups,people}=state.data;
      const trainer=(c:Course)=>people.find(p=>p.id===c.instructor_id)?.name;
      const items=[{id:'all',title:'All Categories'},...groups];
      const matching=courses.filter(c=>(category==='all'||category===c.category_id)
        &&(level===levels[0]||level===c.level)&&(price===prices[0]||(price==='Free'?c.price===0:c.price>0))
        &&[c.title,c.summary,c.category_id,trainer(c),groups.find(g=>g.id===c.category_id)?.title].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
      if(sort===sorts[1])matching.sort((a,b)=>b.created_at.localeCompare(a.created_at));
      if(sort===sorts[2])matching.sort((a,b)=>a.price-b.price);
      if(screen==='categories')return <><Title sub="Browse the complete catalog">Explore by topic</Title>
        {groups.map(g=><Card key={g.id}><Row title={g.title} icon={g.icon} sub={`${courses.filter(c=>c.category_id===g.id).length} courses`} onPress={()=>go('search-results',{category:g.id})} /></Card>)}</>;
      if(screen==='filters')return <><Card><Section title="Categories" /><Chips items={items} selected={category} onSelect={setCategory} /></Card>
        {[[levels,level,setLevel,'Difficulty'],[prices,price,setPrice,'Price'],[sorts,sort,setSort,'Sort by']].map(([values,value,set,label])=>
          <Card key={String(label)}><Section title={String(label)} /><Chips items={(values as string[]).map(v=>({id:v,title:v}))} selected={value as string} onSelect={set as (x:string)=>void} /></Card>)}
        <Btn label="Reset filters" kind="outline" onPress={()=>{setCategory('all');setLevel(levels[0]);setPrice(prices[0]);setSort(sorts[0]);}} /></>;
      if(screen==='compare'){
        const comparison=chosen.flatMap(id=>courses.filter(c=>c.id===id));
        return <><Title sub="Select up to two courses.">Find the better fit</Title>
          <Chips items={courses.map(c=>({id:c.id,title:c.title}))} selected={chosen} onSelect={id=>choose(old=>old.includes(id)?old.filter(x=>x!==id):[...old.slice(-1),id])} />
          <View style={{flexDirection:width>=385?'row':'column',gap:10}}>{comparison.map(c=><View key={c.id} style={{flex:1,minWidth:0}}>
            <CourseTile course={c} instructor={trainer(c)} action={<Txt tone={C.muted}>{c.summary}</Txt>} />
          </View>)}</View></>;
      }
      if(screen==='instructor-public'){
        const trainerId=params.id;
        const person=people.find(p=>p.id===trainerId&&p.role==='instructor');
        return person?<><Card style={{alignItems:'center'}}><Avatar person={person} size={72} /><Badge>INSTRUCTOR</Badge><Title>{person.name}</Title><Txt style={{textAlign:'center'}} tone={C.muted}>{person.bio}</Txt></Card>
          <Section title="Published courses" />{courses.filter(c=>c.instructor_id===trainerId).map(c=><CourseTile key={c.id} compact course={c} />)}</>:<Empty title="Instructor unavailable" />;
      }
      if(showResults)return <>
        <Field placeholder="Search courses, skills, instructors…" icon="search" value={query} onChangeText={setQuery} returnKeyType="search" onSubmitEditing={()=>go('search-results',filters,true)} />
        <View style={S.between}><Txt weight="bold">{matching.length} {matching.length===1?'course':'courses'}</Txt><Btn label="Filters" icon="tune" kind="outline" onPress={()=>go('filters',filters)} /></View>
        <Chips items={items} selected={category} onSelect={setCategory} />
        {matching.length?matching.map(c=><CourseTile key={c.id} compact course={c} instructor={trainer(c)} />):<Empty title="No courses match" body="Try a different topic or clear your filters." icon="search" />}
      </>;
      const forYou=courses.filter(c=>c.category_id===preferences?.interests[0]);
      return <>
        <Btn label="Search courses, skills, instructors…" icon="search" kind="outline" onPress={()=>go('search')} />
        <Chips items={items} selected="all" onSelect={id=>id==='all'?go('categories'):go('search-results',{category:id})} />
        <Section title="Trending Now" action="See all" onPress={()=>go('search-results')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12}}>{courses.slice(0,4).map(c=><View key={c.id} style={{width:Math.min(255,width-58)}}><CourseTile course={c} instructor={trainer(c)} /></View>)}</ScrollView>
        <Section title="New Releases" action="Explore all" onPress={()=>go('search-results',{sort:'Newest'})} />
        {[...courses].reverse().slice(0,2).map(c=><CourseTile key={c.id} compact course={c} instructor={trainer(c)} />)}
        <Section title="Tailored for You" action="More" onPress={()=>go('recommendations')} />
        {forYou.length?forYou.map(c=><CourseTile key={c.id} compact course={c} instructor={trainer(c)} />):<Empty title="No courses in your main interest yet" />}
        <Section title="Top Instructors" />
        {people.filter(p=>p.role==='instructor').map(p=><Card key={p.id}><View style={S.row}><Avatar person={p} /><View style={{flex:1}}><Row title={p.name} sub={p.bio} onPress={()=>go('instructor-public',{id:p.id})} /></View></View></Card>)}
        <Section title="Curated Collections" />
        {groups.filter(g=>courses.some(c=>c.category_id===g.id)).map(g=><Card key={g.id} style={{backgroundColor:g.id==='english'?C.warm:C.soft}}>
          <Row title={g.id==='english'?'Everyday English Fluency':'Practical Python Track'} sub={g.title} icon={g.icon} onPress={()=>go('search-results',{category:g.id})} />
        </Card>)}
      </>;
    })()}</State>
  </Screen>;
}
const lessonIcons={video:'play-circle-outline',audio:'headphones',reading:'article',slides:'slideshow'};
export function CourseScreen({screen,id}:{screen:string;id:string}) {
  const auth=useAuth(), me=auth.profile!.id;
  const state=useCourse(id,me);
  const action=useAction();
  const [rating,setRating]=useState('5');
  const [review,setReview]=useState('');
  const data=state.data;
  const titles:Record<string,string>={course:'Course Details',syllabus:'Course Syllabus',reviews:'Course Reviews',playlist:'Lesson Playlist'};
  const learn=()=>go('syllabus',{id});
  const owned=!!data?.owned;
  return <Screen title={titles[screen]} footer={screen==='course'&&data?<View style={[S.wrap,{justifyContent:'space-between'}]}>
    <View style={S.flexText}><Txt size={10} weight="inter">COURSE FEE</Txt><Txt size={20} weight="bold">{money(data.course.price)}</Txt></View>
    <Btn label={owned?'Continue learning':data.course.price?'Enroll now':'Enroll for free'} icon="arrow-forward" onPress={()=>owned?learn():go('checkout',{id})} />
  </View>:undefined}>
    <State state={state}>{data?(()=>{
      const {course,modules,lessons,completions,reviews,exercises,assignments,profiles,saved}=data;
      const person=profiles.find(p=>p.id===course.instructor_id);
      const preview=lessons.find(l=>l.preview);
      const completion=new Set(completions.map(r=>r.lesson_id));
      if(screen==='reviews'){
        const mine=reviews.find(r=>r.user_id===me);
        return <><Card><Title size={20}>{course.title}</Title><Badge warm>{reviews.length?`★ ${(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1)} · ${reviews.length} reviews`:'No reviews yet'}</Badge></Card>
          {reviews.map(r=><Card key={r.user_id}><View style={S.between}><Txt weight="bold" style={S.flexText}>{profiles.find(p=>p.id===r.user_id)?.name??'Learner'}</Txt><Badge warm>{`★ ${r.rating}/5`}</Badge></View>
            <Txt>{r.body}</Txt><Txt size={11} tone={C.faint}>{dateTime(r.created_at)}</Txt>{r.reply?<Card style={{backgroundColor:C.pale}}><Txt size={12} weight="bold">Instructor reply</Txt><Txt>{r.reply}</Txt></Card>:null}</Card>)}
          {owned&&!mine?<Card><Section title="Write a review" /><Chips items={['1','2','3','4','5'].map(i=>({id:i,title:`★ ${i}`}))} selected={rating} onSelect={setRating} />
            <Field label="Your review" multiline value={review} onChangeText={setReview} maxLength={1200} />
            <Btn label="Post review" disabled={!review.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
              await read(db.from('reviews').insert({course_id:id,rating:Number(rating),body:review.trim()}));setReview('');await state.refresh();
            })} /><ErrorText>{action.error}</ErrorText></Card>:null}
        </>;
      }
      if(screen==='syllabus'||screen==='playlist'){
        return <><Card><Badge>{`${modules.length} MODULES · ${lessons.length} LESSONS`}</Badge><Title size={21}>{course.title}</Title>
          {owned?<><Bar value={lessons.length?100*completion.size/lessons.length:0} /><Txt size={12}>{completion.size} completed</Txt></>:null}</Card>
          {modules.length?modules.map(m=><Card key={m.id}><Section title={`${m.position}. ${m.title}`} />
            {lessons.filter(l=>l.module_id===m.id).map(l=>{
              const access=owned||l.preview||auth.profile?.id===course.instructor_id;
              return <Row key={l.id} title={l.title} sub={`${l.minutes} min · ${l.kind}${l.preview?' · Preview':''}`}
                icon={completion.has(l.id)?'check-circle':access?lessonIcons[l.kind]:'lock-outline'} onPress={access?()=>go('lesson',{id:l.id,mode:owned?'':'preview'}):undefined} />;
            })}
            {!lessons.some(l=>l.module_id===m.id)?<Txt tone={C.muted}>No lessons in this module yet.</Txt>:null}
          </Card>):<Empty title="The syllabus is being prepared" />}
          {screen==='syllabus'&&exercises.length>0?<Card><Section title="Practice and assessment" />{exercises.map(e=><Row key={e.id} title={e.title} sub={`${e.minutes} min`} icon="quiz" onPress={()=>go('exercise',{id:e.id})} />)}</Card>:null}
          {screen==='syllabus'&&assignments.length>0?<Card><Section title="Assignments" />{assignments.map(a=><Row key={a.id} title={a.title} sub={`Due ${dateTime(a.due_at)} GMT+7`} icon="assignment" onPress={()=>go('assignment',{id:a.id})} />)}</Card>:null}
        </>;
      }
      return <>
        <Cover course={course} height={184} />
        <View style={S.wrap}><Badge>{course.level.toUpperCase()}</Badge><Badge warm>{reviews.length?`★ ${(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1)}`:'NEW COURSE'}</Badge></View>
        <Title size={26} sub={course.subtitle}>{course.title}</Title><Txt tone={C.muted}>{course.summary}</Txt>
        <Card><View style={S.row}><Avatar person={person} /><View style={{flex:1,minWidth:0}}><Row title={person?.name??'Instructor'} sub="Course instructor" onPress={()=>go('instructor-public',{id:course.instructor_id})} /></View></View></Card>
        <View style={S.wrap}><Badge tone="neutral">{`${lessons.length} lessons`}</Badge><Badge tone="neutral">{`${lessons.reduce((sum,l)=>sum+l.minutes,0)} min`}</Badge><Badge tone="neutral">Demo certificate</Badge></View>
        {owned?<Card><Row title="Your progress" sub={`${completion.size} of ${lessons.length} lessons complete`} icon="insights" onPress={()=>go('progress',{id})} /></Card>:null}
        {course.audience||course.outcomes?<Card>{course.audience?<><Section title="Who should enroll" /><Txt tone={C.muted}>{course.audience}</Txt></>:null}{course.outcomes?<><Section title="What you’ll learn" /><Txt tone={C.muted}>{course.outcomes}</Txt></>:null}</Card>:null}
        <Card><Row title="Course syllabus" sub={`${modules.length} modules`} icon="menu-book" onPress={learn} />
          {preview?<Row title="Preview a lesson" sub={preview.title} icon="play-circle-outline" onPress={()=>go('lesson',{id:preview.id,mode:'preview'})} />:null}
          <Row title="Course reviews" sub={`${reviews.length} reviews`} icon="star-outline" onPress={()=>go('reviews',{id})} />
          <Row title="Compare courses" icon="compare-arrows" onPress={()=>go('compare',{id})} />
          <Row title={saved?'Remove from Saved':'Save to My Courses'} icon={saved?'bookmark':'bookmark-border'} onPress={()=>void action.run(async()=>{
            if(saved)await read(db.from('saved_courses').delete().eq('course_id',id).eq('user_id',me));
            else await read(db.from('saved_courses').insert({course_id:id}));
            await state.refresh();
          })} /><ErrorText>{action.error}</ErrorText>
        </Card>
      </>;
    })():<Empty title="This course is unavailable" />}</State>
  </Screen>;
}
