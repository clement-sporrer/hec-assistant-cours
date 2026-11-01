-- Règles « l'un de ces cours » : une règle peut nommer jusqu'à 4 cours qui remplacent le requis.
-- Deux règles sur un même cours s'additionnent (et) ; le requis et ses alternatives se remplacent (ou).

alter table public.regles_programme
  add column alternatives text[] not null default '{}',
  add constraint regles_programme_alternatives_codes
    check (array_to_string(alternatives, ',') ~ '^(\d{5}A?(,\d{5}A?)*)?$'),
  add constraint regles_programme_alternatives_nombre check (cardinality(alternatives) <= 4),
  add constraint regles_programme_alternatives_distinctes
    check (not (cours = any (alternatives)) and not (requis = any (alternatives)));

create or replace function public.remplacer_regles(regles jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.regles_programme where true;
  insert into public.regles_programme
    (id, type, cours, requis, alternatives, condition, note, est_active, mis_a_jour_le)
  select id, type, cours, requis, coalesce(alternatives, '{}'), condition, note, est_active, mis_a_jour_le
  from jsonb_to_recordset(regles) as r(
    id uuid, type text, cours text, requis text, alternatives text[], condition text,
    note text, est_active boolean, mis_a_jour_le timestamptz
  );
$$;

revoke execute on function public.remplacer_regles(jsonb) from public, anon, authenticated;
grant execute on function public.remplacer_regles(jsonb) to service_role;

-- Préalable de 60105 relevé sur sa fiche officielle, inexprimable avant cette migration.
insert into public.regles_programme
  (id, type, cours, requis, alternatives, condition, note, est_active, mis_a_jour_le)
values
  ('3b6f0e52-5a1d-4c8e-9f27-0d4e6a1c9b13', 'prealable', '60105', '60600', '{60602,60619}',
   'toujours',
   'Fiche officielle MARK 60105 (hec.ca, lue le 28 oct. 2026) : préalable MATH 60600, MATH 60602 ou MATH 60619. À valider par la direction.',
   true, '2026-10-29T20:35:00Z')
on conflict (cours, requis) do nothing;
