-- Inga mittpunkter mellan ord i lektionerna (användarens regel).
-- "Vad du ska kunna"-listor och exempel får radbrytning i stället; budgetraden får komman.
update lessons set content = replace(content::text, ' &nbsp;·&nbsp; ', '<br>')::jsonb where content::text like '%&nbsp;·&nbsp;%';
update lessons set content = replace(content::text, '&nbsp;·&nbsp;', '<br>')::jsonb where content::text like '%&nbsp;·&nbsp;%';
update lessons set content = replace(content::text, ' · ', ', ')::jsonb where content::text like '% · %';
