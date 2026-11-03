-- Horaires d'une session publiés par la direction depuis l'export HEC (CSV), par-dessus le catalogue versionné.
-- Une ligne par session ; ses groupes remplacent ceux du catalogue pour cette session.
-- Seul le serveur y accède (clé secrète, rôle service_role).

create table public.horaires_importes (
  session_id text primary key check (session_id ~ '^[AHE]\d{4}$'),
  groupes jsonb not null check (jsonb_typeof(groupes) = 'array'),
  importe_le timestamptz not null default now()
);

alter table public.horaires_importes enable row level security;

revoke all on table public.horaires_importes from anon, authenticated;
grant select, insert, update, delete on table public.horaires_importes to service_role;
