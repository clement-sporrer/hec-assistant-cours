---
target: parcours étudiant et direction
total_score: 20
max_score: 40
na_heuristics:
p0_count: 1
p1_count: 3
timestamp: 2026-11-16T23-27-53Z
slug: src-routes-index-tsx
---

Method: dual-agent (A: design review · B: detector and browser evidence)

## Score : 20/40 (acceptable, bas de la bande)

| #   | Heuristique              | Note | Constat                                                                                   |
| --- | ------------------------ | ---- | ----------------------------------------------------------------------------------------- |
| 1   | État du système          | 2    | Aucun retour au clic sur « Voir mes horaires » ; « Lecture de votre dossier » en texte nu |
| 2   | Langage de l'utilisateur | 3    | Vocabulaire de l'école juste                                                              |
| 3   | Contrôle et liberté      | 2    | Remise à zéro en icône sans libellé ni confirmation                                       |
| 4   | Cohérence                | 2    | Choix segmenté retenu peu distinct ; partage en ligne, fiche en fenêtre                   |
| 5   | Prévention des erreurs   | 2    | Recherche de programme sensible à l'apostrophe ; liste de 153 programmes qui bouge        |
| 6   | Reconnaissance           | 2    | Programme à retrouver par son libellé exact                                               |
| 7   | Efficacité               | 1    | Aucun raccourci, un seul chemin                                                           |
| 8   | Sobriété                 | 2    | Calendrier 8 h à 22 h pour 3 blocs ; bilan répété                                         |
| 9   | Récupération d'erreur    | 2    | « Aucun programme ne correspond » sans issue                                              |
| 10  | Aide                     | 2    | La raison d'un cours se réduit à une étiquette « Obligatoire »                            |

## Verdict

Formulaire et cartes génériques avec un accent marine. L'objet du produit, la semaine, n'est jamais traité comme la pièce maîtresse.

## Problèmes prioritaires

- P0 Recherche de programme : apostrophe droite tapée, apostrophe courbe dans le titre, aucun résultat (`src/lib/recherche-programme.ts`).
- P1 Écran des résultats : « Partager » avant d'avoir choisi, calendrier vide à 80 %, raison réduite à une étiquette, « C'est mon choix » tout en bas.
- P1 Préparer : sept décisions sur un écran, grille de 20 cases sous 44 px sur téléphone.
- P1 Aucune réponse au toucher, aucune transition, chargement en texte nu.
- P2 Bilan répété dans un accordéon ; partage sans aperçu ; lignes de 96 à 129 caractères ; colonne des résultats à 144 % de l'écran.
- À reproduire : cases « cours faits » perdues en allant au bilan (vu deux fois par l'examen automatisé, non confirmé à la main).

## À garder

Grille à trois états avec légende écrite ; densité de /direction ; parcours sans relevé.
