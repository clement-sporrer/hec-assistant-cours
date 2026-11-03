# Registre de dette technique

Tenu à jour à chaque décision qui en crée ou en retire. Une ligne par dette, avec sa raison d'exister et ce qui la ferait disparaître.

**Score de priorité** = (impact + risque) × (6 − effort), chaque critère de 1 à 5. Plus le score est haut, plus la dette passe tôt.

## Dettes ouvertes, par priorité

| N° | Dette | Type | Impact | Risque | Effort | Score | Pourquoi elle existe | Ce qui la règle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | Relevé PDF validé sur un faux relevé seulement ; les cours échoués comptent comme réussis | Tests | 3 | 4 | 2 | 28 | Aucun vrai relevé disponible | Un relevé HEC anonymisé, lecture de la colonne note, test de non-régression |
| 8 | Pas de limite de requêtes par IP, pas de CSP, code de direction partagé | Infrastructure | 2 | 4 | 2 | 24 | Prototype de cours | Règle du pare-feu Vercel, CSP avec nonce, comptes via l'authentification HEC |
| 4 | Nature des blocs (obligatoire, option, activité) déduite du titre ou par calcul, sans relecture humaine sur 153 programmes | Données | 3 | 4 | 3 | 21 | Pages hec.ca non structurées | Relecture par chaque direction dans `/direction`, ou liste de corrections par bloc |
| 12 | Migrations Supabase appliquées à la main, jamais rejouées en intégration continue | Infrastructure | 2 | 3 | 2 | 20 | Pas d'environnement de préproduction | Base de préproduction Supabase et application des migrations au déploiement |
| 1 | Deux chemins de données pour les programmes IA : classeur (2025-2026) et pages officielles (2026-2027) | Architecture | 3 | 3 | 3 | 18 | ADR-001 : chaque cohorte suit sa version | Collecter la version 2025-2026 au format des pages officielles, puis retirer le classeur |
| 2 | Hors IA, une seule version (2026-2027) : un étudiant admis avant reçoit un avertissement, pas sa structure | Architecture | 4 | 4 | 4 | 16 | Seule la version courante est publiée sur hec.ca | Archiver la collecte de chaque année ; obtenir de HEC les structures antérieures |
| 5 | Parcours types et retraits de cohorte absents de la version officielle des programmes IA | Données | 2 | 2 | 2 | 16 | Ils n'existent que dans le classeur | Les reporter en corrections par code, après confirmation qu'ils valent en 2026-2027 |
| 6 | En 2026-2027, 60401 pèse comme un obligatoire de spécialisation (100 au lieu de 80) | Logique métier | 2 | 2 | 2 | 16 | La page officielle fusionne les deux blocs d'obligatoires | Demander à la direction si la priorité spécialisation avant programme tient encore |
| 11 | Collecte = photo du 2 nov. 2026, relancée à la main (2 h 30, session étudiante personnelle) | Infrastructure | 4 | 4 | 4 | 16 | Pas d'accès officiel aux données de HEC | Accord de HEC ; export officiel ou collecte planifiée |
| 9 | Écriture des règles en remplacement complet : deux instances qui écrivent en même temps peuvent s'écraser | Architecture | 2 | 3 | 3 | 15 | Une seule direction au départ | Écritures ligne par ligne avec contrôle de version |
| 3 | MBA sans total de crédits : aucun plafond de programme | Données | 1 | 2 | 1 | 15 | La page ne l'affiche pas | Saisir le total publié ailleurs, avec sa source |
| 10 | Avertissement lint dans `use-horaires-direction.ts` (dépendance d'effet manquante) | Code | 1 | 1 | 1 | 10 | Antérieur au 3 nov. | Stabiliser `executer` ou l'ajouter aux dépendances |
| 13 | `ERREUR_RESEAU` défini dans un hook de la direction et importé par les hooks étudiants | Code | 1 | 1 | 1 | 10 | Réutilisation rapide | Le déplacer dans `src/lib/` |

## Décisions à trancher, hors dette

- Préalables officiels des programmes IA : validés un par un par leur direction (28 oct.), alors que les autres programmes les reçoivent d'office (2 nov.). À confirmer avec la direction de la M. Sc. IA.

## Dettes réglées

| Date | Dette | Comment |
| --- | --- | --- |
| 3 nov. 2026 | Règles de la direction globales : une règle IA touchait tout programme contenant le cours | Portée par programme (`programme` sur chaque règle) |
| 3 nov. 2026 | Préalables officiels impossibles à désactiver | Règle de la direction inactive sur le même lien |
| 3 nov. 2026 | Aucun plafond de crédits du programme ; cours avancés sans fin au mémoire | Total lu sur hec.ca, crédits réservés aux activités |

## Plan de remboursement, avec le travail produit

1. **Avant de vrais utilisateurs :** n° 7 et n° 8.
2. **Pendant la phase 2 :** n° 4 (relecture des blocs dans `/direction`, à côté des règles), n° 10 et n° 13 au passage.
3. **Avec la direction de la M. Sc. IA :** n° 5, n° 6 et la décision sur les préalables officiels, en une rencontre.
4. **À la prochaine collecte :** n° 1 et n° 2 (archiver chaque version), n° 11 si HEC donne son accord.
