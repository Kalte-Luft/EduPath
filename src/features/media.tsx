import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import { db, read, useAction, useData } from './data';
import { clock, Course, Lesson, Material, dateTime, youtubeId } from './model';
import { useAuth } from './session';
import { Badge, Bar, Btn, C, Card, Chips, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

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
  return <Card style={{backgroundColor:C.pale}}>
    <View style={S.row}><Icon name="headphones" size={23} /><Txt weight="bold" style={S.flexText}>{title}</Txt></View>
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
  const web=useRef<WebView>(null);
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
      <WebView ref={web} key={revision} source={source} javaScriptEnabled allowsFullscreenVideo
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
  return <Screen title={focus?'Focus Mode':mode==='preview'?'Lesson Preview':d?titles[d.lesson.kind]:'Lesson'}
    tools={d?<IconBtn name={focus?'fullscreen-exit':'fullscreen'} label={focus?'Exit focus':'Focus mode'} onPress={()=>setFocus(f=>!f)} />:undefined}
    footer={d?.owned&&d.material?<><ErrorText>{action.error}</ErrorText><Btn label={d.done?(next?'Next lesson':'Back to syllabus'):'Mark lesson complete'} icon={d.done?'arrow-forward':'check'} busy={action.busy}
      onPress={()=>d.done?(next?go('lesson',{id:next.id},true):go('syllabus',{id:d.lesson.course_id},true)):complete()} /></>:undefined}>
    <State state={state}>{d?.material?<>
      {d.lesson.kind==='video'?<Video url={d.material.media_url} update={setTime} seek={seek} />:null}
      {d.lesson.kind==='audio'?<AudioCard source={d.material.media_url??(d.lesson.title==='Introducing yourself'?bundledAudio.introductions:d.lesson.title==='Listening to daily routines'?bundledAudio.routine:undefined)} title="Lesson Audio" update={setTime} />:null}
      {!focus?<><View style={S.wrap}><Badge>{d.course?.title??'LESSON'}</Badge><Badge tone="neutral">{`${d.lesson.minutes} min`}</Badge>{d.done?<Badge tone="green">COMPLETED</Badge>:null}</View>
        <Title>{d.lesson.title}</Title><View style={S.wrap}>
          <Btn label="Notes" icon="edit-note" kind={tab==='notes'?'purple':'outline'} onPress={()=>setTab('notes')} />
          <Btn label="Playlist" icon="playlist-play" kind="outline" onPress={()=>go('playlist',{id:d.lesson.course_id})} />
          {d.resources.length?<Btn label="Resources" icon="folder-open" kind={tab==='resources'?'purple':'outline'} onPress={()=>setTab('resources')} />:null}
          <Btn label="Dictionary" icon="translate" kind="outline" onPress={()=>go('dictionary',{category:d.course?.category_id??''})} />
        </View>
        <Chips items={[{id:'transcript',title:d.lesson.kind==='reading'?'Article':d.lesson.kind==='slides'?'Slide deck':'Transcript'},{id:'notes',title:`Notes (${d.notes.length})`}]} selected={tab} onSelect={setTab} /></>:null}
      {!focus&&tab==='resources'?<Card><Section title="Lesson Resources" />
        {d.resources.map(r=><Row key={r.id} title={r.title} icon="open-in-new" onPress={()=>void action.run(async()=>{await Linking.openURL(r.url);})} />)}
        <ErrorText>{action.error}</ErrorText>
      </Card>:focus||tab!=='notes'?<>
        {d.lesson.kind==='slides'&&d.material.slides.length>0?<Card style={{backgroundColor:C.pale,padding:20,minHeight:174}}>
          <Badge>{`SLIDE ${slide+1} OF ${d.material.slides.length}`}</Badge>
          <Txt size={20} weight="bold" style={{fontFamily:'JakartaBold'}}>{d.material.slides[slide]}</Txt>
          <Bar value={100*(slide+1)/d.material.slides.length} />
          <View style={S.wrap}><Btn label="Previous" kind="outline" disabled={slide===0} onPress={()=>setSlide(i=>i-1)} />
            <Btn label="Next slide" disabled={slide+1>=d.material!.slides.length} onPress={()=>setSlide(i=>i+1)} /></View>
        </Card>:null}
        <Card><Section title={d.lesson.kind==='reading'?d.lesson.title:d.lesson.kind==='slides'?'Instructor Commentary':'Lesson Transcript'} />
          {d.material.body.split(/\n\s*\n/).filter(Boolean).map((p,i)=><Txt key={i} tone={C.muted} size={d.lesson.kind==='reading'?16:14}>{p}</Txt>)}
          {!d.material.body?<Txt tone={C.muted}>No written material is available for this lesson.</Txt>:null}
        </Card>
      </>:<>
        {d.notes.map(n=><Card key={n.id}><View style={S.between}>{d.lesson.kind==='video'?<Btn label={`Go to ${clock(n.seconds)}`} kind="text" icon="schedule" onPress={()=>setSeek({seconds:n.seconds,id:Date.now()})} />:<Badge>{`Timestamp ${clock(n.seconds)}`}</Badge>}
          <IconBtn name="delete-outline" label="Delete note" onPress={()=>void action.run(async()=>{await read(db.from('notes').delete().eq('id',n.id));await state.refresh();})} /></View>
          <Txt>{n.body}</Txt><Txt size={11} tone={C.faint}>{dateTime(n.created_at)}</Txt></Card>)}
        <Card><Field label={`Capture a thought at ${clock(time)}`} value={note} onChangeText={setNote} multiline maxLength={2000} />
          <Btn label="Save note" icon="add" kind="purple" disabled={!note.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
            await read(db.from('notes').insert({lesson_id:id,seconds:Math.floor(time),body:note.trim()}));setNote('');await state.refresh();
          })} /><ErrorText>{action.error}</ErrorText></Card>
      </>}
      {!focus&&d.exercises.length?<Card><Section title="Up Next · Assessments" />
        {d.exercises.map(e=><Row key={e.id} title={e.title} icon="quiz" onPress={()=>go('exercise',{id:e.id})} />)}</Card>:null}
      {!d.owned?<Btn label="Back to course" kind="outline" onPress={()=>go('course',{id:d.lesson.course_id},true)} />:null}
    </>:<Empty title="Lesson unavailable" body="Open the course syllabus to see which lessons are available." icon="lock-outline" />}</State>
  </Screen>;
}
