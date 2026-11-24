-- Version des règles de la direction : remplacer_regles n'écrit que sur la version lue. Deux instances qui
-- enregistrent en même temps ne s'écrasent plus : la seconde est refusée, relit et rejoue sa modification.

create table public.regles_version (
  singleton boolean primary key default true check (singleton),
  version bigint not null default 0
);
insert into public.regles_version (singleton, version) values (true, 0);

alter table public.regles_version enable row level security;
revoke all on table public.regles_version from anon, authenticated;
grant select, update on table public.regles_version to service_role;

drop function public.remplacer_regles(jsonb);

create function public.remplacer_regles(regles jsonb, version_lue bigint)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  nouvelle bigint;
begin
  -- Le verrou de ligne fait attendre une écriture concurrente, qui voit ensuite la version déjà avancée.
  update public.regles_version set version = version + 1
    where singleton and version = version_lue
    returning version into nouvelle;
  if nouvelle is null then
    raise exception 'conflit_regles' using errcode = '40001';
  end if;
  delete from public.regles_programme where true;
  insert into public.regles_programme
    (id, programme, type, cours, requis, alternatives, condition, note, est_active, mis_a_jour_le)
  select id, coalesce(programme, 'intelligence-affaires'), type, cours, requis, coalesce(alternatives, '{}'),
    condition, note, est_active, mis_a_jour_le
  from jsonb_to_recordset(regles) as r(
    id uuid, programme text, type text, cours text, requis text, alternatives text[], condition text,
    note text, est_active boolean, mis_a_jour_le timestamptz
  );
  return nouvelle;
end;
$$;

revoke execute on function public.remplacer_regles(jsonb, bigint) from public, anon, authenticated;
grant execute on function public.remplacer_regles(jsonb, bigint) to service_role;
