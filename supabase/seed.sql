begin;
create temporary table edupath_seed_accounts on commit drop as
select raw_app_meta_data->>'edupath_demo' as alias,id
from auth.users
where raw_app_meta_data->>'edupath_demo' in ('learner','instructor','elena','lucas')
  and email = case raw_app_meta_data->>'edupath_demo' when 'learner' then 'hoc@edu.test' when 'instructor' then 'day@edu.test' else (raw_app_meta_data->>'edupath_demo') || '@edupath-demo.example.com' end;

do $$
begin
  if (select count(*) from edupath_seed_accounts) <> 4 then
    raise exception 'Create the four tagged EduPath Auth accounts with scripts/provision-demo.mjs first';
  end if;
  if exists(select 1 from edupath_seed_accounts a join public.profiles p using(id) where not p.demo) then
    raise exception 'An Auth account is already linked to a non-demo profile';
  end if;
end $$;

create function pg_temp.edu_id(label text) returns uuid language sql immutable as $$
  select md5('edupath/demo/v1/' || label)::uuid;
$$;
create function pg_temp.edu_user(label text) returns uuid language sql stable as $$
  select id from pg_temp.edupath_seed_accounts where alias=label;
$$;

insert into public.profiles(id,role,name,bio,avatar,demo) values
 (pg_temp.edu_user('learner'),'learner','Minh Nguyen','Learning Python and building confidence in everyday English.','minh',true),
 (pg_temp.edu_user('instructor'),'instructor','Ms. Lan Nguyen','English and Python instructor. My courses use short examples, practice and clear feedback.','lan',true),
 (pg_temp.edu_user('elena'),'learner','Elena Rostova','Learning English through daily practice.','elena',true),
 (pg_temp.edu_user('lucas'),'learner','Lucas Meyer','Working on Python fundamentals.','lucas',true)
on conflict do nothing;

insert into public.preferences(user_id,goal,interests,level,daily_minutes) values
 (pg_temp.edu_user('learner'),'Advance my career',array['python','english'],'Beginner',20),
 (pg_temp.edu_user('elena'),'Learn a foreign language',array['english'],'Intermediate',20),
 (pg_temp.edu_user('lucas'),'Advance my career',array['python'],'Beginner',30)
on conflict do nothing;

insert into public.courses(id,instructor_id,category_id,title,summary,level,cover,price,published,created_at) values
 (pg_temp.edu_id('python'),pg_temp.edu_user('instructor'),'python','Practical Python for Data Analysis & Reporting',
  'Learn to organize data with lists and dictionaries, write readable transformations, and produce a clear report. You only need a computer and curiosity to get started.','Beginner','python',299000,true,now()-interval '35 days'),
 (pg_temp.edu_id('english'),pg_temp.edu_user('instructor'),'english','English Conversation A2',
  'Build confidence in introductions, everyday routines, and common conversations. Practice reading, listening and speaking with short examples.','Intermediate','english',199000,true,now()-interval '20 days'),
 (pg_temp.edu_id('pandas'),pg_temp.edu_user('instructor'),'python','Applied Data Wrangling with Pandas',
  'Clean a small dataset, select the columns that matter, and summarize the results with pandas. Familiarity with Python basics is helpful.','Advanced','pandas',0,true,now()-interval '5 days')
on conflict do nothing;

insert into public.modules(id,course_id,title,position)
select pg_temp.edu_id(slug),pg_temp.edu_id(course),title,position from (values
 ('python-1','python','Python foundations',1),('python-2','python','Data structures & reports',2),
 ('english-1','english','Everyday communication',1),('english-2','english','Routines and plans',2),
 ('pandas-1','pandas','Working with data frames',1)
) v(slug,course,title,position) on conflict do nothing;

insert into public.lessons(id,course_id,module_id,title,kind,position,minutes,preview)
select pg_temp.edu_id(slug),pg_temp.edu_id(course),pg_temp.edu_id(module),title,kind,position,minutes,preview from (values
 ('p-video','python','python-1','Getting started with Python','video',1,15,true),
 ('p-reading','python','python-1','Lists and dictionaries','reading',2,10,false),
 ('p-slides','python','python-2','Comprehensions & reporting','slides',3,12,false),
 ('e-audio','english','english-1','Introducing yourself','audio',1,8,true),
 ('e-reading','english','english-1','Starting everyday conversations','reading',2,10,false),
 ('e-routine','english','english-2','Listening to daily routines','audio',3,10,false),
 ('d-video','pandas','pandas-1','An introduction to pandas','video',1,15,true),
 ('d-slides','pandas','pandas-1','Clean and summarize a table','slides',2,10,false)
) v(slug,course,module,title,kind,position,minutes,preview) on conflict do nothing;

insert into public.lesson_materials(lesson_id,body,media_url,slides)
select pg_temp.edu_id(slug),body,media,slides from (values
 ('p-video','Variables give names to values. Try printing a string and inspecting the length of a list.','https://www.youtube.com/watch?v=rfscVS0vtbw',array[]::text[]),
 ('p-reading',E'A list stores values in order. Access its first item with index 0. Lists can repeat values.\n\nA dictionary associates keys with values. Use a dictionary for records like {"name": "Minh", "score": 90}.\n\nTry creating a list of five scores and using sum(scores) / len(scores) to get the average.',null,array[]::text[]),
 ('p-slides','Create small reports by transforming and summarizing a list.',null,array[
  'List comprehensions: [score for score in scores if score >= 60]',
  'Transform values: [round(score / 10, 1) for score in scores]',
  'Summarize: use len, sum, min and max to make an overview.']),
 ('e-audio',E'Hello! My name is Lan. I am from Hanoi. I teach English. Nice to meet you.\n\nNow introduce yourself. Say your name, your hometown and one thing you like.',null,array[]::text[]),
 ('e-reading',E'Start your conversation with a greeting. “Good morning” is polite. “Hi” is friendly and informal.\n\nAsk an open question: “Where are you from?” or “What do you like to do?”\n\nEnd with “It was nice talking to you.”',null,array[]::text[]),
 ('e-routine','I usually wake up at seven. I have breakfast at half past seven. Then I take the bus to school. After class, I study English for twenty minutes.',null,array[]::text[]),
 ('d-video','A DataFrame is a table with labeled rows and columns. Inspect the first few rows, then choose the data you need.','https://www.youtube.com/watch?v=vmEHCJofslg',array[]::text[]),
 ('d-slides','Work through a small set of tabular data.',null,array['Inspect columns and missing values.','Filter rows with a Boolean condition.','Group by category and compute an aggregate.'])
) v(slug,body,media,slides) on conflict do nothing;

insert into public.lesson_resources(lesson_id,title,url) values
  (pg_temp.edu_id('p-video'),'Python tutorial · An introduction','https://docs.python.org/3/tutorial/introduction.html'),
  (pg_temp.edu_id('p-reading'),'Python tutorial · Data structures','https://docs.python.org/3/tutorial/datastructures.html'),
  (pg_temp.edu_id('d-video'),'pandas getting started','https://pandas.pydata.org/docs/getting_started/index.html')
on conflict do nothing;

insert into public.enrollments(user_id,course_id,created_at)
select pg_temp.edu_user(person),pg_temp.edu_id(course),now()-interval '10 days' from (values
 ('learner','python'),('elena','english'),('lucas','python'),('lucas','pandas')
) v(person,course) on conflict do nothing;
insert into public.completions(user_id,course_id,lesson_id,created_at)
select pg_temp.edu_user(person),pg_temp.edu_id(course),pg_temp.edu_id(lesson),now()-days*interval '1 day' from (values
 ('learner','python','p-video',1),('elena','english','e-audio',2),('elena','english','e-reading',1),
 ('elena','english','e-routine',0),('lucas','python','p-video',2),('lucas','python','p-reading',1)
) v(person,course,lesson,days) on conflict do nothing;

insert into public.exercises(id,course_id,title,instructions,minutes)
select pg_temp.edu_id(slug),pg_temp.edu_id(course),title,instructions,minutes from (values
 ('english-check','english','Everyday English Checkpoint','Review greetings, routines, and basic sentence structure.',8),
 ('english-voice','english','Introducing Yourself: Speaking Practice','Listen to the example, then try your own introduction.',5),
 ('python-check','python','List Comprehensions & Data Structures','Review lists and dictionaries, then complete the code exercise.',10)
) v(slug,course,title,instructions,minutes) on conflict do nothing;
insert into public.questions(id,exercise_id,position,kind,prompt,options,answer,example)
select pg_temp.edu_id(slug),pg_temp.edu_id(exercise),position,kind,prompt,options,answer,example from (values
 ('e1','english-check',1,'choice','Which greeting fits a job interview?',array['Good morning','See ya','What’s up?','Bye'],'Good morning','Choose the polite greeting.'),
 ('e2','english-check',2,'truefalse','“Nice to meet you” fits a first introduction.',array['True','False'],'True','Use this when you meet someone for the first time.'),
 ('e3','english-check',3,'blank','Complete the sentence: I ___ from Hanoi.',array[]::text[],'am','Try “I am” with a place.'),
 ('e4','english-check',4,'reorder','Put the words in the correct order.',array['name','My','Lan','is'],'My name is Lan','Subject, verb, then name.'),
 ('e5','english-check',5,'pairs','Match the greetings with the situation.',array['Good evening|At 7 PM','See you later|When you leave'],'Good evening=At 7 PM;See you later=When you leave','Pair each expression with the occasion.'),
 ('e6','english-check',6,'listening','When does the speaker wake up?',array['At seven','At eight','At noon'],'At seven','routine'),
 ('e7','english-voice',1,'pronunciation','Say: “Hello, my name is Lan. Nice to meet you.”',array[]::text[],'','introductions'),
 ('e8','english-voice',2,'essay','Write two sentences to introduce yourself.',array[]::text[],'','My name is Lan. I am from Hanoi.'),
 ('e9','english-voice',3,'flashcard','What does “introduce” mean?',array[]::text[],'To tell someone your name or present a person','Say the meaning before you flip the card.'),
 ('p1','python-check',1,'choice','What does len([2, 4, 6]) return?',array['2','3','6','12'],'3','len counts the number of items.'),
 ('p2','python-check',2,'code','Keep only the even scores in the list.',array[]::text[],'',E'scores = [1, 2, 3, 4, 5]\nevens = [score for score in scores if score % 2 == 0]\nprint(evens)')
) v(slug,exercise,position,kind,prompt,options,answer,example) on conflict do nothing;

insert into public.attempts(id,user_id,course_id,exercise_id,answers,created_at) values
 (pg_temp.edu_id('attempt-elena-english'),pg_temp.edu_user('elena'),pg_temp.edu_id('english'),pg_temp.edu_id('english-voice'),
  jsonb_build_object(pg_temp.edu_id('e7')::text,'Pronunciation demo complete',pg_temp.edu_id('e8')::text,'My name is Elena. I am from Hanoi.',
    pg_temp.edu_id('e9')::text,'Reviewed'),now()-interval '1 day')
on conflict do nothing;

insert into public.assignments(id,course_id,title,instructions,due_at) values
 (pg_temp.edu_id('assignment-p'),pg_temp.edu_id('python'),'Write a small score report',
  'Describe how you would filter passing scores and compute their average. Include your code as text and explain one choice.',now()+interval '3 days'),
 (pg_temp.edu_id('assignment-e'),pg_temp.edu_id('english'),'Introduce yourself to a new classmate',
  'Write a greeting, two sentences about yourself, and one follow-up question.',now()+interval '5 days')
on conflict do nothing;
insert into public.submissions(assignment_id,user_id,body,grade,feedback,submitted_at,graded_at) values
 (pg_temp.edu_id('assignment-p'),pg_temp.edu_user('lucas'),'I kept every score greater than or equal to 60. I used sum and len for the average.',null,null,now()-interval '5 hours',null),
 (pg_temp.edu_id('assignment-p'),pg_temp.edu_user('learner'),'I used a list comprehension to keep scores of 60 or more. A guard handles an empty list.',92,'Clear explanation and a sensible empty-list guard. Include a sample report next time.',now()-interval '2 days',now()-interval '1 day')
on conflict do nothing;

insert into public.reviews(course_id,user_id,rating,body) values
 (pg_temp.edu_id('english'),pg_temp.edu_user('elena'),5,'The short listening exercises fit into my commute.'),
 (pg_temp.edu_id('python'),pg_temp.edu_user('lucas'),5,'The examples made list comprehensions much clearer.')
on conflict do nothing;

insert into public.conversations(id,title,description,kind) values
 (pg_temp.edu_id('group'),'EduPath Study Group','Discuss exercises and keep up with your classmates.','group'),
 (pg_temp.edu_id('direct-lan'),'Ms. Lan Nguyen','Course questions and feedback','direct'),
 (pg_temp.edu_id('direct-elena'),'Elena Rostova','Study conversations','direct')
on conflict do nothing;
insert into public.study_groups(conversation_id,owner_id,title,description,category_id) values
 (pg_temp.edu_id('group'),pg_temp.edu_user('instructor'),'EduPath Study Group','Discuss exercises and keep up with your classmates.','python')
on conflict do nothing;
insert into public.conversation_members(conversation_id,user_id)
select pg_temp.edu_id(chat),pg_temp.edu_user(person) from (values
 ('group','learner'),('group','instructor'),('group','elena'),('group','lucas'),
 ('direct-lan','learner'),('direct-lan','instructor'),('direct-elena','learner'),('direct-elena','elena')
) v(chat,person) on conflict do nothing;
insert into public.messages(id,conversation_id,sender_id,body,created_at)
select pg_temp.edu_id(slug),pg_temp.edu_id(chat),pg_temp.edu_user(person),body,now()-minutes*interval '1 minute' from (values
 ('m1','group','instructor','Welcome, everyone! Share one question from this week’s lesson.',90),
 ('m2','group','lucas','When should I use a dictionary instead of a list?',65),
 ('m3','group','learner','A dictionary works well when you need to look up a value by name.',60),
 ('m4','direct-lan','instructor','Hi Minh. I left feedback on your score report.',45),
 ('m5','direct-elena','elena','How did your practice go today?',33)
) v(slug,chat,person,body,minutes) on conflict do nothing;
insert into public.posts(id,user_id,category_id,title,body,created_at) values
 (pg_temp.edu_id('post-python'),pg_temp.edu_user('instructor'),'python','When should you use a dictionary?',
  'A dictionary is useful when keys such as names or IDs carry meaning. Try rewriting a list of named scores as a dictionary.',now()-interval '3 hours'),
 (pg_temp.edu_id('post-english'),pg_temp.edu_user('elena'),'english','A friendly way to end a conversation',
  '“It was nice talking to you” works well when you are leaving. What other phrases do you use?',now()-interval '2 hours')
on conflict do nothing;
insert into public.comments(id,post_id,user_id,body) values
 (pg_temp.edu_id('comment-python'),pg_temp.edu_id('post-python'),pg_temp.edu_user('learner'),'A gradebook makes a good practice example.')
on conflict do nothing;
insert into public.announcements(id,course_id,title,body) values
 (pg_temp.edu_id('notice-python'),pg_temp.edu_id('python'),'Assignment resources are ready','Open the assignment to read the score report instructions. You can submit a short written explanation with your code.')
on conflict do nothing;
insert into public.transactions(id,user_id,course_id,instructor_id,description,amount,method,created_at)
select pg_temp.edu_id('receipt-'||person||'-'||course),pg_temp.edu_user(person),c.id,c.instructor_id,c.title,c.price,method,now()-interval '10 days'
from (values('learner','python','E-wallet'),('elena','english','Card'),('lucas','python','Bank transfer'),('lucas','pandas','Free')) v(person,course,method)
join public.courses c on c.id=pg_temp.edu_id(course) on conflict do nothing;
insert into public.notes(id,user_id,lesson_id,seconds,body) values
 (pg_temp.edu_id('note1'),pg_temp.edu_user('learner'),pg_temp.edu_id('p-video'),126,'Use names that describe what the value represents.')
on conflict do nothing;
insert into public.vocabulary(user_id,term,definition,due_at) values
 (pg_temp.edu_user('learner'),'introduce','To tell someone your name or present a person.',now()),
 (pg_temp.edu_user('learner'),'routine','Something you do regularly.',now()+interval '1 day')
on conflict do nothing;
insert into public.reminders(id,user_id,title,starts_at) values
 (pg_temp.edu_id('reminder1'),pg_temp.edu_user('learner'),'Review Python notes',now()+interval '1 day')
on conflict do nothing;
commit;
