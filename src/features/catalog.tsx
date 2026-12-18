import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { db, read, useAction, useData } from './data';
import { catalog, categories, directory, useCourse } from './library';
import { Course, Lesson, Review, dateTime, money, percent } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Bar, Btn, C, Card, Chips, CourseTile, Cover, Empty, ErrorText, Field, GradientPanel, Icon, IconBtn, Row, S, Screen, SearchTrigger, Section, State, Title, Txt, go } from './ui';

const levels = ['All levels','Beginner','Intermediate','Advanced'];
const prices = ['Any price','Free','Paid'];
const sorts = ['Recommended','Newest','Price: Low to High','Top Rated'];
export function Catalog({screen, params}:{screen:string;params:Record<string,string>}) {
  const {preferences}=useAuth();
  const [query,setQuery]=useState(params.query??'');
  const [category,setCategory]=useState(params.category??'all');
  const [level,setLevel]=useState(params.level??levels[0]);
  const [price,setPrice]=useState(params.price??prices[0]);
  const [sort,setSort]=useState(params.sort??sorts[0]);
  const [chosen,choose]=useState<string[]>([params.id,params.other].filter(Boolean));
  const [availableOnly,setAvailableOnly]=useState(false);
  const {width}=useWindowDimensions();
  const explore=screen==='explore';
  const searching=screen==='search';
  const results=screen==='search-results';
  const advanced=screen==='filters';
  const hasCourseDetails=results||screen==='instructor-public'||screen==='compare'||advanced||searching;
  const state=useData(async()=>{
    const [courses,groups,people]=await Promise.all([catalog(),categories(),directory()]);
    const ids=courses.map(course=>course.id);
    const [ratings,lessons]=hasCourseDetails&&ids.length?await Promise.all([
      read<Pick<Review,'course_id'|'rating'>[]>(db.from('reviews').select('course_id,rating').in('course_id',ids)),
      read<Pick<Lesson,'course_id'|'minutes'|'kind'>[]>(db.from('lessons').select('course_id,minutes,kind').in('course_id',ids)),
    ]):[[],[]] as const;
    return {courses,groups,people,ratings,lessons};
  },[hasCourseDetails]);
  const filters={query,category,level,price,sort};
  const activeCount=Number(category!=='all')+Number(level!==levels[0])+Number(price!==prices[0]);
  const resetFilters=()=>{setCategory('all');setLevel(levels[0]);setPrice(prices[0]);setSort(sorts[0]);};
  const toggleCourse=(id:string)=>choose(old=>old.includes(id)?old.filter(x=>x!==id):[...old.slice(-1),id]);
  const titles:Record<string,string>={explore:'EduPath',categories:'Course Categories',search:'Search & Suggestions',filters:'Advanced Filters','search-results':'Search Results',compare:'Compare Courses','instructor-public':'Instructor Profile'};
  const courseRating=(id:string)=>{
    const reviews=state.data?.ratings.filter(row=>row.course_id===id)??[];
    return {count:reviews.length,value:reviews.length?reviews.reduce((sum,row)=>sum+row.rating,0)/reviews.length:0};
  };
  const matches=(state.data?.courses??[]).filter(c=>(category==='all'||category===c.category_id)
    &&(level===levels[0]||level===c.level)&&(price===prices[0]||(price==='Free'?c.price===0:c.price>0))
    &&[c.title,c.summary,c.category_id,state.data?.people.find(p=>p.id===c.instructor_id)?.name,state.data?.groups.find(g=>g.id===c.category_id)?.title].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  if(sort==='Newest')matches.sort((a,b)=>b.created_at.localeCompare(a.created_at));
  if(sort==='Price: Low to High')matches.sort((a,b)=>a.price-b.price);
  if(sort==='Top Rated')matches.sort((a,b)=>courseRating(b.id).value-courseRating(a.id).value);
  return <Screen title={titles[screen]} lead={explore?<View style={[S.iconBox,{width:36,height:36,backgroundColor:C.purple}]}><Icon name="school" color={C.card} /></View>:undefined} tabs={explore?'explore':undefined} tabContext={explore?undefined:'explore'}
    tools={<>{explore||screen==='categories'?<IconBtn name="search" label="Search" onPress={()=>go('search')} />:null}
      {explore?<IconBtn name="notifications-none" label="Notifications" onPress={()=>go('notifications')} />:null}
      <IconBtn name="person-outline" label="Profile" filled onPress={()=>go('profile')} />
    </>}
    footer={advanced?<><Btn label={state.data?'View '+matches.length+' Results':'Show results'} icon="arrow-forward" onPress={()=>go('search-results',filters,true)} />
        {activeCount?<Btn label={'Clear '+activeCount+' applied filters'} kind="text" onPress={resetFilters} />:null}</>
      :results&&chosen.length?<View style={[S.wrap,{justifyContent:'space-between',backgroundColor:C.ink,borderRadius:12,padding:9}]}>
        <View style={S.row}><Icon name="compare-arrows" color={C.orange} /><Txt size={12} tone={C.card}>{chosen.length+' selected to compare'}</Txt></View>
        <Btn label={'Compare ('+chosen.length+')'} icon="arrow-forward" disabled={chosen.length<2} onPress={()=>go('compare',{id:chosen[0],other:chosen[1]})} />
      </View>:undefined}>
    <State state={state}>{state.data&&(()=>{
      const {courses,groups,people,lessons,ratings}=state.data;
      const trainer=(c:Course)=>people.find(p=>p.id===c.instructor_id)?.name;
      const items=[{id:'all',title:'All Categories'},...groups];
      const detail=(c:Course)=>{
        const rows=lessons.filter(l=>l.course_id===c.id);
        return {count:rows.length,minutes:rows.reduce((sum,l)=>sum+l.minutes,0),types:[...new Set(rows.map(l=>l.kind))]};
      };
      if(screen==='categories'){
        const groupsShown=groups.filter(g=>(!availableOnly||courses.some(c=>c.category_id===g.id))&&g.title.toLowerCase().includes(query.trim().toLowerCase()));
        return <><Badge warm>EXPLORE ALL DISCIPLINES</Badge><Title sub="Choose a topic and explore its available courses.">Find Your Calling</Title>
          <Field placeholder="Filter categories…" icon="search" value={query} onChangeText={setQuery} />
          <Chips items={[{id:'all',title:'All ('+groups.length+')',icon:'grid-view'},{id:'available',title:'With Courses',icon:'menu-book'}]} selected={availableOnly?'available':'all'} onSelect={id=>setAvailableOnly(id==='available')} />
          {groupsShown.length?<View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
            {groupsShown.map((g,i)=><Pressable key={g.id} accessibilityRole="button" onPress={()=>go('search-results',{category:g.id})} style={{flexBasis:width>=350?'46%':'100%',flexGrow:1}}>
              <Card style={{padding:12,gap:7,flex:1}}>
                <View style={S.between}><View style={[S.iconBox,{backgroundColor:i%3===2?C.peach:C.soft}]}><Icon name={g.icon} /></View><Icon name="chevron-right" size={16} color={C.faint} /></View>
                <Txt size={15} weight="bold">{g.title}</Txt>
                <Badge warm={i%3===2}>{courses.filter(c=>c.category_id===g.id).length+' courses'}</Badge>
              </Card>
            </Pressable>)}
          </View>:<Empty title="No categories match" />}
          <GradientPanel><Badge>COURSE DISCOVERY</Badge><Txt weight="bold" size={17} tone={C.card}>Find a learning path for you</Txt><Btn label="All Courses" onPress={()=>go('search-results')} /></GradientPanel>
        </>;
      }
      if(advanced)return <>
        <View style={S.between}><Txt size={12} weight="interBold">{activeCount+' filters applied'}</Txt><Btn label="Reset all" kind="text" onPress={resetFilters} /></View>
        <Card><View style={S.between}><Section title="Course Pricing" icon="payments" />{price!==prices[0]?<Badge warm>Active</Badge>:null}</View>
          <Chips items={prices.map(v=>({id:v,title:v==='Any price'?'All':v==='Free'?'Free Only':v}))} selected={price} onSelect={setPrice} />
        </Card>
        <Card><Section title="Difficulty Level" icon="bar-chart" /><Txt size={12} tone={C.muted}>Choose the proficiency level for your next course.</Txt>
          <Chips items={levels.map(v=>({id:v,title:v}))} selected={level} onSelect={setLevel} />
        </Card>
        <Card><Section title="Categories" icon="grid-view" /><Chips rail items={items} selected={category} onSelect={setCategory} /></Card>
        <Card><Section title="Sort by" icon="sort" /><Chips rail items={sorts.map(v=>({id:v,title:v}))} selected={sort} onSelect={setSort} /></Card>
      </>;
      if(screen==='compare'){
        const comparison=chosen.flatMap(id=>courses.filter(c=>c.id===id));
        const comparisons=[
          {title:'Tuition & Fees',icon:'payments',value:(c:Course)=>money(c.price)},
          {title:'Pace & Volume',icon:'schedule',value:(c:Course)=>detail(c).minutes+' min · '+detail(c).count+' lessons'},
          {title:'Proficiency Level',icon:'bar-chart',value:(c:Course)=>c.level},
          {title:'Learner Score',icon:'star-outline',value:(c:Course)=>{const rating=courseRating(c.id);return rating.count?'★ '+rating.value.toFixed(1)+' · '+rating.count+' reviews':'No reviews yet';}},
          {title:'Subject',icon:'school',value:(c:Course)=>groups.find(g=>g.id===c.category_id)?.title??c.category_id},
          {title:'Lesson Formats',icon:'video-library',value:(c:Course)=>detail(c).types.map(kind=>kind.charAt(0).toUpperCase()+kind.slice(1)).join(' · ')||'Syllabus in preparation'},
        ];
        const columns={flexDirection:width>=340?'row':'column',gap:8} as const;
        return <><View style={[S.wrap,{justifyContent:'space-between'}]}><View style={{flex:1,minWidth:130,gap:5}}><Badge warm>SIDE-BY-SIDE</Badge><Txt size={13} tone={C.muted}>{comparison.length+' of 2 courses selected'}</Txt></View>
          <Btn label="Reset" kind="outline" icon="restart-alt" onPress={()=>choose([])} />
        </View>
        <Chips rail items={courses.map(c=>({id:c.id,title:c.title}))} selected={chosen} onSelect={toggleCourse} />
        {comparison.length?<><View style={columns}>{comparison.map(c=><View key={c.id} style={{flexGrow:1,flexBasis:width>=340?0:'auto',minWidth:0}}>
            <Card style={{flex:1,padding:9}}>
              <View><Cover course={c} height={92} /><View style={{position:'absolute',right:4,top:4}}><IconBtn name="close" label={'Remove '+c.title} onPress={()=>toggleCourse(c.id)} /></View></View>
              <Txt size={11} tone={C.muted}>{trainer(c)}</Txt><Txt size={14} weight="bold">{c.title}</Txt><Txt size={16} weight="heavy" tone={c.price?C.purple:C.orangeInk} style={{marginTop:"auto"}}>{money(c.price)}</Txt>
            </Card>
          </View>)}</View>
          <Card>{comparisons.map(group=><View key={group.title} style={{gap:5}}>
            <View style={S.row}><Icon name={group.icon} size={15} /><Txt size={11} weight="interBold">{group.title.toUpperCase()}</Txt></View>
            <View style={columns}>{comparison.map((c,i)=><View key={c.id} style={{flexGrow:1,flexBasis:width>=340?0:'auto',minWidth:0,backgroundColor:i===0?C.pale:C.warm,borderRadius:8,padding:9}}>
              <Txt size={12} weight="semi">{group.value(c)}</Txt>
            </View>)}</View>
          </View>)}</Card>
          <Card style={{backgroundColor:C.pale}}><Txt size={11} weight="interBold">READY TO MAKE A CHOICE?</Txt>
            {comparison.map(c=><Btn key={c.id} label={'View '+c.title} kind={c.price?'orange':'outline'} onPress={()=>go('course',{id:c.id})} />)}
          </Card></>:<Empty title="Choose courses to compare" />}
        </>;
      }
      if(screen==='instructor-public'){
        const trainerId=params.id;
        const person=people.find(p=>p.id===trainerId&&p.role==='instructor');
        const published=courses.filter(c=>c.instructor_id===trainerId);
        const reviews=ratings.filter(r=>published.some(c=>c.id===r.course_id));
        return person?<><GradientPanel tone="soft"><View style={{alignItems:'center',gap:8}}><View style={{borderRadius:48,padding:4,backgroundColor:C.card}}><Avatar person={person} size={86} /></View><Badge warm>INSTRUCTOR</Badge><Title>{person.name}</Title>
          <View style={S.wrap}>{[[published.length,'Courses'],[reviews.length,'Reviews'],[reviews.length?(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1):'—','Rating']].map(([value,label])=><View key={label} style={{flexGrow:1,flexBasis:74,padding:7,borderRadius:8,backgroundColor:C.pale,alignItems:'center'}}>
            <Txt size={18} weight="bold" tone={C.purple}>{value}</Txt><Txt size={10} tone={C.muted}>{label}</Txt>
          </View>)}</View></View></GradientPanel>
          <Card><Section title="Biography & Teaching Philosophy" icon="school" />{person.bio?<Txt tone={C.muted}>{person.bio}</Txt>:null}
            <View style={S.wrap}>{groups.filter(g=>published.some(c=>c.category_id===g.id)).map(g=><Badge key={g.id}>{g.title}</Badge>)}</View>
          </Card>
          <Section title={'Courses by '+person.name} />
          {published.map(c=><CourseTile key={c.id} compact course={c} action={courseRating(c.id).count?<Txt size={11} tone={C.orangeInk}>{'★ '+courseRating(c.id).value.toFixed(1)+' · '+courseRating(c.id).count+' reviews'}</Txt>:undefined} />)}</>:<Empty title="Instructor unavailable" />;
      }
      if(searching||results)return <>
        <View style={S.row}>
          <View style={{flex:1,minWidth:0}}><Field placeholder="Search courses, skills, instructors…" icon="search" value={query} onChangeText={setQuery} returnKeyType="search" onSubmitEditing={()=>go('search-results',filters,true)} /></View>
          {query?<IconBtn label="Clear search" name="close" onPress={()=>setQuery('')} />:null}
          <IconBtn label="Filters" name="tune" filled={activeCount>0} onPress={()=>go('filters',filters)} />
        </View>
        {results?<><Chips rail items={sorts.map(v=>({id:v,title:v==='Recommended'?'Most Relevant':v}))} selected={sort} onSelect={setSort} />
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={11} weight="interBold">{'SHOWING '+matches.length+' COURSES'}</Txt>{activeCount?<Badge warm>{activeCount+' filters active'}</Badge>:null}</View>
        </>:<Chips rail items={items} selected={category} onSelect={setCategory} />}
        {searching&&query.trim()&&matches.length?<Card><Section title="Suggestions" icon="search" />
          {matches.slice(0,3).map(c=><Row key={c.id} title={c.title} sub={trainer(c)} icon="search" onPress={()=>go('course',{id:c.id})} />)}
          <Btn label="Show all results" kind="text" onPress={()=>go('search-results',filters,true)} />
        </Card>:null}
        {searching&&!query.trim()?<Section title="Trending Searches" icon="local-fire-department" />:null}
        {matches.length?matches.map((c,index)=>{
          const rating=courseRating(c.id);
          const facts=detail(c);
          if(searching)return <Card key={c.id}><Row title={c.title} sub={trainer(c)} icon={index===0?'local-fire-department':'search'} onPress={()=>go('course',{id:c.id})} /></Card>;
          return <Card key={c.id} style={{gap:0,padding:0,overflow:'hidden'}}>
            <Pressable accessibilityRole="button" onPress={()=>go('course',{id:c.id})} style={[S.row,{alignItems:'flex-start',padding:10,gap:8}]}>
              <View style={{width:width>=365?102:76}}><Cover course={c} height={86} /></View>
              <View style={{flex:1,minWidth:0,gap:4}}><Badge>{c.level}</Badge><Txt size={14} weight="bold">{c.title}</Txt>
                <Txt size={11} tone={C.muted}>{trainer(c)}</Txt><Txt size={11} tone={C.orangeInk}>{rating.count?'★ '+rating.value.toFixed(1)+' · '+rating.count+' reviews':facts.count+' lessons'}</Txt>
              </View>
            </Pressable>
            <View style={[S.wrap,{justifyContent:'space-between',backgroundColor:C.pale,paddingHorizontal:10}]}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{checked:chosen.includes(c.id)}} onPress={()=>toggleCourse(c.id)} style={[S.row,{minHeight:42}]}>
                <Icon name={chosen.includes(c.id)?'check-box':'check-box-outline-blank'} size={17} /><Txt size={12}>Compare</Txt>
              </Pressable><Txt size={15} weight="heavy" tone={c.price?C.purple:C.orangeInk}>{money(c.price)}</Txt>
            </View>
          </Card>;
        }):<Empty title="No courses match" body="Try a different topic or clear your filters." icon="search" />}
      </>;
      const forYou=courses.filter(c=>c.category_id===preferences?.interests[0]);
      return <>
        <SearchTrigger label="Search courses, skills, instructors…" onPress={()=>go('search')} />
        <Chips rail items={items} selected="all" onSelect={id=>id==='all'?go('categories'):go('search-results',{category:id})} />
        <Section title="Trending Now" action="See all" onPress={()=>go('search-results')} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,alignItems:'stretch'}}>
          {courses.slice(0,4).map(c=><Pressable accessibilityRole="button" key={c.id} onPress={()=>go('course',{id:c.id})}
            style={{width:Math.min(260,width-68),backgroundColor:C.card,borderRadius:13,overflow:'hidden'}}>
            <View style={{position:'relative'}}><Cover course={c} height={141} /><View style={{position:'absolute',left:10,top:10}}><Badge>{c.level}</Badge></View></View>
            <View style={{padding:12,gap:8}}>
              <Txt size={15} weight="bold">{c.title}</Txt>
              <View style={S.row}><Avatar size={22} person={people.find(x=>x.id===c.instructor_id)} /><Txt size={12} style={S.flexText} tone={C.muted}>{trainer(c)}</Txt></View>
              <Txt size={14} weight="bold" tone={C.purple}>{money(c.price)}</Txt>
            </View>
          </Pressable>)}
        </ScrollView>
        <View style={{gap:2}}><Section title="New Releases" action="Explore all" onPress={()=>go('search-results',{sort:'Newest'})} />
          <Txt size={11} tone={C.muted}>Recently added courses</Txt>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,alignItems:'stretch'}}>
          {[...courses].reverse().slice(0,2).map(c=><Pressable key={c.id} accessibilityRole="button" onPress={()=>go('course',{id:c.id})}
            style={{width:Math.min(236,width-74),backgroundColor:C.card,borderRadius:12,padding:12,gap:8}}>
            <View style={[S.iconBox,{backgroundColor:C.blue}]}><Icon name={c.category_id==='english'?'track-english':'track-python'} /></View>
            <Badge warm>NEW RELEASE</Badge><Txt size={15} weight="bold">{c.title}</Txt>
            <Txt size={12} tone={C.muted}>{trainer(c)}</Txt><Txt size={13} weight="bold" tone={C.purple}>{money(c.price)}</Txt>
          </Pressable>)}
        </ScrollView>
        <View style={{gap:2}}><Section title="Tailored for You" action="More" onPress={()=>go('recommendations')} />
          <Txt size={11} tone={C.muted}>Based on your learning goals and interests</Txt>
        </View>
        {forYou.length?forYou.map(c=><CourseTile key={c.id} compact course={c} instructor={trainer(c)} />):<Empty title="No courses in your main interest yet" />}
        <Section title="Top Instructors" />
        {people.filter(p=>p.role==='instructor').map(p=><Card key={p.id}><View style={S.row}><Avatar person={p} /><View style={{flex:1}}><Row title={p.name} sub={p.bio} onPress={()=>go('instructor-public',{id:p.id})} /></View></View></Card>)}
        <Section title="Curated Collections" />
        {groups.filter(g=>courses.some(c=>c.category_id===g.id)).map(g=><Pressable accessibilityRole="button" key={g.id} onPress={()=>go('search-results',{category:g.id})}>
          <GradientPanel tone={g.id==='english'?'warm':'brand'}>
            <View style={S.between}><Badge warm={g.id==='english'}>{g.title.toUpperCase()}</Badge>
              <Icon name={g.id==='english'?'track-english':'track-python'} color={C.card} /></View>
            <Txt size={18} weight="bold" tone={C.card}>{g.id==='english'?'Everyday English Fluency':'Practical Python Track'}</Txt>
            <Txt size={12} weight="semi" tone={C.card}>Explore track →</Txt>
          </GradientPanel>
        </Pressable>)}
      </>;
    })()}</State>
  </Screen>;
}
const lessonIcons={video:'play-circle-outline',audio:'headphones',reading:'article',slides:'slideshow'};
export function CourseScreen({screen,id,lessonId}:{screen:string;id:string;lessonId?:string}) {
  const auth=useAuth(), me=auth.profile!.id;
  const state=useCourse(id,me);
  const action=useAction();
  const [rating,setRating]=useState('5');
  const [review,setReview]=useState('');
  const [reviewFilter,setReviewFilter]=useState('All');
  const [collapsed,setCollapsed]=useState<string[]>([]);
  const data=state.data;
  const titles:Record<string,string>={course:'Course Details',syllabus:'Course Syllabus',reviews:'Course Reviews',playlist:'Lesson Playlist'};
  const learn=()=>go('syllabus',{id});
  const owned=!!data?.owned;
  const syllabus=screen==='syllabus';
  const playlistLesson=screen==='playlist'&&data
    ? data.lessons.find(l=>l.id===lessonId&&(owned||l.preview))??data.lessons.find(l=>(owned||l.preview)&&!data.completions.some(c=>c.lesson_id===l.id))??data.lessons.find(l=>owned||l.preview)
    : undefined;
  return <Screen title={titles[screen]} tabContext={auth.profile?.role==='learner'?(screen==='playlist'||syllabus?'my-courses':'explore'):undefined} footer={screen==='course'&&data?<View style={[S.wrap,{justifyContent:'space-between'}]}>
    <View style={{flexGrow:1,flexShrink:1,flexBasis:120,minWidth:0}}><Txt size={10} weight="inter">COURSE FEE</Txt><Txt size={20} weight="bold">{money(data.course.price)}</Txt></View>
    <Btn label={owned?'Continue learning':data.course.price?'Enroll now':'Enroll for free'} icon="arrow-forward" onPress={()=>owned?learn():go('checkout',{id})} />
  </View>:syllabus&&data?<View style={[S.wrap,{alignItems:'center',justifyContent:'space-between'}]}>
    <View style={{flexGrow:1,flexBasis:120}}><Txt size={10} weight="inter" tone={C.muted}>YOUR LEARNING PATH</Txt><Txt weight="bold">Choose a lesson</Txt></View>
    <Btn label="View Course" icon="arrow-forward" onPress={()=>go('course',{id},true)} />
  </View>:playlistLesson?<Btn label="Resume Current Lesson" icon="play-arrow" onPress={()=>go('lesson',{id:playlistLesson.id,mode:owned?'':'preview'})} />:undefined}>
    <State state={state}>{data?(()=>{
      const {course,modules,lessons,completions,reviews,exercises,assignments,profiles,saved}=data;
      const person=profiles.find(p=>p.id===course.instructor_id);
      const preview=lessons.find(l=>l.preview);
      const completion=new Set(completions.map(r=>r.lesson_id));
      if(screen==='reviews'){
        const mine=reviews.find(r=>r.user_id===me);
        const distribution=[5,4,3,2,1].map(stars=>({stars,count:reviews.filter(r=>r.rating===stars).length}));
        const selected=reviewFilter==='All'?reviews:reviews.filter(r=>r.rating===Number(reviewFilter));
        const average=reviews.length?(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1):'—';
        return <>
          <Card raised><Badge>VERIFIED STUDENT FEEDBACK</Badge>
            <View style={[S.wrap,{alignItems:'stretch'}]}>
              <View style={{flexGrow:1,flexBasis:102,backgroundColor:C.pale,borderRadius:10,padding:12,alignItems:'center',justifyContent:'center',gap:4}}>
                <Txt size={31} weight="heavy" tone={C.purple}>{average}</Txt><Txt size={13} tone={C.orangeInk}>★★★★★</Txt>
                <Txt size={11} tone={C.muted}>{reviews.length+' ratings'}</Txt>
                {reviews.length?<Txt size={10} tone={C.green}>{percent(reviews.filter(r=>r.rating>=4).length,reviews.length)+'% positive'}</Txt>:null}
              </View>
              <View style={{flexGrow:2,flexBasis:152,alignSelf:'center',gap:5}}>
                {distribution.map(row=><View key={row.stars} style={S.row}><Txt size={11} weight="bold">{row.stars}</Txt>
                  <View style={{flex:1}}><Bar value={percent(row.count,reviews.length)} /></View>
                  <Txt tone={C.muted} size={11}>{percent(row.count,reviews.length)}%</Txt>
                </View>)}
              </View>
            </View>
          </Card>
          <Chips rail items={[{id:'All',title:'All ('+reviews.length+')'},...distribution.map(row=>({id:String(row.stars),title:row.stars+' Stars ('+row.count+')'}))]} selected={reviewFilter} onSelect={setReviewFilter} />
          {owned&&!mine?<Card><View style={S.between}><Section title="Share Your Experience" icon="rate-review" /><Badge warm>Your feedback</Badge></View>
            <Txt size={12} tone={C.muted}>Help fellow learners make informed choices.</Txt>
            <View style={{backgroundColor:C.pale,borderRadius:10,padding:8,gap:6}}>
              <Txt size={11} weight="bold">Your Rating</Txt><Chips items={['1','2','3','4','5'].map(i=>({id:i,title:i+' ★'}))} selected={rating} onSelect={setRating} />
            </View>
            <Field label="Your review" multiline value={review} onChangeText={setReview} maxLength={1200} />
            <Btn label="Submit review" icon="send" disabled={!review.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
              await read(db.from('reviews').insert({course_id:id,rating:Number(rating),body:review.trim()}));setReview('');await state.refresh();
            })} /><ErrorText>{action.error}</ErrorText>
          </Card>:null}
          <View style={S.between}><Section title="Learner Reviews" /><Badge>{selected.length}</Badge></View>
          {selected.length?selected.map(r=>{
            const author=profiles.find(p=>p.id===r.user_id);
            return <Card key={r.user_id}>
              <View style={[S.row,{alignItems:'flex-start'}]}><Avatar person={author} size={38} />
                <View style={{flex:1,minWidth:0,gap:3}}><View style={[S.wrap,{justifyContent:'space-between'}]}>
                  <Txt weight="bold" style={S.flexText}>{author?.name??'Learner'}</Txt><Txt size={12} tone={C.orangeInk}>{'★'.repeat(r.rating)}</Txt>
                </View><Txt size={11} tone={C.muted}>{dateTime(r.created_at)}</Txt></View>
              </View>
              <Txt>{r.body}</Txt>{r.reply?<View style={{backgroundColor:C.pale,borderRadius:8,padding:9,gap:4}}><Txt size={12} weight="bold">Instructor reply</Txt><Txt size={12}>{r.reply}</Txt></View>:null}
            </Card>;
          }):<Empty title="No reviews in this view" />}
          <Btn label="Course Overview" icon="arrow-back" kind="outline" onPress={()=>go('course',{id},true)} />
        </>;
      }
      if(screen==='playlist'){
        const queue=lessons.filter(l=>l.id!==playlistLesson?.id);
        const upcoming=queue.filter(l=>!completion.has(l.id));
        const completed=queue.filter(l=>completion.has(l.id));
        return <>
          <Section title="Queue Manager" icon="playlist-play" />
          {playlistLesson?<Card raised><Badge warm>CURRENT LESSON</Badge>
            <View style={[S.row,{alignItems:'flex-start'}]}><View style={{width:66}}><Cover course={course} height={59} /></View>
              <View style={{flex:1,minWidth:0,gap:5}}><Txt weight="bold">{playlistLesson.title}</Txt>
                <Txt size={11} tone={C.muted}>{playlistLesson.minutes+' min · '+playlistLesson.kind}</Txt>
                <Bar value={completion.has(playlistLesson.id)?100:0} />
              </View>
            </View>
          </Card>:<Empty title="No playable lessons" />}
          {[{label:'Up Next in Queue',rows:upcoming},{label:'Completed Lessons',rows:completed}].map(({label,rows})=>{
            if(!rows.length)return null;
            return <View key={label} style={S.stack}>
              <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt weight="bold">{label}</Txt><Badge>{rows.length+' items · '+rows.reduce((sum,l)=>sum+l.minutes,0)+' min'}</Badge></View>
              {rows.map(l=>{
                const accessible=owned||l.preview;
                const module=modules.find(m=>m.id===l.module_id);
                return <Card key={l.id}><Row title={l.title} sub={(module?module.title+' · ':'')+l.minutes+' min · '+l.kind} icon={accessible?lessonIcons[l.kind]:'lock-outline'}
                  onPress={accessible?()=>go('lesson',{id:l.id,mode:owned?'':'preview'}):undefined}
                  trailing={completion.has(l.id)?<Badge tone="green">Done</Badge>:l.preview&&!owned?<Badge>Preview</Badge>:undefined} />
                </Card>;
              })}
            </View>;
          })}
        </>;
      }
      if(syllabus){
        const duration=lessons.reduce((sum,lesson)=>sum+lesson.minutes,0);
        const completed=lessons.filter(lesson=>completion.has(lesson.id)).length;
        return <>
          <Card raised>
            <View style={S.row}><View style={S.flexColumn}><Badge>CURRICULUM OUTLINE</Badge><Title size={21}>{course.title}</Title></View><View style={S.iconBox}><Icon name="menu-book" /></View></View>
            <View style={S.wrap}><Badge>{modules.length+' Chapters'}</Badge><Badge>{lessons.length+' Lessons'}</Badge><Badge>{duration+' min total'}</Badge></View>
            {owned?<View style={{borderRadius:9,backgroundColor:C.pale,padding:10,gap:7}}>
              <View style={S.wrap}><Txt style={S.flexText} weight="bold" size={12}>Course Progress</Txt><Txt size={12}>{`${completed}/${lessons.length} complete (${percent(completed,lessons.length)}%)`}</Txt></View>
              <Bar value={percent(completed,lessons.length)} />
            </View>:null}
            {modules.length?<Section title="Syllabus Breakdown" action={collapsed.length===modules.length?'Expand all':'Collapse all'} onPress={()=>setCollapsed(collapsed.length===modules.length?[]:modules.map(module=>module.id))} />:null}
          </Card>
          {modules.length?modules.map((module,index)=>{
            const items=lessons.filter(lesson=>lesson.module_id===module.id);
            const expanded=!collapsed.includes(module.id);
            return <Card key={module.id}>
              <Pressable accessibilityRole="button" accessibilityState={{expanded}} style={S.row}
                onPress={()=>setCollapsed(old=>old.includes(module.id)?old.filter(item=>item!==module.id):[...old,module.id])}>
                <View style={[S.choiceMark,expanded&&{backgroundColor:C.accent}]}><Txt size={12} weight="interBold" tone={expanded?C.card:C.purple}>{index+1}</Txt></View>
                <View style={S.flexColumn}><Txt size={15} weight="bold">{module.title}</Txt><Txt tone={C.muted} size={11}>{items.length} lessons</Txt></View>
                <Icon name={expanded?'expand-less':'expand-more'} />
              </Pressable>
              {expanded?items.map((lesson,lessonIndex)=>{
                const done=completion.has(lesson.id);
                const access=owned||lesson.preview||auth.profile?.id===course.instructor_id;
                return <View key={lesson.id} style={{backgroundColor:done||!access?C.pale:C.card,borderColor:C.line,borderWidth:1,borderRadius:9,paddingHorizontal:8}}>
                  <Row title={`${index+1}.${lessonIndex+1} ${lesson.title}`} sub={`${lesson.kind[0].toUpperCase()+lesson.kind.slice(1)} · ${lesson.minutes} min`} icon={access?lessonIcons[lesson.kind]:'lock-outline'}
                    trailing={<Badge warm={!done&&access} tone={done?'green':'neutral'}>{done?'Done':lesson.preview&&!owned?'Preview':access?'Open':'Locked'}</Badge>}
                    onPress={access?()=>go('lesson',{id:lesson.id,mode:owned?'':'preview'}):undefined} />
                </View>;
              }):null}
              {!items.length?<Txt tone={C.muted}>No lessons in this chapter yet.</Txt>:null}
            </Card>;
          }):<Empty title="The syllabus is being prepared" />}
          {exercises.length?<View style={S.stack}><Section title="Practice and Assessment" />
            <Txt size={12} tone={C.muted}>Explore practice activities alongside your required lessons.</Txt>
            {exercises.map(exercise=><Btn key={exercise.id} label={exercise.title} icon="quiz" kind="outline" onPress={()=>go('exercise',{id:exercise.id})} />)}
          </View>:null}
          {assignments.length?<Card><Section title="Assignments" />{assignments.map(assignment=><Row key={assignment.id} title={assignment.title} sub={`Due ${dateTime(assignment.due_at)} GMT+7`} icon="assignment" onPress={()=>go('assignment',{id:assignment.id})} />)}</Card>:null}
        </>;
      }
      return <>
        <View style={{borderRadius:16,overflow:'hidden'}}>
          <Cover course={course} height={202} />
          {preview?<Pressable accessibilityRole="button" accessibilityLabel="Preview lesson" onPress={()=>go('lesson',{id:preview.id,mode:'preview'})}
            style={{position:'absolute',top:0,bottom:0,left:0,right:0}}>
            <LinearGradient colors={['#151c2720','#151c2790']} style={{flex:1,alignItems:'center',justifyContent:'center',gap:5}}>
              <View style={[S.iconButton,{width:56,height:56,backgroundColor:C.orange}]}><Icon name="play-arrow" size={28} color={C.card} /></View>
              <Txt weight="bold" tone={C.card}>Preview Lesson</Txt>
            </LinearGradient>
          </Pressable>:null}
        </View>
        <View style={S.wrap}><Badge>{course.level.toUpperCase()}</Badge><Badge warm>{reviews.length?`★ ${(reviews.reduce((sum,r)=>sum+r.rating,0)/reviews.length).toFixed(1)}`:'NEW COURSE'}</Badge></View>
        <Title size={26} sub={course.subtitle}>{course.title}</Title><Txt tone={C.muted}>{course.summary}</Txt>
        <Card><View style={S.row}><Avatar person={person} /><View style={{flex:1,minWidth:0}}><Row title={person?.name??'Instructor'} sub="Course instructor" onPress={()=>go('instructor-public',{id:course.instructor_id})} /></View></View></Card>
        <View style={S.wrap}><Badge tone="neutral">{`${lessons.length} lessons`}</Badge><Badge tone="neutral">{`${lessons.reduce((sum,l)=>sum+l.minutes,0)} min`}</Badge><Badge tone="neutral">Demo certificate</Badge></View>
        {owned?<Card><Row title="Your progress" sub={`${completion.size} of ${lessons.length} lessons complete`} icon="insights" onPress={()=>go('progress',{id})} /></Card>:null}
        <Chips rail items={[{id:'course',title:'Overview'},{id:'syllabus',title:'Syllabus'},{id:'reviews',title:`Reviews (${reviews.length})`}]} selected="course" onSelect={target=>{if(target!=='course')go(target,{id});}} />
        {course.audience||course.outcomes?<Card>{course.audience?<><Section title="Who should enroll" /><Txt tone={C.muted}>{course.audience}</Txt></>:null}{course.outcomes?<><Section title="What you’ll learn" icon="insights" />
          {course.outcomes.split(/\n+/).filter(Boolean).map((outcome,i)=><View key={i} style={[S.row,{alignItems:'flex-start',gap:8}]}>
            <Icon name="check-circle" size={16} color={C.accent} /><Txt tone={C.muted} style={{flex:1,minWidth:0}}>{outcome}</Txt>
          </View>)}</>:null}</Card>:null}

        <Card><Section title="Included in this course" />
          <View style={S.wrap}>
            <View style={{flexGrow:1,flexBasis:120,borderRadius:9,backgroundColor:C.pale,paddingHorizontal:8}}><Row title={lessons.length+' lessons'} icon="menu-book" onPress={learn} /></View>
            {lessons.some(lesson=>lesson.kind==='video')?<View style={{flexGrow:1,flexBasis:120,borderRadius:9,backgroundColor:C.pale,paddingHorizontal:8}}><Row title="On-demand video" icon="play-lesson" /></View>:null}
            {exercises.length?<View style={{flexGrow:1,flexBasis:120,borderRadius:9,backgroundColor:C.pale,paddingHorizontal:8}}><Row title="Practice quizzes" icon="quiz" /></View>:null}
            <View style={{flexGrow:1,flexBasis:120,borderRadius:9,backgroundColor:C.pale,paddingHorizontal:8}}><Row title="Completion certificate" icon="workspace-premium" /></View>
          </View>
        </Card>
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
