import { db, read, useData } from './data';
import type { Assignment, Attempt, Category, Completion, Course, Enrollment, Exercise, Lesson, Module, Profile, Review, Submission } from './model';

export const categories = () => read<Category[]>(db.from('categories').select('*').order('position'));
export const catalog = () => read<Course[]>(db.from('courses').select('*').eq('published',true).order('created_at'));
export const directory = () => read<Profile[]>(db.from('profiles').select('id,role,name,bio,avatar').order('name'));
export const myCourses = (id: string) => read<Enrollment[]>(db.from('enrollments').select('*').eq('user_id',id).order('created_at'));
export const myCompletions = (id: string) => read<Completion[]>(db.from('completions').select('*').eq('user_id',id).order('created_at',{ascending:false}));
export const myAttempts = (id: string) => read<Attempt[]>(db.from('attempts').select('*').eq('user_id',id).order('created_at',{ascending:false}));

export function useLearner(id: string) {
  return useData(async()=>{
    const [courses, enrollments, completions, attempts, lessons, assignments, exercises, submissions, saved, profiles, groups] = await Promise.all([
      catalog(),myCourses(id),myCompletions(id),myAttempts(id),
      read<Lesson[]>(db.from('lessons').select('*').order('position')),
      read<Assignment[]>(db.from('assignments').select('*').order('due_at')),
      read<Exercise[]>(db.from('exercises').select('*').order('title')),
      read<Submission[]>(db.from('submissions').select('*').eq('user_id',id)),
      read<{course_id:string}[]>(db.from('saved_courses').select('course_id').eq('user_id',id)),
      directory(),categories(),
    ]);
    return {courses,enrollments,completions,attempts,lessons,assignments,exercises,submissions,saved,profiles,groups};
  },[id]);
}
export function useCourse(id: string,user: string) {
  return useData(async()=>{
    if (!id) return null;
    const [course,modules,lessons,owned,completions,reviews,exercises,assignments,profiles,saved] = await Promise.all([
      read<Course|null>(db.from('courses').select('*').eq('id',id).maybeSingle()),
      read<Module[]>(db.from('modules').select('*').eq('course_id',id).order('position')),
      read<Lesson[]>(db.from('lessons').select('*').eq('course_id',id).order('position')),
      read<Enrollment|null>(db.from('enrollments').select('*').eq('course_id',id).eq('user_id',user).maybeSingle()),
      read<Completion[]>(db.from('completions').select('*').eq('course_id',id).eq('user_id',user)),
      read<Review[]>(db.from('reviews').select('*').eq('course_id',id).order('created_at',{ascending:false})),
      read<Exercise[]>(db.from('exercises').select('*').eq('course_id',id).order('title')),
      read<Assignment[]>(db.from('assignments').select('*').eq('course_id',id).order('due_at')),
      directory(),
      read<{course_id:string}|null>(db.from('saved_courses').select('course_id').eq('course_id',id).eq('user_id',user).maybeSingle()),
    ]);
    return course ? {course,modules,lessons,owned,completions,reviews,exercises,assignments,profiles,saved} : null;
  },[id,user]);
}
