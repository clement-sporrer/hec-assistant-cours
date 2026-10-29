-- Échecs de connexion à l'espace direction, partagés par toutes les instances du serveur.
-- Sur Vercel, un compteur en mémoire repart de zéro à chaque instance : la limite d'essais ne tenait pas.
-- Seul le serveur y accède (clé secrète, rôle service_role) ; aucune donnée personnelle, juste un horodatage.

create table public.echecs_connexion_direction (
  id bigint generated always as identity primary key,
  survenu_le timestamptz not null default now()
);

create index echecs_connexion_direction_survenu_le on public.echecs_connexion_direction (survenu_le);

alter table public.echecs_connexion_direction enable row level security;

revoke all on table public.echecs_connexion_direction from anon, authenticated;
grant select, insert, delete on table public.echecs_connexion_direction to service_role;
