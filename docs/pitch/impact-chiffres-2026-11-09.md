# Chiffres d'impact (9 nov. 2026)

Complète `docs/produit/recherche-client-universite-2026-11-02.md`. Trois recherches web le 9 nov., plus un calcul sur nos propres données. Chaque chiffre porte sa source et sa fiabilité. Ce qui n'a pas été trouvé est dit : ne pas le remplacer par une estimation au moment du pitch.

## Le gain de l'école, en trois lignes

Ce que disent les one-pagers. Chaque montant est un constat compté multiplié par une hypothèse nommée.

| Gain                      | Constat (compté, 2 nov. 2026)                                                    | Hypothèse                                                                                   | Montant                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Ouvrir les bons groupes   | 105 groupes remplis à moins de 50 % à l'automne 2026                             | 11 500 $ d'enseignement par groupe (charge de cours, Université Laval)                      | 105 × 11 500 = environ 1,2 M$ par session dans des groupes à moitié vides ; un sur dix évité = environ 120 000 $ par session |
| Diplômer à temps          | 163 obligatoires sur 727 offerts une seule session par an, 76 programmes sur 139 | Une session de retard coûte 24 800 $ à l'étudiant (salaire et frais)                        | 100 étudiants qui évitent une session perdue = environ 2,5 M$, gardés par les étudiants                                      |
| Décharger le registrariat | Chaque cours proposé porte sa raison                                             | 46 $ l'heure, 20 minutes par demande (NACADA : 67 % des rendez-vous durent 15 à 30 minutes) | 1 000 demandes évitées = 333 heures = environ 15 000 $                                                                       |

À dire avec ces chiffres :

- Le 1,2 M$ n'est pas une économie : c'est l'enseignement engagé dans des groupes à moitié vides. L'économie est la part qu'on évite, et « un sur dix » est une hypothèse.
- Le 2,5 M$ est gagné par les étudiants, pas par l'école. Pour l'école, c'est de la réputation et du classement.
- Le nombre de demandes au registrariat manque toujours : on attend la réponse de notre contact à HEC.

Branchement, tel que présenté : Credo lit l'offre de cours lui-même (recherche de cours du portail, comme aujourd'hui) ou par une connexion en lecture seule à la base de l'école. Pas d'export à déposer. Installé chez l'école : aucun modèle de langage, aucune donnée qui sort.

## 1. Offre de cours : le seul chiffre qui vient de HEC même

Calculé par `python3 scripts/mesures/mesurer_remplissage.py data/clean/hec-enligne-complet.json A2026` (photo de HEC en ligne du 2 nov. 2026, session d'automne 2026 en cours).

Corrigé le 10 nov. : une première version comptait 302 groupes sous 50 %. Elle incluait 147 groupes en liste d'attente, dont HEC en ligne publie les places de la liste (5 places, 0 prise) et non celles de la classe, et 38 groupes ouverts sans aucun inscrit. Ces groupes sont maintenant comptés à part.

| Mesure, automne 2026                                 | Valeur     |
| ---------------------------------------------------- | ---------- |
| Groupes de la session                                | 1 166      |
| Groupes en liste d'attente, donc complets            | 151 (13 %) |
| Groupes ouverts sans aucun inscrit, écartés          | 38         |
| Groupes mesurés (5 à 200 places, au moins 1 inscrit) | 953        |
| Groupes mesurés remplis à moins de 50 %              | 105 (11 %) |
| Groupes mesurés remplis à moins de 70 %              | 258 (27 %) |
| Groupes remplis à 95 % et plus                       | 141 (12 %) |
| Remplissage médian d'un groupe mesuré                | 81 %       |

Lecture : la même session a 105 groupes à moitié vides et 151 groupes complets où des étudiants attendent. C'est l'écart que la demande connue d'avance réduit.

Limites à dire : les 38 groupes sans inscrit peuvent être des groupes annulés ou de vrais groupes vides, nous ne le savons pas ; la capacité publiée peut être celle de la salle, pas la cible de l'école ; photo d'un jour ; nous ne savons pas quels groupes HEC juge trop petits. Fiabilité : haute sur le décompte, moyenne sur l'interprétation.

Repères externes :

| Mesure                                                                | Valeur                                                  | Source                                                                                                                                                           | Fiabilité                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Forfait d'une charge de cours de 45 h, Université Laval               | 11 489,43 $ (été 2025)                                  | [Barème RH Laval 2022-2027](https://www.rh.ulaval.ca/sites/default/files/fichiers/Charges%20cours/echelles_salariales_pers_chargees_cours_2022-2027.pdf)         | Haute pour Laval ; le taux de HEC n'a pas été trouvé |
| Droits de scolarité par crédit, résident du Québec, cycles supérieurs | 103,92 $ (2026-2027)                                    | [Grille UQO 2026-2027](https://uqo.ca/sites/default/files/121370220526-27-droits-de-scolarite-et-frais-afferents-etudiants-quebecois-et-residents-du-quebec.pdf) | Haute                                                |
| Cours sous-utilisés, universités publiques américaines                | 36 % ; surchargés 33 % ; équilibrés 31 %                | [Ad Astra HESI 2016](<https://www.insidehighered.com/sites/default/server_files/files/HESI%20Executive%20Summary%20092616%20(1).pdf>)                            | Moyenne : 2016, États-Unis                           |
| Subvention par étudiant (EEETP), gestion, 2e cycle                    | Introuvable (PDF du ministère illisible par extraction) |                                                                                                                                                                  | À lire à la main                                     |
| Seuil d'inscriptions pour maintenir un groupe                         | Introuvable de façon chiffrée                           |                                                                                                                                                                  | Question 3 à HEC                                     |

Calcul à présenter, hypothèses nommées :

- Hypothèse A : un groupe de 3 crédits coûte à HEC au moins le forfait d'enseignement, autour de 11 500 $ (taux Laval pris comme ordre de grandeur).
- Hypothèse B : connaître la demande d'avance permet de ne pas ouvrir, ou de fusionner, 1 % des groupes.
- Résultat : 1 % de 1 166 groupes = 12 groupes par session d'automne, soit environ 138 000 $ d'enseignement par session. À 3 %, 35 groupes, environ 400 000 $.
- Sans la subvention par étudiant, le seuil de rentabilité d'un groupe ne se calcule pas : ne pas l'avancer.

## 1 bis. M. Sc. en intelligence d'affaires : ce que les données montrent déjà

Parcours projet supervisé, 25 cours, photo du 2 nov. 2026. Tout se recalcule depuis `data/clean/`.

| Constat                                                           | Chiffre                                                                                                                                | Ce que l'outil en fait                                                        |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Un obligatoire n'est offert qu'à l'hiver                          | 60105 : 0 groupe à l'automne, 3 à l'hiver, 0 à l'été                                                                                   | Alerte « le reporter, c'est attendre un an »                                  |
| L'été ne permet presque pas d'avancer les obligatoires            | 2 obligatoires sur 6 offerts à l'été (60701, 60401)                                                                                    | Bilan des obligatoires restants par session                                   |
| Les options sont rares                                            | 7 options sur 16 offertes une seule session par an, 1 pas offerte du tout (60622)                                                      | Même alerte ; rapport à la direction                                          |
| Étudier le soir laisse une seule fenêtre par obligatoire          | Soir à l'automne : 60401, 60602, 60619. Soir à l'hiver : 60105, 60401, 60600. 60701 le soir : seulement à l'été                        | Un étudiant qui travaille de jour et rate une fenêtre perd un an sur ce cours |
| Le choix à la main est une recherche dans des milliers d'horaires | Hiver 2027 : 20 566 horaires de 4 cours possibles parmi 17 cours offerts, dont 15 511 sans conflit, avant préalables et disponibilités | Le moteur les parcourt tous et en rend 3                                      |
| Les obligatoires étaient presque pleins à l'automne               | 477 inscrits pour 553 places (86 %) sur 5 obligatoires, aucune liste d'attente                                                         | Demande connue d'avance : la marge est de 76 places                           |
| La capacité change fort d'une session à l'autre                   | 60619 : 60 places à l'automne, 30 à l'hiver. 60602 : 70 puis 30. 60105 : 0 puis 90                                                     | Le rapport de session met la demande en face de ces places                    |
| L'enseignant est souvent inconnu au moment du choix               | 38 groupes sur 69 affichent « À communiquer »                                                                                          | Rien : limite à dire                                                          |
| Trois campus                                                      | Côte-des-Neiges 35 groupes, LGR 17, Decelles 11, virtuel 5                                                                             | Pas encore exploité (voir plus bas)                                           |

### Données utilisables, par source

| Donnée                                              | Source       | Déjà exploitée               | Levier d'impact                                                         |
| --------------------------------------------------- | ------------ | ---------------------------- | ----------------------------------------------------------------------- |
| Groupes, horaires hebdomadaires, séances datées     | HEC en ligne | Oui : scénarios sans conflit | Nombre d'horaires possibles ; conflits structurels entre cours          |
| Places restantes, capacité, liste d'attente         | HEC en ligne | Affichées, pas dans le choix | Remplissage par cours ; goulots ; places en face de la demande          |
| Sessions où un cours est offert                     | HEC en ligne | Oui : alerte de report       | Cours à fenêtre unique, par programme                                   |
| Campus et salle                                     | HEC en ligne | Non                          | Trajets entre campus le même jour, à signaler ou à éviter               |
| Enseignant                                          | HEC en ligne | Non                          | Part des groupes sans enseignant connu au moment du choix               |
| Dates de début et de fin, séances ponctuelles       | HEC en ligne | En partie                    | Export agenda ; semaines chargées (reprises, samedis)                   |
| Crédits, mode, langue                               | Les deux     | Oui                          | Options en anglais, cours en ligne                                      |
| Préalables, concomitants, équivalences              | hec.ca       | Oui : 441 règles             | Cours qui débloquent le plus de suite ; ordre imposé                    |
| Structure des programmes : parcours, blocs, crédits | hec.ca       | Oui : 153 programmes         | Cours partagés entre programmes, donc en concurrence pour les places    |
| Descriptions et thèmes                              | hec.ca       | Oui : recherche par intérêt  | Familles d'intérêts sans cours offert cette session                     |
| Recherches anonymes, scénarios gardés, partages     | Nos traces   | Tableau de bord              | Demande par cours avant l'inscription : la seule donnée que HEC n'a pas |

## 1 ter. Les 153 programmes : fenêtres uniques et obligatoires saturés

Calculé le 10 nov. par `python3 scripts/mesures/mesurer_programmes.py data/clean/programmes`. Détail par programme : `programmes-fenetres-goulots.md`.

139 programmes ont au moins un cours obligatoire reconnu, pour 727 obligatoires (un cours et sa version dans l'autre langue comptés une fois ; un cours obligatoire dans deux programmes compté dans chacun).

| Mesure                                                           | Obligatoires | Cours distincts | Programmes touchés |
| ---------------------------------------------------------------- | ------------ | --------------- | ------------------ |
| Offerts une seule session sur les trois                          | 163 (22 %)   | 115             | 76 sur 139         |
| Offerts plusieurs sessions, mais une seule le soir               | 91           | 44              | 47 sur 139         |
| Tous leurs groupes pleins ou en liste d'attente à l'automne 2026 | 63           | 32              | 44 sur 139         |
| Sans aucun groupe sur les trois sessions                         | 54           | 31              | 28 sur 139         |

Aux maîtrises seules : 18 programmes sur 24 ont un obligatoire à fenêtre unique (45 obligatoires sur 153), et 13 sur 24 un obligatoire saturé à l'automne.

Lecture :

- **Un obligatoire sur cinq n'a qu'une fenêtre par an.** Le rater repousse d'un an. C'est le risque que l'alerte de Credo rend visible, dans plus d'un programme sur deux.
- **Dans 44 programmes, un obligatoire n'avait plus une place à l'automne.** C'est là que la demande connue d'avance change une décision : ouvrir un groupe.
- **Le soir, la contrainte double.** 47 programmes ont un obligatoire offert le soir une seule session.

Limites à dire :

- Certains programmes sont en cohorte : un cours par an y est voulu (D.E.S.S. en professions financières, 10 obligatoires sur 10). La fenêtre unique reste un risque pour qui décroche de sa cohorte.
- « Sans aucun groupe » peut être un cours non offert cette année ou un cours que la recherche de HEC en ligne ne renvoie pas (D.E.S.S. CPA : 8 sur 11). À ne pas présenter comme un constat.
- 8 programmes ont un bloc obligatoire dont la nature est déduite : à relire.
- Trois sessions seulement : un cours donné un an sur deux n'est pas distingué.

### Calcul restant

**Demande face aux places.** Dès que 30 à 50 étudiants d'un programme ont composé leur hiver : cours demandés par plus d'étudiants qu'il n'y a de places. C'est la démonstration du produit, et la seule donnée que HEC n'a pas.

## 2. Diplomation retardée

| Mesure                                                        | Valeur                                                                                                              | Source                                                                                                                                   | Fiabilité           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Maîtrise terminée en 2 ans, Canada, cohorte 2013              | 58 % (canadiens), 65 % (internationaux)                                                                             | [Statistique Canada, 17 sept. 2020](https://www150.statcan.gc.ca/daily-quotidien/200917/dq200917b-fra.htm)                               | Haute               |
| Maîtrise terminée en 4 ans, même cohorte                      | 83 % et 87 %                                                                                                        | idem                                                                                                                                     | Haute               |
| Trimestre de plus, M. Sc. HEC, tarif québécois ou canadien    | 1 277,86 $                                                                                                          | [Frais de scolarité HEC 2026-2027](https://www.hec.ca/sites/default/files/2026-09/frais-de-scolarite-maitrises-memoire.pdf)              | Haute               |
| Trimestre de plus, tarif international                        | 1 452,86 $, plus l'assurance maladie                                                                                | idem                                                                                                                                     | Haute               |
| Salaire moyen à la sortie de la M. Sc. HEC                    | 70 502 $ par an, soit environ 23 500 $ pour 4 mois                                                                  | Statistiques d'emploi HEC, cohorte 2020-2021 (document du 2 nov.)                                                                        | Haute               |
| Renouvellement du CAQ pour études                             | 135 $ (2026)                                                                                                        | [Tarifs MIFI 2026](https://cdn-contenu.quebec.ca/cdn-contenu/immigration/publications/fr/TAB_frais_2026.pdf)                             | Haute               |
| Prolongation du permis d'études                               | 150 $, 85 $ de biométrie si exigée                                                                                  | Pages de Concordia et McGill ; non relu sur canada.ca                                                                                    | Moyenne             |
| Retard dû à la disponibilité des cours, 1er cycle, États-Unis | 19,8 % des diplômés 2015-2016 le déclarent                                                                          | [Boise State](https://www.boisestate.edu/ie/research-reports-presentations/bottleneck-courses-and-their-departments-2010-11-to-2015-16/) | Moyenne : 1er cycle |
| Taux de diplomation en 2 ans de la M. Sc. HEC                 | Introuvable                                                                                                         |                                                                                                                                          | Question 2 à HEC    |
| Coût direct d'un retard pour l'université                     | Introuvable ; une mesure « persévérance et réussite » existe dans les règles budgétaires 2025-2026, formule non lue |                                                                                                                                          | À lire à la main    |

Calcul : une session de retard coûte à l'étudiant environ 24 800 $ (23 500 $ de salaire, 1 278 $ de frais), plus 285 $ de papiers pour un étudiant international dont le permis expire. Pour l'école, l'argument est la réputation et le classement, pas une perte chiffrée.

## 3. Temps de l'étudiant et du registrariat

| Mesure                                                          | Valeur                                              | Source                                                                                                                                                                                          | Fiabilité                                  |
| --------------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Étudiants qui disent avoir du mal à s'inscrire aux cours requis | 6 sur 10 (1 500 étudiants, 75 universités, 2023)    | [Coursedog et College Pulse](https://www.coursedog.com/articles/top-3-student-barriers-to-academic-success-insights-from-1-500-students)                                                        | Moyenne : enquête d'un vendeur             |
| Temps passé par un étudiant à bâtir son horaire                 | Introuvable : aucune mesure indépendante en minutes |                                                                                                                                                                                                 | À mesurer nous-mêmes                       |
| Salaire médian, conseiller en éducation (CNP 41405), Québec     | 41,52 $ l'heure                                     | [Guichet-Emplois, nov. 2025](https://www.jobbank.gc.ca/marketreport/wages-occupation/15997/QC)                                                                                                  | Haute                                      |
| Charges de l'employeur au Québec, hors CNESST                   | Environ 10 à 13 % (somme de RRQ, AE, RQAP, FSS)     | [Revenu Québec 2025](https://www.revenuquebec.ca/fr/entreprises/retenues-a-la-source-et-cotisations-de-lemployeur/trousse-employeur/principaux-changements-pour-lannee-2025-trousse-employeur/) | Haute par taux ; la somme est notre calcul |
| Personnes au répertoire du Registrariat de HEC                  | 82, Zone Info comprise                              | [Répertoire HEC](https://www.hec.ca/contact-us/personnel-by-unit/office-of-the-registrar)                                                                                                       | Haute pour le décompte de la page          |
| Étudiants à HEC                                                 | 14 484, dont 4 167 au 2e cycle (2025)               | HEC en chiffres                                                                                                                                                                                 | Haute                                      |
| Demandes de choix de cours reçues par session                   | Introuvable                                         |                                                                                                                                                                                                 | Question 1 à HEC                           |

Calculs, avec ce qui manque :

- Une heure de personnel vaut environ 46 $ (41,52 $ plus 11 % de charges). Le nombre d'heures évitées dépend de la question 1.
- Temps de l'étudiant. Sur l'outil : à mesurer sur les prochains tests (le coach a noté 4 minutes à l'œil, l'objectif est sous 10). Sans l'outil : aucune source. À faire avant le pitch : un sondage de 5 questions dans nos cours (« combien de temps avez-vous mis à bâtir votre dernier horaire ? »). Formule : (temps sans l'outil − temps avec) × 4 167 étudiants du 2e cycle × 3 sessions.
- Exemple, hypothèse à remplacer par le sondage : 60 minutes sans l'outil, 10 avec, soit 50 minutes × 4 167 × 3 = environ 10 400 heures par an au 2e cycle.

## 4. Coût de l'outil

Prix visé (décision du 10 nov.) : 8 000 $ par école et par an. Coût de service : 140 $US par an aujourd'hui, 540 $US au plus (Vercel et Supabase ; aucun modèle de langage dans le calcul, le chat facultatif se paie à la question). Marge brute : (8 000 − 540) / 8 000 = 93 % au pire, 98 % au coût d'aujourd'hui, avant salaires et sans conversion de devise. Un groupe à moitié vide évité (11 500 $, hypothèse) dépasse le prix d'une année.

Inchangé depuis le 2 nov. : 120 à 540 $US par an d'hébergement, aucun appel de modèle, contre 30 000 à 250 000 $US par an pour un outil commercial (contrats publics EAB).

## 5. Ce qu'il faut encore obtenir

1. Les 5 questions à HEC (document du 2 nov.). Les questions 1, 2 et 3 débloquent chacune un calcul ci-dessus.
2. Le sondage de temps auprès des étudiants.
3. La subvention par EEETP et la mesure « persévérance et réussite », à lire à la main dans les règles budgétaires du ministère.
4. La convention des chargés de cours de HEC, pour remplacer le taux de Laval.
