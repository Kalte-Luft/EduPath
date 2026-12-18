import { Image } from 'expo-image';
import { useState } from 'react';
import { Clipboard, Pressable, Share, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { Course, Transaction, amount, dateTime, day, money } from './model';
import { useAuth } from './session';
import { Badge, Btn, C, Card, Chips, Cover, Empty, ErrorText, Field, GradientPanel, Icon, IconBtn, Row, S, Screen, Section, State, Title, Txt, back, go } from './ui';

type Plan={id:string;title:string;description:string;price:number};
type Promo={code:string;description:string;percent:number;expires_at:string|null};
const methods=[
  {id:'E-wallet',title:'E-wallet',detail:'Pay using a digital wallet',note:'Demo wallet',background:'#a8005b'},
  {id:'Card',title:'Debit or Credit Card',detail:'Pay using a debit or credit card',note:'No card details required',background:C.blue},
  {id:'Bank transfer',title:'Bank Transfer',detail:'Pay using a bank transfer',note:'Simulated transfer',background:C.line},
] as const;

function PaymentMethods({method,onSelect,onConfirm}: {method:string;onSelect:(method:string)=>void;onConfirm:()=>void}) {
  const [preview,setPreview]=useState(false);
  const cancel=()=>back('explore');
  return <Screen title="Payment Methods" tabContext="explore" tools={<IconBtn label="Close payment methods" name="close" onPress={cancel} />}
    footer={<>
      <Pressable accessibilityRole="button" onPress={onConfirm} style={({pressed})=>[S.button,{backgroundColor:C.orange,borderColor:C.orange,opacity:pressed?0.85:1}]}>
        <Txt size={16} weight="bold" tone={C.orangeInk} style={S.flexText}>Confirm &amp; Use Method</Txt><Icon name="arrow-forward" color={C.orangeInk} size={18} />
      </Pressable>
      <Btn label="Back to Checkout" kind="text" onPress={cancel} />
    </>}>
    <View style={[S.wrap,{justifyContent:'space-between',backgroundColor:C.blue,borderRadius:12,paddingHorizontal:12,paddingVertical:7}]}>
      <View style={[S.row,{gap:5,flexShrink:1}]}>
        <Image source={require('../../assets/edupath/restored/payment-status.svg')} style={{width:12,height:15}} />
        <Txt size={11} weight="interBold" tone={C.purple} style={S.flexText}>PAYMENT OPTIONS</Txt>
      </View>
      <View style={[S.badge,{backgroundColor:C.card}]}><Txt size={10} weight="interBold" tone={C.muted}>Demo Checkout</Txt></View>
    </View>
    <View style={{gap:8}}>
      <View style={[S.wrap,{justifyContent:'space-between',marginBottom:2}]}>
        <Txt size={16} weight="bold">Payment Methods</Txt>
        <View style={[S.row,{gap:4}]}><Icon name="touch-app" size={14} color={C.muted} /><Txt size={10} weight="interBold" tone={C.muted}>Tap to select</Txt></View>
      </View>
      {methods.map(option=>{
        const selected=option.id===method;
        return <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{checked:selected}}
          onPress={()=>onSelect(option.id)} style={({pressed})=>[S.card,S.row,{minHeight:86,gap:12,borderWidth:1,
            borderColor:selected?C.accent:C.line,opacity:pressed?0.8:1}]}>
          <View style={[S.iconBox,{width:46,height:46,backgroundColor:option.background}]}>
            {option.id==='E-wallet'?<Icon name="account-balance-wallet" color={C.card} />
              :option.id==='Card'?<Image source={require('../../assets/edupath/restored/payment-card.svg')} style={{width:20,height:16}} />
              :<Image source={require('../../assets/edupath/restored/payment-bank.svg')} style={{width:20,height:20}} />}
          </View>
          <View style={{flex:1,minWidth:0,gap:3}}>
            <View style={S.wrap}><Txt size={14} weight="bold" style={S.flexText}>{option.title}</Txt>
              {option.id==='E-wallet'?<Badge>DEFAULT</Badge>:null}
            </View>
            <Txt size={12} tone={C.muted}>{option.detail}</Txt>
            <Txt size={10} weight="interBold" tone={option.id==='E-wallet'?C.green:C.muted}>{option.note}</Txt>
          </View>
          <Icon name={selected?'radio-button-checked':'radio-button-unchecked'} color={selected?C.purple:C.faint} size={21} />
        </Pressable>;
      })}
    </View>
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{expanded:preview}} onPress={()=>setPreview(open=>!open)} style={S.row}>
        <View style={[S.iconBox,{backgroundColor:C.blue}]}>
          <Image source={require('../../assets/edupath/restored/payment-preview.svg')} style={{width:19,height:15}} />
        </View>
        <View style={{flex:1,minWidth:0,gap:4}}>
          <Txt size={14} weight="bold">Payment Provider Preview</Txt>
          <Txt size={11} tone={C.muted}>Preview your selected demo method</Txt>
        </View>
        <Icon name={preview?'expand-less':'expand-more'} />
      </Pressable>
      {preview?<View style={{backgroundColor:C.pale,borderRadius:10,padding:11,gap:4}}>
        <Txt weight="semi">{methods.find(option=>option.id===method)?.title}</Txt>
        <Txt size={12} tone={C.muted}>Confirm your choice to return to checkout.</Txt>
      </View>:null}
    </Card>
    <Card style={{backgroundColor:C.pale,borderColor:C.pale}}>
      <View style={[S.row,{alignItems:'flex-start'}]}>
        <View style={[S.iconButton,{backgroundColor:C.blue}]}>
          <Image source={require('../../assets/edupath/restored/payment-shield.svg')} style={{width:14,height:17}} />
        </View>
        <View style={{flex:1,minWidth:0,gap:5}}>
          <View style={[S.wrap,{gap:5}]}><Txt size={14} weight="bold" style={S.flexText}>Payment Security</Txt>
            <Image source={require('../../assets/edupath/restored/payment-verified.svg')} style={{width:14,height:14}} />
          </View>
          <Txt size={12} tone={C.muted}>EduPath saves only your selected demo method with the order. Card, bank and wallet details are never requested.</Txt>
        </View>
      </View>
    </Card>
  </Screen>;
}

export function Checkout({screen,params}:{screen:string;params:Record<string,string>}) {
  const {profile}=useAuth();const me=profile!.id;
  const id=params.id,planId=params.plan??(screen==='premium'?'premium':'');
  const [method,setMethod]=useState(params.method??'E-wallet');
  const [code,setCode]=useState(params.promo??'');
  const [receipt,setReceipt]=useState('');
  const action=useAction();
  const state=useData(async()=>{
    const [course,plan,promos,purchases,owned]=await Promise.all([
      id?read<Course|null>(db.from('courses').select('*').eq('id',id).eq('published',true).maybeSingle()):null,
      planId?read<Plan|null>(db.from('plans').select('*').eq('id',planId).maybeSingle()):null,
      read<Promo[]>(db.from('promos').select('*').order('code')),
      read<Transaction[]>(db.from('transactions').select('*').eq('user_id',me)),
      id?read<{course_id:string}|null>(db.from('enrollments').select('course_id').eq('course_id',id).eq('user_id',me).maybeSingle()):null,
    ]);
    return {course,plan,promos,purchases,owned};
  },[id,planId,me]);
  const data=state.data,item=data?.course??data?.plan;
  const promo=data?.promos.find(p=>p.code===code.trim().toUpperCase());
  const total=item?Math.floor(item.price*(100-(promo?.percent??0))/100):0;
  const paymentParams={id:id??'',plan:planId,method,promo:code};
  const purchase=data?.purchases.find(t=>data.course?t.course_id===data.course.id:data.plan?t.plan_id===data.plan.id:false);
  if(screen==='payment-methods')return <PaymentMethods method={method} onSelect={setMethod}
    onConfirm={()=>go('checkout',{...paymentParams,method},true)} />;
  const titles:Record<string,string>={checkout:'Course Checkout',promo:'Promo Codes',premium:'EduPath Premium'};
  const applyPromo=()=>{if(promo)go('checkout',{...paymentParams,promo:promo.code},true);};
  return <Screen title={titles[screen]} tabContext={screen==='premium'?'profile':'explore'}
    tools={screen==='checkout'&&item&&!purchase&&!data?.owned&&total>0?<IconBtn label="Payment methods" name="lock-outline" onPress={()=>go('payment-methods',paymentParams)} />:undefined}
    footer={screen==='promo'&&data?<>{promo?<View style={[S.wrap,{backgroundColor:C.peach,borderRadius:9,padding:8}]}>
      <Icon name="verified" color={C.orangeInk} size={16} /><Txt size={11} weight="bold" tone={C.orangeInk}>{promo.code} · {item?'Saving '+amount(item.price-total):promo.percent+'% off'}</Txt>
    </View>:null}<View style={[S.wrap,{justifyContent:'center'}]}><Btn label="Cancel" kind="outline" onPress={()=>back('explore')} />
      <View style={{flexGrow:1,flexBasis:175}}><Btn label="Apply to Checkout" icon="arrow-forward" disabled={!promo} onPress={applyPromo} /></View>
    </View></>:screen==='premium'&&data?.plan?<>{purchase?<Btn label="View receipt" kind="outline" onPress={()=>go('receipt',{id:purchase.id})} />
      :<Btn label="Continue to demo payment" icon="arrow-forward" onPress={()=>go('checkout',{plan:data.plan!.id})} />}
      <Txt size={11} tone={C.muted} style={{textAlign:'center'}}>One-time demo purchase</Txt>
    </>:screen==='checkout'&&item?<><ErrorText>{action.error}</ErrorText>
      {!purchase&&!data?.owned?<><Btn label={total?`Confirm demo payment · ${money(total)}`:'Confirm free enrollment'} icon="lock-outline" busy={action.busy}
        disabled={!!code.trim()&&!promo} onPress={()=>void action.run(async()=>{
          const result=await read<string>(db.rpc('purchase',{p_course:data?.course?.id??null,p_plan:data?.plan?.id??null,p_method:method,p_promo:promo?.code??'',p_quote:total}));
          setReceipt(result);go('receipt',{id:result,success:'yes'},true);
        })} /><Txt size={11} tone={C.muted} style={{textAlign:'center'}}>Confirm this order to unlock access.</Txt></>:null}</>:undefined}>
    <State state={state}>{data&&(()=>{
      if(screen==='promo')return <>
        <Card><Txt size={11} weight="interBold">ENTER PROMO CODE</Txt>
          <View style={[S.wrap,{alignItems:'center'}]}><View style={{flexGrow:1,flexBasis:150}}><Field accessibilityLabel="Promo code" value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={24} placeholder="Promo code" /></View>
            <Btn label="Apply" kind="purple" icon="arrow-forward" disabled={!promo} onPress={applyPromo} />
          </View>
          {code.trim()&&!promo?<ErrorText>This promo code is unavailable.</ErrorText>:null}
          <View style={{backgroundColor:C.warm,padding:8,borderRadius:9}}><Txt size={11} tone={C.orangeInk}>One voucher per eligible demo order.</Txt></View>
        </Card>
        <View style={S.between}><Section title="Available for Your Order" icon="sell" /><Badge warm>{data.promos.length+' available'}</Badge></View>
        {data.promos.length?data.promos.map(p=>{
          const selected=promo?.code===p.code;
          return <Pressable key={p.code} accessibilityRole="radio" accessibilityState={{checked:selected}} onPress={()=>setCode(p.code)}>
            <Card style={{borderColor:selected?C.orange:C.line}}>
              <View style={[S.wrap,{justifyContent:'space-between'}]}><View style={S.wrap}><Badge warm>{p.percent+'% OFF'}</Badge><Badge>{p.code}</Badge></View>
                <Icon name={selected?'check-circle':'radio-button-unchecked'} color={selected?C.orange:C.faint} />
              </View><Txt weight="bold">{p.description}</Txt>
              <View style={[S.wrap,{backgroundColor:C.pale,padding:7,borderRadius:8}]}>
                <Icon name="event" size={14} /><Txt size={11} tone={C.muted} style={{flexGrow:1,flexShrink:1}}>{p.expires_at?'Available until '+day(p.expires_at):'Available for this demo'}</Txt>
                {selected?<Txt size={10} weight="interBold" tone={C.orangeInk}>SELECTED</Txt>:null}
              </View>
            </Card>
          </Pressable>;
        }):<Empty title="No promo codes available" />}
      </>;
      if(screen==='premium')return data.plan?<><GradientPanel>
        <Badge warm>{purchase?'PLAN ACTIVE':'ONE-TIME PLAN'}</Badge><Txt size={25} weight="heavy" tone={C.card}>Supercharge Your Learning Journey</Txt>
        <Txt tone="#efedff">{data.plan.description}</Txt><View style={S.row}><Icon name="premium-mark" size={22} />
          <Txt size={11} tone="#efedff" style={S.flexText}>{purchase?'Current: '+data.plan.title:'Selected: '+data.plan.title}</Txt>
        </View></GradientPanel>
        <Section title="Choose Your Plan" />
        <Card style={{backgroundColor:C.pale}}><View style={[S.wrap,{justifyContent:'space-between'}]}><Txt weight="bold">Free Learner</Txt>{!purchase?<Badge tone="neutral">CURRENT</Badge>:null}</View>
          <Txt size={18} weight="heavy">{amount(0)}</Txt><Txt size={12} tone={C.muted}>Explore courses, preview lessons and enroll in free courses.</Txt>
        </Card>
        <Card style={{borderColor:C.accent}}>
          <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={16} weight="bold" style={S.flexText}>{data.plan.title}</Txt><Icon name="check-circle" /></View>
          <Txt size={23} tone={C.purple} weight="heavy">{money(data.plan.price)}</Txt><Badge warm>ONE-TIME DEMO PURCHASE</Badge>
          <Txt size={12} tone={C.muted}>{data.plan.description}</Txt>
        </Card>
        <Card><Section title="Learning Features" />
          <Row title="Course Catalog & Syllabi" icon="menu-book" onPress={()=>go('explore')} />
          <Row title="Completion Certificates" icon="workspace-premium" onPress={()=>go('certificates')} />
          <Row title="Progress & Instructor Feedback" icon="insights" onPress={()=>go('gradebook')} />
        </Card>
        {purchase?<Card><Section title="Premium Study Track" />
          <Row title="Learning Settings" icon="flag" onPress={()=>go('learning-settings')} /><Row title="Practice Library" icon="quiz" onPress={()=>go('practice')} /><Row title="Scheduled Reviews" icon="event" onPress={()=>go('repetition')} />
        </Card>:null}
      </>:<Empty title="Premium plan unavailable" />;
      if(!item)return <Empty title="This item is unavailable" />;
      return <>
        <View style={[S.between,{backgroundColor:C.pale,borderRadius:12,padding:10}]}>
          <View style={S.row}><Icon name="verified-user" size={17} /><Txt size={11} weight="interBold" tone={C.purple}>SIMULATED CHECKOUT</Txt></View><Badge tone="neutral">DEMO</Badge>
        </View>
        <Card><View style={[S.row,{alignItems:'flex-start'}]}>
          {data.course?<View style={{width:87}}><Cover course={data.course} height={92} /></View>:<View style={S.iconBox}><Icon name="workspace-premium" /></View>}
          <View style={{flex:1,minWidth:0,gap:6}}><Badge>{data.course?'COURSE ORDER':'PREMIUM ORDER'}</Badge><Title size={18}>{item.title}</Title></View>
        </View><View style={[S.between,{borderTopColor:C.line,borderTopWidth:1,paddingTop:11}]}>
          <Txt size={12} tone={C.muted}>Original fee</Txt><Txt size={16} weight="bold">{money(item.price)}</Txt>
        </View></Card>
        {purchase||data.owned||receipt?<Card><Badge tone="green">ALREADY OWNED</Badge>
          {purchase||receipt?<Btn label="View receipt" kind="outline" onPress={()=>go('receipt',{id:purchase?.id??receipt})} />:null}
          {data.course?<Btn label="Open syllabus" onPress={()=>go('syllabus',{id:data.course!.id})} />:<Btn label="Open Premium" onPress={()=>go('premium')} />}
        </Card>:<>
          <Card><Row title="Promo Code & Vouchers" sub={promo?`${promo.code} · ${promo.percent}% off`:'Apply a voucher'} icon="sell" trailing={<Txt size={12} tone={C.purple} weight="bold">Change ›</Txt>} onPress={()=>go('promo',paymentParams)} />
            {promo?<Btn label="Remove promo code" kind="text" onPress={()=>setCode('')} />:null}
          </Card>
          {total>0?<Card><Row title="Payment Method" sub={method} icon="payments" trailing={<Txt size={12} tone={C.purple} weight="bold">Change ›</Txt>} onPress={()=>go('payment-methods',paymentParams)} /></Card>:null}
          <Card><Section title="Investment Summary" />
            <Row title="Subtotal" trailing={<Txt weight="semi">{amount(item.price)}</Txt>} />
            {promo?<Row title={`Voucher · ${promo.code}`} trailing={<Txt tone={C.green} weight="semi">−{amount(item.price-total)}</Txt>} />:null}
            <View style={{borderTopWidth:1,borderTopColor:C.line,paddingTop:3}}><Row title="Total Investment" trailing={<Txt size={21} weight="heavy" tone={C.purple}>{amount(total)}</Txt>} /></View>
          </Card><GradientPanel tone="soft"><Row title="Simulated payment" icon="verified-user" sub="Demo checkout records your purchase and access. No money is charged." /></GradientPanel>
        </>}
      </>;
    })()}</State>
  </Screen>;
}

export function Receipts({id,success}:{id?:string;success?:string}) {
  const {profile}=useAuth();
  const me=profile!.id;
  const [year,setYear]=useState('All years');
  const [type,setType]=useState('All');
  const action=useAction();
  const state=useData(()=>read<Transaction[]>(db.from('transactions').select('*').eq('user_id',me).order('created_at',{ascending:false})),[me]);
  const item=state.data?.find(t=>t.id===id);
  const years=[...new Set((state.data??[]).map(t=>day(t.created_at).slice(0,4)))];
  const period=(state.data??[]).filter(t=>year==='All years'||day(t.created_at).startsWith(year));
  const filtered=period.filter(t=>type==='All'||(type==='Courses'?t.course_id:t.plan_id));
  const months=new Map<string,Transaction[]>();
  filtered.forEach(transaction=>{
    const month=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(transaction.created_at));
    months.set(month,[...(months.get(month)??[]),transaction]);
  });
  const share=()=>{if(item)void action.run(async()=>{await Share.share({message:`EduPath demo receipt
${item.description}
${amount(item.amount)} · ${item.method}
${dateTime(item.created_at)} GMT+7
Reference: ${item.id}`});});};
  return <Screen title={id?'Demo Receipt':'Transaction History'} tabContext="profile"
    tools={id&&item?<IconBtn name="share" label="Share receipt details" onPress={share} />:!id?<IconBtn name="close" label="Close transaction history" onPress={()=>back('profile')} />:undefined}>
    <State state={state}>{id?(item?<><Card raised style={{borderTopColor:C.purple,borderTopWidth:4}}>
      <View style={[S.wrap,{justifyContent:'space-between'}]}><View style={S.row}><View style={[S.iconBox,{backgroundColor:C.purple}]}><Icon name="school" color={C.card} /></View>
        <View><Txt size={18} weight="heavy">EduPath</Txt><Txt size={10} tone={C.muted}>LEARNING PLATFORM</Txt></View></View>
        <Badge tone="green">{success?'PAYMENT COMPLETE':'DEMO RECEIPT'}</Badge></View>
      <View style={{backgroundColor:C.pale,padding:10,gap:5,borderRadius:9}}><Txt size={10} weight="interBold" tone={C.muted}>ISSUE DATE</Txt><Txt size={12}>{dateTime(item.created_at)} GMT+7</Txt></View>
      <Txt size={11} weight="interBold" tone={C.muted}>ISSUED TO</Txt><View style={{backgroundColor:C.bg,padding:10,borderRadius:9}}><Txt weight="bold">{profile!.name}</Txt></View>
      <Txt size={11} weight="interBold" tone={C.muted}>{item.course_id?'COURSE ENROLLMENT':'DEMO PLAN'}</Txt>
      <View style={{backgroundColor:C.pale,padding:10,borderRadius:9}}><Txt size={15} weight="bold">{item.description}</Txt></View>
      <View style={{borderTopWidth:1,borderTopColor:C.line,paddingTop:10,gap:9}}>
        <View style={[S.wrap,{backgroundColor:C.blue,justifyContent:'space-between',padding:10,borderRadius:9}]}>
          <View><Txt size={11} weight="interBold">TOTAL AMOUNT PAID</Txt><Txt size={10} tone={C.muted}>Simulated payment</Txt></View>
          <Txt size={21} weight="heavy" tone={C.purple}>{amount(item.amount)}</Txt>
        </View>
        <Row title={item.method} sub="Payment method" icon="payments" trailing={<Badge warm>SUCCESS</Badge>} />
        <Txt size={11} weight="interBold" tone={C.muted}>TRANSACTION REFERENCE</Txt>
        <Txt size={12} tone={C.muted}>{item.id}</Txt>
      </View>
    </Card><Btn label={item.course_id?'Start learning':'Open Premium'} onPress={()=>item.course_id?go('syllabus',{id:item.course_id},true):go('premium',{},true)} />
      <Btn label="Share Receipt Details" kind="outline" icon="share" busy={action.busy} onPress={share} />
      <Btn label="Return to Transaction History" kind="text" onPress={()=>go('transactions')} /><ErrorText>{action.error}</ErrorText></>:<Empty title="Receipt unavailable" />)
      :state.data?.length?<><Chips rail items={['All years',...years].map(x=>({id:x,title:x==='All years'?x:'Year '+x}))} selected={year} onSelect={setYear} />
        <Card>
          <View style={S.between}><Txt size={11} weight="interBold" tone={C.muted}>{year==='All years'?'TOTAL SPENT':'TOTAL SPENT ('+year+')'}</Txt><Icon name="receipt-long" /></View>
          <Txt size={28} weight="heavy">{amount(period.reduce((sum,t)=>sum+t.amount,0))}</Txt>
          <View style={[S.wrap,{backgroundColor:C.pale,padding:8,borderRadius:8}]}>
            <Txt size={12}>{period.filter(t=>t.course_id).length+' enrollments'}</Txt><Txt size={12}>{period.filter(t=>t.plan_id).length+' plan purchases'}</Txt>
          </View>
        </Card>
        <Chips items={['All','Courses','Premium'].map(x=>({id:x,title:x}))} selected={type} onSelect={setType} />
        {filtered.length?[...months.entries()].map(([month,transactions])=><View key={month} style={S.stack}>
          <View style={S.between}><Section title={month} icon="event" /><Txt size={11} tone={C.muted}>{transactions.length+' transactions'}</Txt></View>
          {transactions.map(t=><Pressable key={t.id} accessibilityRole="button" onPress={()=>go('receipt',{id:t.id})}>
            <Card><Row title={t.description} sub={t.course_id?'Course enrollment':'Demo plan'} icon={t.course_id?'menu-book':'workspace-premium'} trailing={<Txt weight="bold">{amount(t.amount)}</Txt>} />
              <View style={[S.wrap,{backgroundColor:C.pale,borderRadius:8,padding:8}]}><Icon name="payments" size={15} />
                <Txt size={11} tone={C.muted} style={{flexGrow:1,flexShrink:1}}>{t.method+' · '+dateTime(t.created_at)}</Txt><Badge tone="green">Successful</Badge>
              </View>
            </Card>
          </Pressable>)}
        </View>):<Empty title="No transactions match these filters" />}
        <Btn label="Contact Support" kind="text" icon="help-outline" onPress={()=>go('help')} />
      </>:<Empty title="No transactions yet" icon="receipt-long" />}</State>
  </Screen>;
}

export function Support({invite=false}:{invite?:boolean}) {
  const [topic,setTopic]=useState('Course content');
  const [body,setBody]=useState('');
  const [success,setSuccess]=useState('');
  const action=useAction();
  const link='https://edupath.example.com/invite/demo';
  const copy=()=>void action.run(async()=>{Clipboard.setString(link);setSuccess('Link copied');});
  const submit=()=>void action.run(async()=>{
    await read(db.from('feedback').insert({topic,body:body.trim()}));setBody('');setSuccess('Feedback received');
  });
  return <Screen title={invite?'Invite Friends':'Help Center'} tabContext="profile"
    footer={invite?undefined:<><ErrorText>{action.error}</ErrorText>{success?<Badge tone="green">{success}</Badge>:null}
      <Btn label="Send feedback" icon="send" disabled={!body.trim()} busy={action.busy} onPress={submit} /></>}>
    <GradientPanel tone="brand">
      <Badge>{invite?'EDUPATH INVITE':'EDUPATH CARE CENTER'}</Badge>
      <View style={[S.row,{alignItems:'flex-start'}]}>
        <View style={{flex:1,minWidth:0,gap:6}}>
          <Txt size={22} weight="heavy" tone={C.card}>{invite?'Invite Friends, Learn Together':'We’re here to help you keep learning'}</Txt>
          <Txt size={12} tone="#efedff">{invite?'Copy the sample link to share the EduPath demo.':'Send feedback about a course or your experience using EduPath.'}</Txt>
        </View><View style={[S.iconBox,{backgroundColor:'#ffffff24'}]}><Icon name={invite?'invite-link':'support-agent'} size={25} color={C.card} /></View>
      </View>
    </GradientPanel>
    {invite?<Card>
      <Txt size={11} weight="interBold" tone={C.muted}>DIRECT INVITE LINK</Txt>
      <View style={[S.wrap,{backgroundColor:C.pale,padding:10,borderRadius:9}]}><Icon name="link" size={17} /><Txt size={12} tone={C.purple} style={{flex:1,minWidth:0}}>{link}</Txt></View>
      <Btn label="Copy sample link" icon="content-copy" onPress={copy} />
      <ErrorText>{action.error}</ErrorText>{success?<Badge tone="green">{success}</Badge>:null}
    </Card>:<Card>
      <View style={[S.wrap,{justifyContent:'space-between'}]}><Section title="Report an Issue or Send Feedback" icon="rate-review" /><Badge>DEMO SUPPORT</Badge></View>
      <Txt size={12} weight="bold">Problem classification</Txt>
      <Chips items={['Course content','App experience','Other'].map(x=>({id:x,title:x}))} selected={topic} onSelect={setTopic} />
      <View style={[S.wrap,{justifyContent:'space-between'}]}><Txt size={12} weight="bold">Describe the issue</Txt><Txt size={11} tone={C.muted}>{body.length} / 4000</Txt></View>
      <Field accessibilityLabel="Your feedback" placeholder="Describe what happened and which screen you were using." multiline value={body} onChangeText={setBody} maxLength={4000} />
    </Card>}
  </Screen>;
}
