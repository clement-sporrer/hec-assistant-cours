# Credo : vos cours, dans le bon ordre

Outil indépendant de choix de cours (projet TECH60711), non affilié à l'école dont il lit les données publiques. Le nom de l'école, de son portail et de sa source vit dans `src/data/ecole.ts` ; aujourd'hui, HEC Montréal. Refonte de l'expérience : `docs/produit/spec-experience-2026-11-03.md`.

Deux interfaces sur un même moteur déterministe :

- **Étudiant** (`/`) : il dépose son relevé (ou répond à trois questions), dit sa semaine, et reçoit jusqu'à 3 horaires sans conflit, chaque cours avec la raison de son choix. Il les partage, les copie ou les imprime.
- **Direction** (`/direction`) : cinq sections. Inscriptions réelles (toute l'école, puis programme par programme), demande des étudiants, rapport de session à transmettre, recommandations aux étudiants, règles du programme. Tout changement s'applique à la recherche suivante.

## De bout en bout

| Étape              | Ce qui se passe                                                                                                                | Où                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| 1. Collecter       | L'offre de cours (cours, groupes, séances, places) est lue dans HEC en ligne ; les programmes, fiches et préalables sur hec.ca | `scripts/extraire_hec_ca.py`, `data/raw/`, `docs/fiche-donnees.md`                    |
| 2. Structurer      | Programmes, cours et groupes reliés ; un catalogue par programme                                                               | `scripts/structurer_*.py`, `relier_hec.py`, `construire_programmes.py`, `data/clean/` |
| 3. Lire le dossier | Le relevé PDF donne programme, admission et cours faits, en mémoire seulement                                                  | `src/server/releve/`                                                                  |
| 4. Décider         | Filtres stricts (indisponibilités, langues, règles), score, recherche exhaustive : 3 horaires, une raison par cours            | `src/server/moteur/`                                                                  |
| 5. Montrer         | Bilan, alerte des cours offerts une seule saison, horaires, partage                                                            | `src/components/`                                                                     |
| 6. Mesurer         | Trace anonyme de chaque recherche ; inscriptions réelles par cours, par programme et pour l'école                              | `src/server/statistiques/`, `scripts/mesurer_*.py`                                    |

Où trouver quoi : `docs/LISEZ-MOI.md`. Chiffres du pitch : `docs/pitch/`. One-pagers : `docs/one-pagers/`.

## Comment on en est arrivé là

Le chemin du projet, pour le rapport. Chaque étape a son document daté dans `docs/`.

| Date      | Étape                                                                                                                          | Ce qu'on a appris                                                                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Oct. 2026 | Premier essai : un flux N8N où un LLM choisit les cours                                                                        | Bon brouillon de la logique, mais deux réponses différentes pour la même demande, un coût par appel et aucune raison vérifiable. Abandonné comme décideur                                                                                                    |
| 28 oct.   | Moteur déterministe en TypeScript, classeur nettoyé (33 onglets vers 6), décisions verrouillées                                | Filtres stricts, score additif, recherche exhaustive : même demande, même réponse, une raison par cours (`docs/historique/diagnostic-2026-10-28.md`)                                                                                                         |
| 29 oct.   | Espace direction, règles et traces anonymes dans Supabase                                                                      | La direction change une règle sans développeur ; chaque recherche laisse une trace sans donnée d'étudiant                                                                                                                                                    |
| 2 nov.    | Collecte des données officielles : HEC en ligne et hec.ca                                                                      | 990 cours, 2 679 groupes, 26 348 séances, 153 programmes ; le payeur est l'université (`docs/produit/recherche-client-universite-2026-11-02.md`)                                                                                                             |
| 3 nov.    | Version du programme par année d'admission (ADR-001), recherche par intérêt BM25 (ADR-002), refonte de l'expérience, nom Credo | Deux grilles justes pour deux cohortes ; les embeddings denses n'apportent pas assez pour leur poids                                                                                                                                                         |
| 9 nov.    | Retours de la séance de test                                                                                                   | Relevé en première question, grille de la semaine dite en clair, « Affiner » visible, alerte du cours offert une seule saison, « Partager » distinct d'« Imprimer »                                                                                          |
| 10 nov.   | Vrai relevé, données retournées vers l'école                                                                                   | Le relevé nomme son programme : il suffit de le lire. Les places collectées donnent les inscriptions réelles : 1 obligatoire sur 5 offert une seule session par an, 44 programmes avec un obligatoire complet. L'import manuel d'horaire sort de l'interface |

## Démarrer

```sh
bun install
bun run nettoyer-bd   # data/raw/BD_projet_intelligence_affaires.xlsx -> data/clean/BD_cours_MSc_IA.xlsx
bun run catalogue     # data/clean/BD_cours_MSc_IA.xlsx -> data/clean/catalogue.json
bun run dev           # http://localhost:8080
```

Production : `bun run build` puis `node .output/server/index.mjs` (serveur Node autonome, port via `PORT`).

Les données du programme sont dans le repo (`data/`, voir `data/README.md`) : `bun install` puis `bun run dev` suffisent. Le classeur de travail est la source qu'on édite ; `bun run nettoyer-bd` l'écraserait.

Espace direction : définir deux variables d'environnement avant `bun run dev`, sinon `/direction` affiche « non configuré ».

| Variable                              | Rôle                                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `DIRECTION_CODE`                      | Code d'accès partagé de la direction                                                                               |
| `DIRECTION_SECRET`                    | Clé de signature des sessions, 32 caractères minimum (ex. `openssl rand -hex 32`)                                  |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Production : base Supabase où vivent les règles. URL du projet et clé secrète (`sb_secret_...`), serveur seulement |

Vérifications : `bun run lint` · `bun run test` · `bun run build`

Sans les variables Supabase, les règles sont écrites dans `data/regles/` en local, et dans `/tmp` sur Vercel, où elles s'effacent au redémarrage (l'espace direction le signale).

## D'où vient chaque donnée

```
data/raw/                               data/clean/                          lu par
BD_projet_intelligence_affaires.xlsx -> BD_cours_MSc_IA.xlsx -> catalogue.json   moteur (programmes IA, admission avant 2026)
hec-enligne/complet/ (JSON par cours) -> hec-enligne-complet.json --+
hec-ca/ (fiches et pages de programmes) -> programmes-hec.json -----+-> referentiel-hec.json
                                                                    +-> officiel-ia.json      moteur (programmes IA, admission 2026 et après)
                                                                    +-> programmes/*.json     moteur (150 autres programmes, un fichier chacun)
hec-ca/cours.jsonl -------------------> descriptions-cours.json                fiche d'un cours, recherche par intérêt
```

| Fichier de `data/clean/`   | Produit par                         | Contenu                                                                                | Taille |
| -------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------- | ------ |
| `BD_cours_MSc_IA.xlsx`     | `bun run nettoyer-bd`               | Classeur de travail, 6 onglets, version 2025-2026 des programmes IA                    | 19 Ko  |
| `catalogue.json`           | `bun run catalogue`                 | Le classeur, validé par zod, lu par le moteur                                          | 67 Ko  |
| `hec-enligne-complet.json` | `structurer_hec_enligne_complet.py` | Chaque cours offert, ses groupes, ses séances hebdomadaires et ponctuelles, ses places | 8,7 Mo |
| `programmes-hec.json`      | `structurer_hec_ca.py`              | Chaque programme publié : parcours, blocs, crédits, cours                              | 1,5 Mo |
| `referentiel-hec.json`     | `relier_hec.py`                     | Programmes, cours et groupes reliés dans les deux sens                                 | 9,8 Mo |
| `officiel-ia.json`         | `construire_officiel_ia.py`         | Part des programmes IA : horaires, crédits, préalables proposés                        | 75 Ko  |
| `programmes/`              | `construire_programmes.py`          | 153 catalogues, un par programme, et `index.json`                                      | 4,7 Mo |
| `descriptions-cours.json`  | `bun run descriptions`              | Titre, description et thèmes publics de chaque cours                                   | 1,1 Mo |

`bun run hec-complet` refait tout ce qui suit l'extraction. Rien de `data/` ne contient de donnée d'étudiant.

### Base de données (Supabase, région Canada)

Sept tables, toutes sous RLS, accessibles au seul rôle serveur (`service_role`) : le navigateur n'y touche jamais. Schéma : `supabase/migrations/`. En local sans Supabase, chaque dépôt écrit en mémoire ou dans `data/regles/`.

| Table                        | Une ligne =                      | Colonnes utiles                                                                                                      | Écrite par            | Conservation                   |
| ---------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------- | ------------------------------ |
| `regles_programme`           | un préalable ou concomitant      | type, cours, requis, alternatives, condition, portée (programme), active                                             | Direction             | Jusqu'à suppression            |
| `conseils_direction`         | la recommandation d'un programme | programme, titre, texte (6 000 caractères)                                                                           | Direction             | Remplacée à chaque publication |
| `horaires_importes`          | une session importée             | session, groupes (JSON)                                                                                              | Direction, import CSV | Remplacée à chaque import      |
| `recherches_anonymes`        | une recherche                    | programme, session, statut, cours demandés et obtenus, cours proposés, cours retenus par une règle, causes décisives | Serveur               | 12 mois                        |
| `scenarios_gardes`           | un clic « C'est mon choix »      | programme, session, rang                                                                                             | Serveur               | 12 mois                        |
| `profils_crees`              | une bienvenue terminée           | programme, date                                                                                                      | Serveur               | 12 mois                        |
| `echecs_connexion_direction` | un essai de connexion raté       | date                                                                                                                 | Serveur               | 15 min (limite de 5 essais)    |

Aucune table ne contient de nom, de matricule, de relevé, de cours réussi ni d'adresse IP. Le dossier de l'étudiant ne quitte pas son appareil.

## Trois couches de données, trois responsables

| Couche                | Qui la modifie                               | Où                                                                                        | Contenu                                                                                      |
| --------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Catalogue académique  | Registraire, via le classeur                 | `data/clean/BD_cours_MSc_IA.xlsx`                                                         | Cours, horaires, blocs de crédits, parcours types                                            |
| Horaires importés     | Plus d'écran depuis le 10 nov. (dette n° 22) | Table Supabase `horaires_importes`, mémoire en local                                      | Groupes d'une session, qui remplacent ceux du catalogue pour cette session                   |
| Règles du programme   | Direction, via `/direction`                  | Supabase en production, `data/regles/regles-programme.json` en local                      | Préalables, concomitants, actifs ou non                                                      |
| Traces anonymes       | Écrites par le serveur à chaque recherche    | Table Supabase `recherches_anonymes`, mémoire en local, 12 mois                           | Programme, session visée, cours proposés, cours retenus par une règle, contraintes décisives |
| Dossier de l'étudiant | Étudiant, via `/`                            | Son appareil seulement (`localStorage`), exportable dans un fichier ; rien sur le serveur | Programme, année d'admission, parcours, cours faits, semaine type, préférences               |
| Scénarios gardés      | Clic anonyme de l'étudiant                   | Table Supabase `scenarios_gardes`, mémoire en local, 12 mois                              | Programme, session visée, rang du scénario                                                   |
| Profils créés         | Fin de la bienvenue, une fois par appareil   | Table Supabase `profils_crees`, mémoire en local, 12 mois                                 | Programme et date seulement : ni dossier, ni cours, ni identifiant                           |

Le catalogue décrit ce qui existe. Les règles disent ce que le programme impose en plus, et changent sans toucher au catalogue. L'étudiant ne voit les règles qu'à travers leur effet : un cours « pas encore accessible », avec la raison.

### Le classeur de travail

Une ligne par fait, en-têtes en français, cellule vide = inconnu.

| Onglet         | Une ligne =                       | Sert à                                                          |
| -------------- | --------------------------------- | --------------------------------------------------------------- |
| Lisez-moi      | une rubrique                      | Version du programme, valeurs permises, mode d'emploi           |
| Cours          | un cours du programme             | Catégorie, cheminement, langue, variante linguistique           |
| Horaires       | une séance d'un groupe            | Jours et heures par session, pour détecter les conflits         |
| Blocs          | un bloc de crédits                | Fermer un bloc déjà rempli (ex. 3 crédits d'options en mémoire) |
| Parcours_types | un cours conseillé à un trimestre | Affiché à l'étudiant comme repère, sans effet sur le choix      |
| Points_ouverts | une limite connue                 | Liste à lever avec la direction ; le moteur ne la lit pas       |

L'export brut (33 onglets) reste l'archive. Le nettoyage garde la version 2025-2026 du programme seulement et retire les tables vides, les tables de traçabilité et les doublons de la version 2024-2025.

### Les règles de la direction

| Type         | Effet sur l'étudiant                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Préalable    | Le cours n'est pas proposé tant que le cours requis n'est pas réussi. Il apparaît dans « Pas encore accessibles » avec la raison.                |
| Alternatives | Une règle peut nommer jusqu'à 4 autres cours qui remplacent le requis (« 60600, 60602 ou 60619 »). Deux règles sur un même cours s'additionnent. |
| Concomitant  | Le cours n'est proposé que si le cours requis est déjà réussi ou dans le même scénario.                                                          |

Chaque règle peut viser tous les étudiants ou seulement ceux dont l'admission exige le cours 20712. Elle vaut aussi pour la variante linguistique du cours. Une règle désactivée reste listée sans s'appliquer. Les règles sont relues à chaque recherche : une modification s'applique à la suivante.

## Collecte des données officielles (2 nov. 2026)

Le classeur de travail vient d'un export de la BD du cours. Pour 2026-2027, l'outil le complète avec ce que HEC publie lui-même. Tout est lu, jamais deviné ; chaque étape est un script de `scripts/` (Python, bibliothèque standard), et `bun run hec-complet` régénère tout ce qui suit l'extraction.

### Sources

| Source                           | Accès                                                          | Ce qu'on en tire                                                                                                 | Volume                                                                        |
| -------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| HEC en ligne, recherche de cours | Session étudiante d'un membre de l'équipe, dans son navigateur | Cours offerts, groupes, dates de session, chaque séance datée (jour, heures, salle, enseignant), places, crédits | Automne 2026, Hiver 2027, Été 2027 : 990 cours, 2 679 groupes, 26 348 séances |
| hec.ca, fiches de cours          | Pages publiques, listées par le plan du site                   | Titre, description, thèmes, mode d'enseignement, préalables, concomitants, équivalences, exclusions              | 1 018 fiches                                                                  |
| hec.ca, pages de programmes      | Pages publiques                                                | Parcours (mémoire, projet, profil), blocs avec leurs crédits, sous-blocs, cours de chaque bloc                   | 163 pages, 153 avec une liste de cours                                        |

### Méthode

1. **Inventaire HEC en ligne.** La recherche de cours accepte un préfixe de numéro (« 606 » renvoie tous les cours 606xx) et s'arrête à 50 résultats. On cherche chaque préfixe de 10 à 99 pour chaque session ; un préfixe qui atteint la limite est redécoupé d'un chiffre, jusqu'au numéro complet. Chaque résultat donne l'identifiant interne du cours et son cycle.
2. **Fiches et séances.** Pour chaque cours et chaque session, la page du cours liste ses groupes. Le lien « Plus de séances de cours disponibles » de chaque groupe donne toutes les séances datées : le résumé n'affiche que le premier jour, ce qui faisait perdre le jeudi d'un cours d'été donné lundi et jeudi.
3. **Rythme et sécurité.** Une requête à la fois, avec une pause, en lecture seule : aucune inscription, aucun panier. Les données sortent du navigateur vers un récepteur local (127.0.0.1), écrit au fil de l'eau dans `data/raw/hec-enligne/complet/`. Durée : environ 2 h 30.
4. **hec.ca.** `scripts/extraire_hec_ca.py` lit le plan du site, puis chaque fiche de cours et chaque page de programme, une par seconde, en s'identifiant comme projet de cours. Une page déjà lue n'est pas relue.
5. **Structuration.**
   - `structurer_hec_enligne_complet.py` : un créneau vu au moins 3 fois dans un groupe est hebdomadaire ; les autres sont des séances ponctuelles (journée de reprise d'un jour férié, samedi intensif), gardées avec leur date. La fiche hec.ca du cours y est jointe.
   - `structurer_hec_ca.py` : sur une page de programme, un titre qui reprend un choix du menu (« Mémoire », « Projet supervisé ») ouvre un parcours ; les titres suivants forment le chemin jusqu'au cours, et le bloc est celui qui annonce des crédits (« 6 cours obligatoires (18 crédits) »).
   - `relier_hec.py` : un référentiel unique, `data/clean/referentiel-hec.json`, où chaque cours connaît ses programmes (parcours, bloc, sous-bloc) et ses groupes, et chaque programme ses cours. La version anglaise d'un cours (code en A) suit les blocs de sa version française.
   - `construire_officiel_ia.py` : la part que lit le moteur, pour les programmes en intelligence d'affaires (`data/clean/officiel-ia.json`).
6. **Préalables.** Les phrases officielles sont converties en règles quand elles sont sans ambiguïté : « ou » donne des alternatives, « et » des règles séparées, « (Co) » un concomitant. Une liste sans « et » ni « ou », un code hors catalogue ou une condition d'admission restent non convertis, avec leur raison. Aucune ne s'applique d'office : la direction les ajoute dans `/direction`.

### Vérifications

- Tests d'intégrité (`src/test/donnees/`, `src/test/horaires/`) : chaque lien programme ↔ cours existe dans les deux sens, 60619 est bien dans les obligatoires des deux cheminements de la M. Sc. IA, un bloc du D.E.S.S. n'est pas pris pour un parcours, aucune séance hebdomadaire n'est inventée.
- Le statut d'inscription de la personne qui a extrait (« Inscrit », « Abandonnée ») apparaissait sur 5 groupes ; il est retiré à la source et un test vérifie qu'il ne revient pas.

### Ce que la collecte ne couvre pas

- **Plans de cours** : dans ZoneCours, derrière une connexion, et propriété de chaque professeur (article 11 du Règlement sur l'utilisation des ressources informationnelles de HEC). Non copiés.
- **Spécialisations du B.A.A.** : hec.ca n'en publie la structure qu'en PDF ; 146 cours du B.A.A. restent sans programme rattaché.
- **Sessions passées**, exigences propres à un groupe (priorités d'inscription), et 184 cours offerts sans fiche publique (titre et description null).
- **Photo du 2 nov. 2026** : places et enseignants changent ; il faut relancer la collecte à chaque publication d'horaire.

## Comment le moteur décide

1. **Session.** Si l'horaire de la session visée n'est pas publié, il est repris de la dernière session de même saison (Hiver 2027 reprend Hiver 2026), et c'est affiché.
2. **Admissibilité selon le catalogue.** Restent les cours du cheminement non encore faits ; une variante française ou anglaise compte comme faite. Sont exclus les activités de recherche, les cours retirés pour les cohortes A2025 et suivantes et les blocs déjà remplis. Le cours de préparation 20712 n'entre que si l'admission l'exige.
3. **Règles de la direction.** Les préalables manquants retirent des cours ; les concomitants deviennent une contrainte de scénario.
   3 bis. **Total du programme.** Les crédits faits (un cours compté une fois, quelle que soit sa langue ; la préparation exigée à l'admission hors total), plus les crédits gardés pour une activité pas encore faite (mémoire, projet supervisé, stage), ne laissent qu'un reste : aucun scénario ne le dépasse. Une option ne prend que les crédits que les obligatoires restants lui laissent : le total ne se comble jamais avec des options au détriment d'un obligatoire. Un étudiant qui a atteint le total ne reçoit aucun cours, avec la raison. Total lu dans les caractéristiques de chaque page de hec.ca (null pour le MBA, qui ne l'affiche pas).
4. **Contraintes strictes de l'étudiant.** Aucun cours sur une case « indisponible ». Aucun cours dans une langue non cochée. Aucun cours écarté par l'étudiant (ni sa variante linguistique), depuis le formulaire ou d'un clic sur « Écarter » dans les résultats. Si un nombre de cours obligatoires est fixé, chaque scénario en contient exactement ce nombre.
5. **Score.** Il ne départage que ce qui reste permis :

   | Critère                 | Effet                                                                                                                                                                                                                             | Pourquoi                                                                                                             |
   | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
   | Catégorie               | préparation exigée 110, obligatoire de spécialisation 100, obligatoire du programme 80, option 40, avancé 30, au choix 20                                                                                                         | La condition d'admission d'abord, puis ce qui fait avancer le diplôme                                                |
   | Offert une seule saison | +40 si le cours n'a été vu qu'à la saison visée dans les horaires 2024-2026 (groupes à horaire complet seulement)                                                                                                                 | Le reporter, c'est attendre un an (ex. 60105, obligatoire, seulement l'hiver)                                        |
   | Familles et sujet libre | +25 × proximité (0 à 1), ou +100 × proximité si la priorité est « explorer mes intérêts » ; sous 0,3 de proximité, rien. 27 familles (`src/data/familles-interets.ts`), proposées selon le programme ; le plus grand bonus compte | L'étudiant écrit un sujet, le moteur le compare aux descriptions publiques (ADR-002) ; il classe, il n'exclut jamais |
   | Créneau à éviter        | −30 si un groupe tombe sur une case « à éviter » (signalé sous le cours)                                                                                                                                                          | Préférence : évitée si une autre option existe, jamais bloquante                                                     |

6. **Recherche.** Toutes les combinaisons du nombre de cours demandé, sans chevauchement, sans les deux variantes d'un même cours, dans les plafonds de blocs. Les 3 meilleures dont les ensembles de cours diffèrent deviennent les scénarios. S'il n'y en a aucune, le moteur lève chaque contrainte de l'étudiant une à une et recalcule : celles dont le retrait suffit sont présentées comme « ce qui bloque », avec les cours en cause (conflit d'horaire, indisponibilité, langue, préalable manquant), les autres comme « ce qui réduit aussi le choix ». Il ne propose ensuite que les assouplissements qui donnent un résultat. Même explication quand un horaire a moins de cours que demandé. Il n'assouplit jamais une indisponibilité ni une règle de la direction.

La recommandation des professeurs (parcours type) s'affiche à côté des scénarios, avec les cours déjà faits cochés. Elle guide l'étudiant sans modifier le choix.

Pourquoi si peu de critères dans le score : tout ce qui est une exigence (indisponibilité, langue, règle de la direction, nombre d'obligatoires) est un filtre, pas des points. Le score ne départage que les horaires déjà valides, avec 5 critères que l'étudiant comprend en lisant les raisons affichées.

## Plan jusqu'à la fin des cours

Sur « Où j'en suis », le moteur enchaîne les sessions (sans l'été, sauf si l'étudiant le demande) : chacune reçoit le meilleur horaire du moment, avec les cours faits avant elle, jusqu'à ce que le programme soit complet côté cours (`src/server/moteur/plan/`). Il donne la dernière session de cours, les crédits encore dus au mémoire, au projet ou au stage, et, pour chaque cours de la première session, ce que coûte son report (on refait le plan sans lui). Hypothèses affichées : au-delà des sessions publiées, l'offre reprend celle de la même saison ; le plan est glouton. Il ne dit jamais « fini » quand des crédits restent sans cours connus (spécialisations du B.A.A.). Horizon de 9 sessions ; au-delà d'un budget de calcul, le prix des reports n'est pas calculé, et la page le dit.

## L'expérience étudiant

1. **Votre dossier** : le relevé PDF d'abord. Il donne le programme (la ligne « Programme : M.Sc. Intelligence d'affaires » du relevé : le sigle désigne la famille, le reste la spécialisation ; sans cette ligne, le programme dont le relevé contient le plus de cours), l'année et la saison d'admission (premier trimestre passé dans ce programme) et les cours faits ou en cours. L'étudiant ne répond qu'à ce que le relevé ne dit pas (le parcours, par exemple) et vérifie le reste. Deux programmes à égalité sont proposés, jamais choisis à sa place. Sans relevé : programme, admission, cours à cocher. Rien du relevé n'est conservé.
2. **Votre semaine** : nombre de cours (et combien d'obligatoires), puis une grille lundi-vendredi sur les 4 créneaux HEC, libre au départ. Un clic = à éviter, deux clics = indisponible. La légende dit l'effet de chaque état.
3. **Vos envies** : un encadré « Affiner » sous la grille. Cours à garder, cours à écarter, familles d'intérêts, sujet précis, priorité, langues.

Résultats : 3 onglets A, B, C résumés par leurs jours de présence, un calendrier de la semaine (une couleur par cours), la liste des cours avec leurs raisons, la progression par bloc de crédits (fait, ajouté par le scénario affiché, restant), la recommandation du programme, un encadré toujours visible sur ce qui reste à confirmer dans HEC en ligne (horaire estimé, crédits supposés, préalables non saisis), et trois sorties : partager, copier la liste des cours et groupes, imprimer. Un cours offert une seule saison porte une alerte à part (« le reporter, c'est attendre un an »), dans la liste et sur le calendrier. Le bilan prévient quand ses exigences ne sont pas celles de l'année d'admission.

**Partager** produit une image de l'horaire (SVG dessiné depuis le scénario, converti en PNG dans le navigateur) avec le lien de l'outil. Sur téléphone, la feuille de partage du système l'envoie où l'étudiant veut (WhatsApp, Instagram, Messages, courriel). Sur ordinateur : télécharger, copier, ou ouvrir WhatsApp, le courriel ou Gmail avec le message écrit. Aucune clé, aucun compte, aucun envoi au serveur. Le moyen utilisé est compté de façon anonyme (événement `partage_horaire` de Vercel Analytics).

Les poids sont dans `src/server/moteur/evaluation.ts`, un test par règle dans `src/test/moteur/`.

## Le modèle de décision choisi, et pourquoi

### Où est l'IA

Le moteur de décision est le système d'IA du projet. La définition vue en séance 1 du cours : un système qui perçoit son environnement par des données, produit une prédiction, une catégorisation ou une recommandation, et influence ainsi son environnement. Ici, le moteur perçoit le profil de l'étudiant, le catalogue et les règles du programme, puis recommande un horaire qui oriente l'inscription.

Il relève de l'IA symbolique, pas de l'apprentissage automatique. Les trois techniques sont des chapitres classiques de Russell et Norvig, _Artificial Intelligence: A Modern Approach_ :

- **Système à base de connaissances** : les règles du catalogue et de la direction encodent l'expertise du programme. Chaque décision est tracée jusqu'à la règle qui l'a produite.
- **Satisfaction de contraintes** : conflits d'horaire, indisponibilités, langues, plafonds de blocs, préalables.
- **Agent fondé sur l'utilité** : la somme pondérée est une fonction d'utilité, et la recherche trouve la combinaison qui la maximise.

Le choix du type d'IA suit le produit : les données décrivent des règles et des horaires, pas un historique de choix d'étudiants. Un modèle appris n'aurait rien sur quoi s'entraîner, alors que des règles explicites existent et doivent être respectées à coup sûr. L'IA générative (le chat prévu) est une deuxième couche, côté interface.

### Ce qu'est le modèle

Un modèle d'aide à la décision multicritère, en trois temps :

1. **Contraintes éliminatoires.** Tout ce qui est une exigence retire des options : cheminement, cours déjà faits, règles de la direction, indisponibilités, langues, nombre d'obligatoires, domaine obligatoire. Une option qui viole une exigence n'est jamais proposée, quel que soit son score.
2. **Somme pondérée.** Chaque cours restant reçoit des points selon 4 facteurs (catégorie, rareté de l'offre, intérêt, créneau à éviter). Les poids traduisent une priorité explicite : d'abord ce qui fait avancer le diplôme, ensuite ce que l'étudiant préfère.
3. **Recherche exhaustive des combinaisons.** Le moteur évalue toutes les combinaisons du nombre de cours demandé, sans conflit d'horaire, et garde les 3 meilleures qui diffèrent par leurs cours. Le meilleur horaire n'est pas une suite de bons cours pris un par un : c'est le meilleur ensemble compatible.

Le résultat donne, pour chaque cours, les facteurs qui l'ont fait choisir, et pour chaque cours écarté, la règle qui l'écarte.

### Pourquoi ce modèle répond au problème

Le problème est une sélection sous contraintes, pas une tâche de langage. Un étudiant a quelques dizaines de cours admissibles et en choisit 3 à 5. Les horaires peuvent se chevaucher, et les blocs de crédits et les préalables imposent des règles. Le diagnostic du 28 oct. 2026 (`docs/historique/diagnostic-2026-10-28.md`) l'établit à partir du code et des séances 6 et 8.

- **Il suit la décision d'équipe de la séance 6.** Le LLM sert d'interface (comprendre, reformuler) et l'horaire est calculé de façon déterministe pour éviter les hallucinations. Le prototype N8N faisait l'inverse : le LLM construisait les scénarios.
- **Explicable.** Chaque choix porte sa raison. Un étudiant ou la direction peut contester une règle précise ou un poids précis, pas une boîte noire.
- **Optimal sur ce qu'il sait.** Aucune combinaison valide n'est oubliée. Sur le vrai catalogue, 6 cours se calculent en moins de 2 s (testé).
- **Reproductible et testable.** Même entrée, même sortie. Chaque règle a son test dans `src/test/moteur/`.
- **Réglable par le programme.** Les poids sont des constantes nommées (`src/server/moteur/evaluation.ts`) et les règles se modifient dans `/direction`, sans réentraîner quoi que ce soit.
- **Honnête sur ses limites.** Aucune donnée inventée. Les hypothèses (crédits présumés, horaires repris d'une session antérieure) sont affichées à l'étudiant.
- **Sans coût par requête.** Pas d'appel à un LLM, pas de serveur N8N, pas de tunnel.

### Modèles écartés

| Modèle                                                             | Raison du rejet                                                                                                            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| LLM qui choisit les cours (prototype N8N)                          | Résultat différent à chaque appel, peut inventer un cours ou un horaire, coût et latence à chaque requête (jusqu'à 180 s)  |
| Modèle appris (classification, filtrage collaboratif)              | Aucun historique d'étudiants pour l'entraîner : les tables étudiantes de la BD sont vides                                  |
| Solveur d'optimisation (programmation linéaire ou par contraintes) | Surdimensionné pour quelques milliers de combinaisons, et un score additif se lit plus facilement qu'une fonction objectif |
| Classement cours par cours, sans recherche de combinaisons         | Peut proposer 3 bons cours qui se chevauchent, ou rater un meilleur ensemble                                               |

L'IA générative garde une place, comme interface : le chat prévu dans `docs/HANDOVER.md` explique les scénarios et traduit une demande (« rien le vendredi ») en préférences. Le moteur recalcule, le LLM ne décide pas.

## Décisions verrouillées (28 oct. 2026)

Ne rien changer ici sans mettre cette section à jour d'abord.

| Couche                          | Choix                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Raison                                                                                                                                                                                                    | Écarté                                                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Application                     | TanStack Start 1.168, React 19, Tailwind 4, config Vite explicite (`vite.config.ts`, 4 plugins)                                                                                                                                                                                                                                                                                                                                                                                                                               | Base existante, SSR et fonctions serveur typées dans un seul projet                                                                                                                                       | Réécriture dans un autre framework ; surcouche Lovable (retirée le 28 oct. 2026) ; kit shadcn (45 composants inutilisés, retiré)                           |
| Hébergement                     | Vercel pour la démo du MVP (preset Nitro détecté automatiquement) ; en local, serveur Node autonome `node .output/server/index.mjs`                                                                                                                                                                                                                                                                                                                                                                                           | Déploiement sans configuration, lien partageable pour le cours                                                                                                                                            | Railway ou Render avec volume (inutile pour une démo) ; Cloudflare Workers                                                                                 |
| Relevé de notes                 | `unpdf` 1.8.1 (extraction du texte PDF), codes reconnus contre le catalogue                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Le PDF du dossier étudiant contient du texte : lecture exacte, locale, en millisecondes                                                                                                                   | OCR (inutile sur un PDF texte, plus lent) ; LLM ou service tiers (envoi de notes hors de l'école)                                                          |
| Moteur                          | TypeScript pur côté serveur (`src/server/moteur/`), filtres stricts + score additif + recherche exhaustive                                                                                                                                                                                                                                                                                                                                                                                                                    | Voir « Pourquoi ce modèle »                                                                                                                                                                               | N8N, LLM décideur, solveur LP/CP                                                                                                                           |
| Catalogue                       | Classeur XLSX (6 onglets) → JSON par `scripts/`, Python bibliothèque standard, validé par zod                                                                                                                                                                                                                                                                                                                                                                                                                                 | Éditable dans Excel, aucune dépendance, contrat typé                                                                                                                                                      | Export brut de 33 onglets ; paquet `xlsx` de npm (non maintenu)                                                                                            |
| Règles du programme             | Production : table Postgres `regles_programme` sur Supabase (`supabase/migrations/`), lue et remplacée en une transaction par l'API REST avec la clé secrète, sans paquet ajouté. Local : fichier `data/regles/`, écriture atomique. Validation zod dans les deux cas                                                                                                                                                                                                                                                         | Base relationnelle visible dans le tableau de bord Supabase, prête pour l'historique des modifications et les statistiques anonymes de la direction                                                       | Fichier dans `/tmp` (effacé au redémarrage) ; Redis (une base de plus à apprendre pour un document) ; `@supabase/supabase-js` (deux appels REST suffisent) |
| Données officielles 2026-2027   | Extraction complète de HEC en ligne (990 cours, tous cycles) et des pages hec.ca (1 018 fiches, 131 programmes), structurées par `extraire_hec_ca.py`, `structurer_hec_*.py` et `construire_officiel_ia.py`. Le moteur n'en lit que la part des programmes IA (`data/clean/officiel-ia.json`) : horaires, crédits, cours manquants, variantes. Les préalables officiels sont proposés dans `/direction`, jamais appliqués d'office ; « (Co) » devient un concomitant. Un créneau vu moins de 3 fois est une séance ponctuelle | Vrais groupes, dates et préalables sans saisie manuelle, la direction gardant la décision                                                                                                                 | Simuler 2027 ; appliquer les préalables sans validation ; copier les plans de cours (droit d'auteur)                                                       |
| Horaires d'une nouvelle session | La direction dépose l'export CSV de HEC ; lecture en TypeScript sans dépendance, aperçu, puis table `horaires_importes` fusionnée avec le catalogue à chaque recherche. Une cellule sans heure de fin est refusée, jamais complétée                                                                                                                                                                                                                                                                                           | Aucun développeur ni redéploiement à chaque session                                                                                                                                                       | Passer par le classeur et les scripts Python (dépend d'un développeur) ; paquet CSV de npm (25 lignes suffisent)                                           |
| Statistiques de la direction    | Une trace anonyme par recherche (table `recherches_anonymes`), agrégée côté serveur, purgée après 12 mois                                                                                                                                                                                                                                                                                                                                                                                                                     | La direction voit la demande et les règles qui bloquent, sans aucune donnée du dossier de l'étudiant                                                                                                      | Compteurs seulement (aucune analyse croisée possible) ; outil d'analytique tiers (envoi hors de l'école)                                                   |
| Accès direction                 | Code partagé + session signée HMAC dans un cookie httpOnly de 8 h, 5 essais par 15 min                                                                                                                                                                                                                                                                                                                                                                                                                                        | Minimum sûr pour un prototype                                                                                                                                                                             | Comptes individuels (à brancher sur l'authentification HEC plus tard)                                                                                      |
| Données du programme            | `data/` versionné dans le repo privé (export brut, classeur, catalogue, règles) ; le catalogue est intégré au bundle serveur                                                                                                                                                                                                                                                                                                                                                                                                  | Phase MVP : n'importe quel membre de l'équipe ou Vercel construit l'app sans fichier à se passer. Aucune donnée d'étudiant : les tables étudiantes de l'export sont vides et les PDF sont ignorés par git | Données hors git (bloquait le déploiement)                                                                                                                 |
| Tests                           | Vitest, environnement node                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Les tests portent sur la logique ; aucun DOM à simuler                                                                                                                                                    | jsdom et Testing Library (retirés)                                                                                                                         |
| Paquets                         | bun, versions de `bun.lock`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Seul gestionnaire qui installe correctement ce projet                                                                                                                                                     | npm                                                                                                                                                        |
| Mesure d'audience               | Vercel Web Analytics, `@vercel/analytics` 2.0.1 (import `/react`, composant dans `src/routes/__root.tsx`), ajouté le 3 nov. 2026                                                                                                                                                                                                                                                                                                                                                                                              | Pages vues anonymes, sans cookie, déjà incluses dans l'hébergement Vercel ; aucune donnée du dossier n'est envoyée                                                                                        | Google Analytics (cookies, bannière de consentement) ; mesure maison (les traces anonymes Supabase couvrent déjà les recherches)                           |

### Décisions du 2 nov. 2026

Détail et phases : `docs/produit/plan-universite-2026-11-02.md`.

- **Tous les programmes (livré, phase 1)** : `scripts/construire_programmes.py` écrit un catalogue par programme publié sur hec.ca (`data/clean/programmes/`, 153 programmes). Le serveur ne charge que celui de l'étudiant, découpé à son parcours. Un bloc devient une catégorie propre (« obligatoire_programme:tronc-commun ») : sa nature donne le poids et la planification, ses crédits se comptent à part. Nature d'un bloc : son titre, sinon l'arithmétique (il exige tous les crédits de ses cours), sinon à option. La source est notée sur chaque bloc ; `/direction` montre les blocs déduits à relire, et `data/corrections/natures-blocs.json` corrige une nature (un bloc inconnu y arrête la génération). Les trois programmes IA restent servis par le classeur, qui fait foi pour eux.
- **Préalables officiels (livré pour les programmes officiels)** : appliqués d'office quand toute la phrase publiée est convertie (441 règles). Une phrase en partie non convertie n'est pas appliquée : en retirer une alternative rendrait la règle plus stricte que HEC. La direction d'un programme en désactive un dans `/direction` : c'est une règle de la direction inactive sur le même lien, qui remplace l'officielle (rétablir la retire). Pour les programmes IA, la règle d'avant reste : proposés dans `/direction`, appliqués une fois ajoutés.
- **Règles par programme (livré le 3 nov.)** : chaque règle de la direction a une portée, le programme qu'elle vise (`intelligence-affaires` pour les trois programmes IA, qui partagent leur direction). Une recherche n'applique que les règles de son programme. Migration `20261103020000_regles_par_programme.sql`.
- **Recherche par intérêt (ADR-002, 3 nov.)** : 27 familles d'intérêts par programme et texte libre comparé aux descriptions publiques par BM25 (racines légères, titre ×3, glossaire de synonymes), sans modèle ni réseau à l'exécution. Écarté : embeddings denses (5 points de rappel@5 de plus, même MRR, mais 286 Mo de fonction contre 250 Mo permis et un modèle à charger ; dette n° 20). Mesure reproductible : `bun run evaluer-interets`.
- **Profil étudiant** : gardé sur l'appareil (export et import d'un fichier), jamais sur nos serveurs. Un compte ne viendra que si un test montre un gain net.

### Décisions du 9 nov. 2026

Retours de la séance de test (trois testeurs devant l'outil, un coach).

| Sujet                             | Choix                                                                                                         | Raison                                                                                                                           | Écarté                                                                                                                       |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Première question                 | Le relevé, lu par `src/server/releve/reconnaitre-dossier.ts`                                                  | Trois questions de moins ; demande unanime des testeurs                                                                          | Deviner le parcours (mémoire ou projet) : le relevé ne le dit pas, la question reste posée                                   |
| Grille de la semaine              | Trois états gardés, libre par défaut, effet de chaque état écrit                                              | Un étudiant à temps plein a plus de créneaux libres que pris : moins de clics. Un testeur avait coché l'inverse de son intention | Cocher ses disponibilités (plus de clics, perd « à éviter »)                                                                 |
| Partage                           | API Web Share du navigateur et liens d'envoi, image dessinée en SVG                                           | Aucune dépendance, aucune clé ; tous les testeurs partageaient déjà leur horaire par « Imprimer »                                | Bibliothèque de capture d'écran ; SDK des réseaux sociaux ; lien vers un scénario enregistré (il faudrait stocker l'horaire) |
| Alerte de report                  | Champ `alerte_report` du moteur, affiché à part des raisons                                                   | C'est le signal qui évite un an de retard : il ne doit pas se lire comme une raison parmi d'autres                               | Une couleur seule                                                                                                            |
| Écartés pour la preuve de concept | Découverte de cours hors programme, agent d'inscription, ordre des cours déduit des descriptions, notes et CV | Gain faible, erreurs probables, hors du problème présenté                                                                        |                                                                                                                              |

### Décisions du 10 nov. 2026

| Sujet                      | Choix                                                                                                                                                                             | Raison                                                                                                                                               | Écarté                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Programme lu sur le relevé | La ligne « Programme : M.Sc. … » : le sigle donne la famille, le reste la spécialisation                                                                                          | Un vrai relevé a montré que compter les cours laissait maîtrise et D.E.S.S. à égalité                                                                | Demander le programme à l'étudiant qui vient de déposer son relevé                        |
| Inscriptions réelles       | Section de l'espace direction, calculée sur les places collectées : école, puis programme, puis cours                                                                             | Les traces de recherche sont encore rares ; les places, elles, couvrent toute l'école                                                                | Attendre d'avoir assez de recherches pour montrer quelque chose                           |
| Liste d'attente            | Un groupe en liste d'attente est complet et non mesurable                                                                                                                         | HEC en ligne publie alors les places de la liste (5 places, 0 prise) : le compter comme vide a faussé un premier chiffre                             | Le compter avec les autres                                                                |
| Import d'un horaire        | Retiré de l'interface le 10 nov.                                                                                                                                                  | L'offre de cours est lue directement ; un dépôt de fichier par session est un travail de plus pour la direction                                      | Le garder « au cas où » : dette n° 22 pour le code serveur restant                        |
| Rapport de session         | Un par programme : seules les recherches de ses étudiants comptent, face aux places de ses cours                                                                                  | Il mêlait toutes les recherches et ne connaissait que les places de l'intelligence d'affaires. Testé sur 15 programmes tirés au hasard (graine fixe) | Un rapport unique pour toute l'école : la vue école des inscriptions réelles joue ce rôle |
| Identité visuelle          | Direction « Les degrés » : prune et abricot, signe en trois marches, titres Hedvig Letters Serif, texte Hanken Grotesk. Règles dans `DESIGN.md`, vérité produit dans `PRODUCT.md` | Quatre directions refusées avant elle (`docs/marque/`) : métaphores à expliquer, trop proche d'une autre marque, ton de journal ou de magazine       | Bleu marine et turquoise d'origine ; Atkinson Hyperlegible Next                           |
| Prix visé                  | 8 000 $ par école et par an                                                                                                                                                       | Coût de service de 140 à 540 $US par an ; un groupe à moitié vide évité dépasse ce prix                                                              |                                                                                           |

## Limites connues

- **Version du programme** (ADR-001) : l'année d'admission, obligatoire, choisit la version. Programmes IA : classeur (2025-2026) avant 2026, pages officielles (2026-2027) ensuite. Autres programmes : seule la version 2026-2027 est connue ; un étudiant admis avant en est averti. Dettes associées : `docs/dette-technique.md`.
- Horaires officiels d'Automne 2026, Hiver 2027 et Été 2027 extraits de HEC en ligne le 2 nov. 2026, avec les vrais numéros de groupe et les crédits. Automne 2027 reste simulé à partir d'Automne 2026. Les places restantes ne sont qu'une photo du 2 nov. : elles ne servent pas au choix. Un import CSV de la direction ne donne pas les numéros de groupe : ils restent provisoires.
- Cours du programme non offerts en 2026-2027 selon HEC en ligne (60622, 80101A, 80109A, 80621A, 80636A, 80747A) : listés, jamais planifiés. 60700A et 60711A existent dans HEC en ligne mais pas dans la BD. Préalables officiels non convertis (70630 : liste ambiguë ; 20712 : cours de baccalauréat) : affichés à la direction avec la raison.
- Préalables absents de la BD : 4 préalables officiels relevés sur hec.ca sont saisis (60629 exige 60600 et 60602, 60656 exige 60105, 60105 exige 60600, 60602 ou 60619), à valider par la direction ; les autres restent à saisir dans `/direction` (voir `docs/historique/prealables-officiels-2026-10-28.md`).
- Sessions sans extraction : numéros de groupe provisoires, aucune capacité ni place disponible.
- Intérêts : familles et sujet libre comparés aux descriptions publiques (ADR-002) ; les plans de cours ne sont pas lus.
- Modalité (présentiel, en ligne) et lieu absents : non proposés comme critères.
- Lecture du relevé (cours, programme, année d'admission) : vérifiée sur un vrai relevé non officiel de M. Sc. (10 nov. 2026), dont le format sert de modèle aux tests (`src/test/releve/releve-hec-anonyme.ts`, données personnelles inventées). Un seul relevé, un seul cycle : les autres programmes restent à confirmer. Les cours échoués ne sont pas distingués ; le parcours n'est pas lu.
- Partage : Instagram n'accepte une image que par la feuille de partage d'un téléphone ; sur ordinateur, il faut la télécharger. Le lien mène à l'outil, pas à l'horaire partagé.
- Sur Vercel sans Supabase branché, les modifications de la direction sont temporaires.
- Deux instances qui modifient les règles au même instant peuvent s'écraser (pas de verrou entre instances) : acceptable avec une direction, à revoir avec plusieurs.

## Si l'application est déployée pour de vrai

Le MVP sert à la démonstration en cours. Avant de l'ouvrir à de vrais étudiants ou à la direction, voici ce qui changera pour protéger les données :

| Sujet                  | MVP aujourd'hui                                                                                                                                                                                                        | Déploiement réel                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Données du programme   | Versionnées dans un repo GitHub privé                                                                                                                                                                                  | Retirées du repo et de son historique, chargées depuis un stockage privé de l'école au démarrage, accord de HEC sur leur hébergement |
| Règles de la direction | Table Supabase (production), fichier JSON (local)                                                                                                                                                                      | Base de données gérée, avec historique de chaque modification : qui, quand, avant, après                                             |
| Accès direction        | Code partagé, session signée de 8 h                                                                                                                                                                                    | Comptes individuels via l'authentification HEC, rôle par programme, révocation possible                                              |
| Relevés de notes       | Lus en mémoire, jamais stockés ni journalisés                                                                                                                                                                          | Inchangé, plus une taille maximale et un contrôle du type réel du fichier, déjà en place, à garder sous test                         |
| Traces de recherche    | Une ligne anonyme par recherche : programme, session, cours proposés et retenus, blocages. Ni relevé, ni cours réussis, ni IP. Supprimée après 12 mois                                                                 | Inchangé, durée de conservation à confirmer avec HEC                                                                                 |
| Dossier de l'étudiant  | Gardé dans le `localStorage` de l'appareil (décision du 2 nov. 2026) : codes de cours et préférences, jamais le relevé ni des notes. Exportable dans un fichier, effacé par « Effacer mon dossier » ou « Recommencer » | Inchangé ; avertir sur un ordinateur partagé                                                                                         |
| Secrets                | Variables d'environnement Vercel                                                                                                                                                                                       | Inchangé, avec rotation de `DIRECTION_SECRET` et un code distinct par environnement                                                  |
| Hébergement            | Vercel, région par défaut                                                                                                                                                                                              | Région au Canada, conforme à la Loi 25 du Québec pour toute donnée personnelle                                                       |
| Abus                   | 5 essais de connexion par 15 min                                                                                                                                                                                       | Limite de requêtes sur la recherche et l'import de relevé, journal d'accès sans donnée personnelle                                   |
| Chat LLM (à venir)     | Non déployé                                                                                                                                                                                                            | Aucune donnée de relevé envoyée au modèle, seulement les codes de cours et les résultats du moteur                                   |
