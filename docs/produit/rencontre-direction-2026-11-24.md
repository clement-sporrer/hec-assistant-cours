# Questions pour les directions de programme (24 nov. 2026)

Ce que le code ne peut pas trancher seul. Chaque réponse règle une dette du registre (`docs/dette-technique.md`) ou une décision en attente. Une réponse se reporte dans un fichier de corrections, jamais dans le code du moteur.

## Rencontre avec la direction de la M. Sc. IA (une heure)

### 1. Parcours types et retraits de cohorte (dette 5)

Ils n'existent que dans le classeur 2025-2026. Valent-ils encore en 2026-2027 ?

| Élément                                                   | Contenu dans le classeur                                                                                                 | Question                                  |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| Parcours type, projet supervisé, entrée à l'automne       | Automne 1 : 60619, 60602, 20712, 60701 ; Hiver 1 : 60600, 60105, 60701 ; Été 1 : 66202, 60401, 60701 ; Automne 2 : 60401 | Toujours la séquence conseillée ?         |
| Parcours type, mémoire, entrée à l'automne                | Automne 1 : 60619, 60602, 20712, 60701 ; Hiver 1 : 60600, 60105, 60701, 60401 ; Été 1 : 66218 ; Automne 2 : 66218        | Toujours la séquence conseillée ?         |
| Parcours types, entrée à l'hiver                          | Dans `data/clean/catalogue.json`, `parcours_types`                                                                       | Toujours valables ?                       |
| Cours retirés pour les cohortes admises à partir de A2025 | 80621A (Survival and Longitudinal Data Analysis), 80627A (Complex Networks Analysis), 60766 (CRM), 60767 (ERP)           | Retirés aussi pour la cohorte 2026-2027 ? |

Si oui : ils passent en corrections par code pour la version officielle. Si non : ils restent dans le classeur seulement.

### 1 bis. Cours à option du mémoire absents du classeur (dette 1)

La page de structure 2025-2026, lue dans l'archive de hec.ca, propose au cheminement avec mémoire quatre cours que le classeur n'a pas : MATH 80636A (Special Topics in Data Science), MATH 80648 (Apprentissage automatique II), TECH 80723A (Human-Computer Interaction), TECH 80747A (Information Technologies and Neuroscience). Question : les ajouter au classeur pour la cohorte 2025 ? Avec les réponses 1 et 2, le classeur peut ensuite céder la place à la version publiée.

### 2. Poids de 60401 (dette 6)

La page officielle 2026-2027 fusionne les obligatoires de la spécialisation et du programme. 60401 (Regards croisés sur l'entreprise) pèse donc 100 au lieu de 80 dans le classement. Question : un obligatoire de la spécialisation doit-il encore passer avant un obligatoire du programme ? Si non, le poids reste ; si oui, une correction de bloc remet 60401 dans les obligatoires du programme.

### 3. Préalables officiels des programmes IA (décision en attente)

Les autres programmes reçoivent leurs préalables publiés d'office (2 nov.) ; ceux de l'IA ont été validés un par un (28 oct.). Question : appliquer d'office aussi pour l'IA ? La direction garde la possibilité d'en désactiver un dans `/direction`.

### 4. Crédits exigés avant le projet supervisé (décision en attente)

Aucune donnée publiée pour la M. Sc. IA (la M.M. annonce 30 crédits avant son projet d'intégration). Question : combien de crédits faut-il avoir réussis ?

### 5. Familles d'intérêts et mots-clés (dette 21)

27 familles et 70 groupes de synonymes, écrits à la main (`src/data/interets/`). Précision@10 relue à 0,93 sur nos jeux de requêtes. À relire : les familles proposées aux étudiants de la M. Sc. IA ont-elles le bon nom et les bons cours ? Deux cours sans description publique (60032, 80300 et leurs versions A) ne peuvent pas être rapprochés d'un intérêt.

## Toutes les directions : nature des blocs (dette 4)

69 blocs ont encore une nature déduite, pas lue sur la page (62 supposés à option, 7 déduits des crédits). Le 24 nov., 40 autres ont été réglés par le nombre de cours annoncé dans leur titre (« Minimum 3 séminaires » parmi 8 cours : à option).

Chaque direction voit ses blocs à relire dans `/direction`, section Structure, avec la source de chaque nature. Une correction s'écrit dans `data/corrections/natures-blocs.json` ; la collecte la vérifie et l'applique. Les plus nombreux : le microprogramme multidisciplinaire en gestion (10 disciplines), les doctorats (séminaires), le segment 2 du MBA.
