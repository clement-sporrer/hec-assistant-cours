Données du programme, versionnées pour le MVP présenté en cours (repo privé). Aucun relevé de notes ni aucune donnée d'étudiant ici : les PDF sont ignorés par git.

- `raw/BD_projet_intelligence_affaires.xlsx` : export relationnel brut du 6 oct. 2026 (33 onglets). Archive, ne pas modifier.
- `raw/horaire_*.csv` : horaires publiés par HEC, sources de l'export.
- `raw/hec-enligne/` : extraction de la recherche de cours de HEC en ligne le 2 nov. 2026 (Automne 2026, Hiver 2027, Été 2027) : une ligne par groupe avec ses séances datées, et les crédits par cours. Aucune donnée personnelle : le statut d'inscription de la personne qui a extrait est retiré.
- `raw/hec-enligne/complet/` : extraction complète de HEC en ligne le 2 nov. 2026, tous cycles, pour Automne 2026, Hiver 2027 et Été 2027 : `index.jsonl` (990 cours offerts) et `cours.jsonl` (groupes, places, salle, enseignant, chaque séance datée). Statut d'inscription personnel retiré.
- `raw/hec-ca/` : fiches de cours publiques (`cours.jsonl`, 1 018) et pages de programmes (`programmes.jsonl`, 131) lues sur hec.ca le 2 nov. 2026 par `scripts/extraire_hec_ca.py`.
- `clean/hec-enligne-complet.json` et `clean/programmes-hec.json` : générés par `bun run hec-complet`. Le premier donne chaque cours offert avec ses groupes, ses séances hebdomadaires et ponctuelles, et sa fiche hec.ca (titre, description, préalables, équivalences) ; le second, la structure de chaque programme (cheminement, blocs, crédits, cours). Pas encore lus par le moteur.
- Plans de cours : non extraits. Ils sont dans ZoneCours, derrière une connexion, et relèvent du droit d'auteur de chaque professeur.
- `clean/horaires-hec-enligne.json` : généré par `bun run horaires-hec`. Ses sessions remplacent les horaires du classeur, ses crédits remplissent ceux qui manquent.
- `clean/BD_cours_MSc_IA.xlsx` : classeur de travail (6 onglets), généré par `bun run nettoyer-bd`, puis édité à la main.
- `clean/catalogue.json` : généré par `bun run catalogue` depuis le classeur de travail, lu par le moteur et intégré au build.
- `regles/regles-programme.json` : règles de la direction. En local, `/direction` écrit dans ce fichier. En production, les règles vivent dans Supabase ; la migration y insère les mêmes règles de départ.

Avant un déploiement réel, voir « Si l'application est déployée pour de vrai » dans le README.
