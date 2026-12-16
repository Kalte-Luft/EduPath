export type Role = 'learner' | 'instructor';
export type Profile = { id: string; name: string; bio: string; role: Role; avatar: string | null };
export type Preferences = {
  user_id: string; goal: string; interests: string[]; level: string; daily_minutes: number;
  placement_score: number | null; timezone: string; reminder: boolean; reminder_time: string;
  large_text: boolean; high_contrast: boolean;
};
export type Category = { id: string; title: string; icon: string; position: number };
export type Course = {
  id: string; instructor_id: string; category_id: string; title: string; summary: string;
  level: string; cover: string | null; subtitle: string; audience: string; outcomes: string; price: number; published: boolean; created_at: string;
};
export type Module = { id: string; course_id: string; title: string; position: number };
export type Lesson = {
  id: string; course_id: string; module_id: string; title: string;
  kind: 'video' | 'audio' | 'reading' | 'slides'; position: number; minutes: number; preview: boolean;
};
export type Material = { lesson_id: string; body: string; media_url: string | null; slides: string[] };
export type Enrollment = { user_id: string; course_id: string; created_at: string };
export type Completion = { user_id: string; course_id: string; lesson_id: string; created_at: string };
export type Exercise = { id: string; course_id: string; title: string; instructions: string; minutes: number };
export const questionKinds = ['choice','truefalse','blank','reorder','pairs','listening','pronunciation','essay','code','flashcard'] as const;
export type Question = {
  id: string; exercise_id: string; position: number; kind: typeof questionKinds[number];
  prompt: string; options: string[]; answer: string; example: string; media_url: string | null;
};
export type Attempt = { id: string; user_id: string; course_id: string; exercise_id: string; answers: Record<string, string>; score: number; created_at: string };
export type Assignment = { id: string; course_id: string; title: string; instructions: string; due_at: string };
export type Submission = { assignment_id: string; user_id: string; body: string; grade: number | null; feedback: string | null; submitted_at: string; graded_at: string | null };
export type Review = { course_id: string; user_id: string; rating: number; body: string; reply: string | null; created_at: string };
export type Transaction = { id: string; user_id: string; course_id: string | null; plan_id: string | null; description: string; amount: number; method: string; created_at: string };
export type Withdrawal = { id: string; instructor_id: string; amount: number; method: string; created_at: string };
export const defaultPreferences = (id: string): Preferences => ({
  user_id: id, goal: '', interests: [], level: 'Beginner', daily_minutes: 20, placement_score: null,
  timezone: 'Asia/Ho_Chi_Minh', reminder: false, reminder_time: '19:00', large_text: false, high_contrast: false,
});
export const money = (value: number) => value === 0 ? 'Free' : `${new Intl.NumberFormat('vi-VN').format(value)}₫`;
export const amount = (value: number) => `${new Intl.NumberFormat('vi-VN').format(value)}₫`;
export const day = (value: string | number | Date = Date.now()) => {
  const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }).formatToParts(new Date(value));
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)?.value).join('-');
};
export const dateTime = (value: string | number | Date) => new Intl.DateTimeFormat('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value));
export const shortTime = (value: string | number | Date) => new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
}).format(new Date(value));
export const clock = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`;
export const percent = (done: number, total: number) => total ? Math.round(100 * done / total) : 0;
export function progress(course: string, lessons: Lesson[], completions: Completion[]) {
  const list = lessons.filter(lesson => lesson.course_id === course);
  const complete = new Set(completions.filter(row => row.course_id === course).map(row => row.lesson_id));
  const count = list.filter(lesson => complete.has(lesson.id)).length;
  return { count, total: list.length, percent: percent(count, list.length), next: list.find(lesson => !complete.has(lesson.id)) ?? list[0] };
}
export const xpFor = (completed: Completion[], attempts: Attempt[]) =>
  completed.length * 10 + new Set(attempts.filter(a => a.score >= 60).map(a => a.exercise_id)).size * 20;
export function streakFor(days: string[]) {
  const tracked = new Set(days.map(day));
  const today = new Date(`${day()}T12:00:00+07:00`).getTime();
  let offset = tracked.has(day(today)) ? 0 : 1;
  const start = offset;
  while (tracked.has(day(today - offset * 86_400_000))) offset++;
  return offset - start;
}
export function youtubeId(link: string | null | undefined): string | undefined {
  if (!link) return;
  try {
    const url = new URL(link);
    if (url.protocol !== 'https:') return;
    const host = url.hostname.toLowerCase();
    const path = url.pathname.split('/').filter(Boolean);
    const id = host === 'youtu.be' ? path[0]
      : ['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(host)
        ? (path[0] === 'watch' ? url.searchParams.get('v') : ['embed','shorts'].includes(path[0]) ? path[1] : null)
        : null;
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) return id;
  } catch { return; }
}
export function uuid() {
  const random = () => Math.floor(Math.random() * 16);
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => (ch === 'x' ? random() : (random() & 3) | 8).toString(16));
}
