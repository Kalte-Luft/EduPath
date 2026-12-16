# Execution order
1. Read existing repo and docs; resolve Figma frame inventory, retained route/state map and assets in batches. No repeated preflight checks.
2. Create shared UI foundation, fonts, assets, routing, data client and role/session handling.
3. Design Supabase schema, migration, RLS and seed/reset scripts. Apply only to specified development project if authorized; if denied, continue with files and provide manual SQL/seed instructions. No repeated retries.
4. Implement splash/login/onboarding and learner home/profile/settings/achievements.
5. Implement catalog, search, course details, learning media, progress, exercises, results and retained assignments.
6. Implement retained community/chat, notifications, feedback, simulated checkout and receipts.
7. Implement instructor dashboard, course authoring/publishing, learner roster, grading, analytics, revenue/withdrawal and retained announcements.
8. Finish cross-domain data wiring, remove orphan controls, record unresolved controls, document reset and manual run. Do not run app, build, export, lint/typecheck loops or tests. No periodic reports. Brief checkpoint per phase only; user tests after handoff.
Completion means code and migrations/seed instructions exist for every retained scope, not a claim of runtime validation. Do not stop at placeholder screens or use static data in place of real backend for required features.
