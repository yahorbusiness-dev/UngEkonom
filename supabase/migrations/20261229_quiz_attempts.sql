-- Quizförsök i klassens lektionspaket, så att läraren ser hur det gick första gången.
-- (user_lesson_progress.quiz_score är alltid 100 för klara lektioner, eftersom det krävs 90 % av 5 frågor.)
-- Sparar bara rätt/fel per fråga, inte vilket svar eleven valde. Raderas med kontot.
create table if not exists public.quiz_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null references public.lessons(id) on delete cascade,
  correct boolean[] not null,
  created_at timestamptz not null default now()
);
create index if not exists quiz_attempts_user_lesson_idx on public.quiz_attempts (user_id, lesson_id, created_at);
create index if not exists quiz_attempts_lesson_idx on public.quiz_attempts (lesson_id);

alter table public.quiz_attempts enable row level security;
revoke all on public.quiz_attempts from anon, authenticated;
grant select on public.quiz_attempts to authenticated;

drop policy if exists "attempts are readable by their owner" on public.quiz_attempts;
create policy "attempts are readable by their owner" on public.quiz_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "teachers read their students' attempts" on public.quiz_attempts;
create policy "teachers read their students' attempts" on public.quiz_attempts
  for select to authenticated using (public.is_teacher_of(user_id));

-- Rättas på servern. Försök efter att lektionen är klar sparas inte, högst 50 per lektion.
create or replace function public.record_quiz_attempt(p_lesson_id text, p_answers integer[])
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_lesson lessons;
  v_quiz jsonb;
  v_n integer;
begin
  if v_uid is null then raise exception 'Du behöver vara inloggad.' using errcode = 'P0001'; end if;
  if coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('teacher', 'admin') then return; end if;
  select * into v_lesson from lessons where id = p_lesson_id;
  if v_lesson.package_id is null or not exists (
      select 1 from class_members m join classes c on c.id = m.class_id
      where m.user_id = v_uid and c.package_id = v_lesson.package_id) then
    return;
  end if;
  v_quiz := coalesce(v_lesson.content -> 'quiz', '[]'::jsonb);
  v_n := jsonb_array_length(v_quiz);
  if v_n = 0 or coalesce(array_length(p_answers, 1), 0) <> v_n then return; end if;
  if exists (select 1 from user_lesson_progress
             where user_id = v_uid and lesson_id = p_lesson_id and status = 'completed') then return; end if;
  if (select count(*) from quiz_attempts where user_id = v_uid and lesson_id = p_lesson_id) >= 50 then return; end if;

  insert into quiz_attempts (user_id, lesson_id, correct)
  select v_uid, p_lesson_id,
         array_agg(coalesce(p_answers[i] = (v_quiz -> (i - 1) ->> 'correct_index')::integer, false) order by i)
  from generate_series(1, v_n) i;
end $$;

revoke all on function public.record_quiz_attempt(text, integer[]) from public, anon;
grant execute on function public.record_quiz_attempt(text, integer[]) to authenticated;
