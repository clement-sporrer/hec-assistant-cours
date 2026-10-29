# Passation (28 oct. 2026)

Où en est le projet, ce qui reste à faire, et dans quel ordre. Le fonctionnement détaillé est dans le README.

## État au 28 oct. 2026

- **Moteur déterministe** côté serveur (`src/server/moteur/`). Il remplace N8N et le LLM. Filtres stricts, puis score additif, puis recherche exhaustive. Chaque cours proposé porte ses raisons.
- **Interface étudiant** (`/`) :
  - 3 étapes (dossier, semaine, envies) ;
  - import du relevé PDF ;
  - grille de disponibilités cliquable ;
  - résultats en onglets A, B, C avec un calendrier de la semaine.
- **Interface direction** (`/direction`) : préalables et concomitants modifiables en direct, protégés par un code et une session signée.
- **Données :**
  - un classeur Excel de travail (6 onglets), converti en JSON validé ;
  - les règles de la direction, stockées à part dans `data/regles/`.
- **Stack nettoyée :** sans Lovable, sans kit shadcn, 9 dépendances de production, serveur Node autonome.
- **Vérifié :** 47 tests, lint et typecheck propres, build OK, parcours testé en dev et sur le build de production.

## Ajouts du 29 oct. 2026

- **Programmes :** l'étudiant choisit M. Sc., D.E.S.S. ou microprogramme en intelligence d'affaires. Leurs blocs (relevés sur hec.ca le 29 oct.) sont dans `src/data/programmes.ts` ; `src/server/catalogue/vue-programme.ts` réduit le catalogue aux cours du programme. Le cours au choix du D.E.S.S. n'est pas planifié (avertissement affiché).
- **Thèmes d'intérêt :** en plus des 3 domaines, 14 thèmes par cours dans `src/data/etiquettes.ts`, attribués par l'équipe à partir des titres. À faire valider par la direction.
- **Cours à suivre absolument :** menu déroulant à l'étape « Vos envies » ; le moteur les place dans chaque scénario ou explique pourquoi c'est impossible.
- **Sans relevé :** un interrupteur remplace l'import par la liste de cours à cocher.

## À faire

### 1. Vérifications en attente (rapides, sans code)
- [ ] Tester l'interface soi-même (`bun run dev`, puis http://localhost:8080).
- [ ] Déposer un vrai relevé HEC anonymisé dans `data/raw/`, puis caler `src/server/releve/reconnaitre-cours.ts` dessus. Aujourd'hui la lecture n'est validée que sur un PDF fictif, et les cours échoués ne sont pas distingués des cours réussis.
- [ ] Ouvrir `data/clean/BD_cours_MSc_IA.xlsx` dans Excel une fois, pour confirmer qu'il s'ouvre sans message de réparation.
- [ ] Supprimer `.env.example` (variables N8N, plus utilisées) et les dossiers vides `n8n/workflows`, `src/components/assistant/formulaire`, `src/components/assistant/primitives`.
- [ ] Dans `/direction`, supprimer ou confirmer la règle de test « 60701 exige 20712 ».
- [ ] Faire valider par la direction du programme les règles et les blocs de crédits (onglet Points_ouverts du classeur).

### 2. Chat pour discuter des scénarios (prochaine fonctionnalité)

**But.** L'étudiant peut approfondir sans que l'écran se charge de justifications : « Pourquoi ce cours plutôt qu'un autre ? », « Et si je ne veux rien le vendredi ? », « Que se passe-t-il si je repousse 60105 ? ». Le chat explique et explore. Il ne décide jamais.

**Principe (décision de la séance 6, toujours valable).** Le LLM est une interface, le moteur reste le seul à décider.
- Pour **expliquer**, le LLM reçoit la requête, les scénarios, les raisons et les avertissements déjà calculés. Il reformule, il n'invente ni cours, ni horaire, ni règle.
- Pour **explorer**, le LLM traduit la demande en changement de préférences (outil `modifier_preferences`). Le moteur recalcule, et la réponse montre les nouveaux scénarios dans l'interface existante.
- Pour **comparer**, un outil `comparer_scenarios(a, b)` renvoie les différences calculées par le code. Le LLM les commente.

**Éléments à construire**
- [ ] `src/server/chat/` : contexte envoyé au modèle (requête, scénarios, raisons, règles applicables) et définition des outils, avec la validation zod des arguments.
- [ ] `src/lib/chat.functions.ts` : fonction serveur, clé d'API côté serveur seulement (`ANTHROPIC_API_KEY`), limite de messages par session, délai maximal.
- [ ] Composant de chat repliable sur l'écran de résultats, avec des questions suggérées : « Pourquoi ce scénario ? », « Comparer A et B ».
- [ ] Tests : outils appelés avec des arguments valides, refus des demandes hors sujet, aucune donnée de relevé envoyée au modèle.
- [ ] Choix du modèle : un modèle Claude récent, la version Haiku par défaut pour le coût, Sonnet si les explications manquent de finesse. Vérifier les prix et les identifiants au moment de coder.

**Garde-fous**
- Rien du relevé de notes n'est envoyé : seulement les codes de cours déjà cochés.
- Toute affirmation sur un cours vient d'un résultat du moteur ou du catalogue, jamais de la mémoire du modèle.
- Le chat est facultatif : l'application reste complète sans lui.

### 3. Pistes pour aller plus loin
- [ ] **Règles de la direction en SQLite** (`bun:sqlite` ou `node:sqlite`) au lieu du fichier JSON. On y gagne l'historique des modifications (qui, quand, avant, après), des écritures sûres avec plusieurs instances, et une base prête pour les comptes direction.
- [ ] **Hébergement :** choisir la cible (machine Node, Railway, Render, Fly). Le serveur actuel tourne avec `node .output/server/index.mjs` et a besoin d'un disque persistant pour les règles, sauf passage à SQLite sur un volume ou à une base gérée.
- [ ] **Police hébergée dans le projet** (Plus Jakarta Sans en woff2 dans `public/`) au lieu de Google Fonts : une requête externe en moins au chargement, et plus aucun appel tiers.
- [ ] **Passer zod en v4** : bundle client plus léger et validation plus rapide.
- [ ] **Comptes direction individuels** branchés sur l'authentification HEC, en remplacement du code partagé.
- [ ] **Analyse à l'échelle** (intérêts contre parcours, demande par cours) : seulement avec consentement, durée de conservation définie et accord de HEC, puisque cela suppose de stocker des données étudiantes.
- [ ] **Comparaison des scénarios** avec checklist d'exigences : le moteur doit d'abord renvoyer l'état de chaque bloc de crédits.

## Repères

- Lancer : `bun install`, `bun run catalogue`, `bun run dev`. Pour `/direction`, définir `DIRECTION_CODE` et `DIRECTION_SECRET`.
- Production : `bun run build`, puis `node .output/server/index.mjs`.
- Règles du projet : `CLAUDE.md` et `AGENTS.md`. Décisions de stack : la section « Décisions verrouillées » du README.
- Historique de la refonte : `docs/diagnostic-2026-10-28.md`.
