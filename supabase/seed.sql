begin;
create temporary table edupath_seed_accounts on commit drop as
select raw_app_meta_data->>'edupath_demo' as alias,id
from auth.users
where email = edupath_internal.demo_email(raw_app_meta_data->>'edupath_demo');

alter table edupath_seed_accounts add primary key(alias);
do $$
begin
  if (select count(*) from edupath_seed_accounts) <> 11 then
    raise exception 'Provision the 11 tagged EduPath Auth accounts with scripts/provision-demo.mjs first';
  end if;
  if exists(select 1 from edupath_seed_accounts a join public.profiles p using(id) where not p.demo) then
    raise exception 'An Auth account is already linked to a non-demo profile';
  end if;
end $$;

create or replace function pg_temp.edu_id(label text) returns uuid language sql immutable as $$
  select md5('edupath/demo/v1/' || label)::uuid;
$$;
create or replace function pg_temp.edu_user(label text) returns uuid language sql stable as $$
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
select pg_temp.edu_user(person),c.id,greatest(c.created_at,now()-interval '10 days') from (values
 ('learner','python'),('elena','english'),('lucas','python'),('lucas','pandas')
) v(person,course) join public.courses c on c.id=pg_temp.edu_id(course)
on conflict do nothing;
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

insert into public.conversations(id,title,description,kind,created_at) values
 (pg_temp.edu_id('group'),'EduPath Study Group','Discuss exercises and keep up with your classmates.','group',now()-interval '14 days'),
 (pg_temp.edu_id('direct-lan'),'Ms. Lan Nguyen','Course questions and feedback','direct',now()-interval '14 days'),
 (pg_temp.edu_id('direct-elena'),'Elena Rostova','Study conversations','direct',now()-interval '14 days')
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
select pg_temp.edu_id('receipt-'||person||'-'||course),e.user_id,c.id,c.instructor_id,c.title,c.price,method,e.created_at
from (values('learner','python','E-wallet'),('elena','english','Card'),('lucas','python','Bank transfer'),('lucas','pandas','Free')) v(person,course,method)
join public.courses c on c.id=pg_temp.edu_id(course)
join public.enrollments e on e.course_id=c.id and e.user_id=pg_temp.edu_user(person)
on conflict do nothing;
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

-- Expanded cohort fixtures. Stable labels are part of the seed contract.
insert into public.profiles(id,role,name,bio,demo)
select pg_temp.edu_user(alias),'learner',name,bio,true from (values
 ('aisha','Aisha Rahman','Planning a campus café pop-up and practicing English for customer conversations.'),
 ('quang','Quang Tran','Uses Python to turn the makerspace booking sheet into a useful weekly report.'),
 ('mei','Mei Lin','Organizes the language exchange and wants to sound more natural when making plans.'),
 ('sofia','Sofia Reyes','Design student making charts for a survey on how classmates get to campus.'),
 ('david','David Kim','Keeps the student lab inventory and is learning how to reconcile duplicate records.'),
 ('hana','Hana Mori','Practices short calls and service conversations before her semester abroad.'),
 ('omar','Omar Haddad','Builds simple Python tools for the university volunteering club.')
) v(alias,name,bio) on conflict do nothing;

insert into public.preferences(user_id,goal,interests,level,daily_minutes)
select pg_temp.edu_user(alias),goal,interests,level,minutes from (values
 ('aisha','Learn a foreign language',array['english','python'],'Beginner',20),
 ('quang','Advance my career',array['python'],'Beginner',30),
 ('mei','Learn a foreign language',array['english'],'Intermediate',20),
 ('sofia','School & Academic Support',array['python','english'],'Intermediate',20),
 ('david','Personal Hobby & Curiosity',array['python'],'Intermediate',30),
 ('hana','Learn a foreign language',array['english'],'Beginner',10),
 ('omar','Advance my career',array['python'],'Beginner',20)
) v(alias,goal,interests,level,minutes) on conflict do nothing;

-- Curriculum expansions. The original lesson IDs, material, order and progress stay intact.
insert into public.modules(id,course_id,title,position)
select pg_temp.edu_id(course||'-'||chapter),pg_temp.edu_id(course),title,chapter from (values
 ('python',3,'Read and validate records'),('python',4,'Summaries for people'),('python',5,'Build the weekly report'),
 ('english',3,'At the campus café'),('english',4,'Directions and practical requests'),('english',5,'Making and changing plans'),
 ('pandas',2,'Cleaning real spreadsheets'),('pandas',3,'Combine data safely'),('pandas',4,'Answer a reporting question'),('pandas',5,'Publish a reproducible report')
) v(course,chapter,title) on conflict do nothing;

create temporary table edupath_demo_lessons (
  slug text primary key, course text not null, chapter integer not null, position integer not null,
  title text not null, kind text not null, minutes integer not null, body text not null,
  slides text[] not null default '{}', media_url text
) on commit drop;

insert into edupath_demo_lessons(slug,course,chapter,position,title,kind,minutes,body,slides) values
 ('p-records','python',2,4,'Build a gradebook from records','reading',12,
  'Represent each assessment as a dictionary with name, score and submitted keys. A list of these records keeps the roster in order. Start with three named examples and include one repeat name to see why a dictionary keyed solely by name can lose a submission.', '{}'),
 ('p-csv','python',3,5,'Read a CSV without losing meaning','slides',11,
  'The makerspace exports a booking CSV each Friday. Using csv.DictReader lets your report refer to room, start and duration by name even when the spreadsheet columns move.',
  array['Open the file with newline="" and encoding="utf-8".','Convert duration to an integer before summing. Keep room names as text.','Record the row number of an invalid value so the coordinator can fix the sheet.']),
 ('p-validate','python',3,6,'Decide what to do with blank cells','reading',12,
  'A blank score means the learner has not been marked. A score of zero means the work was marked and received zero. Normalize whitespace before checking for a blank, and report missing scores separately from graded scores.', '{}'),
 ('p-errors','python',3,7,'Keep processing when a row fails','reading',14,
  'Put the one conversion likely to fail inside try/except ValueError. Attach the original row number and field to the error list, then continue. Check at the end that accepted rows plus rejected rows equal the input count.', '{}'),
 ('p-groups','python',4,8,'Group records by a meaningful key','slides',11,
  'Group bookings by room to find the rooms with the most scheduled minutes. Add a second report grouped by weekday so the coordinator can distinguish room demand from time-of-week demand.',
  array['Use a dictionary of lists when you need to keep the original rows.','Use a dictionary of totals if the report only needs a sum.','Sort the final summary to make the report stable across exports.']),
 ('p-median','python',4,9,'Average, median and one unusual score','reading',13,
  'Compare the scores 62, 63, 65, 67 and 98. The last score moves the mean further than the median. Include the number of scores and say whether the median or mean answers the question your reader actually asked.', '{}'),
 ('p-sort','python',4,10,'Sort a report without rewriting the data','reading',9,
  'Use sorted(records, key=...) to keep the input list available for reconciliation. Put missing values in a separate section and use an explicit second key when two groups have the same total.', '{}'),
 ('p-format','python',4,11,'Write a summary someone can use','slides',10,
  'A useful summary says which period it covers, what it excludes, and which decision it supports. Write one sentence about a finding and one about its limits.',
  array['Lead with the answer: Room B had 540 booked minutes this week.','Use the unit in the heading and round only for display.','Name exclusions: Three cancelled bookings were left out.']),
 ('p-functions','python',5,12,'Separate input, analysis and output','reading',13,
  'Write load_bookings(path), summarize(rows), and render(summary) as small functions. Pass the output of each one into the next so you can try summarize with three rows typed directly into Python without opening a file.', '{}'),
 ('p-quality','python',5,13,'Check a report with a tiny example','slides',10,
  'Create three rows whose expected sum you can verify mentally before running the full report. Include one cancelled and one incomplete booking.',
  array['Confirm which statuses count toward booked minutes.','Check that a room with no eligible bookings is handled deliberately.','Compare the printed subtotal with the accepted rows before sending the report.']),
 ('p-handoff','python',5,14,'Hand off the weekly booking report','reading',14,
  'Accompany the report with a short run command, the expected CSV headings and advice for a malformed row. Archive the source filename and reporting period, then give the summary a name that will sort by date.', '{}'),
 ('p-retro','python',5,15,'Review your report with a teammate','reading',10,
  'Ask a teammate to find the busiest room without opening the raw export. Note what caused confusion, then revise one heading and one message for invalid data. Keep the calculation rules unchanged during this readability pass.', '{}'),

 ('e-time','english',2,4,'Say when things happen','slides',9,
  'Use at with a clock time, on with a day, and in with a part of the day. Notice that we say at night, but in the evening.',
  array['The lab opens at nine.','I practise English on Tuesday.','Can we meet in the afternoon?']),
 ('e-order','english',3,5,'Order at the campus café','reading',11,
  'Start with “Could I have a tea, please?” Use “What sizes do you have?” if you need a choice. At the end, listen for “Anything else?” and answer “No, thank you. That’s all for me.”', '{}'),
 ('e-repeat','english',3,7,'Ask someone to repeat the price','slides',9,
  'At a busy café it is easy to hear fifteen as fifty. Check the part you missed instead of starting the whole conversation again.',
  array['Sorry, could you say that again?','Was that fifteen or fifty?','Could you say the total a little more slowly?']),
 ('e-directions','english',4,8,'Find the library desk','reading',10,
  'Ask “Excuse me, how do I get to the library desk?” Give short directions with one action at a time: “Go straight past the café, then turn left. It’s next to the lift.” Confirm the landmark before you leave.', '{}'),
 ('e-clarify','english',4,9,'Clarify a room number','reading',8,
  'Room B105 can sound like B150 on a call. Repeat the key information: “Did you say B one-oh-five?” A follow-up such as “Is that on the first floor?” lets you check the meaning as well as the number.', '{}'),
 ('e-request','english',4,10,'Make a polite request','slides',10,
  'Choose a short request and practise saying it both with a classmate and with someone you do not know.',
  array['Can I borrow your charger for a minute?','Could you show me where to print this?','When someone cannot help, say “No problem. Thanks anyway.”']),
 ('e-invite','english',5,11,'Invite a friend to a study session','reading',12,
  'Use “Would you like to study together on Thursday?” Offer a clear place and time. If Thursday is difficult, suggest another time rather than repeating the original invitation.', '{}'),
 ('e-change','english',5,12,'Change a plan and confirm it','slides',11,
  'A useful change message has three parts: a short reason, a replacement time and a clear confirmation.',
  array['Sorry, my class finishes late today.','Could we move our study session to Friday at four?','Great, Friday at four in the library. See you then!']),
 ('e-voicenote','english',5,13,'Leave a short voice message','reading',10,
  'Say your name and why you are calling. Repeat the time slowly, add one simple action, and end politely. Try keeping the whole practice message under 30 seconds.', '{}'),
 ('e-check','english',5,14,'Repair a conversation when words fail','reading',12,
  'If you forget the word receipt, try “the paper with the price on it.” Say “I mean…” to correct your first attempt and ask “Is that right?” before moving on.', '{}'),
 ('e-wrap','english',5,15,'Put it all together at the study café','slides',12,
  'Imagine meeting a classmate at the café after an evening class. Introduce yourself, order one drink, clarify the price and arrange the next study session.',
  array['Start: one greeting and one open question.','During: confirm a number or room once.','Close: confirm the plan and say goodbye naturally.']),

 ('d-labels','pandas',1,3,'Select rows and columns with loc','reading',12,
  'Use loc when labels carry meaning, such as survey IDs or column names. A slice by label can include its final label; a positional slice via iloc follows ordinary Python slicing. Print the resulting index before comparing outputs.', '{}'),
 ('d-missing','pandas',2,4,'Distinguish missing cells from zero','slides',11,
  'In the campus commute survey, a blank distance means it was not provided. A distance of zero can mean a respondent lives on site. Preserve the distinction in the summary.',
  array['Inspect missingness with isna().sum().','Decide whether to keep, fill or exclude each column separately.','Report the valid response count beside every calculated average.']),
 ('d-dtypes','pandas',2,5,'Set predictable column types','reading',12,
  'Read student IDs as text to preserve leading zeroes. Convert travel time to numeric separately. Find rows where conversion failed and inspect them before changing their values.', '{}'),
 ('d-dedup','pandas',2,6,'Resolve duplicate survey submissions','reading',14,
  'Sort by submission time and identify duplicate response IDs. If newer submissions are corrections, keep the last entry. Retain a copy of the excluded rows for comparison and check that the final ID column is unique.', '{}'),
 ('d-merge','pandas',3,7,'Merge a roster with a category lookup','slides',14,
  'Join a commute survey to its transport-category lookup. The lookup should have one record per category code, while multiple learners can use the same category.',
  array['Use a left join to preserve every survey response.','Validate a many-to-one merge and compare row counts.','Review unidentified codes before producing the dashboard.']),
 ('d-concat','pandas',3,8,'Combine two weeks of exports','reading',10,
  'When stacking tables, include a source_week column before concat. Align the column names and types first. A missing column in one week is easier to investigate while the source remains visible.', '{}'),
 ('d-dates','pandas',3,9,'Parse dates before grouping','reading',12,
  'Decide whether 09/10 means 9 October or 10 September before parsing it. Use dates with year, month and day in explicit positions. Read error rows before grouping to avoid losing the dates a report depends on.', '{}'),
 ('d-group','pandas',4,10,'Group commute times by transport mode','slides',13,
  'Calculate the median and number of valid journeys for each mode. A median based on three trips is much less informative than a median based on fifty.',
  array['Group by transport mode after checking the labels.','Aggregate the median and valid observation count together.','Sort by the median, but compare counts before making a recommendation.']),
 ('d-pivot','pandas',4,11,'Create a weekday summary table','reading',13,
  'Use pivot_table to put travel mode on one axis and weekday on the other. Choose count to compare participation. A blank group and a real zero carry different meanings, so decide what the reader should see before filling blanks.', '{}'),
 ('d-shares','pandas',4,12,'Compare shares with the right denominator','reading',10,
  'For “share of Monday commuters,” divide each mode count by the valid Monday count, not by the entire survey. Keep the numerator and denominator available for checking percentages reported in the chart.', '{}'),
 ('d-quality','pandas',5,13,'Reconcile the final table','slides',11,
  'Compare the final table against the raw count and the cleaning log. Every excluded row should have a known reason.',
  array['Confirm the raw, retained and excluded counts.','Review the leftover unmatched lookup codes.','Write down which filters ran before each number was calculated.']),
 ('d-export','pandas',5,14,'Export a table for the campus team','reading',11,
  'Export the summary with index=False and descriptive column names. Include the study period and sample count in the accompanying note. Open the new CSV in a fresh session to check that the headers and units are still clear.', '{}'),
 ('d-report','pandas',5,15,'Explain the commute survey findings','reading',15,
  'Write a short conclusion with one measured comparison and one limitation. For example, a smaller median bus time does not prove buses are faster for everyone if the walking and bus samples start in different neighborhoods.', '{}');

insert into edupath_demo_lessons values
 ('e-cafe-video','english',3,6,'Listen to an easy restaurant conversation','video',9,
  'Watch the BBC Learning English conversation and notice how the speakers talk about restaurants. Then practise ordering a drink and confirming the total with a partner.',
  '{}','https://www.youtube.com/watch?v=bVRIpmjTSxM');

insert into public.lessons(id,course_id,module_id,title,kind,position,minutes)
select pg_temp.edu_id(slug),pg_temp.edu_id(course),pg_temp.edu_id(course||'-'||chapter),title,kind,position,minutes
from edupath_demo_lessons on conflict do nothing;
insert into public.lesson_materials(lesson_id,body,media_url,slides)
select pg_temp.edu_id(slug),body,media_url,slides from edupath_demo_lessons on conflict do nothing;
insert into public.lesson_resources(lesson_id,title,url) values
 (pg_temp.edu_id('p-csv'),'Python documentation · CSV file reading and writing','https://docs.python.org/3/library/csv.html'),
 (pg_temp.edu_id('p-errors'),'Python tutorial · Handling exceptions','https://docs.python.org/3/tutorial/errors.html'),
 (pg_temp.edu_id('d-merge'),'pandas documentation · Combining tables','https://pandas.pydata.org/docs/user_guide/merging.html'),
 (pg_temp.edu_id('d-pivot'),'pandas documentation · Reshaping and pivot tables','https://pandas.pydata.org/docs/user_guide/reshaping.html'),
 (pg_temp.edu_id('e-cafe-video'),'BBC Learning English · Real Easy English','https://www.youtube.com/watch?v=bVRIpmjTSxM')
on conflict do nothing;

-- Enrollments include cohort access and paid/free orders. Dates never precede
-- the corresponding course. Existing enrollments and receipts win conflicts.
insert into public.enrollments(user_id,course_id,created_at)
select pg_temp.edu_user(person),c.id,greatest(c.created_at,now()-days*interval '1 day')
from (values
 ('learner','pandas',5),('aisha','english',16),('aisha','python',15),('quang','python',30),('quang','pandas',4),
 ('mei','english',17),('sofia','pandas',4),('sofia','english',10),('david','pandas',4),('david','python',23),
 ('hana','english',14),('omar','english',8),('omar','python',19),('omar','pandas',3)
) v(person,course,days) join public.courses c on c.id=pg_temp.edu_id(course)
on conflict do nothing;

insert into public.transactions(id,user_id,course_id,instructor_id,description,amount,method,created_at)
select pg_temp.edu_id('receipt-'||person||'-'||course),e.user_id,c.id,c.instructor_id,c.title,c.price,
       case when c.price=0 then 'Free' else method end,e.created_at
from (values ('learner','pandas','Free'),('aisha','english','E-wallet'),('quang','python','Bank transfer'),('david','pandas','Free')) v(person,course,method)
join public.courses c on c.id=pg_temp.edu_id(course)
join public.enrollments e on e.course_id=c.id and e.user_id=pg_temp.edu_user(person)
on conflict do nothing;

-- Use only fixture lessons for fixture activity, even after an instructor adds lessons.
create temporary table edupath_fixture_sequence on commit drop as
select slug,course,position from edupath_demo_lessons
union all values
 ('p-video','python',1),('p-reading','python',2),('p-slides','python',3),
 ('e-audio','english',1),('e-reading','english',2),('e-routine','english',3),
 ('d-video','pandas',1),('d-slides','pandas',2);

-- The main learner, Elena and Lucas complete different courses. Other cohort
-- members finish a varied number of lessons across the resulting date range.
insert into public.completions(user_id,course_id,lesson_id,created_at)
select e.user_id,e.course_id,l.id,e.created_at
     + (greatest(e.created_at,now()-finish_days*interval '1 day')-e.created_at)
       * (f.position::double precision/last_position)
from (values
 ('learner','python',7,0),('learner','pandas',15,0),('elena','english',15,0),
 ('lucas','python',15,1),('lucas','pandas',6,1),('aisha','english',9,1),('aisha','python',4,3),
 ('quang','python',12,1),('quang','pandas',7,0),('mei','english',11,2),
 ('sofia','pandas',10,0),('sofia','english',3,2),('david','pandas',12,0),
 ('david','python',5,5),('hana','english',6,0),('omar','english',3,1),('omar','python',8,2),('omar','pandas',3,0)
) v(person,course,last_position,finish_days)
join public.enrollments e on e.user_id=pg_temp.edu_user(person) and e.course_id=pg_temp.edu_id(v.course)
join edupath_fixture_sequence f on f.course=v.course and f.position<=last_position
join public.lessons l on l.id=pg_temp.edu_id(f.slug) and l.course_id=e.course_id
on conflict do nothing;

-- Attempts run through the same scoring trigger as learner submissions.
with fixtures(label,person,course,exercise,days,responses) as (values
 ('minh-python','learner','python','python-check',0,'{"p1":"3","p2":"evens = [x for x in scores if x % 2 == 0]"}'::jsonb),
 ('minh-python-first','learner','python','python-check',4,'{"p1":"6","p2":"I tried a modulus check"}'),
 ('lucas-python','lucas','python','python-check',2,'{"p1":"3","p2":"Keep the even values"}'),
 ('quang-python','quang','python','python-check',7,'{"p1":"3","p2":"Use a list comprehension"}'),
 ('omar-python','omar','python','python-check',5,'{"p1":"2","p2":"Filter even records"}'),
 ('elena-check','elena','english','english-check',2,'{"e1":"Good morning","e2":"True","e3":"am","e4":"My name is Lan","e5":"Good evening=At 7 PM;See you later=When you leave","e6":"At seven"}'),
 ('mei-check','mei','english','english-check',3,'{"e1":"Good morning","e2":"True","e3":"am","e4":"My name is Lan","e6":"At eight"}'),
 ('aisha-voice','aisha','english','english-voice',1,'{"e7":"Pronunciation demo complete","e8":"Hello, my name is Aisha. I study design.","e9":"Reviewed"}'),
 ('hana-voice','hana','english','english-voice',0,'{"e7":"Pronunciation demo complete","e8":"I am Hana. Nice to meet you."}')
)
insert into public.attempts(id,user_id,course_id,exercise_id,answers,created_at)
select pg_temp.edu_id('cohort-attempt-'||label),e.user_id,e.course_id,pg_temp.edu_id(exercise),
       (select jsonb_object_agg(pg_temp.edu_id(key)::text,value) from jsonb_each(responses)),
       greatest(e.created_at,now()-days*interval '1 day')
from fixtures v join public.enrollments e on e.user_id=pg_temp.edu_user(person) and e.course_id=pg_temp.edu_id(v.course)
on conflict do nothing;

-- Reviews are authored by members of each course, including peer feedback
-- about the same reports, café conversations, and survey used in the lessons.
insert into public.reviews(course_id,user_id,rating,body,reply,created_at)
select c.id,e.user_id,rating,body,reply,greatest(e.created_at,now()-days*interval '1 day')
from (values
 ('learner','python',5,'The booking report made CSV errors less abstract. I used the row numbers in my own report and found two blank duration cells straight away.','Good use of the row numbers. Add the source filename so the coordinator can find the export, too.',1),
 ('aisha','python',4,'Sorting the gradebook was clear. I had to replay the opening video to find the section on lists, but the written example helped.',null,4),
 ('quang','python',5,'I copied the makerspace reporting pattern for our actual bookings and could explain why cancelled sessions were kept out of the total.',null,3),
 ('david','python',4,'The contrast between zero and missing was useful. A second example with repeated names would help in the gradebook chapter.',null,5),
 ('omar','python',5,'Starting with three rows that I could add by hand caught an error before I ran the full file.',null,2),
 ('aisha','english',5,'I used “Could I have a tea, please?” at the campus café. Asking them to repeat just the total was much easier than starting over.',null,3),
 ('mei','english',5,'Repeating the day and time at the end of a plan helped me stop mixing up Thursday and Friday.',null,4),
 ('sofia','english',4,'The room-number examples felt familiar. I would like one more listening example from a noisy hallway.',null,2),
 ('hana','english',5,'Recording a 30-second voice message felt manageable. I practised the closing line until it sounded natural.',null,1),
 ('omar','english',4,'The directions lesson gave me useful words for the lift and the library desk.',null,2),
 ('learner','pandas',5,'I finally understood why the weekday shares needed separate denominators. The reconciliation checklist is now in my report template.','That checklist will help when you combine two weeks of survey responses.',0),
 ('lucas','pandas',4,'The example where a join silently doubles rows was a useful surprise. I would put the before-and-after row counts closer together.',null,2),
 ('quang','pandas',5,'Reading IDs as text saved the leading zeroes in my makerspace sheet. The small CSV made the issue easy to reproduce.',null,1),
 ('sofia','pandas',5,'Reporting each transport group’s sample count gave my commute chart a much better caption.',null,1),
 ('david','pandas',4,'The duplicate-ID path was practical. I kept a copy of excluded rows instead of dropping them without a record.',null,1),
 ('omar','pandas',5,'I used the export notes to send a summary my volunteering team could actually open and read.',null,0)
) v(person,course,rating,body,reply,days) join public.courses c on c.id=pg_temp.edu_id(course)
join public.enrollments e on e.course_id=c.id and e.user_id=pg_temp.edu_user(person)
on conflict do nothing;

insert into public.assignments(id,course_id,title,instructions,due_at)
select pg_temp.edu_id(slug),pg_temp.edu_id(course),title,instructions,now()+days*interval '1 day'
from (values
 ('assignment-missing','python','Explain the missing-score policy','Write a note to a tutor explaining how missing scores and zero scores are handled. Include the denominator used for the average.',-4),
 ('assignment-bookings','python','Hand off the makerspace report','Submit the run command, accepted headings, and one example of the output. Explain what happens to cancelled bookings.',3),
 ('assignment-merge','pandas','Check the survey lookup join','Report the input and output row counts and explain how you handled unmatched transport codes.',-2),
 ('assignment-commute','pandas','Caption a commute survey chart','Write a chart caption with a measured comparison, sample counts and one limitation.',-1),
 ('assignment-csv-review','pandas','Review a CSV before sharing','Describe two checks you performed on your exported table and note who will read it.',2),
 ('assignment-cafe','english','Confirm an order at the campus café','Write a short order with one request and one question that checks the total.',4)
) v(slug,course,title,instructions,days) on conflict do nothing;
insert into public.submissions(assignment_id,user_id,body,grade,feedback,submitted_at,graded_at)
select a.id,e.user_id,body,grade,feedback,greatest(e.created_at,now()-days*interval '1 day'),
       case when grade is not null then greatest(e.created_at,now()-(days-.6)*interval '1 day') end
from (values
 ('assignment-missing','learner','I counted a zero as graded but kept blanks in a separate column. The mean uses only rows marked by a tutor.',88,'Clear distinction. Include both the graded count and the number of blanks when you share the mean.',5.0),
 ('assignment-merge','learner','The survey began with 48 rows and still had 48 after a left join. I marked two unmatched codes for the survey team.',95,'Good reconciliation. A many-to-one validation check would document the lookup assumption directly.',3.0),
 ('assignment-commute','learner','Among valid responses, the bus median was 24 minutes and walking was 17. The group counts were 18 and 12, and the survey omitted journeys on weekends.',93,'A readable caption with denominators. Specify that these are self-reported travel times.',2.0),
 ('assignment-bookings','quang','I pass the export path to the script and include the week in the filename. Cancelled rows are listed in the cleaning log.',null,null,.4),
 ('assignment-csv-review','sofia','I checked the header names and reopened the file in a clean session. It is for the campus mobility team.',null,null,.2),
 ('assignment-cafe','aisha','Could I have a small tea and a sandwich, please? Sorry, did you say fifteen or fifty for the total?',null,null,.1),
 ('assignment-e','mei','Hello, I am Mei. I help organize the language exchange. I like to draw. What do you like to do after class?',90,'Natural introduction. “What do you usually do after class?” would be another good follow-up.',2.0)
) v(slug,person,body,grade,feedback,days)
join public.assignments a on a.id=pg_temp.edu_id(slug)
join public.enrollments e on e.course_id=a.course_id and e.user_id=pg_temp.edu_user(person)
on conflict do nothing;

-- Course announcements and graded submissions feed the existing Notifications UI.
insert into public.announcements(id,course_id,title,body,created_at)
select pg_temp.edu_id(v.slug),c.id,v.title,v.body,greatest(c.created_at,now()-v.days*interval '1 day')
from (values
 ('notice-p-headings','python','Use the booking CSV headings','The report exercise now points to the CSV chapter. Check the room, start and duration headings before you run your script.',5.0),
 ('notice-p-zero','python','Missing scores and zero scores','If you keep a blank ungraded, show the graded row count next to the mean. See the missing-score discussion in the forum.',4.4),
 ('notice-p-small','python','Check the report with a small example','Use three rows you can add by hand before running the full export. Include a cancelled booking.',3.5),
 ('notice-p-handoff','python','Makerspace report handoff','The assignment is open. Include a run command and a one-line explanation of how cancelled bookings are handled.',.7),
 ('notice-d-ids','pandas','Keep leading zeroes in survey IDs','Set ID columns to text before reading the CSV. The column-types lesson has a short practice example.',4.0),
 ('notice-d-merge','pandas','Compare row counts before and after a join','A left join should preserve the original responses when the lookup has one row per transport code.',3.2),
 ('notice-d-caption','pandas','Caption checklist for the commute chart','Name the unit, both sample counts and one limitation. Compare with the examples classmates shared in the forum.',2.4),
 ('notice-d-export','pandas','CSV review before sharing','Reopen the exported summary and check the labels and units. The final review assignment is ready.',.32),
 ('notice-e-price','english','Campus café practice is open','Listen to two possible totals and confirm the number you heard. You can read the short clarification examples before trying it aloud.',2.3),
 ('notice-e-plans','english','Practice changing a study plan','Try one short reason, a new time and a confirmation. The study group has a few sample lines.',.6)
) v(slug,course,title,body,days) join public.courses c on c.id=pg_temp.edu_id(course)
on conflict do nothing;

-- Expand established conversations. Keep deterministic offsets within the
-- actual lifetime of each conversation, including databases seeded earlier.
insert into public.conversation_members(conversation_id,user_id)
select pg_temp.edu_id('group'),pg_temp.edu_user(alias)
from (values ('aisha'),('quang'),('mei'),('sofia'),('david'),('hana'),('omar')) v(alias)
on conflict do nothing;
insert into public.messages(id,conversation_id,sender_id,body,created_at)
select pg_temp.edu_id('cohort-msg-'||chat||'-'||position),c.id,pg_temp.edu_user(sender),body,
       greatest(c.created_at,now()-interval '3 days')
        + (now()-greatest(c.created_at,now()-interval '3 days'))*(position::double precision/(total+2))
from (values
 ('group',1,'quang','Quick question for the Python team: the makerspace CSV has an empty duration on row 18. Do I count that as zero minutes?',22),
 ('group',2,'david','I separated it from the valid rows. Zero means a real booking with no charged time, but blank means we don’t have a value.',22),
 ('group',3,'instructor','Exactly. Keep the original row number and report the rejected count so the coordinator knows what to fix.',22),
 ('group',4,'learner','I ran the example with three rows first. Two accepted rows and one rejected row, just as expected.',22),
 ('group',5,'sofia','I have a similar issue in the commute survey. Should my chart show that 12 people walked, or only the 10 who entered a duration?',22),
 ('group',6,'quang','Both counts are useful. For the median, I would say “10 valid walking durations out of 12 walking responses.”',22),
 ('group',7,'instructor','Good distinction. Keep the participation count and the count used by the calculation visible.',22),
 ('group',8,'aisha','English practice break: could someone check “Can I have a small tea, please?” for the café role-play?',22),
 ('group',9,'mei','That sounds natural. If they ask “Anything else?”, try “No, thank you. That’s all for me.”',22),
 ('group',10,'hana','I keep confusing fifteen and fifty when it’s noisy. I’m trying to repeat both options instead of guessing.',22),
 ('group',11,'aisha','“Sorry, was that fifteen or fifty?” worked in our practice. I said both numbers slowly.',22),
 ('group',12,'elena','I say “Could you repeat the total, please?” if I didn’t hear either number.',22),
 ('group',13,'omar','Back to the dataset: I joined the lookup table and got more rows than I started with.',22),
 ('group',14,'lucas','Check for duplicate lookup codes before merging. Two matches on one side turn one response into two rows.',22),
 ('group',15,'david','Mine had that problem because “Bus” and “bus” became the same code after cleaning. I removed the duplicate before the merge.',22),
 ('group',16,'learner','Adding the before-and-after counts to the caption was worth it. My first join had one duplicated transport code.',22),
 ('group',17,'instructor','Use a many-to-one validation when the lookup is meant to have one row per code. A left join alone does not prevent duplication.',22),
 ('group',18,'sofia','I posted two versions of my caption in the forum. The second says which responses were valid and mentions weekends.',22),
 ('group',19,'hana','Can we move the speaking practice to Friday at four? My class runs later on Thursday.',22),
 ('group',20,'mei','Friday at four in the library works for me. Shall we start with the ordering dialogue?',22),
 ('group',21,'elena','Yes, Friday at four. I’ll bring two menus and read one total aloud for each round.',22),
 ('group',22,'instructor','Before you sign off, try the short list checkpoint or review the due vocabulary cards. Bring one example to the next practice.',22),
 ('direct-lan',1,'learner','Hi Ms. Lan. For the gradebook report, am I right to leave ungraded work out of the average?',10),
 ('direct-lan',2,'instructor','Yes. Keep the blank in the roster and report how many scores the average actually uses.',10),
 ('direct-lan',3,'learner','Would it help to show the number of blanks next to the total enrolled?',10),
 ('direct-lan',4,'instructor','That’s a good idea. Try “12 graded out of 15 submissions” next to the reported mean.',10),
 ('direct-lan',5,'learner','I made a three-row example with a blank, a zero and a score of 80. The mean for the two marked rows is 40.',10),
 ('direct-lan',6,'instructor','That example explains both the rule and the number. Keep the zero and the blank visible in the working table.',10),
 ('direct-lan',7,'learner','For the commute caption I used the same idea: median time with the valid count next to it.',10),
 ('direct-lan',8,'instructor','Good transfer. Also note that those commute times were self-reported.',10),
 ('direct-lan',9,'learner','I’ve added that limitation and linked the CSV check in my notes. Thanks for the feedback.',10),
 ('direct-lan',10,'instructor','You’re welcome. The makerspace handoff is the next assignment when you’re ready.',10),
 ('direct-elena',1,'elena','Hi Minh! Are you still practising English on the way to campus?',10),
 ('direct-elena',2,'learner','Mostly short sessions after class. I’m reviewing language for confirming a time or price.',10),
 ('direct-elena',3,'elena','Let’s try a café exchange. I’ll be the person behind the counter.',10),
 ('direct-elena',4,'learner','Could I have a tea and a small sandwich, please?',10),
 ('direct-elena',5,'elena','Of course. That will be fifty thousand. Anything else?',10),
 ('direct-elena',6,'learner','Sorry, did you say fifty thousand? No, thank you. That’s all for me.',10),
 ('direct-elena',7,'elena','Yes, fifty thousand. The follow-up sounded natural and it was clear what you wanted me to repeat.',10),
 ('direct-elena',8,'learner','Thanks. Can we try directions next time? I still mix up “next to” and “opposite”.',10),
 ('direct-elena',9,'elena','Sure. I’m near the library on Friday. Would four work for you?',10),
 ('direct-elena',10,'learner','Friday at four in the library works. See you then!',10)
) v(chat,position,sender,body,total)
join public.conversations c on c.id=pg_temp.edu_id(chat)
on conflict do nothing;

insert into public.posts(id,user_id,category_id,title,body,created_at)
select pg_temp.edu_id(slug),pg_temp.edu_user(person),category,title,body,now()-days*interval '1 day'
from (values
 ('post-csv','quang','python','How do you report an empty booking duration?',
  'Our makerspace CSV has one cancelled row and one empty duration. I can ignore both in the calculation, but I want the coordinator to know which one needs fixing. How would you present the two cases?',8),
 ('post-median','sofia','python','Caption for my campus commute chart',
  'My bus group has a median of 24 minutes and the walking group has 17. There are 18 valid bus responses and 12 walking responses. Should the counts go in the caption or next to the bars?',5),
 ('post-merge','david','python','Why did my left join add rows?',
  'I joined the survey to a lookup table and got 52 rows instead of 48. The response IDs were clean. What should I inspect before removing the extra rows?',7),
 ('post-cafe','aisha','english','How do you check a price politely?',
  'At the café I heard something like fifteen or fifty. “Can you repeat?” felt a little abrupt. What would you say, and how would you confirm the answer?',6),
 ('post-plan','mei','english','Can we move our study session?',
  'I wrote “I can’t on Thursday. Friday at four?” It gives the new time, but I want it to sound friendly. How would you phrase the whole message?',4),
 ('post-zero','learner','python','Do zeros belong in the class average?',
  'I have a missing score, a zero and an 80. I think the missing result means the work was not graded, but a recorded zero should stay in the calculation. Is that the right distinction?',9),
 ('post-lift','hana','english','Giving directions inside a building',
  'I need to direct an exchange student from the café to the library desk. Is “go straight, turn left at the lift, it’s next to the stairs” clear enough?',3),
 ('post-ids','omar','python','My student IDs lost their leading zeros',
  'The first record is 0042 in the spreadsheet, but Python reads it as 42. The number isn’t meant for calculations. What type should I keep through the export?',2)
) v(slug,person,category,title,body,days) on conflict do nothing;

insert into public.comments(id,post_id,user_id,body,created_at)
select pg_temp.edu_id('cohort-comment-'||v.slug||'-'||v.position),p.id,pg_temp.edu_user(v.person),v.body,
       p.created_at+(now()-p.created_at)*(v.position::double precision/5)
from (values
 ('post-python',1,'quang','I kept a list of records because one learner can have two submissions. The lookup ID then belongs inside each record.'),
 ('post-python',2,'instructor','Good example. A list preserves duplicate names and the order they arrived. A dictionary keyed by name would overwrite an earlier row.'),
 ('post-english',1,'mei','I usually say “It was nice talking to you,” and then “See you on Friday” if we have already agreed on a plan.'),
 ('post-csv',1,'david','Keep cancellations and missing data as two counts. Only the missing duration needs the coordinator’s attention.'),
 ('post-csv',2,'learner','Adding the input row number made my error list genuinely useful. The coordinator could jump straight to the cell.'),
 ('post-csv',3,'quang','That worked. I now show “2 cancelled, 1 missing duration” below the report instead of hiding them.'),
 ('post-median',1,'elena','Put the two counts in the caption if there are only two groups. That lets the reader judge the comparison without decoding another legend.'),
 ('post-median',2,'instructor','Use “18 valid bus times” rather than “18 bus users” if some people did not report a duration.'),
 ('post-median',3,'sofia','My final caption says “Median self-reported commute, valid responses only.” The counts sit after each label now.'),
 ('post-merge',1,'lucas','Check whether one transport code appears twice in the lookup. A duplicate match on the right would add rows without changing the response IDs.'),
 ('post-merge',2,'quang','A merge validation of many-to-one catches that condition. I also save the unmatched rows before choosing what to change.'),
 ('post-merge',3,'david','There were two labels for Bus after normalizing the case. Fixing the lookup brought the output back to 48 rows.'),
 ('post-cafe',1,'hana','I would say “Sorry, could you repeat the total, please?” Then check, “Did you say fifteen?”'),
 ('post-cafe',2,'elena','If you heard both possibilities, try “Sorry, was that fifteen or fifty?” It shows the exact part you’re unsure about.'),
 ('post-cafe',3,'aisha','Adding “Sorry” and naming the total made the question sound friendlier. I could hear the stress difference the second time.'),
 ('post-plan',1,'aisha','“Sorry, I’m busy on Thursday. Could we meet on Friday at four instead?” sounds friendly and gives a clear replacement.'),
 ('post-plan',2,'hana','I’d reply “Friday at four works for me. See you in the library!” to confirm both details.'),
 ('post-zero',1,'instructor','Yes. Grade the existing observation of zero as zero and keep missing work out of the denominator. The mean of the two observations is 40.'),
 ('post-zero',2,'omar','Reporting how many were ungraded matters. Otherwise 40 could mean just two learners or the whole class.'),
 ('post-lift',1,'mei','Break it into two sentences. “Go straight and turn left at the lift. The desk is next to the stairs.”'),
 ('post-lift',2,'hana','I tried it aloud. The pause after “lift” made the second landmark easier to remember.'),
 ('post-ids',1,'david','Read the ID column as text before it leaves the CSV import. Add or average other fields, but don’t convert IDs to integers.'),
 ('post-ids',2,'instructor','Correct. If the original export already lost the zeroes, check the required ID width with the data owner before padding it.')
) v(slug,position,person,body) join public.posts p on p.id=pg_temp.edu_id(v.slug)
on conflict do nothing;

-- One shared dictionary supplies both lookup and the learner’s vocabulary deck.
create temporary table edupath_demo_terms(term text primary key, definition text not null,
  category text not null, days integer not null, reviewed integer not null) on commit drop;
insert into edupath_demo_terms values
 ('could I have','A polite phrase for requesting food, a drink or another item.','english',-2,1),
 ('total','The full amount to pay after all items are added together.','english',-1,0),
 ('receipt','A written or digital record showing what was paid.','english',0,2),
 ('anything else','A question asking whether a customer wants another item or needs more help.','english',1,1),
 ('repeat','To say something again so another person can hear or understand it.','english',0,0),
 ('opposite','Across from another object or place, facing it.','english',2,2),
 ('next to','Immediately beside another person, object or place.','english',-1,1),
 ('landmark','A recognizable place or object that helps people find their way.','english',3,0),
 ('reschedule','To arrange a different time for a planned activity.','english',1,2),
 ('confirm','To check that shared information, such as a time or place, is correct.','english',-1,2),
 ('available','Free to meet or ready for someone to use.','english',0,0),
 ('commute','A regular journey between home and a place of work or study.','english',4,3),
 ('CSV','A text format with tabular records and commonly comma-separated fields.','python',0,2),
 ('record','A collection of related fields describing one entry, such as a booking or response.','python',1,1),
 ('key','A value used to locate or identify an item in a mapping or table.','python',-2,2),
 ('missing value','A field for which the original information was not recorded. It is not automatically zero.','python',0,1),
 ('median','The middle value of a sorted set, or the average of the two central values for an even count.','python',2,1),
 ('aggregate','To summarize several observations as a count, sum, median or another measure.','python',1,2),
 ('denominator','The number used as the basis of a fraction or rate, such as valid responses on Monday.','python',-1,1),
 ('DataFrame','A two-dimensional pandas table with labeled rows and columns.','python',0,3),
 ('left join','A join that keeps each row from the left input and adds any matching values from the right.','python',2,2),
 ('lookup table','A table that maps one set of keys or codes to descriptive values.','python',4,1),
 ('duplicate','A repeated record or key that must be interpreted before inclusion in a report.','python',0,1),
 ('sample size','The number of observations used to calculate a result or make a comparison.','python',3,2);

insert into public.dictionary(term,definition,category_id)
select term,definition,category from edupath_demo_terms on conflict do nothing;
insert into public.vocabulary(user_id,term,definition,due_at,reviewed)
select pg_temp.edu_user('learner'),d.term,d.definition,now()+t.days*interval '1 day',t.reviewed
from edupath_demo_terms t join public.dictionary d using(term)
on conflict do nothing;

insert into public.saved_courses(user_id,course_id) values
 (pg_temp.edu_user('learner'),pg_temp.edu_id('english')),
 (pg_temp.edu_user('hana'),pg_temp.edu_id('pandas'))
on conflict do nothing;
insert into public.notes(id,user_id,lesson_id,seconds,body,created_at) values
 (pg_temp.edu_id('note-python-vars'),pg_temp.edu_user('learner'),pg_temp.edu_id('p-video'),438,'A variable name should make the unit obvious. Use booked_minutes instead of total.',now()-interval '3 days'),
 (pg_temp.edu_id('note-python-example'),pg_temp.edu_user('learner'),pg_temp.edu_id('p-video'),681,'Keep blank scores out of the denominator. Do not discard a recorded zero.',now()-interval '1 day'),
 (pg_temp.edu_id('note-merge-check'),pg_temp.edu_user('learner'),pg_temp.edu_id('d-video'),312,'Write down the input and output row counts before comparing merge results.',now()-interval '2 days'),
 (pg_temp.edu_id('note-elena-cafe'),pg_temp.edu_user('elena'),pg_temp.edu_id('e-cafe-video'),171,'When I hear a price, repeat the number before saying anything else.',now()-interval '1 day')
on conflict do nothing;
insert into public.reminders(id,user_id,title,starts_at) values
 (pg_temp.edu_id('reminder-caption'),pg_temp.edu_user('learner'),'Review the commute chart caption',now()+interval '3 hours'),
 (pg_temp.edu_id('reminder-english-total'),pg_temp.edu_user('learner'),'Review vocabulary for confirming a price',now()+interval '2 days')
on conflict do nothing;

commit;
