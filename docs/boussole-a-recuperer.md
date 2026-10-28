# Boussole (Lamia) : ce qui vaut d'être récupéré dans l'interface de Gaël

Constat : Boussole est une maquette (données fictives dans `lib/data.ts`, aucun appel N8N). L'interface de Gaël est la seule branchée au workflow, avec un modèle de préférences structuré (critères impératifs, plages interdites) et la gestion des cas limites (questions manquantes, aucune solution, horaires simulés).

## À reprendre (par ordre de valeur)
1. Grille horaire hebdomadaire par scénario (`Schedule`, boussole/src/routes/index.tsx) : remplace le tableau de Gaël par une vue semaine. Adapter jour 0-4 -> `jour_iso` 1-7.
2. Comparaison des scénarios avec checklist d'exigences (`Compare` + `REQS`) : nécessite que N8N renvoie le statut de chaque exigence.
3. Fiche cours en modale avec justification et préalables (`CourseModal`) : nécessite un champ « pourquoi » par cours dans la sortie N8N.
4. Barres de score par axe (préférences, intérêts, progression, charge) : seulement si le workflow calcule ces scores ; ne pas les inventer côté interface.

## À ne pas reprendre
Données en dur (`COMPLETED`, `COURSES`, `SCENARIOS`, `PROGRAMS`), animation d'analyse factice (`PIPE`), saisie des préférences en texte libre.
