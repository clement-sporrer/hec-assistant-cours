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

## Autorisation : ce qui est établi, ce qui ne l'est pas

Établi :

- hec.ca : pages publiques, lues lentement, avec un agent qui dit qui il est.
- HEC en ligne : rien d'autre que ce qu'un étudiant connecté voit en cherchant un cours. Aucune protection contournée, aucun compte d'un tiers, aucune écriture.

Pas établi :

- Aucun accord écrit de HEC. Les conditions d'utilisation de HEC en ligne et le Règlement sur l'utilisation des ressources informationnelles n'ont pas été relus point par point pour une lecture automatisée ni pour la republication des données.
- Republier ces données dans un outil hébergé ailleurs est une question distincte de les lire.

Pour le pitch : dire « données visibles par tout étudiant, lues une par une », et que l'accès en production se fixe par écrit avec l'école. Ne pas parler de « faille » ni d'« export caché » : le dépôt ne montre rien de tel, et le mot invite la question qu'on veut éviter.
