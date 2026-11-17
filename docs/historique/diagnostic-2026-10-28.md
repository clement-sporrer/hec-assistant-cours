# Diagnostic du projet (28 oct. 2026)

Sources : code du repo, notes Granola des séances 6 (6 oct.) et 8 (26 oct.), transcription de la séance 8.
Non lus : le JSON du workflow N8N (pas dans le repo) et l'Excel nettoyé (`data/` vide).

## Ce que le projet sert

Un étudiant de la M. Sc. en intelligence d'affaires (mémoire ou projet supervisé) dépose son relevé de notes,
choisit une session et ses préférences, et reçoit jusqu'à 3 scénarios de cours compatibles avec son cheminement
et ses contraintes horaires. Côté école : moins de demandes au registraire. L'IA aide à décider, elle ne décide pas.

Décision de la séance 6, toujours valable : le LLM est une interface (comprendre la demande, formuler la réponse),
le résultat tabulaire (l'horaire) est calculé de façon déterministe pour éviter les hallucinations.

## Comment il le sert aujourd'hui

```
Navigateur (Lovable, TanStack Start)
  -> fonction serveur appelerAssistant (src/lib/assistant-n8n.functions.ts)
  -> tunnel Cloudflare éphémère
  -> N8N en Docker sur le portable de Gaël
       lit l'Excel sur un Google Drive personnel
       un LLM extrait le profil du PDF, construit les scénarios, mémorise la conversation
  <- JSON libre, interprété par l'interface
```

Le flow N8N a été généré par l'assistant de N8N Cloud, puis exporté. Les horaires 2027 ont été extrapolés
des horaires 2026 par ChatGPT.

## Ce qui marche bien

- Secrets côté serveur : l'URL et l'en-tête d'authentification N8N ne quittent jamais le serveur.
- Modèle de préférences structuré : chaque critère est impératif ou souhaité, plages interdites par jour ISO.
- Cas limites prévus dans l'interface : questions manquantes, aucune solution avec ajustements proposés,
  horaires simulés signalés, échecs réseau et délai dépassé.
- Modification des critères par différence : seules les préférences changées repartent vers le moteur.
- Le build passe.

## Ce qui marche moins bien

| Problème                                                                                  | Conséquence                                                                                                                                     |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| N8N tourne sur un seul portable, exposé par un tunnel qui expire                          | Personne d'autre ne peut tester, la démo casse dès que le lien change                                                                           |
| Le LLM fait le travail de décision (profil, scénarios)                                    | Résultats non reproductibles, cours ou horaires inventés possibles, coût et latence à chaque appel (délai max 180 s)                            |
| Pas de contrat de sortie                                                                  | L'interface devine les champs (`heure_debut` ou `debut`, `jour_iso` ou `jour`, `statut` ou `status` ou `type`) et affiche des objets génériques |
| Flow généré par IA, connu d'une seule personne                                            | Toute modification bloque l'équipe                                                                                                              |
| Section « exigences » de l'Excel en texte libre                                           | Les règles absolues (blocs, crédits, préalables) ne sont pas applicables par du code                                                            |
| Horaires 2027 inventés par ChatGPT                                                        | Une règle simple (même jour, même heure, année suivante) ferait la même chose sans erreur possible                                              |
| Aucun vrai relevé testé                                                                   | On ne sait pas si l'extraction du profil fonctionne                                                                                             |
| Interface sur une seule page, tableau par scénario                                        | Pas de vue semaine, pas de comparaison, pas d'étapes 1/2/3                                                                                      |
| Lint rouge (265 erreurs), aucun test de logique, README Lovable par défaut                | Pas de filet de sécurité pour itérer                                                                                                            |
| `assistant.ts` mélange constantes, types et helpers ; `Results.tsx` contient 7 composants | Fichiers qui grossissent à chaque ajout                                                                                                         |

## Recommandation : un moteur déterministe dans l'application

Le problème est une sélection sous contraintes, pas une tâche de langage. Pour un étudiant : quelques dizaines
de cours admissibles, 3 à 5 à choisir, des conflits d'horaire, des règles de bloc et de crédits, puis un score
sur les préférences souples. Une recherche exhaustive avec élagage répond en millisecondes, gratuitement,
avec le même résultat à chaque fois, et chaque choix est explicable par la règle qui l'a produit.

| Étape                        | Aujourd'hui (N8N + LLM)        | Proposé (code TypeScript côté serveur)                                                                            |
| ---------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| Catalogue et horaires        | Excel sur Drive lu par le flow | Excel converti une fois en JSON typé et validé (script), chargé par le serveur                                    |
| Horaires de la session cible | Extrapolés par ChatGPT         | Règle : même jour, même heure, marqués `horaire_simule`                                                           |
| Relevé de notes              | LLM lit le PDF                 | Extraction du texte du PDF puis lecture par motifs (sigle, crédits, note, session) ; le format HEC est fixe       |
| Règles du programme          | Texte libre interprété         | Fichier de règles typé par programme et cheminement (blocs, crédits requis, préalables)                           |
| Scénarios                    | Générés par le LLM             | Énumération des combinaisons valides, score sur intérêts, langue, modalité, progression ; 3 scénarios diversifiés |
| Explications                 | Rédigées par le LLM            | Construites à partir des règles satisfaites (« complète le bloc X », « correspond à l'intérêt Y »)                |
| Chat                         | LLM                            | Optionnel : un petit modèle traduit une phrase en changement de préférences, le moteur recalcule                  |

Effets : plus de tunnel ni de Docker, une seule application hébergée (Vercel ou Cloudflare, le build produit déjà
un worker Cloudflare), un contrat de sortie typé et testé, et des écrans Boussole enfin possibles sans rien
inventer (statut de chaque exigence, justification par cours, scores par axe), puisque le moteur les calcule.

Ce que ça change dans les règles du repo : « tout vient de N8N » devient « tout vient du moteur serveur ».
Le principe reste le même (aucune logique dans le navigateur). CLAUDE.md et AGENTS.md sont à mettre à jour
une fois la décision prise en équipe.

## Points à trancher en équipe

1. Remplacer N8N par le moteur dans l'app, ou garder N8N en orchestrateur avec des nœuds Code à la place du LLM
   (règle le coût et la fiabilité, pas l'hébergement).
2. Vérifier avec la prof ce que TECH60711 attend comme composante IA. Si un LLM est exigé, il garde le rôle
   d'interface (chat, reformulation), ce qui correspond à la décision de la séance 6.
3. Le catalogue nettoyé peut-il vivre dans le repo privé (il a été envoyé à tous les étudiants) ou doit-il rester hors git ?
4. Gaël a construit le flow : son accord et sa connaissance du flow sont nécessaires pour porter les règles.

## Prochaines étapes, par ordre

1. Décision d'équipe sur les 4 points ci-dessus.
2. Réunir les entrées : JSON du workflow (pour récupérer la logique et les prompts), Excel nettoyé, 3 ou 4 relevés réels (Lamia, Ulrich).
3. Restructurer sans changer le comportement : arborescence par couche, découpage de `assistant.ts` et `Results.tsx`,
   types du contrat de réponse, lint vert.
4. Moteur v1 avec tests sur les vrais relevés : catalogue, relevé, règles, sélection, explications. Il renvoie le
   contrat que l'interface affiche déjà, donc le remplacement se fait dans une seule fonction serveur.
5. Interface : étapes 1/2/3, grille horaire hebdomadaire, comparaison des scénarios avec checklist d'exigences.
6. Déploiement de l'application seule, puis éventuellement la couche chat.
