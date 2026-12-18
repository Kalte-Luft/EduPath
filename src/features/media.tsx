import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import { db, read, useAction, useData } from './data';
import { clock, Course, Lesson, Material, dateTime, money, youtubeId } from './model';
import { useAuth } from './session';
import { Badge, Bar, Btn, C, Card, Chips, Empty, ErrorText, Field, GradientPanel, Icon, IconBtn, Row, S, ScoreRing, Screen, Section, State, Title, Txt, go } from './ui';

const audioBars=[17,25,41,32,22,49,38,61,42,55,40,62,47,29,16,27,31,46,28,39,20,34,16,23];
const bundledAudio:Record<string,number> = {
  introductions:require('../../assets/audio/introductions.mp3'),
  routine:require('../../assets/audio/routine.mp3'),
};
export function AudioCard({source, title, update}:{source:string|number|null|undefined;title:string;update?:(time:number)=>void}) {
  const player=useAudioPlayer(source??null,{updateInterval:500});
  const status=useAudioPlayerStatus(player);
  const [rate,setRate]=useState(1);
  useEffect(()=>{update?.(status.currentTime??0);},[status.currentTime,update]);
  if(!source)return <Empty title="Audio unavailable" body="You can read the transcript below." icon="headphones" />;
  return <Card raised>
    <GradientPanel tone="soft"><View style={S.between}><Txt weight="interBold" size={11} tone={C.purple}>{title.toUpperCase()}</Txt><Badge tone="neutral">AUDIO</Badge></View>
      <View style={{height:64,flexDirection:'row',alignItems:'flex-end',gap:3}} importantForAccessibility="no">
        {audioBars.map((h,i)=><View key={i} style={{flex:1,height:h,borderRadius:4,
          backgroundColor:status.duration>0&&i/audioBars.length<=status.currentTime/status.duration?(i>13?C.orange:C.accent):C.line}} />)}
      </View>
    </GradientPanel>
    <Bar value={status.duration ? (status.currentTime/status.duration)*100 : 0} />
    <View style={S.between}><Txt size={12} weight="inter">{clock(status.currentTime||0)}</Txt><Txt size={12} weight="inter">{clock(status.duration||0)}</Txt></View>
    <View style={[S.wrap,{justifyContent:'center'}]}>
      <IconBtn name="replay-10" label="Back ten seconds" onPress={()=>void player.seekTo(Math.max(0,(status.currentTime||0)-10))} />
      <IconBtn name={status.playing?'pause':'play-arrow'} label={status.playing?'Pause audio':'Play audio'} filled onPress={()=>{
        if(status.playing)player.pause();else{if(status.didJustFinish||status.currentTime>=status.duration)void player.seekTo(0);player.play();}
      }} />
      <IconBtn name="forward-10" label="Forward ten seconds" onPress={()=>void player.seekTo(Math.min(status.duration||0,(status.currentTime||0)+10))} />
      <Btn kind="text" label={`${rate}×`} onPress={()=>{const next=rate===1?1.25:rate===1.25?1.5:1;setRate(next);player.setPlaybackRate(next);}} />
    </View>
    <View style={[S.wrap,{justifyContent:'center'}]}><Badge tone="neutral">{rate+'× playback'}</Badge>{status.isLoaded?<Badge tone="neutral">Lesson Audio</Badge>:null}</View>
    {!status.isLoaded?<Txt size={12} tone={C.muted}>Audio is loading. The transcript is available below.</Txt>:null}
  </Card>;
}
export function PromptAudio({source}:{source?:string|null}) {
  return <AudioCard source={source ? bundledAudio[source]??(/^https:\/\//.test(source)?source:undefined) : undefined} title="Listen to the example" />;
}

const origin='https://kyankpfoparmuufgdabl.supabase.co';
function Video({url, update, seek}:{url:string|null;update:(value:number)=>void;seek:{seconds:number;id:number}|null}) {
  const id=youtubeId(url);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState(false);
  const [revision,setRevision]=useState(0);
  const web=useRef<WebView<object>>(null);
  useEffect(()=>{
    if(seek&&ready)web.current?.injectJavaScript(`window.eduSeek?.(${Math.max(0,Math.floor(seek.seconds))}); true;`);
  },[seek,ready]);
  const action=useAction();
  useEffect(()=>{
    const timeout=setTimeout(()=>setError(true),16000);
    if(ready)clearTimeout(timeout);
    return()=>clearTimeout(timeout);
  },[id,revision,ready]);
  const html=`<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body,#player{margin:0;width:100%;height:100%;background:#151c27}</style></head><body><div id="player"></div><script>
  let yt; window.eduSeek = (time) => { if (yt) yt.seekTo(time,true); };
  function notify(value) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(value)); }
  function onYouTubeIframeAPIReady() {
    yt = new YT.Player('player',{videoId:'${id}',width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,origin:'${origin}'},
      events:{onReady:function(){notify({ready:true});setInterval(function(){notify({seconds:yt.getCurrentTime()});},600);},onError:function(){notify({error:true});}}});
  }</script><script src="https://www.youtube.com/iframe_api"></script></body></html>`;
  const source=useMemo(()=>({html,baseUrl:origin}),[html]);
  if(!id)return <Empty title="Video unavailable" body="Read the lesson notes or open the playlist." icon="videocam-off" />;
  const receive=(event:WebViewMessageEvent)=>{
    try {
      const payload=JSON.parse(event.nativeEvent.data);
      if(payload.ready)setReady(true);
      if(payload.error)setError(true);
      if(typeof payload.seconds==='number'&&Number.isFinite(payload.seconds))update(Math.max(0,payload.seconds));
    }catch{return;}
  };
  return <View style={S.smallGap}>
    {!error?<View style={{aspectRatio:16/9,backgroundColor:C.ink,borderRadius:12,overflow:'hidden'}}>
      <WebView<object> ref={web} key={revision} source={source} javaScriptEnabled allowsFullscreenVideo
        allowsInlineMediaPlayback mediaPlaybackRequiresUserAction originWhitelist={['https://*','about:blank']}
        onShouldStartLoadWithRequest={request=>{
          if(!request.isTopFrame)return true;
          return request.url===origin||request.url===origin+'/'||request.url==='about:blank';
        }}
        onMessage={receive} onError={()=>setError(true)} onHttpError={e=>{if(e.nativeEvent.statusCode>=400&&e.nativeEvent.url===origin)setError(true);}}
        style={{backgroundColor:C.ink}} />
    </View>:<Empty title="Embedded video could not play" body="Try again or open the same lesson video on YouTube." icon="videocam-off" />}
    {error?<Btn label="Retry player" kind="outline" onPress={()=>{setReady(false);setError(false);setRevision(n=>n+1);}} />:null}
    <Btn label="Open in YouTube" kind="text" icon="open-in-new" onPress={()=>void action.run(async()=>{await Linking.openURL(`https://www.youtube.com/watch?v=${id}`);})} />
    <ErrorText>{action.error}</ErrorText>
  </View>;
}

type Note={id:string;seconds:number;body:string;created_at:string};
const titles:Record<string,string>={video:'Video Player',audio:'Audio Lesson',reading:'Reading Lesson',slides:'Slide Viewer'};
export function LessonScreen({id,mode}:{id:string;mode?:string}) {
  const {profile}=useAuth();
  const me=profile!.id;
  const [time,setTime]=useState(0);
  const [note,setNote]=useState('');
  const [seek,setSeek]=useState<{seconds:number;id:number}|null>(null);
  const [slide,setSlide]=useState(0);
  const [tab,setTab]=useState(mode==='notes'?'notes':'transcript');
  const [focus,setFocus]=useState(mode==='focus');
  const action=useAction();
  const state=useData(async()=>{
    if(!id)return null;
    const [lesson,material,notes,resources]=await Promise.all([
      read<Lesson|null>(db.from('lessons').select('*').eq('id',id).maybeSingle()),
      read<Material|null>(db.from('lesson_materials').select('*').eq('lesson_id',id).maybeSingle()),
      read<Note[]>(db.from('notes').select('id,seconds,body,created_at').eq('lesson_id',id).eq('user_id',me).order('created_at')),
      read<{id:string;title:string;url:string}[]>(db.from('lesson_resources').select('id,title,url').eq('lesson_id',id).order('title')),
    ]);
    if(!lesson)return null;
    const [course,owned,done,sequence,exercises]=await Promise.all([
      read<Course|null>(db.from('courses').select('*').eq('id',lesson.course_id).maybeSingle()),
      read<{course_id:string}|null>(db.from('enrollments').select('course_id').eq('course_id',lesson.course_id).eq('user_id',me).maybeSingle()),
      read<{lesson_id:string}|null>(db.from('completions').select('lesson_id').eq('lesson_id',id).eq('user_id',me).maybeSingle()),
      read<Lesson[]>(db.from('lessons').select('*').eq('course_id',lesson.course_id).order('position')),
      read<{id:string;title:string}[]>(db.from('exercises').select('id,title').eq('course_id',lesson.course_id)),
    ]);
    return {lesson,material,notes,resources,course,owned,done,sequence,exercises};
  },[id,me]);
  const d=state.data;
  const complete=()=>void action.run(async()=>{
    if(!d?.owned)return;
    await read(db.from('completions').upsert({course_id:d.lesson.course_id,lesson_id:id},{onConflict:'user_id,lesson_id',ignoreDuplicates:true}));
    await state.refresh();
  });
  const next=d?.sequence.find(l=>l.position>(d?.lesson.position??0));
  const previewMode=mode==='preview';
  const saveNote=()=>void action.run(async()=>{
    await read(db.from('notes').insert({lesson_id:id,seconds:Math.floor(time),body:note.trim()}));
    setNote('');
    await state.refresh();
  });
  return <Screen tabContext={!focus&&profile?.role==='learner'?(previewMode?'explore':'my-courses'):undefined} title={focus?'Focus Study Mode':mode==='preview'?'Lesson Preview':d?titles[d.lesson.kind]:'Lesson'}
    tools={d?<IconBtn name={focus?'fullscreen-exit':'fullscreen'} label={focus?'Exit focus':'Focus mode'} onPress={()=>setFocus(f=>!f)} />:undefined}
    footer={d?.material&&tab==='notes'&&!focus?<><ErrorText>{action.error}</ErrorText>
      <View style={[S.wrap,{alignItems:'flex-end'}]}><View style={{flexGrow:1,flexBasis:185}}>
        <Field label={`Capture a thought at ${clock(time)}`} value={note} onChangeText={setNote} multiline maxLength={2000} style={{minHeight:48,maxHeight:110}} />
      </View><Btn label="Add Note" icon="add" kind="purple" disabled={!note.trim()} busy={action.busy} onPress={saveNote} /></View>
    </>:d?.owned&&d.material&&!focus?<><ErrorText>{action.error}</ErrorText><Btn label={d.done?(next?'Next lesson':'Back to syllabus'):'Mark lesson complete'} icon={d.done?'arrow-forward':'check'} busy={action.busy}
      onPress={()=>d.done?(next?go('lesson',{id:next.id},true):go('syllabus',{id:d.lesson.course_id},true)):complete()} /></>:undefined}>
    <State state={state}>{d?.material?<>
      {focus?<FocusTimer lesson={d.lesson.title} />:null}
      {previewMode?<View style={[S.wrap,{justifyContent:'space-between'}]}><Badge warm>FREE PREVIEW</Badge><Badge tone="neutral">{d.lesson.minutes+' min lesson'}</Badge></View>:null}
      {!focus&&d.lesson.kind==='audio'?<Card>
        <View style={S.wrap}><Badge>{d.course?.title??'LESSON'}</Badge><Badge tone="neutral">{d.lesson.minutes+' min'}</Badge></View>
        <Title size={21}>{d.lesson.title}</Title>
      </Card>:null}
      {d.lesson.kind==='video'?<Video url={d.material.media_url} update={setTime} seek={seek} />:null}
      {d.lesson.kind==='audio'?<AudioCard source={d.material.media_url??(d.lesson.title==='Introducing yourself'?bundledAudio.introductions:d.lesson.title==='Listening to daily routines'?bundledAudio.routine:undefined)} title="Lesson Audio" update={setTime} />:null}
      {!focus?<>
        {d.lesson.kind==='video'&&d.owned&&!previewMode?<GradientPanel><View style={[S.wrap,{justifyContent:'space-between'}]}>
          <View style={[S.row,{flexGrow:1,flexBasis:146}]}>
            <View style={[S.iconButton,{backgroundColor:C.orange}]}><Icon name={d.done?'check-circle':'play-arrow'} color={C.orangeInk} /></View>
            <View style={{flex:1,minWidth:0,gap:4}}><Txt weight="bold" tone={C.card}>{d.done?'Lesson completed':'Continue this lesson'}</Txt>
              <Txt size={11} tone="#e3dfff">{d.done?'Next activity is ready':'Mark complete when you finish'}</Txt></View>
          </View>
          {d.exercises[0]?<Btn label="Take quiz" icon="arrow-forward" onPress={()=>go('exercise',{id:d.exercises[0].id})} />:null}
        </View></GradientPanel>:null}
        {d.lesson.kind!=='audio'?<View style={{gap:6}}>
          <View style={S.wrap}><Badge>{d.course?.title??'LESSON'}</Badge><Badge tone="neutral">{d.lesson.minutes+' min'}</Badge>{d.done?<Badge tone="green">COMPLETED</Badge>:null}</View>
          <Title size={22}>{d.lesson.title}</Title>
        </View>:null}
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
          <LessonShortcut label="Notes" icon="edit-note" active={tab==='notes'} onPress={()=>setTab('notes')} />
          <LessonShortcut label="Playlist" icon="playlist-play" onPress={()=>go('playlist',{id:d.lesson.course_id,lesson:id})} />
          {d.resources.length?<LessonShortcut label="Resources" icon="folder-open" active={tab==='resources'} onPress={()=>setTab('resources')} />:null}
          <LessonShortcut label="Dictionary" icon="translate" onPress={()=>go('dictionary',{category:d.course?.category_id??''})} />
        </View>
        <Chips items={[{id:'transcript',title:d.lesson.kind==='reading'?'Article':d.lesson.kind==='slides'?'Slide deck':'Transcript'},{id:'notes',title:`Notes (${d.notes.length})`}]} selected={tab} onSelect={setTab} /></>:null}
      {!focus&&tab==='resources'?<Card><Section title="Lesson Resources" />
        {d.resources.map(r=><Row key={r.id} title={r.title} icon="open-in-new" onPress={()=>void action.run(async()=>{await Linking.openURL(r.url);})} />)}
        <ErrorText>{action.error}</ErrorText>
      </Card>:focus||tab!=='notes'?<>
        {d.lesson.kind==='slides'&&d.material.slides.length>0?<><Card raised>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge>{`SLIDE ${slide+1} OF ${d.material.slides.length}`}</Badge><Badge tone="neutral">{d.lesson.minutes+' min lesson'}</Badge></View>
          <View style={{backgroundColor:C.pale,borderRadius:9,padding:12,minHeight:124,justifyContent:'center'}}>
            <Txt size={18} weight="bold">{d.material.slides[slide]}</Txt>
          </View>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Btn label="Previous" kind="outline" icon="chevron-left" disabled={slide===0} onPress={()=>setSlide(i=>i-1)} />
            <Btn label="Next slide" icon="chevron-right" disabled={slide+1>=d.material.slides.length} onPress={()=>setSlide(i=>i+1)} /></View>
        </Card>
        <View style={S.between}><View style={{flex:1,marginRight:8}}><Bar value={100*(slide+1)/d.material.slides.length} /></View>
          <Txt size={11} weight="bold">{Math.round(100*(slide+1)/d.material.slides.length)+'% Viewed'}</Txt>
        </View></>:null}
        <Card style={focus?{paddingVertical:22}:undefined}><Section icon={d.lesson.kind==='reading'?'article':'subtitles'} title={d.lesson.kind==='reading'?'Read the Article':d.lesson.kind==='slides'?'Instructor Commentary':'Lesson Transcript'} />
          {d.material.body.split(/\n\s*\n/).filter(Boolean).map((paragraph,i)=><View key={i}
            style={d.lesson.kind==='reading'&&i===0?{borderLeftColor:C.accent,borderLeftWidth:3,paddingLeft:10}:d.lesson.kind==='slides'||d.lesson.kind==='audio'?{backgroundColor:C.pale,borderRadius:8,padding:9}:undefined}>
            <Txt tone={C.muted} size={d.lesson.kind==='reading'?16:14}>{paragraph}</Txt>
          </View>)}
          {!d.material.body?<Txt tone={C.muted}>No written material is available for this lesson.</Txt>:null}
        </Card>
        {d.lesson.kind==='slides'&&d.material.slides.length>1?<><Section title="Slide Strip Navigator" icon="view-carousel" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7}}>
            {d.material.slides.map((text,i)=><Pressable key={i} accessibilityRole="button" accessibilityLabel={'Slide '+(i+1)} accessibilityState={{selected:slide===i}} onPress={()=>setSlide(i)}
              style={{width:106,minHeight:75,backgroundColor:slide===i?C.soft:C.card,borderColor:slide===i?C.accent:C.line,borderWidth:1,borderRadius:9,padding:8,gap:4}}>
              <Txt size={11} weight="interBold" tone={C.accent}>{String(i+1).padStart(2,'0')}</Txt><Txt size={11} lines={2}>{text}</Txt>
            </Pressable>)}
          </ScrollView>
        </>:null}
      </>:<>
        <View style={S.between}><Section title={d.notes.length+' captured notes'} icon="edit-note" /><Badge>Timeline</Badge></View>
        <Card><Badge>LESSON CONTEXT</Badge><Txt weight="bold">{d.lesson.title}</Txt>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Badge warm>{'At '+clock(time)}</Badge>
            <Btn label={d.lesson.kind==='reading'?'Read Article':'Back to Lesson'} icon="arrow-forward" kind="outline" onPress={()=>setTab('transcript')} />
          </View>
        </Card>
        {d.notes.length?<View style={{marginLeft:6,paddingLeft:14,gap:11,borderLeftWidth:2,borderLeftColor:C.line}}>
          {[...d.notes].sort((a,b)=>a.seconds-b.seconds||a.created_at.localeCompare(b.created_at)).map(n=><View key={n.id}>
            <View style={{position:'absolute',left:-20,top:22,width:10,height:10,borderRadius:5,borderWidth:2,borderColor:C.bg,backgroundColor:C.accent}} />
            <Card><View style={S.between}>{d.lesson.kind==='video'?<Btn label={`Go to ${clock(n.seconds)}`} kind="text" icon="play-arrow" onPress={()=>setSeek({seconds:n.seconds,id:Date.now()})} />:<Badge>{`Timestamp ${clock(n.seconds)}`}</Badge>}
              <IconBtn name="delete-outline" label="Delete note" onPress={()=>void action.run(async()=>{await read(db.from('notes').delete().eq('id',n.id));await state.refresh();})} /></View>
              <Txt>{n.body}</Txt><Txt size={11} tone={C.faint}>{dateTime(n.created_at)}</Txt>
            </Card></View>)}
        </View>:<Empty title="No notes captured yet" body="Add a note to mark a moment in this lesson." />}
      </>}
      {!focus&&d.exercises.length?<Card><Section title="Up Next · Assessments" />
        {d.exercises.map(e=><Row key={e.id} title={e.title} icon="quiz" onPress={()=>go('exercise',{id:e.id})} />)}</Card>:null}
      {!d.owned&&profile?.role==='learner'&&d.course?<Card raised>
        <Badge warm>FREE PREVIEW</Badge><Title size={20}>Unlock Full Course to Continue Learning</Title>
        <Txt tone={C.muted}>{d.course.summary}</Txt>
        <View style={{gap:7}}>{[d.sequence.length+' course lessons',d.exercises.length?d.exercises.length+' practice exercises':null,'Demo completion certificate'].filter(Boolean).map(benefit=><View key={benefit} style={S.row}>
          <Icon name="check-circle" size={16} /><Txt size={12} style={S.flexText}>{benefit}</Txt>
        </View>)}</View>
        <View style={{backgroundColor:C.pale,borderRadius:11,padding:12}}><Txt size={19} weight="heavy">{money(d.course.price)}</Txt><Txt size={12} tone={C.muted}>{d.course.title}</Txt></View>
        <Btn label="View course & enrollment" icon="arrow-forward" onPress={()=>go('course',{id:d.lesson.course_id},true)} />
        <Btn label="Curriculum" icon="menu-book" kind="outline" onPress={()=>go('syllabus',{id:d.lesson.course_id})} />
      </Card>:null}
    </>:<Empty title="Lesson unavailable" body="Open the course syllabus to see which lessons are available." icon="lock-outline" />}</State>
  </Screen>;
}

function LessonShortcut({label,icon,active,onPress}:{label:string;icon:string;active?:boolean;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityState={{selected:!!active}} onPress={onPress}
    style={{flexGrow:1,flexBasis:70,padding:9,gap:6,alignItems:'center',backgroundColor:active?C.soft:C.card,borderRadius:14}}>
    <View style={[S.iconBox,{borderRadius:20,backgroundColor:active?'#e3dfff':C.blue}]}><Icon name={icon} size={19} /></View>
    <Txt size={11} weight="interBold" style={{textAlign:'center'}}>{label}</Txt>
  </Pressable>;
}

const focusDuration=25*60;
function FocusTimer({lesson}:{lesson:string}) {
  const {width}=useWindowDimensions();
  const [seconds,setSeconds]=useState(focusDuration);
  const [deadline,setDeadline]=useState<number|null>(null);
  useEffect(()=>{
    if(deadline===null)return;
    const timer=setInterval(()=>{
      const remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      setSeconds(remaining);
      if(remaining===0)setDeadline(null);
    },250);
    return()=>clearInterval(timer);
  },[deadline]);
  function toggle() {
    if(deadline===null) {
      const remaining=seconds||focusDuration;
      setSeconds(remaining);
      setDeadline(Date.now()+remaining*1000);
    } else {
      setSeconds(Math.max(0,Math.ceil((deadline-Date.now())/1000)));
      setDeadline(null);
    }
  }
  return <>
    <Card style={{borderLeftWidth:4,borderLeftColor:C.orange}}><Row title={lesson} sub="Active objective" icon="flag" /></Card>
    <GradientPanel tone="soft">
      <View style={{paddingVertical:6,alignItems:'center',gap:8}}>
        <Badge warm>DEEP FLOW</Badge><ScoreRing value={seconds/focusDuration*100} label="25 min focus session" display={clock(seconds)} warm diameter={Math.min(226,width-64)} />
        <Badge tone="neutral">{deadline===null?(seconds===focusDuration?'READY':'PAUSED'):'SESSION ACTIVE'}</Badge>
      </View>
    </GradientPanel>
    <View style={[S.wrap,{justifyContent:'center'}]}>
      <View style={{flexGrow:1,flexBasis:145}}><Btn label={deadline===null?'Start Focus':'Pause Focus'} icon={deadline===null?'play-arrow':'pause'} onPress={toggle} /></View>
      <Btn label="Reset" icon="restart-alt" kind="outline" onPress={()=>{setDeadline(null);setSeconds(focusDuration);}} />
    </View>
  </>;
}
