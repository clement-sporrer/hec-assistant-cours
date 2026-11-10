# Boussole (Lamia) : ce qui vaut d'être récupéré dans l'interface de Gaël

Constat : Boussole est une maquette (données fictives dans `lib/data.ts`, aucun appel N8N). L'interface de Gaël est la seule branchée au workflow, avec un modèle de préférences structuré (critères impératifs, plages interdites) et la gestion des cas limites (questions manquantes, aucune solution, horaires simulés).

## À reprendre (par ordre de valeur)
1. Grille horaire hebdomadaire par scénario (`Schedule`, boussole/src/routes/index.tsx) : remplace le tableau de Gaël par une vue semaine. Adapter jour 0-4 -> `jour_iso` 1-7.
2. Comparaison des scénarios avec checklist d'exigences (`Compare` + `REQS`) : le moteur doit d'abord renvoyer le statut de chaque bloc de crédits.
3. Fiche cours en modale avec justification (`CourseModal`) : le moteur renvoie déjà `raisons` par cours ; les préalables manquent dans la BD (point qualité Q002).
4. Barres de score par axe (préférences, intérêts, progression, charge) : à exposer depuis le moteur (il calcule déjà ces composantes), jamais calculées côté interface.

Mise à jour du 28 oct. 2026 : N8N est remplacé par le moteur serveur (`src/server/moteur/`), voir `docs/historique/diagnostic-2026-10-28.md`.

## À ne pas reprendre
Données en dur (`COMPLETED`, `COURSES`, `SCENARIOS`, `PROGRAMS`), animation d'analyse factice (`PIPE`), saisie des préférences en texte libre.

Mise à jour du 28 oct. 2026 : le prototype a été retiré du repo (il reste dans l'historique git, commit fd61040). Repris : grille horaire hebdomadaire et vue calendrier. Non repris : comparaison avec checklist d'exigences, fiche cours en modale, barres de score.
