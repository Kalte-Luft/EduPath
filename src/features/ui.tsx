import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image, ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { router, type Href } from 'expo-router';
import { ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, TextInputProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Course, Profile, money } from './model';
import { useAuth } from './session';

export const C = {
  bg: '#f9f9ff', card: '#ffffff', ink: '#151c27', muted: '#464554', faint: '#777586',
  purple: '#2a14b4', accent: '#4338ca', soft: '#efedff', pale: '#eef1ff',
  line: '#dce2f3', blue: '#e7eefe', orange: '#fd761a', orangeInk: '#341100',
  peach: '#ffdbca', warm: '#fff2eb', red: '#ba1a1a', green: '#137456', mint: '#e0f8ee',
};

type IconName = keyof typeof MaterialIcons.glyphMap;
const figmaIcons:Record<string,number> = {
  'figma-home':require('../../assets/edupath/home-icon-0.svg'),
  'figma-explore':require('../../assets/edupath/home-icon-1.svg'),
  'figma-courses':require('../../assets/edupath/home-icon-2.svg'),
  'figma-groups':require('../../assets/edupath/home-icon-3.svg'),
  'figma-profile':require('../../assets/edupath/home-icon-4.svg'),
  'figma-bell':require('../../assets/edupath/home-icon-5.svg'),
  'figma-account':require('../../assets/edupath/home-icon-6.svg'),
  'intro-0':require('../../assets/edupath/intro-icon-0.svg'),
  'intro-1':require('../../assets/edupath/intro-icon-1.svg'),
  'intro-2':require('../../assets/edupath/intro-icon-2.svg'),
};

const restoredIcons: Record<string, [number, number, number]> = {
  'streak-flame': [require('../../assets/edupath/restored/streak-flame.svg'), 32, 36],
  'premium-mark': [require('../../assets/edupath/restored/premium-mark.svg'), 13, 13],
  'badge-first': [require('../../assets/edupath/restored/badge-first.svg'), 18.6667, 23.3333],
  'xp-medal': [require('../../assets/edupath/restored/xp-medal.svg'), 9, 17],
  'badge-lock': [require('../../assets/edupath/restored/badge-lock.svg'), 10.6667, 22],
  'badge-streak': [require('../../assets/edupath/restored/badge-streak.svg'), 18.6667, 21],
  'badge-finish': [require('../../assets/edupath/restored/badge-finish.svg'), 18.6667, 24.5],
  'badge-quiz': [require('../../assets/edupath/restored/badge-quiz.svg'), 22.1804, 23.3333],
  'certificate-medal': [require('../../assets/edupath/restored/certificate-medal.svg'), 10, 12],
  'invite-link': [require('../../assets/edupath/restored/invite-link.svg'), 15, 7.5],
  'achievement-flame': [require('../../assets/edupath/restored/achievement-flame.svg'), 28, 31.5],
  'goal-academic': [require('../../assets/edupath/restored/goal-academic.svg'), 21, 15],
  'goal-career': [require('../../assets/edupath/restored/goal-career.svg'), 19, 11],
  'goal-exam': [require('../../assets/edupath/restored/goal-exam.svg'), 21, 17],
  'goal-hobby': [require('../../assets/edupath/restored/goal-hobby.svg'), 14, 19],
  'goal-language': [require('../../assets/edupath/restored/goal-language.svg'), 21, 19],
  'goal-tip': [require('../../assets/edupath/restored/goal-tip.svg'), 12, 15],
  'home-calendar': [require('../../assets/edupath/restored/home-calendar.svg'), 15, 16.6667],
  'home-message': [require('../../assets/edupath/restored/home-message.svg'), 15.8333, 15.8333],
  'home-quests': [require('../../assets/edupath/restored/home-quests.svg'), 15, 15.75],
  'home-search': [require('../../assets/edupath/restored/home-search.svg'), 15, 15],
  'home-streak': [require('../../assets/edupath/restored/home-streak.svg'), 11.3333, 12.75],
  'home-xp': [require('../../assets/edupath/restored/home-xp.svg'), 13.3333, 13.3333],
  'intro-active': [require('../../assets/edupath/restored/intro-active.svg'), 20, 20],
  'intro-foundation': [require('../../assets/edupath/restored/intro-foundation.svg'), 14, 11],
  'intro-locked': [require('../../assets/edupath/restored/intro-locked.svg'), 12, 16],
  'level-advanced': [require('../../assets/edupath/restored/level-advanced.svg'), 12, 10],
  'level-beginner': [require('../../assets/edupath/restored/level-beginner.svg'), 15, 15],
  'level-intermediate': [require('../../assets/edupath/restored/level-intermediate.svg'), 15, 15],
  'level-tip': [require('../../assets/edupath/restored/level-tip.svg'), 17, 14],
  'pace-10': [require('../../assets/edupath/restored/pace-10.svg'), 24, 28],
  'pace-20': [require('../../assets/edupath/restored/pace-20.svg'), 17, 17],
  'pace-30': [require('../../assets/edupath/restored/pace-30.svg'), 12, 10],
  'pace-60': [require('../../assets/edupath/restored/pace-60.svg'), 17, 17],
  'pace-timer': [require('../../assets/edupath/restored/pace-timer.svg'), 17, 16],
  'placement-award': [require('../../assets/edupath/restored/placement-award.svg'), 12, 16],
  'placement-insight': [require('../../assets/edupath/restored/placement-insight.svg'), 16, 17],
  'track-english': [require('../../assets/edupath/restored/track-english.svg'), 23.3333, 23.3333],
  'track-python': [require('../../assets/edupath/restored/track-python.svg'), 23.3333, 18.6667],
};

export function Icon({ name, color = C.purple, size = 20 }: {name: string; color?: string; size?: number}) {
  const source=restoredIcons[name];
  if(source)return <Image source={source[0]} tintColor={color} contentFit="contain" style={{width:source[1],height:source[2]}} />;
  if(figmaIcons[name])return <Image source={figmaIcons[name]} tintColor={color} contentFit="contain" style={{width:size,height:size}} />;
  return <MaterialIcons name={(name in MaterialIcons.glyphMap ? name : 'circle') as IconName} color={color} size={size} />;
}
export function screenHref(screen:string,params:Record<string,string>={}):Href {
  return {pathname:'/[screen]',params:{screen,...params}} as Href;
}
export function go(screen: string, params: Record<string, string> = {}, replace = false) {
  const href = screenHref(screen,params);
  if (replace) router.replace(href);
  else router.push(href);
}
export function back(fallback = 'home') {
  if (router.canGoBack()) router.back();
  else go(fallback, {}, true);
}
export function Txt({ children, style, tone, size = 14, weight = 'regular', lines }: {
  children: ReactNode; style?: TextStyle; tone?: string; size?: number;
  weight?: 'regular'|'medium'|'semi'|'bold'|'heavy'|'inter'|'interBold'; lines?: number;
}) {
  const prefs = useAuth().preferences;
  const fonts = {regular:'Jakarta',medium:'JakartaMedium',semi:'JakartaSemi',bold:'JakartaBold',heavy:'JakartaHeavy',inter:'InterSemi',interBold:'InterBold'};
  const scaled = prefs?.large_text ? Math.round(size * 1.12) : size;
  const color = prefs?.high_contrast && [C.muted, C.faint].includes(tone ?? '') ? C.ink : (tone ?? C.ink);
  return <Text numberOfLines={lines} style={[{ color, fontSize: scaled, lineHeight: Math.ceil(scaled * 1.38), fontFamily: fonts[weight] }, style]}>{children}</Text>;
}
export function Title({ children, sub, size = 24 }: { children: ReactNode; sub?: ReactNode; size?: number }) {
  return <View style={S.smallGap}><Txt weight="heavy" size={size}>{children}</Txt>{sub ? <Txt tone={C.muted}>{sub}</Txt> : null}</View>;
}
export function Card({ children, style, raised = false }: {children: ReactNode; style?: ViewStyle; raised?: boolean}) {
  return <View style={[S.card,raised&&S.raised,style]}>{children}</View>;
}
export function Badge({ children, warm = false, tone }: {children: ReactNode; warm?: boolean; tone?: 'green'|'neutral'}) {
  return <View style={[S.badge,{backgroundColor:tone==='green'?C.mint:tone==='neutral'?C.blue:warm?C.peach:C.soft}]}>
    <Txt size={10} weight="interBold" tone={tone==='green'?C.green:tone==='neutral'?C.muted:warm?C.orangeInk:C.purple}>{children}</Txt>
  </View>;
}
export function Btn({ label, onPress, kind = 'orange', icon, disabled, busy, minHeight = 48 }: {
  label: string; onPress: () => void; kind?: 'orange'|'purple'|'outline'|'text'; icon?: string; disabled?: boolean; busy?: boolean; minHeight?:number;
}) {
  const colors = { orange:[C.orange,C.orangeInk],purple:[C.purple,C.card],outline:[C.card,C.purple],text:['transparent',C.purple] };
  const [backgroundColor,color] = colors[kind];
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }} disabled={disabled || busy}
    onPress={onPress} style={({pressed}) => [S.button,{minHeight,backgroundColor,borderColor:kind==='outline'?C.line:backgroundColor,opacity:disabled||busy?0.55:pressed?0.8:1}]}>
    {busy ? <ActivityIndicator size="small" color={color} /> : <>
      {icon ? <Icon name={icon} color={color} size={19} /> : null}<Txt tone={color} weight="bold" style={{ textAlign: 'center', flexShrink: 1 }}>{label}</Txt>
    </>}
  </Pressable>;
}
export function IconBtn({name,label,onPress, filled}: {name:string;label:string;onPress:()=>void;filled?:boolean}) {
  return <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress} style={({pressed})=>[S.iconButton,filled && {backgroundColor:C.purple},pressed && {opacity:0.7}]}>
    <Icon name={name} color={filled?C.card:C.purple} />
  </Pressable>;
}
export function Section({ title, action, onPress, icon }: {title: string; action?: string; onPress?: () => void;icon?:string}) {
  return <View style={[S.between,{flexShrink:1,minWidth:0,gap:7}]}>
    {icon?<Icon name={icon} size={18} />:null}
    <Txt weight="bold" size={16} style={{flexGrow:1,flexShrink:1,minWidth:0}}>{title}</Txt>
    {action&&onPress?<Pressable onPress={onPress} hitSlop={9} accessibilityRole="button" style={{flexShrink:1,maxWidth:'48%'}}><Txt size={12} weight="bold" tone={C.purple} style={{textAlign:'right'}}>{action} ›</Txt></Pressable>:null}
  </View>;
}
export function Row({ title, sub, icon, trailing, onPress }: {title: string; sub?: ReactNode; icon?: string; trailing?: ReactNode; onPress?: () => void}) {
  const body = <>{icon ? <View style={S.iconBox}><Icon name={icon} /></View> : null}<View style={{flex:1, minWidth:0, gap:3}}><Txt weight="semi">{title}</Txt>{sub!=null ? <Txt size={12} tone={C.muted}>{sub}</Txt> : null}</View>{trailing!=null?<View style={{maxWidth:'42%',minWidth:0,flexShrink:1}}>{trailing}</View>:onPress?<Icon name="chevron-right" />:null}</>;
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[S.row,S.rowItem,pressed && {backgroundColor:C.pale}]}>{body}</Pressable>
    : <View style={[S.row,S.rowItem]}>{body}</View>;
}
export function Field({ label, icon, dark, ...props }: TextInputProps & {label?:string;icon?:string;dark?:boolean}) {
  const { preferences } = useAuth();
  return <View style={S.smallGap}>
    {label ? <Txt weight="semi">{label}</Txt> : null}
    <View style={[S.field,dark&&{backgroundColor:'#282e3a',borderColor:'#282e3a'}, props.multiline && {alignItems:'flex-start'}]}>{icon ? <Icon name={icon} color={C.faint} /> : null}
      <TextInput placeholderTextColor={C.faint} accessibilityLabel={label ?? props.placeholder} {...props}
        style={[S.input, props.multiline && {minHeight:90,textAlignVertical:'top'}, preferences?.large_text && {fontSize:16},dark&&{color:C.card}, props.style]} />
    </View>
  </View>;
}
export function Chips({ items, selected, onSelect, rail = false }: {items: {id:string;title:string;icon?:string}[]; selected?:string | string[]; onSelect:(id:string)=>void;rail?:boolean}) {
  const chips=items.map(item=>{
    const active = Array.isArray(selected) ? selected.includes(item.id) : selected === item.id;
    return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{selected:active}} onPress={()=>onSelect(item.id)} style={[S.chip,rail&&S.railChip,active&&{backgroundColor:C.accent}]}>
      {item.icon ? <Icon name={item.icon} size={16} color={active?C.card:C.purple} /> : null}
      <Txt size={12} weight="semi" tone={active?C.card:C.muted} style={S.flexText}>{item.title}</Txt>
    </Pressable>;
  });
  return rail?<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={S.chipRail}>{chips}</ScrollView>:<View style={S.wrap}>{chips}</View>;
}
export function Bar({ value, orange }: {value:number;orange?:boolean}) {
  const safe = Math.max(0,Math.min(100,value));
  return <View accessibilityRole="progressbar" accessibilityValue={{min:0,max:100,now:safe}} style={S.bar}><View style={{backgroundColor:orange?C.orange:C.accent,width:`${safe}%`,height:6,borderRadius:8}} /></View>;
}
export function ErrorText({ children }: {children?: string}) {
  return children ? <Txt tone={C.red}>{children}</Txt> : null;
}
export function Empty({ title = 'Nothing here yet', body, icon = 'inbox' }: { title?:string; body?:string; icon?:string }) {
  return <Card style={{alignItems:'center',paddingVertical:26}}><Icon name={icon} size={32} /><Txt weight="bold" size={16} style={{textAlign:'center'}}>{title}</Txt>{body ? <Txt tone={C.muted} style={{textAlign:'center'}}>{body}</Txt> : null}</Card>;
}
export function State({ state, children }: {state: {loading:boolean;error?:string;data?:unknown;refresh:()=>void}; children:ReactNode}) {
  if (state.error) return <Card><ErrorText>{state.error}</ErrorText><Btn label="Try again" kind="outline" onPress={state.refresh} /></Card>;
  if (state.loading && state.data === undefined) return <ActivityIndicator size="large" color={C.accent} style={{padding:24}} />;
  return <>{children}</>;
}

const covers: Record<string, ImageSource | number> = {
  python: require('../../assets/edupath/explore-0.jpg'),
  english: require('../../assets/edupath/explore-1.jpg'),
  pandas: require('../../assets/edupath/home-0.jpg'),
  'lan': require('../../assets/edupath/dash-0.jpg'),
  'minh': require('../../assets/edupath/restored/profile-minh.jpg'),
  'elena': require('../../assets/edupath/roster-2.jpg'),
  'lucas': require('../../assets/edupath/rank-3.jpg'),
};
export const brandLogo = require('../../assets/edupath/splash-0.png');
export function art(value: string | null | undefined) { return value ? covers[value] ?? (/^https:\/\//.test(value) ? { uri: value } : undefined) : undefined; }
export function Avatar({ person, size = 40 }: {person?: Pick<Profile,'avatar'|'name'> | null; size?:number}) {
  const source = art(person?.avatar);
  return source ? <Image source={source} style={{height:size,width:size,borderRadius:size/2,backgroundColor:C.soft}} contentFit="cover" />
    : <View style={{height:size,width:size,borderRadius:size/2,backgroundColor:C.soft,alignItems:'center',justifyContent:'center'}}><Txt weight="bold" tone={C.purple}>{person?.name.trim().charAt(0) || 'E'}</Txt></View>;
}
export function Cover({ course, height = 130 }: {course: Pick<Course,'cover'|'category_id'>; height?:number}) {
  const source = art(course.cover);
  return source ? <Image source={source} style={{width:'100%',height,borderRadius:9,backgroundColor:C.soft}} contentFit="cover" />
    : <View style={[S.coverFallback,{height}]}><Icon name={course.category_id==='english'?'translate':'terminal'} size={38} /></View>;
}
export function CourseTile({ course, instructor, onPress, action, compact, staticCard }: {
  course: Course; instructor?: string; onPress?:()=>void; action?:ReactNode; compact?: boolean; staticCard?:boolean;
}) {
  const layout=compact?[S.row,{alignItems:'flex-start'} as ViewStyle]:S.smallGap;
  const details=<>
      <View style={compact?{width:100}:undefined}><Cover course={course} height={compact?88:128} /></View>
      <View style={compact?{flex:1,minWidth:0,gap:3}:{paddingTop:5,gap:4}}>
        <Txt size={10} weight="interBold" tone={C.accent}>{course.category_id.toUpperCase()} • {course.level.toUpperCase()}</Txt>
        <Txt weight="bold" size={compact?14:16}>{course.title}</Txt>
        {instructor ? <Txt size={11} tone={C.muted}>{instructor}</Txt> : null}
        <Txt size={13} weight="bold" tone={C.purple}>{money(course.price)}</Txt>
      </View>
    </>;
  return <Card style={compact?{padding:10}:undefined}>
    {staticCard?<View style={layout}>{details}</View>:<Pressable accessibilityRole="button" onPress={onPress??(()=>go('course',{id:course.id}))} style={layout}>{details}</Pressable>}
    {action}
  </Card>;
}
export function SearchTrigger({label,onPress}:{label:string;onPress:()=>void}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({pressed})=>[S.searchTrigger,pressed&&{opacity:.8}]}>
    <Icon name="home-search" size={16} color={C.faint} />
    <Txt size={13} tone={C.faint} style={S.flexText}>{label}</Txt>
  </Pressable>;
}

export function GradientPanel({children,tone='brand',style}:{children:ReactNode;tone?:'brand'|'warm'|'soft';style?:ViewStyle}) {
  const colors = tone==='brand' ? [C.accent,C.purple,'#68469b'] as const
    : tone==='warm' ? [C.orange,'#9d4300'] as const : [C.pale,C.soft,'#fff2eb'] as const;
  return <LinearGradient colors={colors} start={{x:0,y:0}} end={{x:1,y:1}} style={[S.gradientPanel,style]}>{children}</LinearGradient>;
}

export function ChoiceRow({label,marker,selected,onPress}:{label:string;marker:string;selected:boolean;onPress:()=>void}) {
  return <Pressable accessibilityRole="radio" accessibilityState={{checked:selected}} onPress={onPress}
    style={({pressed})=>[S.choiceRow,selected&&{backgroundColor:C.blue,borderColor:C.line},pressed&&{opacity:.85}]}>
    <View style={[S.choiceMark,selected&&{backgroundColor:C.accent}]}>
      <Txt size={12} weight="interBold" tone={selected?C.card:C.ink}>{marker}</Txt>
    </View>
    <Txt weight="semi" style={{flex:1,minWidth:0}}>{label}</Txt>
    <Icon name={selected?'check-circle':'radio-button-unchecked'} size={20} color={selected?C.accent:C.faint} />
  </Pressable>;
}

export function ScoreRing({value,label,display,warm=false,diameter=136}:{value:number;label:string;display?:string;warm?:boolean;diameter?:number}) {
  const radius=55;
  const length=2*Math.PI*radius;
  const progress=Math.max(0,Math.min(100,value));
  return <View style={[S.scoreRing,{width:diameter,height:diameter}]} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min:0,max:100,now:progress}}>
    <Svg width={diameter} height={diameter} viewBox="0 0 128 128" style={StyleSheet.absoluteFill} accessible={false}>
      <Circle cx={64} cy={64} r={radius} stroke={C.line} strokeWidth={10} fill="none" />
      {progress>0?<Circle cx={64} cy={64} r={radius} stroke={warm?C.orange:C.accent} strokeWidth={10} fill="none" strokeLinecap="round"
        strokeDasharray={[length,length]} strokeDashoffset={length*(1-progress/100)} rotation={-90} originX={64} originY={64} />:null}
    </Svg>
    <View style={{width:diameter*.72,alignItems:'center',justifyContent:'center'}}>
      <Txt size={diameter<=120?21:diameter>160?36:28} weight="heavy" style={{textAlign:'center'}}>{display??progress+'%'}</Txt>
      <Txt size={diameter<=125?9:10} tone={C.muted} weight="inter" style={{textAlign:'center'}}>{label}</Txt>
    </View>
  </View>;
}
const learnerTabs = [
  ['home','Home','figma-home'],['explore','Explore','figma-explore'],['my-courses','Courses','figma-courses'],
  ['forum','Community','figma-groups'],['profile','Profile','figma-profile'],
];
const teacherTabs = [
  ['dashboard','Overview','home'],['teach-courses','Courses','menu-book'],['roster','Learners','groups'],
  ['revenue','Revenue','payments'],['inbox','Inbox','chat-bubble-outline'],
];
export function Screen({ title, children, tabs, tabContext, tools, footer, noBack, light, noScroll, onBack, lead, scrollKey }: {
  title?:string; children:ReactNode; tabs?:string;tabContext?:string; tools?:ReactNode; footer?:ReactNode;
  noBack?: boolean; light?:boolean; noScroll?:boolean; onBack?:()=>void; lead?:ReactNode; scrollKey?:string|number;
}) {
  const { profile } = useAuth();
  const selectedTab=tabs??tabContext;
  const choices = profile?.role === 'instructor' ? teacherTabs : learnerTabs;
  const backgroundColor = light ? '#fdfdff' : C.bg;
  return <SafeAreaView style={{flex:1,backgroundColor}}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      {title || tools ? <View style={S.header}>
        {!noBack && !tabs ? <IconBtn name="arrow-back" label="Back" onPress={onBack??(()=>back(profile?.role==='instructor'?'dashboard':'home'))} /> : null}
        {lead}
        <Txt size={17} weight="bold" style={S.headerTitle}>{title ?? ''}</Txt>
        {tools ? <View style={S.headerTools}>{tools}</View> : null}
      </View> : null}
      {noScroll ? <View style={{ flex:1,minHeight:0 }}>{children}</View> : <ScrollView key={scrollKey} keyboardShouldPersistTaps="handled"
        style={{flex:1}} contentContainerStyle={S.content}>{children}</ScrollView>}
      {footer ? <View style={S.footer}>{footer}</View> : null}
      {selectedTab ? <View style={S.tabs}>{choices.map(([screen,label,icon])=>{
        const selected = selectedTab===screen;
        return <Pressable key={screen} accessibilityRole="tab" accessibilityState={{selected}}
          style={[S.tab,selected&&{backgroundColor:C.soft}]} onPress={()=>{if(!selected||!tabs)go(screen,{},true);}}>
          <Icon name={icon} size={21} color={selected?C.purple:'#536582'} /><Txt size={9} tone={selected?C.purple:C.muted} weight="inter" style={{textAlign:'center'}}>{label}</Txt>
        </Pressable>;
      })}</View>:null}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export const S = StyleSheet.create({
  content:{paddingHorizontal:16,paddingTop:14,paddingBottom:24,gap:16},
  searchTrigger:{minHeight:44,backgroundColor:C.card,borderRadius:16,paddingHorizontal:14,paddingVertical:10,flexDirection:'row',alignItems:'center',gap:9},
  gradientPanel:{padding:16,borderRadius:16,gap:9},
  choiceRow:{flexDirection:'row',alignItems:'center',gap:12,padding:13,minHeight:58,backgroundColor:C.card,borderRadius:14,borderColor:'#e8eaf5',borderWidth:StyleSheet.hairlineWidth},
  choiceMark:{width:31,height:31,borderRadius:16,backgroundColor:C.blue,alignItems:'center',justifyContent:'center'},
  scoreRing:{width:136,height:136,alignItems:'center',justifyContent:'center'},
  raised:{elevation:2,shadowColor:'#25234e',shadowOffset:{width:0,height:2},shadowOpacity:.12,shadowRadius:3},
  chipRail:{gap:8,alignItems:'center',paddingVertical:4},
  railChip:{minHeight:32,backgroundColor:C.card,paddingVertical:4},
  header:{flexDirection:'row',alignItems:'center',minHeight:64,gap:8,paddingHorizontal:16,paddingVertical:4},
  headerTitle:{flex:1,minWidth:0},
  headerTools:{flexDirection:'row',alignItems:'center',flexShrink:0,gap:8},
  footer:{paddingHorizontal:16,paddingVertical:10,gap:8,borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,backgroundColor:C.bg},
  tabs:{flexDirection:'row',borderTopWidth:StyleSheet.hairlineWidth,borderColor:C.line,backgroundColor:C.card},
  tab:{flex:1,minWidth:0,alignItems:'center',justifyContent:'center',minHeight:60,paddingHorizontal:3,paddingVertical:6,gap:3},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  rowItem:{minHeight:54,paddingVertical:6,borderRadius:10},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:9},
  wrap:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
  smallGap:{gap:7},
  stack:{gap:12},
  flexText:{flexShrink:1,minWidth:0},
  flexColumn:{flex:1,minWidth:0},
  card:{backgroundColor:C.card,padding:14,borderRadius:15,gap:10,borderWidth:StyleSheet.hairlineWidth,borderColor:'#e8eaf5'},
  badge:{alignSelf:'flex-start',maxWidth:'100%',borderRadius:50,paddingHorizontal:9,paddingVertical:4},
  button:{minHeight:48,paddingHorizontal:13,paddingVertical:10,borderRadius:12,borderWidth:1,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:7},
  iconButton:{height:42,width:42,borderRadius:21,alignItems:'center',justifyContent:'center',backgroundColor:C.pale},
  iconBox:{width:40,height:40,borderRadius:10,alignItems:'center',justifyContent:'center',backgroundColor:C.pale},
  chip:{minHeight:35,borderRadius:20,paddingHorizontal:12,paddingVertical:6,backgroundColor:C.pale,flexDirection:'row',alignItems:'center',gap:5,maxWidth:'100%'},
  field:{flexDirection:'row',borderWidth:1,borderColor:'#d8d5ef',borderRadius:12,paddingHorizontal:12,alignItems:'center',gap:8,backgroundColor:C.card},
  input:{flex:1,minWidth:0,minHeight:48,fontFamily:'JakartaMedium',fontSize:14,color:C.ink,paddingVertical:10},
  bar:{width:'100%',height:6,backgroundColor:C.line,borderRadius:8,overflow:'hidden'},
  coverFallback:{width:'100%',alignItems:'center',justifyContent:'center',borderRadius:9,backgroundColor:C.soft},
});
