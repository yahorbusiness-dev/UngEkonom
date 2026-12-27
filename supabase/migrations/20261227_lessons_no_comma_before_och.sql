-- Inget kommatecken före "och" i lektionerna (användarens regel).
update lessons set content = regexp_replace(content::text, ',(\s+och\M)', '\1', 'g')::jsonb where content::text ~ ',\s+och\M';
update lessons set description = regexp_replace(description, ',(\s+och\M)', '\1', 'g') where description ~ ',\s+och\M';
update lessons set title = regexp_replace(title, ',(\s+och\M)', '\1', 'g') where title ~ ',\s+och\M';
