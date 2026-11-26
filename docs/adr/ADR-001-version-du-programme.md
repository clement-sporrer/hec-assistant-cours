# ADR-001 : la version du programme suit l'année d'admission

**Statut :** Acceptée
**Date :** 3 nov. 2026
**Décideurs :** Clément Sporrer (équipe TECH60711) ; à confirmer avec la direction de la M. Sc. IA

## Contexte

Les programmes en intelligence d'affaires (M. Sc., D.E.S.S., microprogramme) ont deux sources :

- **le classeur** (`data/clean/catalogue.json`), tiré de la BD du cours, version 2025-2026 ;
- **les pages officielles de hec.ca**, lues le 2 nov. 2026 (`data/clean/programmes/`), version 2026-2027.

Elles diffèrent :

| Point              | Classeur 2025-2026                                                                       | Pages officielles 2026-2027                                                        |
| ------------------ | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Obligatoires       | Spécialisation (15 crédits, poids 100) et programme (60401, 3 crédits, poids 80) séparés | Un bloc de 6 cours obligatoires (18 crédits)                                       |
| Options au mémoire | 1 option de spécialisation, plus des cours avancés sans plafond                          | 1 cours à option parmi 11, cours avancés compris                                   |
| Cours              | 60766 et 60767 en plus                                                                   | 9 cours en plus (66200, 66201, 66202, 66218, 66248, 80648, 80636A, 80723A, 80747A) |
| Seulement ici      | Domaines d'intérêt, parcours types, cours retirés pour une cohorte                       | Total de crédits, structure à jour                                                 |

La question posée était « garder le classeur ou passer à l'officiel ». Elle est mal posée : les deux sont justes, pour des cohortes différentes. Règle métier de HEC : un étudiant suit la structure de son année d'admission.

## Décision

L'année d'admission entre dans le dossier de l'étudiant (obligatoire) et choisit la version :

- admission avant 2026 : le classeur (2025-2026), comme avant ;
- admission en 2026 ou après : la page officielle du programme (2026-2027), découpée au cheminement. Les domaines d'intérêt du classeur y sont reportés par code.

Les préalables officiels des programmes IA ne s'appliquent toujours pas d'office : leur direction les valide un par un (décision du 28 oct., inchangée). Chaque réponse nomme la version utilisée et prévient un étudiant admis une autre année.

## Options considérées

### Option A : garder le classeur seul

| Dimension       | Évaluation                                                         |
| --------------- | ------------------------------------------------------------------ |
| Complexité      | Faible : rien à changer                                            |
| Justesse métier | Fausse pour la cohorte 2026 : structure 2025-2026, 9 cours absents |
| Maintenance     | Classeur figé ; chaque année, un développeur doit le refaire       |
| Risque démo     | Nul                                                                |

**Pour :** aucun risque immédiat, comportement connu et testé.
**Contre :** sert une structure périmée aux nouveaux admis ; garde l'option « cours avancés » sans plafond, un artefact du classeur.

### Option B : passer entièrement à l'officiel

| Dimension       | Évaluation                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------ |
| Complexité      | Moyenne : reporter les domaines, les parcours types et les retraits de cohorte comme corrections |
| Justesse métier | Fausse pour les admis de 2025 et avant : on leur applique 2026-2027                              |
| Maintenance     | Une seule source, régénérée par la collecte                                                      |
| Risque démo     | Moyen : les scénarios IA changent                                                                |

**Pour :** une source, à jour, avec le total de crédits.
**Contre :** impose une structure qui n'est pas la leur aux étudiants déjà inscrits, c'est-à-dire à la plupart des utilisateurs actuels.

### Option C : la version suit l'année d'admission (retenue)

| Dimension       | Évaluation                                                                 |
| --------------- | -------------------------------------------------------------------------- |
| Complexité      | Moyenne : un champ du dossier, un aiguillage au chargement                 |
| Justesse métier | Juste pour les deux cohortes connues ; les autres sont averties            |
| Maintenance     | Deux chemins de données tant que la cohorte 2025 est inscrite (dette n° 1) |
| Risque démo     | Faible : les admis de 2025 et avant gardent le comportement actuel         |

## Analyse des compromis

A et B choisissent une source pour tout le monde. C'est cette erreur que corrige C : la structure dépend de l'étudiant, pas de l'outil. C coûte un second chemin de données, temporaire : il disparaît quand la dernière cohorte du classeur a fini, ou quand la version 2025-2026 est elle aussi collectée et rendue au même format. A ne règle rien. B règle la maintenance en se trompant pour la cohorte qui utilise l'outil aujourd'hui.

## Conséquences

- **Plus simple :** servir chaque nouvelle cohorte. La collecte annuelle donne sa version, sans toucher au classeur.
- **Plus difficile :** deux chemins pour les programmes IA, et une année d'admission à saisir pour chaque étudiant.
- **À revoir :**
  - les autres programmes n'ont que la version 2026-2027. Un étudiant admis avant reçoit un avertissement, pas sa structure (dette n° 2) ;
  - la distinction de poids spécialisation / programme n'existe plus en 2026-2027 (dette n° 6) ;
  - les parcours types et les retraits de cohorte manquent à la version officielle (dette n° 5).

## Actions

1. [x] Année d'admission dans le dossier, obligatoire.
2. [x] Chargement par version : classeur avant 2026, page officielle ensuite, domaines reportés.
3. [x] Avertissement de version selon l'année d'admission.
4. [x] Registre de dette : `docs/dette-technique.md`.
5. [ ] Confirmer avec la direction de la M. Sc. IA que la structure 2026-2027 vaut pour la cohorte d'automne 2026, et demander les structures des années antérieures.
6. [x] Collecter la version 2025-2026 des pages officielles (archive) : fait le 26 nov. 2026, avec 2024-2025 (`extraire_archive_hec_ca.py`).
7. [ ] Retirer le classeur des programmes IA : après les réponses de la direction sur les poids et les parcours types (dettes n° 5 et 6). D'ici là, `classeur-archive.test.ts` compare les deux sources.
