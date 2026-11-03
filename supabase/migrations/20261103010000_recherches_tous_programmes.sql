-- Les recherches viennent maintenant de tous les programmes de HEC : la trace garde l'identifiant de la page
-- officielle du programme (« dess-fiscalite ») au lieu des seuls 'msc', 'dess', 'microprogramme'.

alter table public.recherches_anonymes
  drop constraint recherches_anonymes_programme_check;

alter table public.recherches_anonymes
  add constraint recherches_anonymes_programme_check check (programme ~ '^[a-z0-9-]{2,120}$');
