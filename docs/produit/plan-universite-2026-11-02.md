# De la M. Sc. IA à toute l'université (2 nov. 2026)

But : un outil pour n'importe quel programme de HEC, avec un parcours étudiant sans reproche et un gain mesurable. Si l'étudiant ne gagne pas, l'université ne gagne rien. Pourquoi l'université en veut : `docs/produit/recherche-client-universite-2026-11-02.md`.

## L'expérience visée

1. **Mon profil, une fois.** Programme (l'un des 153), parcours, session d'entrée, cours faits (relevé ou cases à cocher), langues, contraintes de semaine. Modifiable, jamais à refaire.
2. **Où j'en suis.** Page d'accueil : crédits faits et restants par bloc, cours qui débloquent la suite, cours rares à ne pas rater, date de diplôme estimée.
3. **Générer.** « Ma prochaine session », « jusqu'au diplôme » ou « explorer les cours ». Seules les préférences du moment se saisissent (nombre de cours, soirs libres).

Le profil limite aussi ce que le moteur charge : seulement le programme de l'étudiant, ses cours restants et la session visée, jamais tout le référentiel. Les recherches restent rapides à l'échelle de l'université, et aucun traitement ne voit plus de données qu'il n'en faut.

## Décisions (2 nov. 2026)

| Sujet | Décision | Conséquence |
| --- | --- | --- |
| Profil | Gardé sur l'appareil de l'étudiant, avec export et import d'un fichier pour changer d'appareil. Aucune donnée personnelle sur nos serveurs. Un compte serveur ne viendra que si le test montre un gain net | Pas d'authentification étudiante, Loi 25 inchangée. Le relevé reste lu puis oublié : seuls les codes de cours sont gardés |
| Préalables officiels | Appliqués d'office quand la phrase publiée est sans ambiguïté, avec la mention « source : hec.ca ». La direction de chaque programme peut en désactiver un ou en ajouter. Les ambigus restent à valider | Remplace « jamais appliqués d'office » (README) une fois la phase 1 livrée |
| Intérêts | Couche future. La taxonomie (environ 25 familles) et la méthode de rattachement des cours restent à décider | Les « thèmes » des fiches hec.ca (5 025 libellés libres) ne servent pas tels quels |
| Source des données | Le référentiel officiel fait foi pour tous les programmes ; le classeur ne garde que ce que HEC ne publie pas (catégories internes, cours retirés pour une cohorte, parcours types) | Inverse la relation actuelle, où le classeur fait foi et l'officiel le complète |

## Gain étudiant à mesurer

| Mesure | Comment | Quand |
| --- | --- | --- |
| Temps pour bâtir un horaire valide, avec et sans l'outil | Test chronométré, 5 étudiants, même consigne | Phase 0 (référence), puis après la phase 2 |
| Erreurs évitées : conflits, préalables manquants, cours rares | Comptées par le moteur à chaque recherche, dans la trace anonyme | Phase 2 |
| Adoption | Un clic anonyme après génération : « J'ai gardé ce scénario » | Phase 2 |

## Phases

| Phase | Contenu | Dépend de |
| --- | --- | --- |
| 0 | Entrevue avec la direction M. Sc. IA (5 questions de la recherche client) ; test chronométré avec 5 étudiants sur l'outil actuel | Rien, en parallèle du code |
| 1 | Données : référentiel officiel comme source pour tous les programmes, chargé par programme ; classeur réduit aux corrections ; préalables officiels non ambigus appliqués, désactivables par programme. **Livré le 3 nov.**, règles par programme et désactivation des préalables officiels comprises. Reste une décision : le passage des trois programmes IA sur le référentiel change leur comportement (structure officielle différente du classeur), il n'est pas fait | Rien |
| 2 | Profil sur l'appareil, page « Où j'en suis », génération depuis le profil, pour n'importe quel programme ; mesures du gain. **Livré le 3 nov.** : dossier dans le `localStorage` avec export et import, bilan du programme, session hors du dossier, clic « Je garde ce scénario » et préalables évités dans le tableau de bord et le rapport. Reste le test chronométré avec 5 étudiants | 1 |
| 3 | Plan jusqu'au diplôme et prix d'un choix (« repousse le diplôme de 4 mois »). **Livré le 3 nov.** pour l'étudiant (frise, fin des cours, prix du report). Reste la vue direction « étudiants à risque de retard » | 1, 2 |
| 4 | Intérêts : taxonomie et rattachement des cours | Décision de méthode |
| Plus tard | Photos datées des places pendant l'inscription, pour la vraie demande | Accord de HEC sur la collecte |

Ce qui ne bouge pas : moteur déterministe, aucun LLM dans la décision, aucune donnée d'étudiant stockée, règles de la direction toujours prioritaires.
