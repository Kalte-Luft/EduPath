import { Redirect, useLocalSearchParams } from 'expo-router';
import { Assignments, ExerciseScreen, PracticeHub, ResultScreen, Vocabulary } from '@/features/assessment';
import { AssignmentAuthor, CourseBasics, Curriculum, LessonAuthor, Publishing, QuestionAuthor, QuizAuthor } from '@/features/authoring';
import { Catalog, CourseScreen } from '@/features/catalog';
import { Checkout, Receipts, Support } from '@/features/commerce';
import { Chat, Forum, Groups, Inbox, PeerProfile } from '@/features/community';
import { FailedAccount, LoadingAccount } from '@/features/entry';
import { Leaderboard, LearnerHome, LearnerProfile, LearningActivity } from '@/features/learner';
import { LessonScreen } from '@/features/media';
import { Notifications, StudySchedule } from '@/features/schedule';
import { useAuth } from '@/features/session';
import { Grading, InstructorMessages, TeacherCourses, TeacherDashboard, TeacherIncome, TeacherReporting } from '@/features/teacher';
import { Btn, Empty, Screen, go, screenHref } from '@/features/ui';

const learnerOnly=new Set(['home','profile','learning-settings','reminder-settings','display','today','streak','weekly','statistics','badges','xp','quests','skills','achievements',
  'certificates','certificate','my-courses','recommendations','progress','leaderboard','explore','categories','search','filters','search-results','compare','instructor-public',
  'course','syllabus','playlist','reviews','practice','exercise','result','dictionary','vocabulary','repetition','mini-game','assignment','assignments','grades','gradebook',
  'schedule','reminder','notifications','checkout','payment-methods','premium','promo','transactions','receipt','invite']);
const instructorOnly=new Set(['dashboard','teach-courses','teacher-profile','roster','analytics','revenue','withdraw','grading','announcement','review-management',
  'course-basics','curriculum','lesson-author','publishing','quiz-author','question-bank','question-author','assignment-author']);
export default function Route() {
  const raw=useLocalSearchParams();
  const params=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,Array.isArray(v)?v[0]??'':v??''])) as Record<string,string>;
  const {screen,id='',mode}=params;
  const auth=useAuth();
  const user=auth.profile;
  if(!auth.ready)return <LoadingAccount />;
  if(auth.error)return <FailedAccount />;
  if(!user||auth.onboarding)return <Redirect href="/" />;
  const home=user.role==='instructor'?'dashboard':'home';
  if((user.role==='instructor'&&learnerOnly.has(screen))||(user.role==='learner'&&instructorOnly.has(screen)))return <Redirect href={screenHref(home)} />;
  return <ScreenBody key={`${screen}:${id}:${mode??''}:${params.user??''}:${params.plan??''}:${params.category??''}`} screen={screen} params={params} home={home} />;
}

function ScreenBody({screen,params,home}:{screen:string;params:Record<string,string>;home:string}) {
  const {id='',mode}=params;
  switch(screen){
    case 'home':return <LearnerHome />;
    case 'teacher-profile':case 'profile':case 'edit-profile':case 'learning-settings':case 'display':case 'reminder-settings':
      return <LearnerProfile screen={screen} />;
    case 'today':case 'streak':case 'weekly':case 'statistics':case 'badges':case 'xp':case 'quests':case 'skills':case 'achievements':
    case 'certificates':case 'certificate':case 'my-courses':case 'recommendations':case 'progress':
      return <LearningActivity screen={screen} id={id} />;
    case 'leaderboard':return <Leaderboard />;
    case 'explore':case 'categories':case 'search':case 'filters':case 'search-results':case 'compare':case 'instructor-public':
      return <Catalog screen={screen} params={params} />;
    case 'course':case 'syllabus':case 'reviews':case 'playlist':return <CourseScreen screen={screen} id={id} lessonId={params.lesson} />;
    case 'lesson':return <LessonScreen id={id} mode={mode} />;
    case 'practice':return <PracticeHub />;
    case 'exercise':return <ExerciseScreen id={id} mode={mode} />;
    case 'result':return <ResultScreen id={id} mode={mode} />;
    case 'dictionary':case 'vocabulary':case 'repetition':case 'mini-game':return <Vocabulary screen={screen} category={params.category} />;
    case 'assignments':case 'assignment':case 'grades':case 'gradebook':return <Assignments screen={screen} id={id} />;
    case 'schedule':return <StudySchedule />;
    case 'reminder':return <StudySchedule id={id} />;
    case 'notifications':return <Notifications />;
    case 'forum':case 'post':case 'thread':return <Forum screen={screen} id={id||undefined} />;
    case 'inbox':return <Inbox />;
    case 'groups':return <Groups />;
    case 'peer-profile':return <PeerProfile id={id} />;
    case 'chat':return <Chat id={id} kind={params.kind} />;
    case 'checkout':case 'premium':case 'promo':case 'payment-methods':return <Checkout screen={screen} params={params} />;
    case 'transactions':case 'receipt':return <Receipts id={screen==='receipt'?id:undefined} success={params.success} />;
    case 'help':case 'invite':return <Support invite={screen==='invite'} />;
    case 'dashboard':return <TeacherDashboard />;
    case 'teach-courses':return <TeacherCourses />;
    case 'course-basics':return <CourseBasics id={id||undefined} />;
    case 'curriculum':return <Curriculum id={id} />;
    case 'lesson-author':return <LessonAuthor params={params} />;
    case 'quiz-author':case 'question-bank':return <QuizAuthor id={id} bank={screen==='question-bank'} />;
    case 'question-author':return <QuestionAuthor params={params} />;
    case 'publishing':return <Publishing id={id} />;
    case 'assignment-author':return <AssignmentAuthor id={id} />;
    case 'roster':case 'analytics':return <TeacherReporting screen={screen} id={id||undefined} />;
    case 'grading':return <Grading id={id||undefined} user={params.user} />;
    case 'announcement':case 'review-management':return <InstructorMessages announcement={screen==='announcement'} id={id||undefined} />;
    case 'revenue':case 'withdraw':return <TeacherIncome withdraw={screen==='withdraw'} />;
    default:return <Screen title="EduPath"><Empty title="This page is unavailable" /><Btn label="Back to your workspace" onPress={()=>go(home,{},true)} /></Screen>;
  }
}
