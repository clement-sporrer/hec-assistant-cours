# Bilan de la dette et plan de remise au propre, 23 nov. 2026

Audit fait dans le code, pas recopié du registre (`dette-technique.md`), qui n'est pas modifié ici.

## État mesuré

- **Taille** : 16 700 lignes de code de production (src et scripts), 5 100 lignes de tests. Aucun fichier au-dessus de 310 lignes.
- **Vérifications** : typecheck et lint passent, 436 tests Vitest et 35 tests Python verts.
- **Code mort** : il se résume aux deux modules retirés de l'écran mais gardés exprès, n° 18 (planificateur) et n° 22 (import CSV). Ils pèsent environ 1 050 lignes, tests compris. Un seul hook n'est importé nulle part (`src/hooks/use-plan.ts`). 108 exports ne servent que dans leur propre fichier : le mot `export` est en trop.
- **Rangement** : 8 dossiers dépassent 8 fichiers à plat. Les pires : `src/lib` (30), `src/hooks` (18), `src/components/assistant/resultats` (16).
- **Commentaires** : environ 6 % des lignes. La plupart disent le pourquoi, une passe suffit pour retirer ceux qui répètent le code.
- **Dettes réglées** : toutes revérifiées, aucune n'est revenue (CSP, migrations rejouées, portée des règles, `Cours.domaine`, etc.).

## Les dettes, une par une

| N° | Dette | État vérifié | Ce qui la règle |
| --- | --- | --- | --- |
| 18 | Planificateur hors écran | Ouverte | Suppression (phase 1) |
| 15, 16, 17 | Plan glouton, budget des reports, session vide du plan | Ouvertes | Disparaissent avec le n° 18 |
| 22 | Import CSV hors écran, table `horaires_importes` lue à chaque recherche | Ouverte | Suppression (phase 1), un aller-retour Supabase en moins par recherche |
| A | Typecheck et lint cassés dans la copie de travail | Réglée le 23 nov. par la session de ménage | |
| B | Cases « cours faits » peut-être perdues en allant au bilan | Signalée, jamais reproduite | Reproduire, corriger avec un test (phase 3) |
| C | `resultats/` à 16 fichiers à plat | Ouverte | Rangement (phase 2) |
| D | Portée de `/direction` perdue au retour | Ouverte (`EspaceDirection.tsx:32-33`) | Portée dans l'URL (phase 3) |
| 7 | Relevé : un échec compte comme réussi | Ouverte (`reconnaitre-cours.ts` ne lit que les codes) | Lire la note du relevé, test sur le relevé anonyme (phase 3) |
| 9 | Écriture des règles en remplacement complet | Ouverte, à nuancer : une file sérialise une instance, pas deux | Contrôle de version à l'écriture (phase 3) |
| 20 | Recherche lexicale plutôt que dense | Choix tranché par l'ADR-002, pas une dette | Sortir du registre |
| 8 | Code de direction partagé, limite en mémoire | Ouverte | Authentification de l'école : hors projet de cours |
| 1, 2, 5, 6, 11 | Versions de programme, collecte manuelle | Ouvertes | Dépendent de HEC et des directions, pas du code |
| 4, 21 | Natures de blocs et familles non relues | Ouvertes | Relecture par les directions, pas du code |

## Plan

Chaque phase se fait sur sa propre branche, avec un commit par étape. Une phase se ferme quand typecheck, lint, tests et build passent, et que le parcours étudiant et `/direction` ont été testés dans le navigateur.

**Phase 0, prérequis.** Commiter et fusionner le travail en cours de la branche `menage-scripts`, puis partir de `main` à jour, dans un worktree à part.

**Phase 1, supprimer le code mort.** Règle 5 dettes (15, 16, 17, 18, 22) et environ 1 050 lignes.
- Planificateur : `src/server/moteur/plan/`, `obtenirPlan`, `usePlan`, `phraseFin`, `src/domain/plan.ts` et leurs tests.
- Import CSV : `src/server/horaires/`, `src/data/horaires-exemple.ts`, la fusion dans `catalogue-actuel.server.ts`, ses tests, et une migration qui supprime la table `horaires_importes`.
- Mettre à jour `CLAUDE.md`, `decisions.md` et `donnees-du-moteur.md`, qui les disent gardés exprès. Git garde l'historique pour les retrouver.

**Phase 2, simplifier et ranger.** Aucun changement de comportement, les tests restent tels quels.
- Retirer les 108 `export` inutiles.
- Découper les dossiers à plat par sous-domaine : `src/lib` (fonctions serveur, affichage, fichiers), `src/hooks`, `resultats/` (calendrier, scénarios, fiche et chat).
- Passer `/simplify` dossier par dossier : doublons, abstractions sans second usage, commentaires qui répètent le code.

**Phase 3, corriger les défauts.** Chaque correction arrive avec le test qui l'aurait attrapée.
- B : reproduire dans le navigateur, puis corriger.
- D : école ou programme et session passent dans l'URL de `/direction`.
- 7 : les cours échoués ne comptent plus comme faits.
- 9 : une règle écrite sur une version périmée est refusée au lieu d'écraser.

**Phase 4, documentation.** Réécrire le registre avec les seules dettes restantes (1, 2, 4, 5, 6, 8, 11, 21), sortir le n° 20 vers `decisions.md`, mettre à jour `HANDOVER.md`. Supprimer ce bilan une fois le registre à jour.

## Ce qui reste après le plan

Huit dettes, aucune dans le code lui-même : elles attendent HEC (données, authentification) ou les directions (relectures).
