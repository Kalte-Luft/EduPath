import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { categories, directory } from './library';
import { dateTime, Profile, shortTime, uuid } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Btn, C, Card, Chips, Empty, ErrorText, Field, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

type Post={id:string;user_id:string;category_id:string;title:string;body:string;created_at:string};
type Comment={id:string;post_id:string;user_id:string;body:string;created_at:string};
type Conversation={id:string;title:string;description:string;kind:'group'|'direct'};
type ChatMessage={id:string;conversation_id:string;sender_id:string;body:string;created_at:string};
type Member={conversation_id:string;user_id:string};
type ReadReceipt={conversation_id:string;read_at:string|null};
function nameFor(conversation:Conversation, members:Member[],people:Profile[],me:string) {
  if(conversation.kind==='group')return conversation.title;
  const peer=members.find(m=>m.conversation_id===conversation.id&&m.user_id!==me);
  return people.find(p=>p.id===peer?.user_id)?.name??conversation.title;
}
export function Forum({screen,id}:{screen:string;id?:string}) {
  const {profile}=useAuth();
  const state=useData(async()=>{
    const postsRequest=id?db.from('posts').select('*').eq('id',id):db.from('posts').select('*').order('created_at',{ascending:false}).limit(100);
    const commentsRequest=id?db.from('comments').select('*').eq('post_id',id).order('created_at'):db.from('comments').select('*').order('created_at',{ascending:false}).limit(500);
    const [posts,comments,people,groups]=await Promise.all([read<Post[]>(postsRequest),read<Comment[]>(commentsRequest),directory(),categories()]);
    return {posts,comments,people,groups};
  },[id]);
  const action=useAction();
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('all');
  const [order,setOrder]=useState('new');
  const [title,setTitle]=useState('');
  const [body,setBody]=useState('');
  const create=screen==='post',thread=screen==='thread';
  return <Screen title={create?'Create Discussion':thread?'Discussion Thread':'Community Forum'} tabs={!create&&!thread&&profile?.role==='learner'?'forum':undefined} tools={!create&&!thread?<IconBtn name="chat-bubble-outline" label="Inbox" onPress={()=>go('inbox')} />:undefined}>
    <State state={state}>{state.data&&(()=>{
      const {posts,comments,people,groups}=state.data;
      const author=(id:string)=>people.find(p=>p.id===id);
      const post=posts[0];
      if(create)return <>
        <Title sub="Ask a question or start a discussion.">New discussion</Title>
        <Field label="Title" value={title} onChangeText={setTitle} maxLength={140} />
        <Section title="Topic" /><Chips items={groups} selected={category} onSelect={setCategory} />
        <Field label="Your post" value={body} onChangeText={setBody} multiline maxLength={6000} />
        <Btn label="Publish post" disabled={!title.trim()||!body.trim()||category==='all'} busy={action.busy} onPress={()=>void action.run(async()=>{
          const row=await read<{id:string}>(db.from('posts').insert({title:title.trim(),body:body.trim(),category_id:category}).select('id').single());
          go('thread',{id:row.id},true);
        })} /><ErrorText>{action.error}</ErrorText>
      </>;
      if(thread)return post?<>
        <Card><Badge>{groups.find(g=>g.id===post.category_id)?.title??post.category_id}</Badge><Title>{post.title}</Title>
          <Pressable accessibilityRole={author(post.user_id)?.role==='learner'?'button':undefined} disabled={author(post.user_id)?.role!=='learner'} style={S.row} onPress={()=>go('peer-profile',{id:post.user_id})}>
            <Avatar person={author(post.user_id)} size={32} /><Txt tone={C.muted} size={12} style={S.flexText}>{author(post.user_id)?.name??'Learner'} · {dateTime(post.created_at)}</Txt></Pressable>
          <Txt>{post.body}</Txt></Card>
        <Section title={`${comments.length} replies`} />
        {comments.map(c=><Card key={c.id}><View style={S.row}><Avatar person={author(c.user_id)} size={30} /><Txt style={S.flexText} weight="bold">{author(c.user_id)?.name??'Learner'}</Txt></View>
          <Txt>{c.body}</Txt><Txt size={11} tone={C.faint}>{dateTime(c.created_at)}</Txt></Card>)}
        <Card><Field label="Write a reply" value={body} onChangeText={setBody} multiline maxLength={4000} />
          <Btn label="Post reply" disabled={!body.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
            await read(db.from('comments').insert({post_id:post.id,body:body.trim()}));setBody('');await state.refresh();
          })} /><ErrorText>{action.error}</ErrorText></Card>
      </>:<Empty title="Discussion unavailable" />;
      const filtered=posts.filter(p=>(category==='all'||category===p.category_id)
        &&(order!=='unanswered'||!comments.some(c=>c.post_id===p.id))
        &&`${p.title} ${p.body}`.toLowerCase().includes(query.trim().toLowerCase()));
      return <>
        <Badge>ACADEMIC EXCHANGE</Badge><Title>EduPath Community Forum</Title>
        <Field placeholder="Search topics and questions…" icon="search" value={query} onChangeText={setQuery} />
        <View style={S.wrap}><Btn label="Study Groups" icon="groups" kind="outline" onPress={()=>go('groups')} /><Btn label="Create post" icon="add" onPress={()=>go('post')} />
          {profile?.role==='learner'?<Btn label="Study schedule" icon="event" kind="outline" onPress={()=>go('schedule')} />:null}
        </View>
        <Chips items={[{id:'new',title:'Newest'},{id:'unanswered',title:'Unanswered'}]} selected={order} onSelect={setOrder} />
        <Chips items={[{id:'all',title:'All Topics'},...groups]} selected={category} onSelect={setCategory} />
        {filtered.length?filtered.map(p=><Card key={p.id}><View style={S.row}><Avatar person={author(p.user_id)} size={32} />
          <View style={{flex:1,minWidth:0}}><Txt size={13} weight="bold">{author(p.user_id)?.name??'Learner'}</Txt><Txt size={11} tone={C.faint}>{dateTime(p.created_at)}</Txt></View>
          {author(p.user_id)?.role==='instructor'?<Badge>STAFF</Badge>:null}</View>
          <Pressable accessibilityRole="button" onPress={()=>go('thread',{id:p.id})} style={S.stack}>
            <Txt weight="bold" size={17}>{p.title}</Txt><Txt tone={C.muted} lines={3}>{p.body}</Txt>
            <Txt size={12} weight="semi" tone={C.accent}>{comments.filter(c=>c.post_id===p.id).length} replies · Open discussion ›</Txt>
          </Pressable>
        </Card>):<Empty title="No discussions match" body="Start a discussion or change your search." />}
      </>;
    })()}</State>
  </Screen>;
}

type StudyGroup={conversation_id:string;owner_id:string;title:string;description:string;category_id:string};
export function Groups() {
  const {profile}=useAuth();
  const me=profile!.id;
  const [tab,setTab]=useState('mine');
  const [query,setQuery]=useState('');
  const [title,setTitle]=useState('');
  const [description,setDescription]=useState('');
  const [category,setCategory]=useState('');
  const action=useAction();
  const state=useData(async()=>{
    const [groups,members,topics]=await Promise.all([
      read<StudyGroup[]>(db.from('study_groups').select('*').order('created_at')),
      read<Member[]>(db.from('conversation_members').select('conversation_id,user_id').eq('user_id',me)),
      categories(),
    ]);
    return {groups,members,topics};
  },[me]);
  return <Screen title="Study Groups" tools={<IconBtn name="add" label="Create study group" onPress={()=>setTab('create')} />}>
    <Chips items={[{id:'mine',title:'My Groups'},{id:'browse',title:'Explore Groups'},{id:'create',title:'Create Group'}]} selected={tab} onSelect={setTab} />
    <State state={state}>{state.data&&(()=>{
      const {groups,members,topics}=state.data;
      if(tab==='create')return <Card>
        <Field label="Group name" value={title} onChangeText={setTitle} maxLength={80} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline maxLength={500} />
        <Chips items={topics} selected={category} onSelect={setCategory} />
        <Btn label="Create study group" busy={action.busy} disabled={!title.trim()||!description.trim()||!category} onPress={()=>void action.run(async()=>{
          const id=await read<string>(db.rpc('create_study_group',{p_title:title.trim(),p_description:description.trim(),p_category:category}));
          setTitle('');setDescription('');setTab('mine');go('chat',{id,kind:'group'});
        })} />
      </Card>;
      const mine=(id:string)=>members.some(m=>m.conversation_id===id);
      const visible=groups.filter(g=>(tab==='mine'?mine(g.conversation_id):true)&&`${g.title} ${g.description}`.toLowerCase().includes(query.trim().toLowerCase()));
      return <><Field placeholder="Search study groups…" icon="search" value={query} onChangeText={setQuery} />
        <Section title={tab==='mine'?'My Active Groups':'Recommended to Join'} />
        {visible.length?visible.map(g=><Card key={g.conversation_id}>
          <Badge>{topics.find(t=>t.id===g.category_id)?.title??'STUDY GROUP'}</Badge>
          <Row title={g.title} sub={g.description} icon="groups" />
          <Btn label={mine(g.conversation_id)?'Open group chat':'Join group'} busy={action.busy} kind="outline" onPress={()=>{
            if(mine(g.conversation_id)){go('chat',{id:g.conversation_id,kind:'group'});return;}
            void action.run(async()=>{await read(db.rpc('join_study_group',{chat:g.conversation_id}));go('chat',{id:g.conversation_id,kind:'group'});});
          }} />
        </Card>):<Empty title={tab==='mine'?'No joined groups':'No study groups match'} />}
      </>;
    })()}</State><ErrorText>{action.error}</ErrorText>
  </Screen>;
}

export function PeerProfile({id}:{id:string}) {
  const {profile}=useAuth();
  const me=profile!.id;
  const state=useData(async()=>{
    const [person,conversations,members]=await Promise.all([
      read<Profile|null>(db.from('profiles').select('id,role,name,bio,avatar').eq('id',id).maybeSingle()),
      read<Conversation[]>(db.from('conversations').select('*').eq('kind','direct')),
      read<Member[]>(db.from('conversation_members').select('conversation_id,user_id').eq('user_id',id)),
    ]);
    return {person,chat:conversations.find(c=>members.some(m=>m.conversation_id===c.id))};
  },[id,me]);
  return <Screen title="Learner Profile"><State state={state}>{state.data?.person?.role==='learner'?<Card style={{alignItems:'center'}}>
    <Avatar size={84} person={state.data.person} /><Badge>LEARNER</Badge><Title>{state.data.person.name}</Title>
    <Txt style={{textAlign:'center'}} tone={C.muted}>{state.data.person.bio}</Txt>
    {state.data.chat?<Btn label="Open conversation" kind="outline" onPress={()=>go('chat',{id:state.data!.chat!.id,kind:'direct'})} />:null}
  </Card>:<Empty title="Learner profile unavailable" />}</State></Screen>;
}

export function Inbox({groups=false}:{groups?:boolean}) {
  const {profile}=useAuth();const me=profile!.id;
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState(groups?'group':'all');
  const state=useData(async()=>{
    const [conversations,members,messages,people,reads]=await Promise.all([
      read<Conversation[]>(db.from('conversations').select('*').order('created_at',{ascending:false})),
      read<Member[]>(db.from('conversation_members').select('conversation_id,user_id')),
      read<ChatMessage[]>(db.from('messages').select('*').order('created_at',{ascending:false}).limit(200)),
      directory(),read<ReadReceipt[]>(db.rpc('my_chat_reads')),
    ]);
    return {conversations,members,messages,people,reads};
  },[me]);
  useFocusEffect(useCallback(()=>{
    const channel=db.channel(`inbox-${me}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},()=>void state.refresh()).subscribe();
    return()=>{void db.removeChannel(channel);};
  },[me,state.refresh]));
  return <Screen title={groups?'Study Groups':'Inbox'} tabs={profile?.role==='instructor'&&!groups?'inbox':undefined}>
    <Field placeholder={groups?'Search your study groups…':'Search conversations…'} icon="search" value={query} onChangeText={setQuery} />
    <Chips items={groups?[{id:'group',title:'My Groups'}]:[{id:'all',title:'All Chats'},{id:'direct',title:'Direct Messages'},{id:'group',title:'Study Groups'}]} selected={kind} onSelect={setKind} />
    <State state={state}>{state.data&&(()=>{
      const {conversations,messages,people,members,reads}=state.data;
      const list=conversations.map(c=>({c,label:nameFor(c,members,people,me),last:messages.find(m=>m.conversation_id===c.id)}))
        .filter(({c,label})=>(kind==='all'||c.kind===kind)&&`${label} ${c.description}`.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a,b)=>(b.last?.created_at??'').localeCompare(a.last?.created_at??''));
      return list.length?list.map(({c,label,last})=>{
        const readAt=reads.find(r=>r.conversation_id===c.id)?.read_at;
        const unread=last&&last.sender_id!==me&&(!readAt||last.created_at>readAt);
        return <Card key={c.id}><Row title={label} sub={last?`${shortTime(last.created_at)} · ${last.body}`:c.description}
          icon={c.kind==='group'?'groups':'chat-bubble-outline'} trailing={unread?<Badge warm>NEW</Badge>:undefined} onPress={()=>go('chat',{id:c.id,kind:c.kind})} /></Card>;
      }):<Empty title={groups?'No study groups match':'No conversations match'} />;
    })()}</State>
    {profile?.role==='instructor'?<Btn label="Community forum" kind="outline" onPress={()=>go('forum')} />:null}
  </Screen>;
}

export function Chat({id,kind}:{id:string;kind?:string}) {
  const {profile}=useAuth();const me=profile!.id;
  const [body,setBody]=useState('');
  const [pageSize,setPageSize]=useState(80);
  const [connected,setConnected]=useState(false);
  const list=useRef<FlatList<ChatMessage>>(null);
  const requestId=useRef<string|null>(null);
  const action=useAction();
  const state=useData(async()=>{
    if(!id)return null;
    const [conversation,members,messages,people]=await Promise.all([
      read<Conversation|null>(db.from('conversations').select('*').eq('id',id).maybeSingle()),
      read<Member[]>(db.from('conversation_members').select('conversation_id,user_id').eq('conversation_id',id)),
      read<ChatMessage[]>(db.from('messages').select('*').eq('conversation_id',id).order('created_at',{ascending:false}).limit(pageSize)),
      directory(),
    ]);
    if(!conversation||(kind&&kind!==conversation.kind))return null;
    return {conversation,members,messages,people};
  },[id,kind,me,pageSize]);
  useFocusEffect(useCallback(()=>{
    if(!id)return;
    const channel=db.channel(`conversation-${id}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:`conversation_id=eq.${id}`},()=>void state.refresh())
      .subscribe(status=>{setConnected(status==='SUBSCRIBED');if(status==='SUBSCRIBED')void state.refresh();});
    return()=>{void db.removeChannel(channel);};
  },[id,state.refresh]));
  const last=state.data?.messages[0];
  useEffect(()=>{
    if(!state.data?.conversation||!last)return;
    if(last.sender_id!==me)void db.rpc('mark_chat_read',{chat:id,latest:last.created_at}).then(()=>{});
  },[last?.id,id,me,state.data?.conversation.id]);
  const data=state.data;
  const title=data?nameFor(data.conversation,data.members,data.people,me):'Conversation';
  const send=()=>void action.run(async()=>{
    if(!data||!body.trim())return;
    requestId.current??=uuid();
    const existing=await read<{id:string}|null>(db.from('messages').select('id').eq('id',requestId.current).maybeSingle());
    if(!existing)await read(db.from('messages').insert({id:requestId.current,conversation_id:id,body:body.trim()}));
    requestId.current=null;setBody('');await state.refresh();
    list.current?.scrollToOffset({offset:0,animated:true});
  });
  return <Screen title={title} noScroll tools={<IconBtn label="Refresh conversation" name="refresh" onPress={()=>void state.refresh()} />}
    footer={data?<><ErrorText>{action.error}</ErrorText>
      <View style={S.row}><View style={{flex:1,minWidth:0}}><Field placeholder="Message…" value={body} onChangeText={value=>{setBody(value);requestId.current=null;}}
        maxLength={4000} multiline style={{minHeight:48,maxHeight:95}} editable={!action.busy} /></View>
        <Btn label="Send" icon="send" disabled={!body.trim()} busy={action.busy} onPress={send} /></View></>:undefined}>
    <State state={state}>{data?<>
      <View style={{paddingHorizontal:16,paddingVertical:5}}><Txt tone={C.faint} size={11}>{data.conversation.kind==='group'?`${data.members.length} members`:'Direct message'} · {connected?'Connected':'Refresh for new messages'}</Txt></View>
      <FlatList ref={list} inverted keyboardShouldPersistTaps="handled" data={data.messages} keyExtractor={item=>item.id}
        style={{flex:1}} contentContainerStyle={{padding:16,gap:12}} ListFooterComponent={data.messages.length>=pageSize?<Btn label="Load older messages" kind="outline" onPress={()=>setPageSize(n=>n+80)} />:null}
        renderItem={({item})=>{
          const mine=item.sender_id===me;
          const sender=data.people.find(p=>p.id===item.sender_id);
          return <View style={{alignSelf:mine?'flex-end':'flex-start',maxWidth:'89%',minWidth:0}}>
            <Card style={{backgroundColor:mine?C.soft:C.card,padding:11}}>
              {!mine?<View style={S.row}><Avatar person={sender} size={24} /><Txt size={12} weight="bold" style={S.flexText}>{sender?.name??'Member'}</Txt></View>:null}
              <Txt>{item.body}</Txt><Txt size={10} tone={C.faint}>{shortTime(item.created_at)}</Txt>
            </Card>
          </View>;
        }} />
    </>:<View style={{padding:16}}><Empty title="You cannot access this conversation" /></View>}</State>
  </Screen>;
}
