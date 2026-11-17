# hec-assistant-cours

Assistant de recommandation de cours pour les étudiants de la M. Sc. en intelligence d'affaires de HEC Montréal (projet de cours TECH60711). Deux interfaces : l'étudiant (`/`) reçoit jusqu'à 3 scénarios sans conflit d'horaire, chacun avec ses raisons ; la direction de programme (`/direction`) gère en direct les préalables et concomitants. Un moteur déterministe côté serveur applique catalogue, règles de la direction et contraintes de l'étudiant.

@AGENTS.md

## Structure

- `scripts/` : Python, bibliothèque standard seulement.
  - `nettoyer_bd.py` : export brut (`data/raw/`, 33 onglets) vers le classeur de travail `data/clean/BD_cours_MSc_IA.xlsx` (6 onglets).
  - `extraire_hec_ca.py` : lit les fiches de cours et pages de programmes publiques de hec.ca (`data/raw/hec-ca/`).
  - `structurer_hec_ca.py` et `structurer_hec_enligne_complet.py` : extraction complète (tous programmes, tous cycles) vers `data/clean/programmes-hec.json` et `data/clean/hec-enligne-complet.json`.
  - `relier_hec.py` : relie programmes, cours et groupes dans `data/clean/referentiel-hec.json`, base pour étendre l'outil à d'autres programmes.
  - `construire_officiel_ia.py` : en tire `data/clean/officiel-ia.json` (programmes IA), appliqué au catalogue au chargement. Les préalables officiels y sont seulement proposés à la direction.
  - `construire_programmes.py` : un catalogue par programme de HEC (`data/clean/programmes/`, 153 fichiers et `index.json`), chargé à la demande. Lecture partagée des exigences et des groupes dans `officiel/`.
  - `importer_catalogue.py` : classeur de travail vers `data/clean/catalogue.json`, lu par le moteur.
  - `construire_descriptions.py` : descriptions publiques des cours vers `data/clean/descriptions-cours.json`, pour la fiche ouverte au clic sur un cours.
  - `mesurer_programmes.py` : par programme, obligatoires offerts une seule session et obligatoires saturés (`docs/pitch/programmes-fenetres-goulots.md`).
  - `mesurer_remplissage.py` : remplissage des groupes d'une session d'après la photo de HEC en ligne (chiffres du pitch).
  - `classeur/` : lecture et écriture XLSX.
- `src/domain/` : types et schémas zod partagés (catalogue, profil, préférences, contrat requête/réponse).
- `src/data/` : constantes et libellés d'affichage.
- `src/server/` : code serveur uniquement (import interdit côté client par TanStack Start).
  - `catalogue/` : chargement et validation du catalogue, référentiel exposé à l'interface.
    - `programmes/` : programmes officiels hors intelligence d'affaires, chargés un par un, découpés au parcours de l'étudiant (`catalogue-etudiant.server.ts` choisit entre classeur et programme officiel).
  - `moteur/` : sessions et horaires, admissibilité, règles de la direction, progression (rareté, parcours affiché), évaluation, options, recherche, orchestration, autres cours possibles (`autres-cours.ts`).
  - `regles/` : dépôt des règles de la direction ; table Supabase en production (`supabase/migrations/`), `data/regles/regles-programme.json` en local. `regles-officielles.ts` : préalables publiés par HEC, appliqués d'office s'ils sont sans ambiguïté.
  - `direction/` : session de la direction (code + cookie signé).
  - `horaires/` : lecture de l'export CSV de HEC, aperçu, dépôt des horaires importés et fusion avec le catalogue. Sans écran depuis le 10 nov. (dette n° 22).
  - `statistiques/` : trace anonyme de chaque recherche, dépôt (12 mois) et agrégation du tableau de bord ; `remplissage.ts` : inscriptions réelles par cours, par programme et pour l'école, d'après les places publiées ; `contexte-rapport.server.ts` : places et titres du programme d'un rapport de session.
- `src/lib/direction.functions.ts`, `conseils.functions.ts`, `remplissage.functions.ts` : fonctions serveur de la direction ; chacune vérifie la session.
- `src/components/direction/` et `src/routes/direction.tsx` : interface direction. Vue d'ensemble en constats (`Synthese*.tsx`, sommes dans `src/lib/synthese-direction.ts`, hypothèses de montant dans `src/data/hypotheses-gain.ts`), portée école ou programme commune (`PorteeDirection.tsx`).
- Catalogue (classeur) et règles du programme (direction) sont séparés : ne jamais remettre de préalable dans le classeur.
- `src/lib/*.functions.ts` : seuls points d'entrée serveur appelés par l'interface (recommandation, relevé, direction).
- `src/server/releve/` : lecture du relevé PDF (`unpdf`), reconnaissance des codes de cours, du programme et de l'année d'admission (`reconnaitre-dossier.ts`). Rien n'est stocké.
- `src/domain/chat.ts`, `src/server/chat/`, `src/lib/chat.functions.ts`, `src/components/assistant/chat/` : chat facultatif sur l'horaire affiché (API de Mistral, clé `MISTRAL_API_KEY`). Il reçoit la question et les cours affichés, jamais le dossier ; il explique, il ne choisit rien.
- `src/lib/image-horaire.ts` et `src/lib/partage.ts` : image SVG d'un scénario et liens d'envoi, mise en forme seulement.
- `src/components/assistant/` : présentation seulement.
  - `etapes/` : l'écran « Votre semaine » (session, nombre de cours, grille), « Affiner » (précisions, envies) et brouillon du formulaire.
  - `partage/` : partager l'horaire (image et lien), distinct de l'impression.
  - `champs/` : contrôles réutilisables (choix segmenté, compteur, interrupteur, grille de la semaine, cours faits).
  - `resultats/` : onglets de scénarios, calendrier hebdomadaire, liste des cours, recommandation du programme.
  - `etat/` : attente et erreurs.
- `src/data/creneaux.ts` : les 4 créneaux HEC et les jours ouvrés de la grille.
- `src/lib/scenario-affichage.ts` : comptes d'affichage d'un scénario (jours, soirs), aucune décision.
- `src/lib/securite/` et `src/start.ts` : limite de requêtes par adresse sur les fonctions serveur, CSP avec nonce.
- `src/data/themes.ts` et `src/lib/theme.ts` : couleurs par école (marque blanche), essai par `?theme=`.
- `supabase/rejouer-migrations.sh` et `.github/workflows/verification.yml` : lint, tests, build et migrations rejouées sur une base vide à chaque push.
- `src/hooks/` : état et appels serveur des écrans (recherche, import du relevé, espace direction).
- `src/test/` : tests du moteur (fixture fictive + catalogue réel s'il est présent), du relevé et du routage. Environnement node, pas de DOM simulé.
- `PRODUCT.md` (vérité produit) et `DESIGN.md` (couleurs, polices, formes, signe) : à lire avant tout travail d'interface. `docs/marque/` : références, marqueurs d'IA à éviter, identité, maquettes, logos.
- `docs/` : index dans `docs/LISEZ-MOI.md`. `HANDOVER.md` (état et suite), `fiche-donnees.md`, `dette-technique.md` (à tenir à jour à chaque décision qui crée ou retire une dette), `adr/` (décisions d'architecture), `pitch/` (chiffres et deck), `one-pagers/`, `produit/` (spec, plan, recherche client), `historique/` (notes datées, plus à jour).
- `data/` : BD Excel, catalogue généré et règles de départ, versionnés pour le MVP (aucune donnée d'étudiant, PDF ignorés).

## Commandes

`bun install` · `bun run nettoyer-bd` · `bun run catalogue` · `bun run dev` · `bun run build` puis `node .output/server/index.mjs` · `bun run lint` · `bun run test`

## Règles

- Aucune logique de recommandation dans le navigateur : tout vient du moteur serveur (`src/server/moteur/`).
- Le moteur n'invente rien : une donnée absente de la BD reste null et l'interface le dit. Toute hypothèse (crédits présumés, horaire repris d'une session antérieure) est nommée dans une constante et affichée en avertissement.
- Chaque choix du moteur porte sa raison ; pas de LLM dans la décision. Le chat n'envoie au modèle ni le dossier ni le relevé, et rien n'y est journalisé.
- Toute nouvelle règle du moteur arrive avec son test.
- Indisponibilités, langues non cochées et règles de la direction sont des filtres stricts, jamais assouplis ni transformés en pénalité.
- Toute fonction serveur de la direction vérifie la session dans son handler.
- Ne pas réécrire l'historique git publié (pas de force push, rebase, amend, squash).
- Un relevé de notes est lu en mémoire puis oublié : jamais stocké, jamais journalisé.
- Ne jamais commiter de données d'étudiants. Repo privé.

## Prochaines étapes

Voir `docs/HANDOVER.md` (à faire, pistes) et le README (décisions verrouillées).
