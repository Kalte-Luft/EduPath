# Data contract and demo seed

Use Supabase for persistent application data. Use stable IDs and foreign keys for relationships, trusted profile roles, and RLS ownership, enrollment, and membership checks. Use the Auth Admin API for demo accounts. Keep the admin key in the local development environment. Simulated payment and withdrawal must be atomic and idempotent. Award XP once per eligible event. Reset only tagged demo data.

## Demo targets

| Area | Approximate target | EduPath fixture |
| --- | --- | --- |
| Accounts | 1 instructor and 8–12 learners | Ms. Lan Nguyen and 10 learners, including Minh, Elena, and Lucas |
| Curriculum | 3 English and Python courses, each with 4–6 chapters and 12–18 lessons | Same three course IDs, with 5 chapters and 15 lessons per course |
| Practice and reviews | 2–3 interactive exercises and 5–8 reviews per course | 3 interactive exercises in total and 6 reviews per course |
| Community | 8–12 posts, 20–30 comments, 20–30 group messages, 10–15 per direct conversation | 10 fixture posts, 24 comments, 25 group messages, and 11 messages in each of the two direct conversations |
| Notifications and achievements | 10–15 notifications, 8–12 badges, 3–5 daily quests, 2–3 certificates | 13 notifications for Minh, 10 badge rules, 4 daily quests, and 3 certificates across the cohort |
| Commerce and vocabulary | 5–8 transactions and 20–30 vocabulary entries | 8 transactions and 26 terms in Minh’s vocabulary deck |
| Study activity | About 30 calendar days | Completion and practice events across the cohort, including recurring study days and breaks |

Use meaningful English copy consistent with the Figma tone. Vary title and message lengths within the layouts. The campus café, makerspace bookings, and commute survey recur across lessons, vocabulary, assignments, reviews, forum discussions, and chat. Keep legitimate empty states when account access or filters return no results.

Keep course titles, instructor and learner identities, enrollments, grades, receipts, and dates consistent. Notifications come from visible course announcements and graded submissions. The app derives XP, streaks, badges, rankings, and certificates from actual enrollments, completions, exercise attempts, and grades. Minh has an in-progress Python course, a completed Pandas course, and English saved for the checkout demo. Elena and Lucas have completed English and Python respectively.

Author lesson text and slides for the demo. Use the existing Figma assets and bundled audio, and link to the original publisher’s videos and official documentation where relevant. See [Supabase setup and reset](SUPABASE_ACCESS.md) for the seed workflow and media sources.
