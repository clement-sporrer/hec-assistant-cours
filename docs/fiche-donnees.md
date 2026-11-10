# Fiche données : d'où vient chaque chiffre de Credo (10 nov. 2026)

Écrite d'après ce que le dépôt contient : fichiers bruts de `data/raw/`, scripts de `scripts/`, commits du 2 nov. 2026. Détail technique : README, « Collecte des données officielles ».

## En bref

|                | HEC en ligne                                               | hec.ca                                         |
| -------------- | ---------------------------------------------------------- | ---------------------------------------------- |
| Ce que c'est   | Recherche de cours du portail d'inscription                | Site public de l'école                         |
| Accès          | Session d'un étudiant de l'équipe, dans son navigateur     | Aucun : pages publiques                        |
| Date           | 2 nov. 2026                                                | 2 nov. 2026                                    |
| Volume         | 990 cours, 2 679 groupes, 26 348 séances, 3 sessions       | 1 018 fiches de cours, 163 pages de programmes |
| Durée          | Environ 2 h 30                                             | Une page par seconde                           |
| Fichiers bruts | `data/raw/hec-enligne/complet/` (3,7 Mo)                   | `data/raw/hec-ca/` (9,8 Mo)                    |
| Outil          | Lecture des pages affichées, envoyées à un récepteur local | `scripts/extraire_hec_ca.py`                   |

## HEC en ligne, pas à pas

1. **Trouver tous les cours.** La recherche de cours accepte un début de numéro : « 606 » renvoie les cours 606xx. Elle s'arrête à 50 résultats. On cherche donc chaque préfixe de 10 à 99, pour chacune des 3 sessions ; un préfixe qui atteint 50 est redécoupé d'un chiffre, jusqu'au numéro complet. Résultat : `index.jsonl`, 990 cours, chacun avec son identifiant interne et son cycle.
2. **Lire chaque cours.** Pour chaque cours et chaque session, la page du cours liste ses groupes : numéro, statut, dates, horaire, salle, enseignant, et la ligne « Places disponibles 17 de 70 ».
3. **Lire chaque séance.** Le résumé d'un groupe ne montre que son premier jour. Le lien « Plus de séances de cours disponibles » donne toutes les séances datées. Sans lui, un cours d'été donné lundi et jeudi perdait son jeudi.
4. **Rythme.** Une requête à la fois, avec une pause, en lecture seule : aucune inscription, aucun panier touché. Les pages lues sortent du navigateur vers un récepteur sur la machine (127.0.0.1), qui écrit `cours.jsonl` au fur et à mesure.
5. **Nettoyer.** `structurer_hec_enligne_complet.py` transforme le texte affiché en données : un créneau vu 3 fois ou plus dans un groupe est hebdomadaire, les autres sont des séances ponctuelles (reprise d'un jour férié, samedi intensif). Le statut d'inscription de la personne qui a collecté (« Inscrit », « Abandonnée ») apparaissait sur 5 groupes : retiré, avec un test qui vérifie qu'il ne revient pas.

Ce qui en sort par groupe : places restantes, capacité, liste d'attente, chaque séance datée, salle, enseignant.

## hec.ca, pas à pas

1. **Lister les pages.** Le plan du site de hec.ca (`sitemap`) donne l'adresse de chaque fiche de cours et de chaque page de programme.
2. **Lire.** `extraire_hec_ca.py` lit une page par seconde, en s'annonçant comme projet de cours (« assistant de choix de cours, projet TECH60711 »). Une page déjà lue n'est pas relue.
3. **Fiches de cours.** Titre, matière, crédits, mode d'enseignement, description, thèmes, et les remarques où HEC écrit préalables, concomitants, équivalences et exclusions.
4. **Pages de programmes.** La page est réduite à la suite de ses titres et de ses textes. `structurer_hec_ca.py` y reconnaît les parcours (un titre qui reprend « Mémoire » ou « Projet supervisé »), puis les blocs (le titre qui annonce des crédits : « 6 cours obligatoires (18 crédits) »), puis les cours.
5. **Relier.** `relier_hec.py` joint les deux sources par numéro de cours : chaque cours connaît ses programmes et ses groupes, chaque programme ses cours.

## Comment lire les places (piège du 9 nov.)

Un groupe en « liste d'attente » publie les places de sa liste (5 places, 0 prise), pas celles de la classe. Compté naïvement, il passe pour un groupe vide alors qu'il est complet. Une première version du chiffre de remplissage comptait ainsi 302 groupes sous 50 %.

Mesure corrigée, automne 2026 (`python3 scripts/mesurer_remplissage.py data/clean/hec-enligne-complet.json A2026`) :

|                                                           | Groupes    |
| --------------------------------------------------------- | ---------- |
| Session                                                   | 1 166      |
| En liste d'attente, donc complets                         | 151        |
| Ouverts sans aucun inscrit, écartés                       | 38         |
| Sans places publiées ou capacité hors de 5 à 200, écartés | 24         |
| Mesurés                                                   | 953        |
| Mesurés remplis à moins de 50 %                           | 105 (11 %) |
| Mesurés remplis à moins de 70 %                           | 258 (27 %) |

## Ce qui n'est pas collecté

- **Plans de cours** : dans ZoneCours, derrière une connexion, propriété de chaque professeur (article 11 du Règlement sur l'utilisation des ressources informationnelles de HEC).
- **Toute donnée d'étudiant** : aucune liste, aucun nom, aucun dossier.
- **Sessions passées**, spécialisations du B.A.A. (publiées en PDF seulement), 184 cours offerts sans fiche publique.

## Limites

- **Une photo.** Places et enseignants changent chaque jour ; tout date du 2 nov. 2026.
- **À la main.** La collecte se relance à chaque horaire publié, depuis une session personnelle.
- **Capacité publiée.** Elle peut être celle de la salle plutôt que la cible de l'école.
- **Le collecteur de HEC en ligne n'est pas dans le dépôt.** Seuls ses résultats et sa méthode y sont. Le rejouer demande de le réécrire.

## Fiabilité : ce qui est vérifié

Vérifié le 10 nov. 2026, rejouable.

| Test                                                                                      | Résultat                                                         | Où                                            |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------- |
| Chaque cours de l'inventaire a été lu                                                     | 990 sur 990                                                      | `index.jsonl` face à `cours.jsonl`            |
| Chaque session annoncée pour un cours a été lue                                           | 0 manquante                                                      | idem                                          |
| Rien perdu ni ajouté au nettoyage                                                         | 2 679 groupes et 26 348 séances avant et après                   | brut face à `hec-enligne-complet.json`        |
| Deux vues du site disent la même chose : le résumé d'un groupe et la liste de ses séances | 2 342 groupes comparés, 0 écart (M. Sc. IA : 71 sur 71)          | `scripts/tests/test_coherence_hec_enligne.py` |
| Deux sources disent la même chose : crédits de hec.ca et de HEC en ligne                  | 23 cours de la M. Sc. IA comparés, 0 écart                       | calcul du 10 nov.                             |
| Séances illisibles, groupes en double                                                     | 0 et 0                                                           | brut                                          |
| Places non publiées                                                                       | 12 groupes, tous affichés « Fermé » : laissés vides, pas devinés | brut                                          |

Ce que ces tests ne prouvent pas :

- **Que l'inventaire est complet.** Il contient tout ce que la recherche de cours renvoie pour les trois sessions. Aucun total officiel de HEC n'a servi de comparaison. Formule juste : « tous les cours que la recherche de HEC en ligne propose », pas « tous les cours de HEC ».
- **Que chaque champ est lu dans le bon sens.** Le piège des listes d'attente l'a montré.
- **Que c'est encore vrai.** Photo du 2 nov. 2026.

337 groupes n'ont pas de séances détaillées : 259 affichent « À communiquer », 78 ont un horaire dans leur résumé, repris tel quel.

### Contrôle à la main, à faire une fois

Quinze groupes de la M. Sc. IA tirés au hasard (graine 20261110). Ouvrir chacun dans HEC en ligne, comparer horaire et campus ; les inscrits ont pu monter depuis le 2 nov. Cocher la dernière colonne. Quinze sur quinze s'écrit dans le rapport.

| Cours  | Session | Groupe | Horaire relevé                         | Campus          | Inscrits au 2 nov. | Conforme ? |
| ------ | ------- | ------ | -------------------------------------- | --------------- | ------------------ | ---------- |
| 20712  | H2027   | A01    | ven. 12:00 à 15:00                     | Côte-des-Neiges | 0 sur 60           |            |
| 60110  | A2026   | S01    | mar. 18:45 à 21:45                     | Decelles        | 27 sur 30          |            |
| 60401  | A2026   | J01    | lun. 08:30 à 11:30                     | LGR             | 35 sur 40          |            |
| 60401  | E2027   | J01    | lun. 08:30 à 11:30, jeu. 08:30 à 11:30 | Côte-des-Neiges | 0 sur 40           |            |
| 60401  | E2027   | J02    | lun. 08:00 à 11:00, jeu. 08:00 à 11:00 | Côte-des-Neiges | 0 sur 40           |            |
| 60401  | H2027   | J04    | mer. 15:30 à 18:30                     | Côte-des-Neiges | 0 sur 40           |            |
| 60602  | H2027   | J01    | lun. 08:30 à 11:30                     | Côte-des-Neiges | 0 sur 30           |            |
| 60613  | A2026   | J01    | lun. 15:30 à 18:30                     | LGR             | 0 sur 2            |            |
| 60702  | A2026   | J01    | lun. 08:30 à 11:30                     | Decelles        | 28 sur 30          |            |
| 60712  | H2027   | J01    | lun. 15:30 à 18:30                     | Côte-des-Neiges | 0 sur 30           |            |
| 60720  | A2026   | J01    | jeu. 15:30 à 18:30                     | LGR             | 0 sur 5            |            |
| 60771  | H2027   | S02    | lun. 18:45 à 21:45                     | Côte-des-Neiges | 0 sur 30           |            |
| 70611  | H2027   | J01    | jeu. 15:30 à 18:30                     | Côte-des-Neiges | 0 sur 30           |            |
| 80627A | H2027   | J01    | ven. 08:30 à 11:30                     | Côte-des-Neiges | 0 sur 30           |            |
| 80723A | H2027   | J01    | jeu. 08:30 à 11:30                     | Côte-des-Neiges | 0 sur 30           |            |
