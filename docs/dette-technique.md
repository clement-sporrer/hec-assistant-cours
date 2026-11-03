# Registre de dette technique

Tenu à jour à chaque décision qui en crée ou en retire. Une ligne par dette, avec sa raison d'exister et ce qui la ferait disparaître.

**Score de priorité** = (impact + risque) × (6 − effort), chaque critère de 1 à 5. Plus le score est haut, plus la dette passe tôt.

## Dettes ouvertes, par priorité

| N° | Dette | Type | Impact | Risque | Effort | Score | Pourquoi elle existe | Ce qui la règle |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 7 | Relevé PDF validé sur un faux relevé seulement ; les cours échoués comptent comme réussis | Tests | 3 | 4 | 2 | 28 | Aucun vrai relevé disponible | Un relevé HEC anonymisé, lecture de la colonne note, test de non-régression |
| 4 | 109 blocs sur 459 ont une nature déduite (14 par les crédits, 95 supposés à option), pas encore relus | Données | 3 | 4 | 2 | 28 | Pages hec.ca non structurées ; la source de chaque nature est maintenant notée et montrée dans `/direction` | Relecture par chaque direction, corrections dans `data/corrections/natures-blocs.json` |
| 8 | Pas de limite de requêtes par IP, pas de CSP, code de direction partagé | Infrastructure | 2 | 4 | 2 | 24 | Prototype de cours | Règle du pare-feu Vercel, CSP avec nonce, comptes via l'authentification HEC |
| 12 | Migrations Supabase appliquées à la main, jamais rejouées en intégration continue | Infrastructure | 2 | 3 | 2 | 20 | Pas d'environnement de préproduction | Base de préproduction Supabase et application des migrations au déploiement |
| 15 | Plan glouton : chaque session prend le meilleur horaire du moment, sans revenir en arrière ; un autre ordre peut finir plus tôt | Logique métier | 3 | 3 | 3 | 18 | Le plus simple qui tient en temps réel | Recherche en faisceau (quelques plans gardés par session), sous le même budget de calcul |
| 1 | Deux chemins de données pour les programmes IA : classeur (2025-2026) et pages officielles (2026-2027) | Architecture | 3 | 3 | 3 | 18 | ADR-001 : chaque cohorte suit sa version | Collecter la version 2025-2026 au format des pages officielles, puis retirer le classeur |
| 2 | Hors IA, une seule version (2026-2027) : un étudiant admis avant reçoit un avertissement, pas sa structure | Architecture | 4 | 4 | 4 | 16 | Seule la version courante est publiée sur hec.ca | Archiver la collecte de chaque année ; obtenir de HEC les structures antérieures |
| 5 | Parcours types et retraits de cohorte absents de la version officielle des programmes IA | Données | 2 | 2 | 2 | 16 | Ils n'existent que dans le classeur | Les reporter en corrections par code, après confirmation qu'ils valent en 2026-2027 |
| 6 | En 2026-2027, 60401 pèse comme un obligatoire de spécialisation (100 au lieu de 80) | Logique métier | 2 | 2 | 2 | 16 | La page officielle fusionne les deux blocs d'obligatoires | Demander à la direction si la priorité spécialisation avant programme tient encore |
| 11 | Collecte = photo du 2 nov. 2026, relancée à la main (2 h 30, session étudiante personnelle) | Infrastructure | 4 | 4 | 4 | 16 | Pas d'accès officiel aux données de HEC | Accord de HEC ; export officiel ou collecte planifiée |
| 9 | Écriture des règles en remplacement complet : deux instances qui écrivent en même temps peuvent s'écraser | Architecture | 2 | 3 | 3 | 15 | Une seule direction au départ | Écritures ligne par ligne avec contrôle de version |
| 16 | Prix des reports non calculé pour les gros programmes (budget de 1,5 s), et horizon du plan fixé à 9 sessions | Performance | 2 | 2 | 3 | 12 | Le certificat multidisciplinaire (166 cours) prend 3 s pour un plan et ses reports | Calcul en arrière-plan ou mis en cache par dossier ; recherche plus rapide pour les gros catalogues |
| 18 | Le planificateur jusqu'à la fin des cours (`src/server/moteur/plan/`, `obtenirPlan`, `usePlan`, `phraseFin`) n'est plus affiché : « Où j'en suis » se limite au bilan des crédits (3 nov.) | Code | 2 | 1 | 1 | 15 | Retiré de l'écran à la demande de l'équipe, gardé côté serveur avec ses tests | Le réafficher ailleurs (vue direction) ou le supprimer avec ses tests |
| 19 | Thèmes fins (`src/data/etiquettes.ts`), domaines du classeur (`interets.domaines`) et « exiger » ne sont plus affichés (remplacés par les familles, ADR-002) mais restent dans le schéma, le moteur et les tests | Code | 1 | 1 | 2 | 8 | Les anciens brouillons doivent se relire ; l'envoi les neutralise | Supprimer `etiquettes.ts`, `EST_ETIQUETTES_PROPOSEES`, `interets.domaines/etiquettes/imperatif` et leurs tests après quelques semaines |
| 20 | Recherche par intérêt lexicale : le dense la devance de 5 points de rappel@5 (124 requêtes) sans gagner en MRR, mais ne tient pas en production sans travail : 286 Mo tracés contre 250 Mo, 550 à 740 Mo de mémoire (ADR-002) | Architecture | 2 | 2 | 4 | 8 | Un embedding de requête se calcule à l'exécution | Essai de déploiement Vercel avec `@huggingface/transformers` et exclusions des binaires hors Linux x64 ; décider seulement si les recherches réelles sont surtout des phrases libres ou en anglais |
| 21 | Glossaire de synonymes (70 groupes) et 18 familles d'intérêts écrits à la main, réglés sur 4 des 5 jeux de requêtes ; familles jamais relues par la direction (précision@10 relue 0,96, mais 12 programmes sans aucune famille) ; 124 requêtes jugées par l'équipe, jamais validées par la direction ; 4 cours de programmes sans description (60032, 80300 et versions A) ; doctorats moins bien servis (rappel@5 0,77) | Données | 2 | 2 | 2 | 16 | Rattraper l'écart français/anglais sans modèle | Relecture par la direction ; enrichir d'après les recherches réelles ; agrandir le jeu vierge |
| 22 | Le planificateur (`obtenirPlan`) ignore le sujet libre et les familles d'intérêts | Logique métier | 1 | 1 | 2 | 8 | Le plan n'est plus affiché (dette n° 18) | Passer les pertinences à `planifierAvecReports` si le plan revient à l'écran |
| 17 | Une session vide du plan renvoie à une recherche au lieu d'expliquer elle-même ce qui bloque | UX | 1 | 1 | 2 | 8 | Le diagnostic complet coûte trop cher pour chaque session du plan | Diagnostic à la demande, au clic sur la session |

## Décisions à trancher, hors dette

- Crédits à réussir avant le projet supervisé de la M. Sc. IA : aucune donnée publiée (seule la M.M. annonce 30 crédits avant son projet d'intégration). À demander à la direction avant de l'afficher.
- Préalables officiels des programmes IA : validés un par un par leur direction (28 oct.), alors que les autres programmes les reçoivent d'office (2 nov.). À confirmer avec la direction de la M. Sc. IA.

## Dettes réglées

| Date | Dette | Comment |
| --- | --- | --- |
| 3 nov. 2026 | Règles de la direction globales : une règle IA touchait tout programme contenant le cours | Portée par programme (`programme` sur chaque règle) |
| 3 nov. 2026 | Préalables officiels impossibles à désactiver | Règle de la direction inactive sur le même lien |
| 3 nov. 2026 | Aucun plafond de crédits du programme ; cours avancés sans fin au mémoire | Total lu sur hec.ca, crédits réservés aux activités |
| 3 nov. 2026 | n° 3 : MBA sans total de crédits | Total lu aussi à côté de l'infobulle du crédit : 153 programmes sur 153 |
| 3 nov. 2026 | n° 4, en partie : nature des blocs invisible et non corrigeable | Source notée par bloc (titre, calcul, défaut, correction), affichée dans `/direction`, fichier de corrections vérifié à la génération |
| 3 nov. 2026 | n° 10 : avertissement lint dans `use-horaires-direction.ts` | `executer` stable (`useCallback`) et ajouté aux dépendances |
| 3 nov. 2026 | n° 13 : `ERREUR_RESEAU` dans un hook de la direction | Déplacé dans `src/lib/erreurs.ts` |
| 3 nov. 2026 | n° 14 : dossier visible du suivant sur un ordinateur partagé | Consigne « effacez-le avant de partir » sous le dossier ; seulement des codes de cours, jamais de notes |
| 3 nov. 2026 | Options qui comblaient le total au détriment d'un obligatoire (le plan déclarait « fini » sans 60105) | Crédits dus aux blocs obligatoires réservés ; une option ne prend que le reste ; test de non-régression |

## Plan de remboursement, avec le travail produit

1. **Avant de vrais utilisateurs :** n° 7 et n° 8.
2. **Pendant la phase 2 :** n° 4, la relecture des 109 blocs par les directions (l'outil les montre déjà).
3. **Avec la direction de la M. Sc. IA :** n° 5, n° 6 et la décision sur les préalables officiels, en une rencontre.
4. **À la prochaine collecte :** n° 1 et n° 2 (archiver chaque version), n° 11 si HEC donne son accord.
