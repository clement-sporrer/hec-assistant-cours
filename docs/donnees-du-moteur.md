# Les données du moteur

D'où vient chaque donnée, quel script la produit, où elle est stockée et qui en est responsable. La fiabilité de la collecte et la lecture des places sont dans `fiche-donnees.md`.

## D'où vient chaque donnée

```
data/raw/                               data/clean/                          lu par
BD_projet_intelligence_affaires.xlsx -> BD_cours_MSc_IA.xlsx -> catalogue.json   moteur (programmes IA, admission avant 2026)
hec-enligne/complet/ (JSON par cours) -> hec-enligne-complet.json --+
hec-ca/ (fiches et pages de programmes) -> programmes-hec.json -----+-> referentiel-hec.json
                                                                    +-> officiel-ia.json      moteur (programmes IA, admission 2026 et après)
                                                                    +-> programmes/*.json     moteur (version 2026-2027, un fichier par programme)
hec-ca-2025-2026/ (archive.org) ------> programmes-hec-2025-2026.json -> programmes-2025-2026/*.json  moteur (admis en 2025)
hec-ca-2024-2025/ (archive.org) ------> programmes-hec-2024-2025.json -> programmes-2024-2025/*.json  moteur (admis en 2024)
hec-ca/cours.jsonl -------------------> descriptions-cours.json                fiche d'un cours, recherche par intérêt
```

| Fichier de `data/clean/`   | Produit par                            | Contenu                                                                                    | Taille |
| -------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ | ------ |
| `BD_cours_MSc_IA.xlsx`     | `bun run nettoyer-bd`                  | Classeur de travail, 6 onglets, version 2025-2026 des programmes IA                        | 19 Ko  |
| `catalogue.json`           | `bun run catalogue`                    | Le classeur, validé par zod, lu par le moteur                                              | 67 Ko  |
| `hec-enligne-complet.json` | `structurer_hec_enligne_complet.py`    | Chaque cours offert, ses groupes, ses séances hebdomadaires et ponctuelles, ses places     | 8,7 Mo |
| `programmes-hec.json`      | `structurer_hec_ca.py`                 | Chaque programme publié : parcours, blocs, crédits, cours                                  | 1,5 Mo |
| `referentiel-hec.json`     | `relier_hec.py`                        | Programmes, cours et groupes reliés dans les deux sens                                     | 9,8 Mo |
| `officiel-ia.json`         | `construire_officiel_ia.py`            | Part des programmes IA : horaires, crédits, préalables proposés                            | 75 Ko  |
| `programmes/`              | `construire_programmes.py`             | 153 catalogues, un par programme, et `index.json` (version 2026-2027)                      | 4,7 Mo |
| `programmes-2025-2026/`    | `construire_programmes.py … 2025-2026` | 124 catalogues de la version 2025-2026, mêmes identifiants, horaires des sessions publiées | 4 Mo   |
| `programmes-2024-2025/`    | `construire_programmes.py … 2024-2025` | 83 catalogues de la version 2024-2025                                                      | 2,8 Mo |
| `descriptions-cours.json`  | `bun run descriptions`                 | Titre, description et thèmes publics de chaque cours                                       | 1,1 Mo |

`bun run hec-complet` refait tout ce qui suit l'extraction. Rien de `data/` ne contient de donnée d'étudiant.

### Base de données (Supabase, région Canada)

Sept tables, toutes sous RLS, accessibles au seul rôle serveur (`service_role`) : le navigateur n'y touche jamais. Schéma : `supabase/migrations/`. En local sans Supabase, chaque dépôt écrit en mémoire ou dans `data/regles/`.

| Table                        | Une ligne =                      | Colonnes utiles                                                                                                      | Écrite par | Conservation                   |
| ---------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------ |
| `regles_programme`           | un préalable ou concomitant      | type, cours, requis, alternatives, condition, portée (programme), active                                             | Direction  | Jusqu'à suppression            |
| `regles_version`             | la version des règles            | version (avance à chaque enregistrement ; une écriture sur une version périmée est refusée)                          | Direction  | Une seule ligne                |
| `conseils_direction`         | la recommandation d'un programme | programme, titre, texte (6 000 caractères)                                                                           | Direction  | Remplacée à chaque publication |
| `recherches_anonymes`        | une recherche                    | programme, session, statut, cours demandés et obtenus, cours proposés, cours retenus par une règle, causes décisives | Serveur    | 12 mois                        |
| `scenarios_gardes`           | un clic « C'est mon choix »      | programme, session, rang                                                                                             | Serveur    | 12 mois                        |
| `profils_crees`              | une bienvenue terminée           | programme, date                                                                                                      | Serveur    | 12 mois                        |
| `echecs_connexion_direction` | un essai de connexion raté       | date                                                                                                                 | Serveur    | 15 min (limite de 5 essais)    |

Aucune table ne contient de nom, de matricule, de relevé, de cours réussi ni d'adresse IP. Le dossier de l'étudiant ne quitte pas son appareil.

## Qui tient quelle donnée

| Couche                | Qui la modifie                             | Où                                                                                        | Contenu                                                                                      |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Catalogue académique  | Registraire, via le classeur               | `data/clean/BD_cours_MSc_IA.xlsx`                                                         | Cours, horaires, blocs de crédits, parcours types                                            |
| Règles du programme   | Direction, via `/direction`                | Supabase en production, `data/regles/regles-programme.json` en local                      | Préalables, concomitants, actifs ou non                                                      |
| Traces anonymes       | Écrites par le serveur à chaque recherche  | Table Supabase `recherches_anonymes`, mémoire en local, 12 mois                           | Programme, session visée, cours proposés, cours retenus par une règle, contraintes décisives |
| Dossier de l'étudiant | Étudiant, via `/`                          | Son appareil seulement (`localStorage`), exportable dans un fichier ; rien sur le serveur | Programme, année d'admission, parcours, cours faits, semaine type, préférences               |
| Scénarios gardés      | Clic anonyme de l'étudiant                 | Table Supabase `scenarios_gardes`, mémoire en local, 12 mois                              | Programme, session visée, rang du scénario                                                   |
| Profils créés         | Fin de la bienvenue, une fois par appareil | Table Supabase `profils_crees`, mémoire en local, 12 mois                                 | Programme et date seulement : ni dossier, ni cours, ni identifiant                           |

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

| Source                           | Accès                                                            | Ce qu'on en tire                                                                                                 | Volume                                                                        |
| -------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| HEC en ligne, recherche de cours | Session étudiante d'un membre de l'équipe, dans son navigateur   | Cours offerts, groupes, dates de session, chaque séance datée (jour, heures, salle, enseignant), places, crédits | Automne 2026, Hiver 2027, Été 2027 : 990 cours, 2 679 groupes, 26 348 séances |
| hec.ca, fiches de cours          | Pages publiques, listées par le plan du site                     | Titre, description, thèmes, mode d'enseignement, préalables, concomitants, équivalences, exclusions              | 1 018 fiches                                                                  |
| hec.ca, pages de programmes      | Pages publiques                                                  | Parcours (mémoire, projet, profil), blocs avec leurs crédits, sous-blocs, cours de chaque bloc                   | 163 pages, 153 avec une liste de cours                                        |
| Archive de hec.ca (archive.org)  | Captures publiques de la Wayback Machine (`bun run hec-archive`) | Pages « Structure du programme » d'une année passée : la dernière capture de mai à décembre de cette année       | 2025-2026 : 139 pages ; 2024-2025 : 95 pages                                  |

### Méthode

1. **Inventaire HEC en ligne.** La recherche de cours accepte un préfixe de numéro (« 606 » renvoie tous les cours 606xx) et s'arrête à 50 résultats. On cherche chaque préfixe de 10 à 99 pour chaque session ; un préfixe qui atteint la limite est redécoupé d'un chiffre, jusqu'au numéro complet. Chaque résultat donne l'identifiant interne du cours et son cycle.
2. **Fiches et séances.** Pour chaque cours et chaque session, la page du cours liste ses groupes. Le lien « Plus de séances de cours disponibles » de chaque groupe donne toutes les séances datées : le résumé n'affiche que le premier jour, ce qui faisait perdre le jeudi d'un cours d'été donné lundi et jeudi.
3. **Rythme et sécurité.** Une requête à la fois, avec une pause, en lecture seule : aucune inscription, aucun panier. Les données sortent du navigateur vers un récepteur local (127.0.0.1), écrit au fil de l'eau dans `data/raw/hec-enligne/complet/`. Durée : environ 2 h 30.
4. **hec.ca.** `scripts/collecte/extraire_hec_ca.py` lit le plan du site, puis chaque fiche de cours et chaque page de programme, une par seconde, en s'identifiant comme projet de cours. Une page déjà lue n'est pas relue.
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
