-- Hardship drill: two hidden practice-client rows that hold the drill's voice agents
-- (one man's voice, one woman's). Reps never see these as clients; the drill builds a
-- new client from a real call each time and picks the matching voice.
set lock_timeout = '5s';

insert into public.roleplay_personas
  (org_id, slug, name, title, difficulty, script_id, voice_id, lead, first_message_en, first_message_es, active, sort_order)
select src.org_id, v.slug, v.name, 'Hardship drill', 'starter', src.script_id,
       (select voice_id from public.roleplay_personas where name = v.voice_from limit 1),
       '{}'::jsonb, 'Hello?', '¿Bueno?', false, 999
from (select org_id, script_id from public.roleplay_personas where name = 'Danielle Brooks' limit 1) src
cross join (values
  ('hardship-drill-m', 'Hardship drill (man)', 'Dale Whitaker'),
  ('hardship-drill-f', 'Hardship drill (woman)', 'Danielle Brooks')
) as v(slug, name, voice_from)
on conflict (org_id, slug) do nothing;

select slug, name, voice_id is not null as has_voice, script_id is not null as has_script, active
from public.roleplay_personas where slug like 'hardship-drill%';
