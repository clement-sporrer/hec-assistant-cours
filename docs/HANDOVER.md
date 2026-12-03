# Passation (mise à jour le 24 nov. 2026)

Où en est le projet et ce qui reste à faire. Installer et lancer : README. Fonctionnement : `docs/fonctionnement.md`. Décisions : `docs/decisions.md`. Index des documents : `docs/LISEZ-MOI.md`.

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
  - vue d'ensemble en constats chiffrés, pour l'école ou un programme ;
  - inscriptions réelles : toute l'école, puis un programme, puis ses cours (complets, sous la moitié) ;
  - demande des étudiants ; rapport de session pour chacun des 153 programmes (demande face aux places, groupes complets) ;
  - recommandations publiées aux étudiants ; règles du programme.
- **Données** : photo du 2 nov. 2026 de HEC en ligne et de hec.ca (`docs/fiche-donnees.md`).
- **Vérifié le 16 nov.** : lint, typecheck, build, tests du moteur et des scripts ; parcours étudiant passé de bout en bout en production, direction en local.

## À faire, par ordre de valeur

1. **Faire composer leur hiver à 30 à 50 étudiants d'un même programme.** C'est ce qui remplit « Demande des étudiants » et le rapport de session, et donne la seule donnée que l'école n'a pas.
2. **Obtenir les réponses de HEC** : demandes au registrariat par session, diplomation en 2 ans, délai d'ouverture d'un groupe (`docs/produit/recherche-client-universite-2026-11-02.md`).
3. **Contrôle à la main de 15 groupes** dans HEC en ligne (`docs/fiche-donnees.md`).
4. **Sondage de temps** auprès des étudiants : temps pour bâtir un horaire sans l'outil.
5. **Chat sur l'horaire** : en service en production depuis le 3 déc. (`MISTRAL_API_KEY` posée dans Vercel, deux questions vérifiées). Le compte Mistral est au plan Free : l'API n'y marche qu'avec le paiement à l'usage activé (Subscription, « API Pay-As-You-Go »), sinon chaque appel répond 429. Le plan inclut 10 $ d'API par mois. Il ne traduit pas encore une demande en préférences (« rien le vendredi ») : il répond seulement.
6. **Parcours étudiant recomposé le 16 nov.** (`DESIGN.md`, « La semaine, pièce maîtresse ») : calendrier cadré sur les cours, limites de l'étudiant visibles dans la semaine, raison écrite par cours, action fixée en bas, écran « Votre semaine ». Espace direction recomposé le même jour : vue d'ensemble en constats, menu Lire puis Régler, portée école ou programme commune (`DESIGN.md`, « Espace direction »). Reste : l'intérieur des sections demande, rapport, recommandations et règles, et vérifier à la main le signalement de cases « cours faits » perdues en allant au bilan (vu par un examen automatisé, non reproduit).
7. **Identité visuelle** : direction « L'essentiel » appliquée le 16 nov. (`DESIGN.md`), police servie par le site, logo en courbes, thème par école (`?theme=bordeaux`). Reste le deck.
8. **Relevés d'autres cycles** (B.A.A., certificat) : un seul relevé réel, de M. Sc., a servi de modèle.
9. Rendu imprimé d'un horaire : mise en page vérifiée le 16 nov. avec les règles d'impression (une page lettre) ; reste un essai sur une vraie imprimante.

Dette technique : `docs/dette-technique.md`. Remise au propre du 23 nov. : planificateur et import CSV retirés, dossiers rangés par sous-domaine, quatre défauts corrigés avec leur test (cases cochées perdues, portée de `/direction`, cours échoués, écritures de règles concurrentes). Migrations du 23 nov. (`regles_version`, retrait de `horaires_importes`) appliquées en production.

## À savoir

Limites de la collecte et lecture des places : `docs/fiche-donnees.md`. La collecte est une photo : la relancer à chaque publication d'horaire.

## Repères

- Lancer : `bun install`, `bun run dev`. Pour `/direction` en local : `DIRECTION_CODE` et `DIRECTION_SECRET`.
- Régénérer les données : `bun run catalogue`, `bun run hec-complet`.
- Mesures du pitch : `bun run mesurer-remplissage`, `bun run mesurer-programmes`.
- Règles du projet : `CLAUDE.md` et `AGENTS.md`.
