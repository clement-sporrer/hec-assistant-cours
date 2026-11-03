-- Trace anonyme de chaque recherche d'horaire, pour le tableau de bord de la direction.
-- Ni relevé, ni cours réussis, ni préférences horaires, ni adresse IP. Supprimée après 12 mois par le serveur.
-- Seul le serveur y accède (clé secrète, rôle service_role).

create table public.recherches_anonymes (
  id bigint generated always as identity primary key,
  survenue_le timestamptz not null default now(),
  programme text not null check (programme in ('msc', 'dess', 'microprogramme')),
  session_cible text not null check (session_cible ~ '^[AHE]\d{4}$'),
  statut text not null check (statut in ('scenarios_disponibles', 'aucune_solution', 'erreur')),
  nombre_cours_demandes smallint not null check (nombre_cours_demandes between 0 and 20),
  nombre_cours_obtenus smallint not null check (nombre_cours_obtenus between 0 and 20),
  cours_proposes text[] not null default '{}',
  cours_retenus_par_regles text[] not null default '{}',
  causes_decisives text[] not null default '{}'
);

create index recherches_anonymes_survenue_le on public.recherches_anonymes (survenue_le);

alter table public.recherches_anonymes enable row level security;

revoke all on table public.recherches_anonymes from anon, authenticated;
grant select, insert, delete on table public.recherches_anonymes to service_role;
