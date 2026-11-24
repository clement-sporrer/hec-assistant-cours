-- L'import d'horaires par fichier CSV est retiré : le moteur lit l'offre de cours collectée sur HEC en ligne.
drop table if exists public.horaires_importes;
