import { useState } from 'react';
import { Clipboard, View } from 'react-native';
import { db, read, useAction, useData } from './data';
import { Course, Transaction, amount, dateTime, money } from './model';
import { useAuth } from './session';
import { Badge, Btn, C, Card, Chips, Cover, Empty, ErrorText, Field, Icon, Row, S, Screen, Section, State, Title, Txt, go } from './ui';

type Plan={id:string;title:string;description:string;price:number};
type Promo={code:string;description:string;percent:number;expires_at:string|null};
const methods=[{id:'E-wallet',title:'E-wallet',icon:'account-balance-wallet'},{id:'Bank transfer',title:'Bank transfer',icon:'account-balance'},{id:'Card',title:'Card',icon:'credit-card'}];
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
  const titles:Record<string,string>={checkout:'Course Checkout','payment-methods':'Payment Methods',promo:'Promo Codes',premium:'EduPath Premium'};
  return <Screen title={titles[screen]} footer={screen==='checkout'&&item?<><ErrorText>{action.error}</ErrorText>
    {!purchase&&!data?.owned?<Btn label={total?`Confirm demo payment · ${money(total)}`:'Confirm free enrollment'} icon="arrow-forward" busy={action.busy}
      disabled={!!code.trim()&&!promo} onPress={()=>void action.run(async()=>{
        const result=await read<string>(db.rpc('purchase',{p_course:data?.course?.id??null,p_plan:data?.plan?.id??null,p_method:method,p_promo:promo?.code??'',p_quote:total}));
        setReceipt(result);go('receipt',{id:result,success:'yes'},true);
      })} />:null}</>:undefined}>
    <State state={state}>{data&&(()=>{
      if(screen==='payment-methods')return <>
        <Title sub="Choose a method for your simulated payment.">Payment Method</Title>
        {methods.map(m=><Card key={m.id}><Row title={m.title} icon={m.icon} sub="Demo payment" trailing={<Icon name={method===m.id?'check-circle':'radio-button-unchecked'} />} onPress={()=>setMethod(m.id)} /></Card>)}
        <Btn label="Use payment method" onPress={()=>go('checkout',{...paymentParams,method},true)} />
      </>;
      if(screen==='promo')return <>
        <Card><Section title="Enter promo code" /><Field label="Promo code" value={code} onChangeText={setCode} autoCapitalize="characters" maxLength={24} />
          <Btn label="Apply" disabled={!promo} onPress={()=>go('checkout',{...paymentParams,promo:promo!.code},true)} />
          {code.trim()&&!promo?<ErrorText>This promo code is unavailable.</ErrorText>:null}</Card>
        <Section title="Available for this demo" />
        {data.promos.map(p=><Card key={p.code}><Badge warm>{`${p.percent}% OFF`}</Badge><Row title={p.code} sub={p.description} icon="sell" onPress={()=>setCode(p.code)} /></Card>)}
      </>;
      if(screen==='premium')return data.plan?<><Card style={{backgroundColor:C.soft}}><Icon name="auto-awesome" size={44} />
        <Badge>{purchase?'PLAN ACTIVE':'PREMIUM PLAN'}</Badge><Title>Supercharge Your Learning Journey</Title>
        <Txt>{data.plan.description}</Txt></Card><Card><Row title="Free Learner" sub="Explore courses and enroll in free lessons." icon="school" />
          <Row title={data.plan.title} sub={`${money(data.plan.price)} · one-time demo purchase`} icon="workspace-premium" /></Card>
        {purchase?<><Card><Section title="Premium Study Track" /><Txt>Build a consistent routine with an assessment, a study goal and spaced review.</Txt>
          <Row title="Learning Settings" icon="flag" onPress={()=>go('learning-settings')} /><Row title="Practice Library" icon="quiz" onPress={()=>go('practice')} /><Row title="Scheduled Reviews" icon="event" onPress={()=>go('repetition')} /></Card>
          <Btn label="View receipt" kind="outline" onPress={()=>go('receipt',{id:purchase.id})} /></>:<Btn label="Continue to demo payment" onPress={()=>go('checkout',{plan:data.plan!.id})} />}
      </>:<Empty title="Premium plan unavailable" />;
      if(!item)return <Empty title="This item is unavailable" />;
      return <>
        <Badge warm>SIMULATED CHECKOUT</Badge>
        <Card>{data.course?<Cover course={data.course} height={122} />:null}<Badge>{data.course?'COURSE ORDER':'PREMIUM ORDER'}</Badge>
          <Title size={21}>{item.title}</Title><Txt size={18} weight="bold">{money(item.price)}</Txt></Card>
        {purchase||data.owned||receipt?<Card><Badge tone="green">ALREADY OWNED</Badge>
          {purchase||receipt?<Btn label="View receipt" kind="outline" onPress={()=>go('receipt',{id:purchase?.id??receipt})} />:null}
          {data.course?<Btn label="Open syllabus" onPress={()=>go('syllabus',{id:data.course!.id})} />:<Btn label="Open Premium" onPress={()=>go('premium')} />}
        </Card>:<>
          <Card><Row title="Promo code" sub={promo?`${promo.code} · ${promo.percent}% off`:'Apply a voucher'} icon="sell" onPress={()=>go('promo',paymentParams)} />
            {promo?<Btn label="Remove promo code" kind="text" onPress={()=>setCode('')} />:null}
            {total>0?<Row title="Payment method" sub={method} icon="payments" onPress={()=>go('payment-methods',paymentParams)} />:null}</Card>
          <Card><Section title="Investment Summary" />
            <Row title="Subtotal" trailing={<Txt weight="semi">{amount(item.price)}</Txt>} />
            {promo?<Row title={`Voucher · ${promo.code}`} trailing={<Txt tone={C.green} weight="semi">−{amount(item.price-total)}</Txt>} />:null}
            <Row title="Total due" trailing={<Txt size={20} weight="heavy" tone={C.orangeInk}>{amount(total)}</Txt>} />
            <Txt size={12} tone={C.muted}>Demo checkout records your purchase and access. No money is charged.</Txt>
          </Card>
        </>}
      </>;
    })()}</State>
  </Screen>;
}

export function Receipts({id,success}:{id?:string;success?:string}) {
  const {profile}=useAuth();
  const me=profile!.id;
  const state=useData(()=>read<Transaction[]>(db.from('transactions').select('*').eq('user_id',me).order('created_at',{ascending:false})),[me]);
  const item=state.data?.find(t=>t.id===id);
  return <Screen title={id?'Demo Receipt':'Transaction History'}>
    <State state={state}>{id?(item?<><Card>
      <Badge tone="green">{success?'PAYMENT COMPLETE':'DEMO RECEIPT'}</Badge><Title>{item.description}</Title>
      <Txt size={26} weight="heavy">{amount(item.amount)}</Txt>
      <Row title="Payment method" sub={item.method} icon="payments" /><Row title="Date" sub={`${dateTime(item.created_at)} GMT+7`} icon="event" />
      <Row title="Reference" sub={item.id} icon="receipt-long" />
      <Txt tone={C.muted} size={12}>This receipt records a simulated transaction.</Txt>
    </Card><Btn label={item.course_id?'Start learning':'Open Premium'} onPress={()=>item.course_id?go('syllabus',{id:item.course_id},true):go('premium',{},true)} />
      <Btn label="Transaction history" kind="outline" onPress={()=>go('transactions')} /></>:<Empty title="Receipt unavailable" />)
      :state.data?.length?state.data.map(t=><Card key={t.id}><Row title={t.description} sub={`${dateTime(t.created_at)} · ${t.method}`}
        icon="receipt-long" trailing={<Badge>{amount(t.amount)}</Badge>} onPress={()=>go('receipt',{id:t.id})} /></Card>):<Empty title="No transactions yet" icon="receipt-long" />}</State>
  </Screen>;
}

export function Support({invite=false}:{invite?:boolean}) {
  const [topic,setTopic]=useState('Course content');
  const [body,setBody]=useState('');
  const [success,setSuccess]=useState('');
  const action=useAction();
  const link='https://edupath.example.com/invite/demo';
  return <Screen title={invite?'Invite Friends':'Help Center'}><Card style={{backgroundColor:C.soft}}>
    <Icon name={invite?'group-add':'support-agent'} size={36} /><Title>{invite?'Learn better together':'Send feedback'}</Title>
    <Txt>{invite?'Copy the sample link to share the EduPath demo.':'Tell us about your experience with EduPath.'}</Txt>
  </Card>
  {invite?<Card><Badge>DEMO INVITE</Badge><Txt style={{flexShrink:1}}>{link}</Txt>
    <Btn label="Copy sample link" icon="content-copy" onPress={()=>void action.run(async()=>{Clipboard.setString(link);setSuccess('Link copied');})} />
  </Card>:<Card><Section title="Feedback topic" /><Chips items={['Course content','App experience','Other'].map(x=>({id:x,title:x}))} selected={topic} onSelect={setTopic} />
    <Field label="Your feedback" multiline value={body} onChangeText={setBody} maxLength={4000} />
    <Btn label="Send feedback" icon="send" disabled={!body.trim()} busy={action.busy} onPress={()=>void action.run(async()=>{
      await read(db.from('feedback').insert({topic,body:body.trim()}));setBody('');setSuccess('Feedback received');
    })} /></Card>}
  <ErrorText>{action.error}</ErrorText>{success?<Badge tone="green">{success}</Badge>:null}
  </Screen>;
}
