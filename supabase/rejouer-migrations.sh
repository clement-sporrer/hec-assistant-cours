#!/usr/bin/env bash
# Rejoue toutes les migrations, dans l'ordre, sur une base Postgres vide. Sert à l'intégration continue :
# une migration qui ne s'applique pas sur une base neuve casse ici, pas en production.
# Usage : supabase/rejouer-migrations.sh postgres://utilisateur@hote:port/base
set -euo pipefail

URL_BASE="${1:?Adresse de la base attendue en premier argument}"
DOSSIER="$(cd "$(dirname "$0")" && pwd)/migrations"

# Les rôles que Supabase fournit d'office et que les migrations nomment dans leurs droits.
psql "$URL_BASE" --set ON_ERROR_STOP=1 --quiet <<'SQL'
do $$
declare
  nom_role text;
begin
  foreach nom_role in array array['anon', 'authenticated', 'service_role'] loop
    if not exists (select 1 from pg_roles where rolname = nom_role) then
      execute format('create role %I nologin', nom_role);
    end if;
  end loop;
end
$$;
SQL

for migration in "$DOSSIER"/*.sql; do
  echo "Migration : $(basename "$migration")"
  psql "$URL_BASE" --set ON_ERROR_STOP=1 --quiet --single-transaction --file "$migration"
done
echo "Migrations rejouées : $(find "$DOSSIER" -name '*.sql' | wc -l | tr -d ' ')"
