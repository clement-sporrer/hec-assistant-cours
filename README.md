# Credo : vos cours, dans le bon ordre

Credo aide un étudiant à composer sa prochaine session. Il dit ce qu'il a déjà fait et quand il est libre ; Credo lui propose jusqu'à trois horaires sans conflit, conformes aux règles de son programme. L'école, elle, voit quels cours ses étudiants vont demander, avant l'inscription.

Projet du cours TECH60711. Outil indépendant, non affilié à HEC Montréal, dont il lit les données publiques.

**L'essayer sans rien installer :** https://credo-assistant.vercel.app

## Ce que fait l'outil

| Pour qui                    | Adresse      | Ce qu'il obtient                                                                                                       |
| --------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| L'étudiant                  | `/`          | Son bilan de crédits, puis jusqu'à 3 horaires sans conflit, à partager, copier ou imprimer                             |
| La direction d'un programme | `/direction` | Les inscriptions réelles, la demande des étudiants, un rapport de session, et le réglage des règles et recommandations |

L'étudiant passe par trois étapes : **Dossier** (son programme et ses cours faits), **Semaine** (ses disponibilités), **Horaires** (les propositions).

## Installer et lancer

Compter cinq minutes. Il faut [Bun](https://bun.sh) 1.3.13 ou plus récent. Python 3 ne sert qu'aux tests et à la mise à jour des données.

1. Récupérer le dépôt et entrer dedans.

   ```sh
   git clone <adresse du dépôt> && cd hec-assistant-cours
   ```

2. Installer les dépendances.

   ```sh
   bun install
   ```

3. Lancer l'outil.

   ```sh
   bun run dev
   ```

4. Ouvrir http://localhost:8080. L'écran d'accueil demande un relevé de notes ou propose de continuer sans : l'outil fonctionne.

Les données sont déjà dans le dépôt (`data/`). Rien d'autre à préparer.

## Ouvrir l'espace direction en local

Sans réglage, `/direction` affiche « non configuré ». Deux variables suffisent.

1. Arrêter le serveur (Ctrl+C).
2. Dans le même terminal, choisir un code d'accès et créer une clé de signature.

   ```sh
   export DIRECTION_CODE="un-code-de-votre-choix"
   export DIRECTION_SECRET="$(openssl rand -hex 32)"
   ```

3. Relancer.

   ```sh
   bun run dev
   ```

4. Ouvrir http://localhost:8080/direction et saisir le code.

En local, les règles saisies s'écrivent dans `data/regles/`.

## Variables d'environnement

Aucune n'est nécessaire pour l'écran étudiant. Elles ne vont jamais dans le dépôt.

| Variable                              | Nécessaire pour          | Rôle                                                                                                                           |
| ------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `DIRECTION_CODE`                      | L'espace direction       | Code d'accès partagé de la direction                                                                                           |
| `DIRECTION_SECRET`                    | L'espace direction       | Clé de signature des sessions, 32 caractères au moins                                                                          |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | La production            | Base où vivent les règles et les traces anonymes. Sans elles, les règles vont dans un fichier et les traces restent en mémoire |
| `MISTRAL_API_KEY`                     | Le chat (facultatif)     | Active « Poser une question » sur l'écran des horaires. Sans elle, le bouton n'apparaît pas                                    |
| `MISTRAL_MODELE`                      | Le chat (facultatif)     | Modèle utilisé, `mistral-small-latest` par défaut                                                                              |
| `PORT`                                | Le serveur de production | Port d'écoute de `node .output/server/index.mjs`                                                                               |

Sur Vercel sans base Supabase, les règles s'écrivent dans `/tmp` et s'effacent au redémarrage. L'espace direction le signale.

## Vérifier avant de pousser

Trois commandes, dans cet ordre. Toutes doivent passer.

```sh
bun run lint
```

```sh
bun run typecheck
```

```sh
bun run test
```

```sh
bun run build
```

`bun run test` lance les tests de l'application, puis ceux des scripts Python. La même vérification tourne sur GitHub à chaque envoi (`.github/workflows/verification.yml`), avec en plus les migrations de la base rejouées sur une base vide.

## Mettre en ligne

1. Travailler sur une branche, jamais directement sur `main`.
2. Fusionner dans `main` et pousser : Vercel déploie tout seul.
3. Les variables d'environnement se règlent dans le tableau de bord de Vercel.
4. Une nouvelle table ou colonne passe par un fichier dans `supabase/migrations/`, appliqué avec `supabase db push`.

Pour lancer le serveur de production sur sa propre machine : `bun run build`, puis `node .output/server/index.mjs`.

L'historique publié ne se réécrit pas : ni `push --force`, ni `rebase`, ni `amend` sur un commit déjà poussé.

## Mettre à jour les données

Les données sont une photo de l'offre de cours publique, prise le 2 nov. 2026. Elles se régénèrent avec ces commandes.

| Commande                      | Ce qu'elle fait                                                                    |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `bun run nettoyer-bd`         | Nettoie le classeur Excel d'origine et produit le classeur de travail              |
| `bun run catalogue`           | Transforme le classeur de travail en `data/clean/catalogue.json`, lu par le moteur |
| `bun run hec-complet`         | Structure l'offre de cours de tous les programmes                                  |
| `bun run descriptions`        | Produit les descriptions publiques des cours                                       |
| `bun run mesurer-remplissage` | Recalcule le remplissage des groupes, chiffre du pitch                             |
| `bun run mesurer-programmes`  | Recalcule, par programme, les obligatoires offerts une seule session               |

Le détail de chaque source et de chaque script : `docs/donnees-du-moteur.md`. Ce qui a été vérifié et ce qui ne l'est pas : `docs/fiche-donnees.md`.

## Comment ça marche, en six étapes

1. **Les données.** L'offre de cours publique de l'école et les exigences de chaque programme sont rangées dans des fichiers (`data/clean/`). Rien n'est inventé : une donnée absente reste absente, et l'écran le dit.
2. **Le dossier.** L'étudiant dépose son relevé de notes ou répond à trois questions. Le relevé est lu puis oublié ; le dossier reste sur son appareil.
3. **Les filtres.** Le moteur retire ce qui est impossible : cours déjà faits, cours dont un préalable manque, plages où l'étudiant n'est pas disponible, langues qu'il n'a pas cochées. Ces limites ne se négocient jamais.
4. **La recherche.** Il essaie toutes les combinaisons de cours sans conflit d'horaire et les note : les obligatoires d'abord, puis les cours offerts une seule fois par an, en évitant les plages que l'étudiant préfère éviter.
5. **Les propositions.** Il garde les trois meilleurs horaires, et liste les autres cours qui entreraient aussi dans la semaine.
6. **Le retour à l'école.** Chaque recherche laisse une trace anonyme : programme, session, cours proposés. La direction y lit la demande, et ce qu'elle règle s'applique à la recherche suivante.

Même demande, même réponse : aucun modèle de langage ne choisit les cours. Le chat, facultatif, ne fait qu'expliquer l'horaire affiché. L'explication complète : `docs/fonctionnement.md`.

## Ce qui est construit avec quoi

| Couche             | Outil                                                 |
| ------------------ | ----------------------------------------------------- |
| Application        | TanStack Start 1.168 (React 19), TypeScript           |
| Style              | Tailwind CSS 4, une seule police servie par le site   |
| Moteur             | TypeScript côté serveur, sans dépendance              |
| Validation         | zod 3                                                 |
| Relevé de notes    | unpdf 1.8                                             |
| Base               | Supabase (Postgres), région Canada                    |
| Hébergement        | Vercel                                                |
| Tests              | vitest 4, `unittest` de Python                        |
| Scripts de données | Python 3, bibliothèque standard seulement             |
| Chat (facultatif)  | API de Mistral, appelée directement depuis le serveur |

Les versions exactes sont dans `package.json`. Pourquoi ces choix, et ce qui a été écarté : `docs/decisions.md`.

## Où trouver quoi dans le dépôt

| Dossier           | Contenu                                                                                    |
| ----------------- | ------------------------------------------------------------------------------------------ |
| `src/routes/`     | Les deux pages : `/` et `/direction`                                                       |
| `src/components/` | Ce qui s'affiche, sans logique de recommandation                                           |
| `src/server/`     | Tout ce qui décide : le moteur, les règles, les statistiques. Jamais chargé au navigateur  |
| `src/lib/`        | `fonctions/` : ce que l'écran appelle sur le serveur ; `texte/`, `affichage/`, `fichiers/`, `interaction/` : aides du navigateur |
| `src/domain/`     | Les types et les formats de données                                                        |
| `src/data/`       | Les textes et les constantes d'affichage                                                   |
| `src/test/`       | Les tests                                                                                  |
| `scripts/`        | La préparation des données : `catalogue/`, `collecte/`, `mesures/`, `interets/`, `tests/`  |
| `data/`           | Les données d'origine (`raw/`) et prêtes à lire (`clean/`)                                 |
| `supabase/`       | Les migrations de la base                                                                  |
| `docs/`           | Toute la documentation                                                                     |

## Pour aller plus loin

| Je veux savoir                              | Document                    |
| ------------------------------------------- | --------------------------- |
| Où en est le projet et quoi faire ensuite   | `docs/HANDOVER.md`          |
| Comment le moteur décide, en détail         | `docs/fonctionnement.md`    |
| D'où vient chaque donnée                    | `docs/donnees-du-moteur.md` |
| Ce qui a été décidé, et pourquoi            | `docs/decisions.md`         |
| Ce qui reste fragile                        | `docs/dette-technique.md`   |
| À qui s'adresse le produit et ses principes | `PRODUCT.md`                |
| Les couleurs, les formes, le mouvement      | `DESIGN.md`                 |
| Tout le reste                               | `docs/LISEZ-MOI.md`         |

## Les mots du projet

| Mot         | Sens                                                                                             |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Session     | Un trimestre : automne, hiver ou été                                                             |
| Groupe      | Une version d'un cours à un horaire donné. Un cours a souvent plusieurs groupes                  |
| Séance      | Un rendez-vous d'un groupe dans la semaine, par exemple mardi de 12 h à 15 h                     |
| Préalable   | Un cours à réussir avant d'en suivre un autre                                                    |
| Concomitant | Un cours à suivre avant ou en même temps qu'un autre                                             |
| Bloc        | Une partie du programme avec son nombre de crédits à atteindre : obligatoires, options, au choix |
| Horaire     | Une proposition complète pour la session : des cours, chacun avec son groupe, sans conflit       |
| Classeur    | Le fichier Excel de travail des programmes en intelligence d'affaires, source du catalogue       |
| Règle       | Un préalable ou un concomitant saisi par la direction dans `/direction`                          |
