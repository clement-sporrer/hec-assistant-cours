-- Recommandations de la direction aux étudiants de son programme : un texte par portée (les trois programmes en
-- intelligence d'affaires partagent « intelligence-affaires »), remplacé à chaque enregistrement.
-- Seul le serveur y accède (clé secrète, rôle service_role) ; l'étudiant lit par une fonction serveur publique.

create table public.conseils_direction (
  programme text primary key check (programme ~ '^[a-z0-9-]{2,120}$'),
  titre text not null check (char_length(titre) between 1 and 120),
  texte text not null check (char_length(texte) between 1 and 6000),
  mis_a_jour_le timestamptz not null default now()
);

alter table public.conseils_direction enable row level security;

revoke all on table public.conseils_direction from anon, authenticated;
grant select, insert, update, delete on table public.conseils_direction to service_role;
