# hec-assistant-cours

Credo : outil de composition d'horaire pour les étudiants de HEC Montréal (153 programmes), projet du cours TECH60711. L'étudiant (`/`) reçoit jusqu'à 3 horaires sans conflit ; la direction (`/direction`) lit les inscriptions et règle préalables et recommandations. Un moteur déterministe côté serveur décide.

@AGENTS.md

## Ce que le code ne dit pas

- Code, commentaires, commits et documents en français : convention du dépôt, elle prime sur une règle globale contraire.
- Catalogue (classeur) et règles du programme (direction) sont séparés : ne jamais remettre de préalable dans le classeur.
- `PRODUCT.md` (vérité produit) et `DESIGN.md` (couleurs, formes, mouvement) : à lire avant tout travail d'interface.
- `docs/dette-technique.md` : à tenir à jour à chaque décision qui crée ou retire une dette.
- Le planificateur (`src/server/moteur/plan/`) et l'import CSV (`src/server/horaires/`) ne sont plus à l'écran : dettes n° 18 et 22, gardés exprès.
- Ce que produit chaque script de `scripts/` : `docs/donnees-du-moteur.md`. Commandes : `package.json`.
- Index des documents : `docs/LISEZ-MOI.md`. État et suite : `docs/HANDOVER.md`. Décisions verrouillées : `docs/decisions.md`. Installer et lancer : README.
