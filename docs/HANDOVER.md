# Passation (mise à jour le 16 nov. 2026)

Où en est le projet et ce qui reste à faire. Fonctionnement et décisions : README. Index des documents : `docs/LISEZ-MOI.md`.

## État

- **Production** : https://credo-assistant.vercel.app, déployée par Vercel à chaque push sur `main`. Base Supabase, région Canada.
- **Étudiant** (`/`) :
  - relevé PDF en première question : programme, année d'admission et cours faits lus d'un coup ; sinon trois questions ;
  - bilan : crédits faits et restants, et en tête les obligatoires offerts une seule saison par an ;
  - préparation d'une session sur un écran : session, nombre de cours, semaine (libre, à éviter, indisponible), puis « Affiner » ;
  - jusqu'à 3 horaires sans conflit, une raison par cours, alerte « le reporter, c'est attendre un an » ;
  - partager (image et lien), copier la liste, imprimer ; « C'est mon choix », compté de façon anonyme ;
  - 153 programmes ; dossier gardé sur l'appareil seulement.
- **Direction** (`/direction`) :
  - inscriptions réelles : toute l'école, puis un programme, puis ses cours (complets, sous la moitié) ;
  - demande des étudiants ; rapport de session pour chacun des 153 programmes (demande face aux places, groupes complets) ;
  - recommandations publiées aux étudiants ; règles du programme.
- **Données** : photo du 2 nov. 2026 de HEC en ligne et de hec.ca (`docs/fiche-donnees.md`).
- **Vérifié le 10 nov.** : lint, typecheck, build, tests du moteur et des scripts ; parcours étudiant et direction passés dans le navigateur.

## À faire, par ordre de valeur

1. **Faire composer leur hiver à 30 à 50 étudiants d'un même programme.** C'est ce qui remplit « Demande des étudiants » et le rapport de session, et donne la seule donnée que l'école n'a pas.
2. **Obtenir les réponses de HEC** : demandes au registrariat par session, diplomation en 2 ans, délai d'ouverture d'un groupe (`docs/produit/recherche-client-universite-2026-11-02.md`).
3. **Contrôle à la main de 15 groupes** dans HEC en ligne (`docs/fiche-donnees.md`).
4. **Sondage de temps** auprès des étudiants : temps pour bâtir un horaire sans l'outil.
5. **Chat sur l'horaire** (16 nov.) : écrit, testé, éteint tant que `MISTRAL_API_KEY` n'est pas posée dans Vercel. À faire : créer la clé, l'ajouter, poser une vraie question en production. Il ne traduit pas encore une demande en préférences (« rien le vendredi ») : il répond seulement.
6. **Parcours étudiant recomposé le 16 nov.** (`DESIGN.md`, « La semaine, pièce maîtresse ») : calendrier cadré sur les cours, limites de l'étudiant visibles dans la semaine, raison écrite par cours, action fixée en bas, écran « Votre semaine ». Espace direction recomposé le même jour : vue d'ensemble en constats, menu Lire puis Régler, portée école ou programme commune (`DESIGN.md`, « Espace direction »). Reste : l'intérieur des sections demande, rapport, recommandations et règles, et vérifier à la main le signalement de cases « cours faits » perdues en allant au bilan (vu par un examen automatisé, non reproduit).
7. **Identité visuelle** : direction « L'essentiel » appliquée le 16 nov. (`DESIGN.md`), police servie par le site, logo en courbes, thème par école (`?theme=bordeaux`). Reste le deck.
8. **Relevés d'autres cycles** (B.A.A., certificat) : un seul relevé réel, de M. Sc., a servi de modèle.
9. Rendu imprimé d'un horaire : mise en page vérifiée le 16 nov. avec les règles d'impression (une page lettre) ; reste un essai sur une vraie imprimante.

Dette technique : `docs/dette-technique.md`.

## À savoir

- La collecte est une photo : places et enseignants changent. La relancer à chaque publication d'horaire.
- Le collecteur de HEC en ligne n'est pas dans le dépôt : seuls sa méthode et ses résultats y sont.
- Un groupe en liste d'attente publie les places de sa liste : il est complet, pas vide.
- Les plans de cours ne sont pas collectés.
- Le dossier `n8n/`, vide et hors du dépôt, peut être supprimé à la main.

## Repères

- Lancer : `bun install`, `bun run dev`. Pour `/direction` en local : `DIRECTION_CODE` et `DIRECTION_SECRET`.
- Régénérer les données : `bun run catalogue`, `bun run hec-complet`.
- Mesures du pitch : `bun run mesurer-remplissage`, `bun run mesurer-programmes`.
- Règles du projet : `CLAUDE.md` et `AGENTS.md`.
