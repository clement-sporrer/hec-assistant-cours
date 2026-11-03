-- Clic anonyme « J'ai gardé ce scénario », pour mesurer l'adoption. Ni dossier, ni cours, ni identifiant, ni IP.
-- Supprimé après 12 mois par le serveur, comme les traces de recherche. Seul le serveur y accède (service_role).

create table public.scenarios_gardes (
  id bigint generated always as identity primary key,
  survenue_le timestamptz not null default now(),
  programme text not null check (programme ~ '^[a-z0-9-]{2,120}$'),
  session_cible text not null check (session_cible ~ '^[AHE]\d{4}$'),
  rang smallint not null check (rang between 1 and 3)
);

create index scenarios_gardes_survenue_le on public.scenarios_gardes (survenue_le);

alter table public.scenarios_gardes enable row level security;

revoke all on table public.scenarios_gardes from anon, authenticated;
grant select, insert, delete on table public.scenarios_gardes to service_role;
