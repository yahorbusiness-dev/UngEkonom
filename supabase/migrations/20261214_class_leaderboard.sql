-- Topplistan i klassen på elevens översikt (oversikt.html).
-- Eleven ser klasskamraternas förnamn, initialen i efternamnet och XP, aldrig e-post
-- eller annat. Bara för den klass eleven själv är med i (en klass per elev).
create or replace function public.class_leaderboard()
returns table(rank int, name text, xp int, is_me boolean)
language sql stable security definer set search_path = public as $$
  with mine as (
    select class_id from class_members where user_id = auth.uid() limit 1
  ), rows as (
    select m.user_id,
           coalesce(p.xp, 0) as xp,
           regexp_split_to_array(coalesce(nullif(btrim(p.display_name), ''), 'Elev'), '\s+') as parts
    from class_members m
    join mine on mine.class_id = m.class_id
    left join profiles p on p.id = m.user_id
  )
  select (rank() over (order by r.xp desc))::int,
         r.parts[1] || case when array_length(r.parts, 1) > 1 then ' ' || upper(left(r.parts[2], 1)) || '.' else '' end,
         r.xp,
         r.user_id = auth.uid()
  from rows r
  order by r.xp desc, 2;
$$;

revoke all on function public.class_leaderboard() from public, anon;
grant execute on function public.class_leaderboard() to authenticated;
