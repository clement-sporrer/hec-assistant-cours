-- Règles du programme saisies par la direction (préalables, concomitants).
-- Seul le serveur de l'application y accède, avec la clé secrète (rôle service_role) :
-- aucun accès pour anon ni authenticated, RLS activé par sécurité.

create table public.regles_programme (
  id uuid primary key,
  type text not null check (type in ('prealable', 'concomitant')),
  cours text not null check (cours ~ '^\d{5}A?$'),
  requis text not null check (requis ~ '^\d{5}A?$'),
  condition text not null check (condition in ('toujours', 'preparation_exigee')),
  note text check (char_length(note) <= 300),
  est_active boolean not null,
  mis_a_jour_le timestamptz not null,
  check (cours <> requis),
  unique (cours, requis)
);

alter table public.regles_programme enable row level security;

revoke all on table public.regles_programme from anon, authenticated;
grant select, insert, delete on table public.regles_programme to service_role;

-- Remplace toutes les règles en une transaction : une modification de la direction est tout ou rien.
create function public.remplacer_regles(regles jsonb)
returns void
language sql
security invoker
set search_path = ''
as $$
  delete from public.regles_programme where true;
  insert into public.regles_programme
    (id, type, cours, requis, condition, note, est_active, mis_a_jour_le)
  select id, type, cours, requis, condition, note, est_active, mis_a_jour_le
  from jsonb_to_recordset(regles) as r(
    id uuid, type text, cours text, requis text, condition text,
    note text, est_active boolean, mis_a_jour_le timestamptz
  );
$$;

revoke execute on function public.remplacer_regles(jsonb) from public, anon, authenticated;
grant execute on function public.remplacer_regles(jsonb) to service_role;

-- Règles de départ : préalables relevés sur les fiches officielles hec.ca (docs/prealables-officiels-2026-10-28.md).
insert into public.regles_programme
  (id, type, cours, requis, condition, note, est_active, mis_a_jour_le)
values
  ('f2471f6b-107b-4781-909b-bfb17db72755', 'prealable', '60629', '60600', 'toujours',
   'Fiche officielle MATH 60629 (hec.ca, lue le 28 oct. 2026) : préalables MATH 60600 et MATH 60602. À valider par la direction.',
   true, '2026-10-28T19:30:00Z'),
  ('8d5e6645-7f52-4d07-b0d7-628ca3cf1594', 'prealable', '60629', '60602', 'toujours',
   'Fiche officielle MATH 60629 (hec.ca, lue le 28 oct. 2026) : préalables MATH 60600 et MATH 60602. À valider par la direction.',
   true, '2026-10-28T19:30:00Z'),
  ('ce77ebf1-cb2b-48ec-9e30-4d46133eebce', 'prealable', '60656', '60105', 'toujours',
   'Fiche officielle MATH 60656 (hec.ca, lue le 28 oct. 2026) : préalable MARK 60105. À valider par la direction.',
   true, '2026-10-28T19:30:00Z');
