-- Svårighet per lektion (1 lätt, 2 medel, 3 svår) och XP efter tid och svårighet:
-- XP = 5 per minut + 0 (lätt), 10 (medel) eller 20 (svår).
-- XP som elever redan har fått ändras inte. complete_lesson delar ut lessons.xp_reward.
alter table public.lessons add column if not exists difficulty smallint not null default 2
  constraint lessons_difficulty_check check (difficulty between 1 and 3);

update public.lessons set difficulty = case
  when id in ('klass-vardagsekonomi', 'fonder-grund') or category = 'privatekonomi' then 1
  when id in ('klass-fonder', 'ranta-pa-ranta') or (category = 'vardering' and id <> 'vardering-intro') or category = 'krypto' then 3
  else 2 end;

update public.lessons set xp_reward = 5 * estimated_minutes + 10 * (difficulty - 1);
