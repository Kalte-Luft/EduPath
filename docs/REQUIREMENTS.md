# 47 agreed requirements (consolidated)
Source: https://docs.google.com/spreadsheets/d/1-Px3ccFWZOqoP9th_ZvNCeWjThLCPQTb3NK5Pkuqkqw/edit#gid=20261217 . Latest technology and no-run instructions supersede older wording.
01. Prioritize faithful High-Fidelity UI, coherent demo flows and real Supabase data, not commercial operation.
02. One shared login, route by trusted account role.
03. No registration or self-promotion. Seed one learner and one instructor demo account plus auxiliary learners. Remove unnecessary auth screens.
04. Splash retained; remove admin login and S114–120 plus all entry points.
05. Every learner demo login goes through onboarding S03–09; persist choices. No learner onboarding for instructor.
06. Auth/RLS: instructor manages own courses; chat roles have same basic features, only members access conversations.
07. Correct broken prototype navigation with proper entity IDs; S117 removed.
08. Remove all UI entry points/text/cards for removed features; minimal reflow.
09. Retain unresolved in-scope controls only; document screen, control, location and reason in DEMO_LIMITATIONS.
10. Seed three courses in English/Python, one instructor; consistent course/lesson/instructor IDs.
11. Fixed categories; only two populated; real search/filter and empty states.
12. Compute course progress from enrollments and lesson completion.
13. Persist daily study goal; distinguish task total from goal.
14. Adapt placement/path to English or Python choice; empty state for other interests.
15. Seed 2–3 representative exercises (prefer two English, one Python); attempt-specific results, simple score/comment, no deep per-question review required.
16. S55 pronunciation recording UI demo; always succeeds even without speech, no scoring API.
17. S57 prefilled Python code, submit always completes; never execute arbitrary code.
18. S63–64 simple subject-appropriate feedback, no fabricated deep analysis.
19. Consistent XP/streak/progress/badges/ranking; prevent repeated XP for same completion.
20. Distinguish learner level from league or use consistent labeled rules.
21. Real timestamps and timezone for retained dates/countdowns.
22. One instructor; real DB statistics, distinguish cohort vs course totals.
23. Instructor creates/edits/publishes directly, no approval; published courses visible to learner.
24. YouTube lesson video URL in DB; embed in matching frame, player controls may differ; no offline video/transcode.
25. S101 replace upload with YouTube URL; handle network/embed failure. User checks playback before demo.
26. Seed group with instructor/learners and 1:1 chats; send/persist/read messages by conversation ID/type; no class management in chat.
27. Remove live classes/video calls/whiteboard S73–76 and S108 live functions; remove entry points.
28. S45/77/78/85/87 keep non-video scheduling/mentor only if meaningful; remove orphan notifications. Codex decides based on actual frame.
29. Remove matching S84 and matching portions of S86; preserve unrelated profile functions.
30. Remove S71 1v1 and entry points.
31. Remove S106 and entry points.
32. Simulated checkout for retained order types; select method and succeed, persist ownership/transaction, prevent duplicates; no gateway.
33. Simulated withdrawal updates balance and history consistently, no actual transfer.
34. Certificates and demo receipts, no external verification or legal invoice claim.
35. S95 copy sample referral link, no deep link or referral system.
36. S96 submit feedback to DB, no support chat or SLA.
37. Export original assets PNG/WebP/SVG; map source nodes; preserve logo/icons/fonts; dynamic QR only if still needed; no full-screen image UI.
38. Real Android status bar/insets, no fake system bar.
39. Preserve moodboard, colors, typography, dimensions, spacing and layout; constrain long content; minimal reflow only for cuts/player.
40. Shared components and state variants; not every frame needs independent route.
41. Domain-based Supabase schema; mutable business data from DB, static UI labels local; no admin tables.
42. Auth/RLS minimum; public client key only, no privileged keys in app.
43. Populate retained screens from the repeatable Supabase demo seed. Use realistic, interconnected English-language content and the approximate targets in DATA_REQUIREMENTS.md. Preserve existing demo accounts and interactions on repeat runs.
44. Reset script scoped to demo data only; restore initial scenario safely.
45. Resolve actual frame names/IDs, retained/removed/simulated map; fix navigation; no extra cuts for convenience; Figma read-only.
46. One master prompt, autonomous coding, concise progress; no automated tests or app build/run/check loops. User manually runs and tests (latest instruction overrides previous build wording).
47. Official UI source https://www.figma.com/design/JLX8cowZyXR6OiJLPTvCbh/Final-Project-Edu--v2-?node-id=4-5 ; this specification overrides outdated prototype and audit proposals.
