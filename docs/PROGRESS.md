# Progress

- Read all handoff documents, accessed the original Figma in read-only mode, and opened the EduPath project-scoped Supabase connection. The public schema was empty.
- Wrote the database schema and access rules. Next are seed provisioning, asset extraction, and application screens.
- Applied the base migration through the project-scoped MCP. Added repeatable Auth provisioning and seed/reset scripts. Auth-admin credentials were unavailable locally.
- Added responsive shared UI, fonts, role/session routing, onboarding, learner activity and profile, and catalog/syllabus. The layout correction requirement is recorded in AGENTS.md and UI_GUIDELINES.md. Next are media, assessment, community, commerce and the teaching workspace.
- Added lesson players, timestamped notes, exercise states and attempt results, vocabulary review, assignment submission, community, member chat, schedule, notifications, and simulated learner checkout. Next is instructor authoring, reporting and final static integration.
- Added instructor authoring and publishing, roster, grading, analytics, broadcasts, review replies and simulated payouts. Connected all routes and applied the targeted Supabase migrations.
- Created the four demo Auth accounts and seeded the project. The two presentation sign-ins now use short addresses and local presentation passwords. Handoff, asset manifest, screen mapping and reset instructions are in the project docs.
- Checked the two shortened demo sign-ins against Supabase and confirmed their roles and member chat access. Confirmed 4 demo profiles, 3 courses and 3 exercises. Reviewed source syntax, route references and local asset paths. Android playback and UI remain for the user's manual review.
- Fixed the reported Android Metro error by moving the private credential files to `~/.config/edupath/`, excluding their legacy root paths in Metro, and updating the provisioning script. Restart Metro with a clean cache for the manual run.
- Aligned the shared Android header actions to the trailing inset and reserved the remaining width for wrapping titles.
