# Assistant de choix de cours (HEC Montréal, TECH60711)

Deux interfaces sur un même moteur déterministe :
- **Étudiant** (`/`) : session visée, cheminement, cours déjà faits, indisponibilités, langues, intérêts. Le moteur renvoie jusqu'à 3 scénarios sans conflit d'horaire, chaque cours avec la raison de son choix.
- **Direction de programme** (`/direction`) : préalables et concomitants entre cours, modifiables en direct, appliqués immédiatement aux recherches des étudiants.

## Démarrer

```sh
bun install
bun run nettoyer-bd   # data/raw/BD_projet_intelligence_affaires.xlsx -> data/clean/BD_cours_MSc_IA.xlsx
bun run catalogue     # data/clean/BD_cours_MSc_IA.xlsx -> data/clean/catalogue.json
bun run dev           # http://localhost:8080
```

Production : `bun run build` puis `node .output/server/index.mjs` (serveur Node autonome, port via `PORT`).

L'export brut n'est pas dans le repo : le récupérer via le canal d'équipe et le placer dans `data/raw/`. Une fois le classeur propre généré, c'est lui qu'on édite ; `bun run nettoyer-bd` l'écraserait.

Espace direction : définir deux variables d'environnement avant `bun run dev`, sinon `/direction` affiche « non configuré ».

| Variable | Rôle |
| --- | --- |
| `DIRECTION_CODE` | Code d'accès partagé de la direction |
| `DIRECTION_SECRET` | Clé de signature des sessions, 32 caractères minimum (ex. `openssl rand -hex 32`) |

Vérifications : `bun run lint` · `bun run test` · `bun run build`

Aucune autre variable n'est nécessaire : le fichier `.env.example` hérité de l'époque N8N peut être supprimé.

## Trois couches de données, trois responsables

| Couche | Qui la modifie | Où | Contenu |
| --- | --- | --- | --- |
| Catalogue académique | Registraire, via le classeur | `data/clean/BD_cours_MSc_IA.xlsx` | Cours, horaires, blocs de crédits, parcours types |
| Règles du programme | Direction, via `/direction` | `data/regles/regles-programme.json` | Préalables, concomitants, actifs ou non |
| Profil et préférences | Étudiant, via `/` | Rien n'est stocké | Cheminement, cours faits, contraintes, intérêts |

Le catalogue décrit ce qui existe. Les règles disent ce que le programme impose en plus, et changent sans toucher au catalogue. L'étudiant ne voit les règles qu'à travers leur effet : un cours « pas encore accessible », avec la raison.

### Le classeur de travail

Une ligne par fait, en-têtes en français, cellule vide = inconnu.

| Onglet | Une ligne = | Sert à |
| --- | --- | --- |
| Lisez-moi | une rubrique | Version du programme, valeurs permises, mode d'emploi |
| Cours | un cours du programme | Catégorie, cheminement, domaine, langue, variante linguistique |
| Horaires | une séance d'un groupe | Jours et heures par session, pour détecter les conflits |
| Blocs | un bloc de crédits | Fermer un bloc déjà rempli (ex. 3 crédits d'options en mémoire) |
| Parcours_types | un cours conseillé à un trimestre | Affiché à l'étudiant comme repère, sans effet sur le choix |
| Points_ouverts | une limite connue | Liste à lever avec la direction ; le moteur ne la lit pas |

L'export brut (33 onglets) reste l'archive. Le nettoyage garde la version 2025-2026 du programme seulement et retire les tables vides, les tables de traçabilité et les doublons de la version 2024-2025.

### Les règles de la direction

| Type | Effet sur l'étudiant |
| --- | --- |
| Préalable | Le cours n'est pas proposé tant que le cours requis n'est pas réussi. Il apparaît dans « Pas encore accessibles » avec la raison. |
| Concomitant | Le cours n'est proposé que si le cours requis est déjà réussi ou dans le même scénario. |

Chaque règle peut viser tous les étudiants ou seulement ceux dont l'admission exige le cours 20712. Elle vaut aussi pour la variante linguistique du cours. Une règle désactivée reste listée sans s'appliquer. Les règles sont relues à chaque recherche : une modification s'applique à la suivante.

## Comment le moteur décide

1. **Session.** Si l'horaire de la session visée n'est pas publié, il est repris de la dernière session de même saison (Hiver 2027 reprend Hiver 2026), et c'est affiché.
2. **Admissibilité selon le catalogue.** Restent les cours du cheminement non encore faits ; une variante française ou anglaise compte comme faite. Sont exclus les activités de recherche, les cours retirés pour les cohortes A2025 et suivantes et les blocs déjà remplis. Le cours de préparation 20712 n'entre que si l'admission l'exige.
3. **Règles de la direction.** Les préalables manquants retirent des cours ; les concomitants deviennent une contrainte de scénario.
4. **Contraintes strictes de l'étudiant.** Aucun cours sur une case « indisponible ». Aucun cours dans une langue non cochée. Si des domaines sont marqués obligatoires, chaque scénario en contient au moins un. Si un nombre de cours obligatoires est fixé, chaque scénario en contient exactement ce nombre.
5. **Score.** Il ne départage que ce qui reste permis :

   | Critère | Effet | Pourquoi |
   | --- | --- | --- |
   | Catégorie | préparation exigée 110, obligatoire de spécialisation 100, obligatoire du programme 80, option 40, avancé 30, au choix 20 | La condition d'admission d'abord, puis ce qui fait avancer le diplôme |
   | Offert une seule saison | +40 si le cours n'a été vu qu'à la saison visée dans les horaires 2024-2026 | Le reporter, c'est attendre un an (ex. 60105, obligatoire, seulement l'hiver) |
   | Domaine d'intérêt | +25, ou +100 si la priorité est « explorer mes intérêts » | L'étudiant choisit entre avancer ses obligatoires et explorer |
   | Créneau à éviter | −30 si un groupe tombe sur une case « à éviter » (signalé sous le cours) | Préférence : évitée si une autre option existe, jamais bloquante |

6. **Recherche.** Toutes les combinaisons du nombre de cours demandé, sans chevauchement, sans les deux variantes d'un même cours, dans les plafonds de blocs. Les 3 meilleures dont les ensembles de cours diffèrent deviennent les scénarios. S'il n'y en a aucune, le moteur dit ce qui bloque et ne propose que les assouplissements qui donnent un résultat. Il n'assouplit jamais une indisponibilité ni une règle de la direction.

La recommandation des professeurs (parcours type) s'affiche à côté des scénarios, avec les cours déjà faits cochés. Elle guide l'étudiant sans modifier le choix.

Pourquoi si peu de critères dans le score : tout ce qui est une exigence (indisponibilité, langue, règle de la direction, nombre d'obligatoires, domaine obligatoire) est un filtre, pas des points. Le score ne départage que les horaires déjà valides, avec 4 critères que l'étudiant comprend en lisant les raisons affichées.

## L'expérience étudiant

1. **Votre dossier** : session, cheminement, import du relevé PDF (coche les cours reconnus, rien n'est conservé) ou cases à cocher (obligatoires visibles, options repliées, une ligne par cours), saison d'entrée, préparation 20712.
2. **Votre semaine** : nombre de cours (et combien d'obligatoires), puis une grille lundi-vendredi sur les 4 créneaux HEC. Un clic = à éviter, deux clics = indisponible.
3. **Vos envies** : domaines, priorité, langues.

Résultats : 3 onglets A, B, C résumés par leurs jours de présence, un calendrier de la semaine (une couleur par cours), la liste des cours avec leurs raisons, la recommandation du programme, une seule ligne sur ce qui reste à confirmer dans HEC en ligne.

Les poids sont dans `src/server/moteur/evaluation.ts`, un test par règle dans `src/test/moteur/`.

### Pourquoi ce modèle

- **Explicable.** Chaque cours proposé porte les raisons de son choix ; chaque cours écarté par une règle porte la règle. Un étudiant ou la direction peut contester une règle précise, pas une boîte noire.
- **Optimal sur ce qu'il sait.** La recherche est exhaustive : aucune combinaison valide n'est oubliée. Sur le vrai catalogue, 6 cours se calculent en moins de 2 s (testé).
- **Reproductible et testable.** Même entrée, même sortie. Chaque règle a son test.
- **Sans coût ni dépendance externe.** Pas d'appel à un LLM, pas de serveur N8N, pas de tunnel.
- **Honnête sur ses limites.** Aucune donnée inventée ; les hypothèses sont affichées à l'étudiant.

Écartés : un LLM qui décide (non reproductible, peut inventer un cours ou un horaire, coût par requête), un modèle appris (aucun historique étudiant pour l'entraîner), un solveur d'optimisation (surdimensionné pour cette taille et moins lisible qu'un score additif).

## Décisions verrouillées (28 oct. 2026)

Ne rien changer ici sans mettre cette section à jour d'abord.

| Couche | Choix | Raison | Écarté |
| --- | --- | --- | --- |
| Application | TanStack Start 1.168, React 19, Tailwind 4, config Vite explicite (`vite.config.ts`, 4 plugins) | Base existante, SSR et fonctions serveur typées dans un seul projet | Réécriture dans un autre framework ; surcouche Lovable (retirée le 28 oct. 2026) ; kit shadcn (45 composants inutilisés, retiré) |
| Hébergement | Nitro, preset `node-server` : `node .output/server/index.mjs` | Tourne sur toute machine ou PaaS Node, garde un disque pour les règles | Cloudflare Workers (pas de disque persistant pour le dépôt de règles) |
| Relevé de notes | `unpdf` 1.8.1 (extraction du texte PDF), codes reconnus contre le catalogue | Le PDF du dossier étudiant contient du texte : lecture exacte, locale, en millisecondes | OCR (inutile sur un PDF texte, plus lent) ; LLM ou service tiers (envoi de notes hors de l'école) |
| Moteur | TypeScript pur côté serveur (`src/server/moteur/`), filtres stricts + score additif + recherche exhaustive | Voir « Pourquoi ce modèle » | N8N, LLM décideur, solveur LP/CP |
| Catalogue | Classeur XLSX (6 onglets) → JSON par `scripts/`, Python bibliothèque standard, validé par zod | Éditable dans Excel, aucune dépendance, contrat typé | Export brut de 33 onglets ; paquet `xlsx` de npm (non maintenu) |
| Règles du programme | Fichier JSON serveur (`data/regles/`), écriture atomique, validé par zod | Suffit en local et pour la démo, sans service externe | Règles dans le catalogue (elles changent à un autre rythme) ; base de données (à décider pour l'hébergement) |
| Accès direction | Code partagé + session signée HMAC dans un cookie httpOnly de 8 h, 5 essais par 15 min | Minimum sûr pour un prototype | Comptes individuels (à brancher sur l'authentification HEC plus tard) |
| Données hors git | `data/` ignoré ; le catalogue est intégré au bundle serveur s'il existe au build | Pas de données HEC sur GitHub tant que l'équipe ne l'a pas décidé | Commit du catalogue (à trancher) |
| Tests | Vitest, environnement node | Les tests portent sur la logique ; aucun DOM à simuler | jsdom et Testing Library (retirés) |
| Paquets | bun, versions de `bun.lock` | Seul gestionnaire qui installe correctement ce projet | npm |

## Limites connues

- Horaires connus jusqu'à l'été 2026 ; les sessions 2027 sont simulées.
- Crédits par cours absents (3 supposés pour les plafonds de blocs).
- Préalables officiels absents de la BD : la direction doit les saisir dans `/direction`.
- Numéros de groupe provisoires, aucune capacité ni place disponible.
- Domaines d'intérêt limités aux 3 domaines du catalogue, faute de syllabus.
- Modalité (présentiel, en ligne) et lieu absents : non proposés comme critères.
- Lecture du relevé validée sur un PDF fictif seulement : à confirmer sur un vrai relevé HEC (les cours échoués ne sont pas encore distingués).
- Les règles sont dans un fichier local : un hébergement sans disque persistant demandera une base ou un stockage clé-valeur.
