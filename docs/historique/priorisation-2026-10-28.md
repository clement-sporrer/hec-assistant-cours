# Priorisation du produit (28 oct. 2026)

> Document daté. Depuis : préalables officiels saisis, règles dans Supabase, audit complet du 29 oct. dans `docs/historique/audit-2026-10-29.md`. Le 29 oct., P1 livrés sauf le 8 (extraction par LLM, reportée) : progression par bloc, tableau de bord anonyme, import des horaires, règles « l'un de ces cours ».

Suite du roast (`docs/historique/roast-2026-10-28.md`). Question posée : à quel besoin clair l'outil répond-il, pour l'étudiant et pour la direction de programme, et qu'est-ce qui l'en empêche ? Faits vérifiés dans le code et le catalogue au 28 oct. 2026.

## Le besoin réel, acteur par acteur

| Acteur                 | Ce qu'il cherche vraiment                                                                                                               | Ce que l'outil fait aujourd'hui                                | Écart                                                                                                               |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Étudiant               | Savoir s'il avance correctement vers son diplôme, sans se faire bloquer par un préalable ni rater un cours offert une seule fois par an | Propose 3 horaires sans conflit pour une session               | L'horaire est la partie facile ; la partie difficile (règles, crédits, progression) repose sur des données absentes |
| Direction de programme | Faire respecter les règles du programme, moins de demandes individuelles, savoir quels cours seront demandés                            | Modifier des préalables et des concomitants                    | Elle ne peut ni tenir l'outil à jour, ni rien apprendre de son usage                                                |
| Université             | Un service utile à coût quasi nul                                                                                                       | Hébergé sur Vercel, aucun coût par recherche (pas d'appel LLM) | Le gain n'est pas mesuré : rien ne prouve qu'il réduit les demandes au registraire                                  |

## Les failles, de la plus grave à la moins grave

1. **L'outil résout le problème facile.** Le catalogue compte 44 cours et 144 groupes sur 6 sessions. Trouver 3 cours sans conflit se fait à la main en un quart d'heure avec l'horaire PDF. Ce qu'un étudiant ne sait pas faire seul : vérifier ses blocs de crédits, ses préalables, et voir ce qui lui reste jusqu'au diplôme. Or les résultats n'affichent aucune progression par bloc, et les préalables et crédits manquent dans la BD.
2. **La direction ne peut pas tenir l'outil à jour.** Elle ne modifie que les préalables et concomitants. Les horaires d'une nouvelle session, les blocs et les parcours types passent par l'Excel et deux scripts Python lancés par un développeur. À la publication des horaires d'Hiver 2027, l'outil devient faux sans intervention technique.
3. **La direction n'apprend rien.** Aucune trace de ce que les étudiants demandent : cours les plus proposés, recherches sans solution, règles qui bloquent le plus. C'est pourtant ce qui intéresse l'université (ouvrir un groupe de plus, repérer une règle trop stricte).
4. **Le résultat ne mène nulle part.** Pas d'export vers un agenda, pas de liste à recopier dans HEC en ligne, rien à envoyer à un conseiller. L'étudiant doit tout ressaisir.
5. **La confiance n'est pas acquise.** Aucun préalable saisi, crédits supposés à 3, horaires 2027 repris de 2026 dans un détail replié, relevé PDF jamais testé sur un vrai relevé, cours échoués non distingués.
6. **L'interface direction casse en production.** Sur Vercel, les règles vivent dans `/tmp` et s'effacent au redémarrage ; `DIRECTION_CODE` et `DIRECTION_SECRET` ne sont pas encore définis.

## Où l'IA est pertinente

Le moteur de décision reste l'IA du calendrier (IA symbolique, voir le README). Un LLM n'y ajouterait que du risque. Il a sa place là où la donnée est du texte non structuré :

| Opportunité                                                                                                                                                                     | Problème réglé                                                             | Garde-fou                                                                                   | Priorité  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | --------- |
| **Extraction assistée des préalables** : la direction colle la description officielle des cours, un LLM propose des règles structurées, la direction accepte ou rejette chacune | Faille 5 : la donnée la plus manquante, saisie en minutes au lieu d'heures | Aucune règle n'entre sans validation humaine ; le moteur ne lit que les règles validées     | P1        |
| **Chat explicatif** côté étudiant                                                                                                                                               | Comprendre un scénario, explorer « et si »                                 | Le LLM reformule les résultats du moteur, ne décide rien, ne reçoit aucune donnée de relevé | P2        |
| **Thèmes d'intérêt** tirés des descriptions de cours, validés par la direction                                                                                                  | Intérêts limités aux 3 domaines du catalogue                               | Validation par la direction ; demande les descriptions de cours                             | P2        |
| Prévision de la demande (apprentissage automatique)                                                                                                                             | Planifier les groupes                                                      | Demande d'abord un historique de recherches anonymes                                        | Plus tard |

L'extraction des préalables est le meilleur argument pour le rapport : chaque technique d'IA sert la tâche qui lui convient (le langage pour lire un texte, la logique pour décider), avec un humain entre les deux.

## Priorisation

**P0 : avant la démo, sinon elle casse ou trompe**

| #   | Chantier                                                                          | Interface           | Taille                    |
| --- | --------------------------------------------------------------------------------- | ------------------- | ------------------------- |
| 1   | Persistance des règles en production (base Supabase) et variables de la direction | Direction           | M                         |
| 2   | Saisir et faire valider 3 ou 4 vrais préalables et les blocs de crédits           | Direction (données) | S, dépend de la direction |
| 3   | Avertissements visibles par défaut : horaire simulé, crédits supposés             | Étudiant            | S                         |
| 4   | Export du scénario : liste des cours et groupes à copier, fichier agenda `.ics`   | Étudiant            | S                         |

**P1 : ce qui donne un besoin clair**

| #   | Chantier                                                                                                                                | Interface | Taille         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------- |
| 5   | Progression vers le diplôme : crédits faits, prévus et restants par bloc, à côté des scénarios                                          | Étudiant  | M              |
| 6   | Tableau de bord de la direction : statistiques agrégées et anonymes (cours proposés, recherches sans solution, cours bloqués par règle) | Direction | M, dépend de 1 |
| 7   | Import des horaires d'une nouvelle session par la direction (CSV au format HEC, déjà celui de `data/raw/`)                              | Direction | M              |
| 8   | Extraction assistée des préalables par LLM, validée par la direction                                                                    | Direction | M              |

**P2 : affiner**

| #   | Chantier                                                        | Interface | Taille                |
| --- | --------------------------------------------------------------- | --------- | --------------------- |
| 9   | Chat explicatif des scénarios                                   | Étudiant  | M                     |
| 10  | Relevé : distinguer les cours échoués, caler sur un vrai relevé | Étudiant  | S, dépend d'un relevé |
| 11  | Thèmes d'intérêt tirés des descriptions                         | Les deux  | M                     |

**À ne pas faire maintenant** : comptes direction individuels, prévision de la demande, migration zod v4, police hébergée. Rien de cela ne change ce que voient l'étudiant ou la direction pendant la démo.

## Pourquoi cet ordre

Le P0 retire ce qui casse ou trompe devant la classe. Le P1 déplace la valeur de « un horaire sans conflit » vers « où j'en suis dans mon programme » pour l'étudiant, et de « un formulaire de règles » vers « une interface qui tient l'outil à jour et montre la demande » pour la direction. C'est là que l'outil répond à un besoin que ni HEC en ligne ni un ami de 2e année ne couvrent. Les chantiers 1 et 6 partagent le même stockage : il se choisit une fois.

Le gain pour l'université tient en deux chiffres à produire : le coût d'exploitation (hébergement seul, aucun coût par recherche) et le nombre de recherches servies, que le chantier 6 mesure.
