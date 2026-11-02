Données du programme, versionnées pour le MVP présenté en cours (repo privé). Aucun relevé de notes ni aucune donnée d'étudiant ici : les PDF sont ignorés par git.

- `raw/BD_projet_intelligence_affaires.xlsx` : export relationnel brut du 6 oct. 2026 (33 onglets). Archive, ne pas modifier.
- `raw/horaire_*.csv` : horaires publiés par HEC, sources de l'export.
- `raw/hec-enligne/` : extraction de la recherche de cours de HEC en ligne le 2 nov. 2026 (Automne 2026, Hiver 2027, Été 2027) : une ligne par groupe avec ses séances datées, et les crédits par cours. Aucune donnée personnelle : le statut d'inscription de la personne qui a extrait est retiré.
- `clean/horaires-hec-enligne.json` : généré par `bun run horaires-hec`. Ses sessions remplacent les horaires du classeur, ses crédits remplissent ceux qui manquent.
- `clean/BD_cours_MSc_IA.xlsx` : classeur de travail (6 onglets), généré par `bun run nettoyer-bd`, puis édité à la main.
- `clean/catalogue.json` : généré par `bun run catalogue` depuis le classeur de travail, lu par le moteur et intégré au build.
- `regles/regles-programme.json` : règles de la direction. En local, `/direction` écrit dans ce fichier. En production, les règles vivent dans Supabase ; la migration y insère les mêmes règles de départ.

Avant un déploiement réel, voir « Si l'application est déployée pour de vrai » dans le README.
