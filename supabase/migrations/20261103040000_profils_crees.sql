-- Un profil créé sur un appareil (fin de la bienvenue), pour compter les utilisateurs sans rien garder d'eux :
-- ni dossier, ni cours, ni identifiant, ni IP. Seul le programme est noté, pour que chaque direction voie le sien.
-- Supprimé après 12 mois par le serveur, comme les traces de recherche. Seul le serveur y accède (service_role).

create table public.profils_crees (
  id bigint generated always as identity primary key,
  survenue_le timestamptz not null default now(),
  programme text not null check (programme ~ '^[a-z0-9-]{2,120}$')
);

create index profils_crees_survenue_le on public.profils_crees (survenue_le);

alter table public.profils_crees enable row level security;

revoke all on table public.profils_crees from anon, authenticated;
grant select, insert, delete on table public.profils_crees to service_role;
