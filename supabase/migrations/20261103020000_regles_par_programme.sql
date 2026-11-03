-- Règles de la direction par programme. Les règles existantes ont toutes été saisies pour les programmes en
-- intelligence d'affaires (portée commune « intelligence-affaires ») ; tout autre programme garde l'identifiant
-- de sa page officielle. Une règle de la direction sur le lien d'un préalable officiel le remplace (le désactive
-- si elle est inactive).

alter table public.regles_programme
  add column programme text not null default 'intelligence-affaires'
    check (programme ~ '^[a-z0-9-]{2,120}$');

alter table public.regles_programme
  drop constraint regles_programme_cours_requis_key;

alter table public.regles_programme
  add constraint regles_programme_programme_cours_requis_key unique (programme, cours, requis);

create or replace function public.remplacer_regles(regles jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.regles_programme where true;
  insert into public.regles_programme
    (id, programme, type, cours, requis, alternatives, condition, note, est_active, mis_a_jour_le)
  select id, coalesce(programme, 'intelligence-affaires'), type, cours, requis, coalesce(alternatives, '{}'),
    condition, note, est_active, mis_a_jour_le
  from jsonb_to_recordset(regles) as r(
    id uuid, programme text, type text, cours text, requis text, alternatives text[], condition text,
    note text, est_active boolean, mis_a_jour_le timestamptz
  );
$$;

revoke execute on function public.remplacer_regles(jsonb) from public, anon, authenticated;
grant execute on function public.remplacer_regles(jsonb) to service_role;
