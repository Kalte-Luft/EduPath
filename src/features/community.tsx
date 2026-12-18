import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { categories, directory } from './library';
import { dateTime, day, Profile, shortTime, uuid } from './model';
import { useAuth } from './session';
import { Avatar, Badge, Btn, C, Card, Chips, Empty, ErrorText, Field, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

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
  const openPost=state.data?.posts[0];
  const sendReply=()=>void action.run(async()=>{
    if(!openPost||!body.trim())return;
    await read(db.from('comments').insert({post_id:openPost.id,body:body.trim()}));
    setBody('');
    await state.refresh();
  });
  const forumFooter=thread&&openPost?<><ErrorText>{action.error}</ErrorText><View style={S.row}>
    <View style={S.flexColumn}><Field accessibilityLabel="Write a reply" placeholder="Write a reply…" value={body} onChangeText={setBody} multiline maxLength={4000} style={{minHeight:48,maxHeight:95}} editable={!action.busy} /></View>
    <Btn label="Reply" icon="send" disabled={!body.trim()} busy={action.busy} onPress={sendReply} />
  </View></>:undefined;
  return <Screen title={create?'Create Post':thread?'Discussion Thread':'Community Forum'} tabs={!create&&!thread&&profile?.role==='learner'?'forum':undefined} tabContext={(create||thread)&&profile?.role==='learner'?'forum':undefined}
    footer={forumFooter} tools={!create&&!thread?<IconBtn name="chat-bubble-outline" label="Inbox" onPress={()=>go('inbox')} />:thread?<IconBtn name="add" label="Create post" onPress={()=>go('post')} />:undefined}>
    <State state={state}>{state.data&&(()=>{
      const {posts,comments,people,groups}=state.data;
      const author=(id:string)=>people.find(person=>person.id===id);
      const post=posts[0];
      if(create)return <>
        <Card><Section title="Academic Category" icon="category" /><Chips rail items={groups} selected={category} onSelect={setCategory} /></Card>
        <Card><View style={S.between}><Txt weight="interBold" size={12}>Post Title</Txt><Txt size={11} tone={C.muted}>{title.length}/140</Txt></View>
          <Field accessibilityLabel="Post title" placeholder="Give your discussion a title" value={title} onChangeText={setTitle} maxLength={140} />
        </Card>
        <Card raised><View style={{backgroundColor:C.pale,borderRadius:8,padding:10}}><Section title="Discussion" icon="edit-note" /></View>
          <Field accessibilityLabel="Your post" placeholder="Describe your question or share an idea…" value={body} onChangeText={setBody} multiline maxLength={6000} style={{minHeight:164}} />
        </Card>
        <Btn label="Publish post" icon="send" disabled={!title.trim()||!body.trim()||category==='all'} busy={action.busy} onPress={()=>void action.run(async()=>{
          const row=await read<{id:string}>(db.from('posts').insert({title:title.trim(),body:body.trim(),category_id:category}).select('id').single());
          go('thread',{id:row.id},true);
        })} />
        <Btn label="Discard Changes" icon="close" kind="outline" disabled={action.busy} onPress={()=>go('forum',{},true)} />
        <ErrorText>{action.error}</ErrorText>
      </>;
      if(thread)return post?<>
        <Card raised>
          <Pressable accessibilityRole={author(post.user_id)?.role==='learner'?'button':undefined} disabled={author(post.user_id)?.role!=='learner'} style={S.row} onPress={()=>go('peer-profile',{id:post.user_id})}>
            <Avatar person={author(post.user_id)} size={38} />
            <View style={S.flexColumn}><Txt weight="bold">{author(post.user_id)?.name??'Learner'}</Txt><Txt tone={C.muted} size={11}>{dateTime(post.created_at)}</Txt></View>
          </Pressable>
          <Badge>{groups.find(group=>group.id===post.category_id)?.title??post.category_id}</Badge>
          <Title size={23}>{post.title}</Title><Txt tone={C.muted}>{post.body}</Txt>
        </Card>
        <View style={S.between}><View style={S.flexColumn}><Section title="All Discussion Responses" /></View><Badge>{comments.length===1?'1 reply':comments.length+' replies'}</Badge></View>
        {!comments.length?<Empty title="No replies yet" body="Add a reply to start the conversation." />:null}
        {comments.map(comment=>{
          const person=author(comment.user_id);
          return <Card key={comment.id}>
            <Pressable accessibilityRole={person?.role==='learner'?'button':undefined} disabled={person?.role!=='learner'} style={S.row} onPress={()=>go('peer-profile',{id:comment.user_id})}>
              <Avatar person={person} size={34} /><View style={S.flexColumn}><Txt weight="bold">{person?.name??'Learner'}</Txt><Txt size={11} tone={C.faint}>{dateTime(comment.created_at)}</Txt></View>
              {person?.role==='instructor'?<Badge>STAFF</Badge>:null}
            </Pressable>
            <Txt>{comment.body}</Txt>
          </Card>;
        })}
      </>:<Empty title="Discussion unavailable" />;
      const filtered=posts.filter(p=>(category==='all'||category===p.category_id)
        &&(order!=='unanswered'||!comments.some(c=>c.post_id===p.id))
        &&`${p.title} ${p.body}`.toLowerCase().includes(query.trim().toLowerCase()));
      return <>
        <Badge>ACADEMIC EXCHANGE</Badge>
        <Title size={25}>EduPath Community Forum</Title>
        <Field placeholder="Search topics and questions…" icon="search" value={query} onChangeText={setQuery} />
        <View style={S.wrap}>
          <Btn label="Study Groups" icon="groups" kind="outline" onPress={()=>go('groups')} />
          <Btn label="Create Post" icon="add" onPress={()=>go('post')} />
          {profile?.role==='learner'?<Btn label="Study schedule" icon="event" kind="outline" onPress={()=>go('schedule')} />:null}
        </View>
        <Chips items={[{id:'new',title:'Newest'},{id:'unanswered',title:'Unanswered'}]} selected={order} onSelect={setOrder} />
        <Chips rail items={[{id:'all',title:'All Topics'},...groups]} selected={category} onSelect={setCategory} />
        {filtered.length?filtered.map(p=><Card key={p.id}><View style={S.row}><Avatar person={author(p.user_id)} size={32} />
          <View style={{flex:1,minWidth:0}}><Txt size={13} weight="bold">{author(p.user_id)?.name??'Learner'}</Txt><Txt size={11} tone={C.faint}>{dateTime(p.created_at)}</Txt></View>
          {author(p.user_id)?.role==='instructor'?<Badge>STAFF</Badge>:null}</View>
          <Pressable accessibilityRole="button" onPress={()=>go('thread',{id:p.id})} style={S.stack}>
            <Txt weight="bold" size={17}>{p.title}</Txt><Txt tone={C.muted} lines={3}>{p.body}</Txt>
            <View style={S.between}><Badge>{groups.find(g=>g.id===p.category_id)?.title??'Topic'}</Badge><Txt size={12} weight="semi" tone={C.accent}>{comments.filter(c=>c.post_id===p.id).length} {comments.filter(c=>c.post_id===p.id).length===1?'reply':'replies'} · Read thread ›</Txt></View>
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
  return <Screen title="Study Groups" tabContext={profile?.role==='learner'?'forum':undefined} tools={<IconBtn name="add" label="Create study group" onPress={()=>setTab('create')} />}>
    <State state={state}>{state.data&&(()=>{
      const {groups,members,topics}=state.data;
      if(tab==='create')return <Card raised>
        <Section title="Start a Study Group" icon="groups" />
        <Field label="Group name" value={title} onChangeText={setTitle} maxLength={80} />
        <Field label="Description" value={description} onChangeText={setDescription} multiline maxLength={500} />
        <Chips items={topics} selected={category} onSelect={setCategory} />
        <Btn label="Create study group" busy={action.busy} disabled={!title.trim()||!description.trim()||!category} onPress={()=>void action.run(async()=>{
          const id=await read<string>(db.rpc('create_study_group',{p_title:title.trim(),p_description:description.trim(),p_category:category}));
          setTitle('');setDescription('');setTab('mine');go('chat',{id,kind:'group'});
        })} />
        <Btn label="Back to groups" kind="text" onPress={()=>setTab('mine')} />
      </Card>;
      const mine=(id:string)=>members.some(m=>m.conversation_id===id);
      const visible=groups.filter(g=>(tab==='mine'?mine(g.conversation_id):true)&&`${g.title} ${g.description}`.toLowerCase().includes(query.trim().toLowerCase()));
      return <><Field placeholder="Search study groups…" icon="search" value={query} onChangeText={setQuery} />
        <Chips items={[{id:'mine',title:`My Groups (${groups.filter(group=>mine(group.conversation_id)).length})`},{id:'browse',title:`Explore Groups (${groups.length})`}]} selected={tab} onSelect={setTab} />
        <Card><View style={[S.wrap,{alignItems:'center'}]}><View style={{flex:1,minWidth:145}}><Title size={17}>Start a Study Group</Title><Txt size={12} tone={C.muted}>Give your group a shared learning goal</Txt></View><Btn label="Create" icon="add" onPress={()=>setTab('create')} /></View></Card>
        <View style={S.between}><View style={S.flexColumn}><Section title={tab==='mine'?'My Active Groups':'Recommended to Join'} /></View><Badge>{visible.length+' groups'}</Badge></View>
        {visible.length?visible.map(g=><Card key={g.conversation_id}>
          <Badge>{topics.find(t=>t.id===g.category_id)?.title??'STUDY GROUP'}</Badge>
          <Title size={18}>{g.title}</Title><Txt tone={C.muted}>{g.description}</Txt>
          <View style={{alignItems:'flex-end'}}><Btn label={mine(g.conversation_id)?'Open group chat':'Join group'} icon={mine(g.conversation_id)?'chat-bubble-outline':'add'} busy={action.busy} kind={mine(g.conversation_id)?'purple':'outline'} onPress={()=>{
            if(mine(g.conversation_id)){go('chat',{id:g.conversation_id,kind:'group'});return;}
            void action.run(async()=>{await read(db.rpc('join_study_group',{chat:g.conversation_id}));go('chat',{id:g.conversation_id,kind:'group'});});
          }} /></View>
        </Card>):<Empty title={tab==='mine'?'No joined groups':'No study groups match'} />}
      </>;
    })()}</State><ErrorText>{action.error}</ErrorText>
  </Screen>;
}

export function PeerProfile({id}:{id:string}) {
  const {profile}=useAuth();
  const me=profile!.id;
  const state=useData(async()=>{
    const [person,conversations,members,posts]=await Promise.all([
      read<Profile|null>(db.from('profiles').select('id,role,name,bio,avatar').eq('id',id).maybeSingle()),
      read<Conversation[]>(db.from('conversations').select('*')),
      read<Member[]>(db.from('conversation_members').select('conversation_id,user_id').eq('user_id',id)),
      read<Post[]>(db.from('posts').select('*').eq('user_id',id).order('created_at',{ascending:false}).limit(3)),
    ]);
    const shared=conversations.filter(conversation=>members.some(member=>member.conversation_id===conversation.id));
    return {person,posts,chat:shared.find(conversation=>conversation.kind==='direct'),groups:shared.filter(conversation=>conversation.kind==='group')};
  },[id,me]);
  const data=state.data;
  return <Screen title="Peer Profile" tabContext={profile?.role==='learner'?'forum':undefined}><State state={state}>{data?.person?.role==='learner'?<>
    <Card raised style={{borderTopWidth:3,borderTopColor:C.accent}}>
      <View style={{alignItems:'center',gap:8,paddingVertical:10}}>
        <Avatar size={84} person={data.person} /><Title>{data.person.name}</Title><Badge>EDUPATH LEARNER</Badge>
        {data.person.bio?<Txt style={{textAlign:'center'}} tone={C.muted}>{data.person.bio}</Txt>:null}
      </View>
    </Card>
    {data.chat?<Card><Btn label="Send Message" icon="chat-bubble-outline" kind="outline" onPress={()=>go('chat',{id:data.chat!.id,kind:'direct'})} /></Card>:null}
    {data.groups.length?<Card><Section title="Shared Study Groups" icon="groups" />
      {data.groups.map(group=><View key={group.id} style={{backgroundColor:C.pale,borderRadius:10,paddingHorizontal:10}}>
        <Row title={group.title} icon="groups" onPress={()=>go('chat',{id:group.id,kind:'group'})} />
      </View>)}
    </Card>:null}
    {data.posts.length?<Card><Section title="Recent Discussions" icon="forum" />
      {data.posts.map(post=><View key={post.id} style={{backgroundColor:C.pale,borderRadius:10,paddingHorizontal:10}}>
        <Row title={post.title} sub={dateTime(post.created_at)} icon="chat-bubble-outline" onPress={()=>go('thread',{id:post.id})} />
      </View>)}
    </Card>:null}
  </>:<Empty title="Learner profile unavailable" />}</State></Screen>;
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
  return <Screen title={groups?'Study Groups':'Messages'} tabs={profile?.role==='instructor'&&!groups?'inbox':undefined}
    tabContext={profile?.role==='learner'&&!groups?'forum':undefined}
    tools={!groups?<IconBtn label="Profile" name="figma-account" filled onPress={()=>go(profile?.role==='instructor'?'teacher-profile':'profile')} />:undefined}>
    <Field placeholder={groups?'Search your study groups…':'Search conversations…'} icon="search" value={query} onChangeText={setQuery} />
    <Chips items={groups?[{id:'group',title:'My Groups'}]:[{id:'all',title:'All Chats'},{id:'direct',title:'Direct Messages'},{id:'group',title:'Study Groups'}]} selected={kind} onSelect={setKind} />
    <State state={state}>{state.data&&(()=>{
      const {conversations,messages,people,members,reads}=state.data;
      const list=conversations.map(c=>({c,label:nameFor(c,members,people,me),last:messages.find(m=>m.conversation_id===c.id)}))
        .filter(({c,label})=>(kind==='all'||c.kind===kind)&&`${label} ${c.description}`.toLowerCase().includes(query.trim().toLowerCase()))
        .sort((a,b)=>(b.last?.created_at??'').localeCompare(a.last?.created_at??''));
      const facultyConversation=(row:typeof list[number])=>row.c.kind==='direct'&&members.some(member=>
        member.conversation_id===row.c.id&&member.user_id!==me&&people.some(person=>person.id===member.user_id&&person.role==='instructor'),
      );
      const faculty=groups?[]:list.filter(facultyConversation);
      const recent=groups?list:list.filter(row=>!facultyConversation(row));
      const renderChat=({c,label,last}:typeof list[number])=>{
        const readAt=reads.find(r=>r.conversation_id===c.id)?.read_at;
        const unread=last&&last.sender_id!==me&&(!readAt||last.created_at>readAt);
        const peer=people.find(p=>p.id===members.find(m=>m.conversation_id===c.id&&m.user_id!==me)?.user_id);
        return <Pressable key={c.id} accessibilityRole="button" onPress={()=>go('chat',{id:c.id,kind:c.kind})}>
          <Card><View style={S.row}>
            {c.kind==='direct'?<Avatar person={peer} size={42} />:<View style={[S.iconBox,{backgroundColor:C.soft}]}><Icon name="groups" /></View>}
            <View style={{flex:1,minWidth:0,gap:5}}>
              <View style={S.between}><Txt weight="bold" style={S.flexText}>{label}</Txt>{last?<Txt size={11} weight="inter" tone={unread?C.orangeInk:C.faint}>{shortTime(last.created_at)}</Txt>:null}</View>
              <View style={S.between}><Txt size={12} tone={C.muted} lines={2} style={{flex:1,minWidth:0}}>{last?.body??c.description}</Txt>{unread?<Badge warm>NEW</Badge>:null}</View>
              <Txt size={10} weight="inter" tone={C.purple}>{c.kind==='group'?'STUDY GROUP':peer?.role==='instructor'?'FACULTY':'DIRECT MESSAGE'}</Txt>
            </View>
          </View></Card>
        </Pressable>;
      };
      return list.length?<>{faculty.length?<><Section title="Faculty Conversations" icon="push-pin" />
        {faculty.map(renderChat)}</>:null}
        {recent.length?<><View style={S.between}><Section title="Recent Chats" /><Badge>{recent.length+' conversations'}</Badge></View>
          {recent.map(renderChat)}</>:null}
      </>:<Empty title={groups?'No study groups match':'No conversations match'} />;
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
  const groupChat=data?.conversation.kind==='group';
  return <Screen title={groupChat?'Group Chat':title} noScroll tabContext={groupChat&&profile?.role==='learner'?'forum':undefined} tools={<IconBtn label="Refresh conversation" name="refresh" onPress={()=>void state.refresh()} />}
    footer={data?<><ErrorText>{action.error}</ErrorText>
      <View style={S.row}><View style={{flex:1,minWidth:0}}><Field placeholder={groupChat?"Message your study group…":"Message…"} value={body} onChangeText={value=>{setBody(value);requestId.current=null;}}
        maxLength={4000} multiline style={{minHeight:48,maxHeight:95}} editable={!action.busy} /></View>
        <Btn label="Send" icon="send" disabled={!body.trim()} busy={action.busy} onPress={send} /></View></>:undefined}>
    <State state={state}>{data?<>
      <View style={[S.row,{marginHorizontal:16,marginTop:5,marginBottom:6,padding:10,backgroundColor:C.pale,borderRadius:12}]}>
        <View style={S.iconBox}><Icon name={groupChat?'groups':'chat-bubble-outline'} /></View>
        <View style={S.flexColumn}>
          {groupChat?<Txt weight="bold">{title}</Txt>:null}
          <Txt weight="inter" tone={C.muted} size={11}>{groupChat?`${data.members.length} members`:'Direct message'} · {connected?'Connected':'Refresh for new messages'}</Txt>
        </View>
      </View>
      <FlatList ref={list} inverted keyboardShouldPersistTaps="handled" data={data.messages} keyExtractor={item=>item.id}
        style={{flex:1}} contentContainerStyle={{padding:16,gap:12}} ListFooterComponent={data.messages.length>=pageSize?<Btn label="Load older messages" kind="outline" onPress={()=>setPageSize(n=>n+80)} />:undefined}
        renderItem={({item,index})=>{
          const mine=item.sender_id===me;
          const sender=data.people.find(person=>person.id===item.sender_id);
          const older=data.messages[index+1];
          const messageDay=day(item.created_at);
          const dayBoundary=!older||day(older.created_at)!==messageDay;
          return <View style={{gap:9}}>
            {dayBoundary?<View style={{alignItems:'center'}}><Badge tone="neutral">{messageDay===day()?'Today':messageDay}</Badge></View>:null}
            <View style={{alignSelf:mine?'flex-end':'flex-start',maxWidth:'89%',minWidth:0,gap:5}}>
              {!mine?<View style={S.row}><Avatar person={sender} size={24} /><Txt size={12} weight="bold" style={S.flexText}>{sender?.name??'Member'}</Txt><Txt size={10} tone={C.faint}>{shortTime(item.created_at)}</Txt></View>:null}
              <Card style={{backgroundColor:mine?C.accent:C.card,padding:11,borderBottomRightRadius:mine?4:15,borderBottomLeftRadius:mine?15:4}}>
                <Txt tone={mine?C.card:C.ink}>{item.body}</Txt>
              </Card>
              {mine?<Txt size={10} tone={C.faint} style={{textAlign:'right'}}>{shortTime(item.created_at)}</Txt>:null}
            </View>
          </View>;
        }} />
    </>:<View style={{padding:16}}><Empty title="You cannot access this conversation" /></View>}</State>
  </Screen>;
}
