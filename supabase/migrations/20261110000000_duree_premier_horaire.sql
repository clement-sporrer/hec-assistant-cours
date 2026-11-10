-- Durée de l'arrivée sur l'écran de bienvenue (première visite) au premier horaire obtenu, mesurée côté
-- navigateur et envoyée avec la première recherche réussie d'un onglet seulement. Nullable : absente pour un
-- étudiant qui revient avec un dossier déjà enregistré, ou quand la mesure est hors bornes.
-- Le dépôt (depot-traces.server.ts) n'écrit cette colonne que quand la valeur n'est pas nulle, et retente sans
-- elle si l'insertion échoue : la production peut tourner un moment sans cette migration appliquée.

alter table public.recherches_anonymes
  add column duree_premier_horaire_s smallint
    check (duree_premier_horaire_s is null or duree_premier_horaire_s between 5 and 7200);
