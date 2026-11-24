# Spec : refonte de l'expérience (3 nov. 2026)

Préparée avec les plugins product-management (write-spec), design (design-critique, ux-copy), marketing (brand-review) et engineering (architecture, tech-debt), à partir de deux audits du code (parcours étudiant, espace direction) et des écrans en production locale.

## 1. Problème

L'outil calcule juste, mais il se présente mal. Trois défauts empêchent de le mettre devant de vrais utilisateurs :

1. **Il porte la marque d'une école qui ne l'a pas autorisé.** Logo, titre de page, mentions « HEC en ligne » et « créneau HEC » apparaissent sur une quinzaine d'écrans et dans le rapport imprimé que la direction transmet.
2. **Le parcours suit la structure du code, pas la tâche de l'étudiant.** Exemples :
   - deux champs voisins pour la même idée (« parcours » et « cheminement ») ;
   - des termes du moteur à l'écran (« bloc », « option bloc 1 », « crédits présumés », « causes décisives ») ;
   - deux endroits pour gérer son dossier ;
   - un message « Calcul de vos scénarios… » avant tout calcul ;
   - trois verbes pour le même geste (« voulu », « garder », « gardé »).
3. **Il a l'air généré.** Les textes sont déjà sobres (vouvoiement cohérent, peu de formules creuses). Le problème est surtout visuel :
   - une carte arrondie autour de tout, des cartes dans des cartes ;
   - une icône devant chaque bouton, une icône Sparkles sur l'action finale, un médaillon autour de l'icône d'import ;
   - un badge de catégorie sur chaque cours, des grilles d'indicateurs toutes identiques.

Coût de ne rien faire : on ne peut pas faire le test chronométré avec 5 étudiants (phase 0) sans risque juridique ni confusion. Et une direction ne transmettra pas un rapport qui porte un logo qu'elle n'a pas choisi.

## 2. Pour qui, et pour quoi faire

| Profil                                                | Tâche réelle (jobs to be done)                                                                                               | Fréquence                                                | Ce qui compte                                                                                         |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Étudiant en cours de programme** (cible principale) | « Avant l'inscription, savoir quoi prendre cette session sans rater un cours rare ni un préalable, et voir quand je finis. » | 1 à 3 fois par session, surtout la semaine d'inscription | Vitesse au retour, confiance dans le résultat, rien à ressaisir                                       |
| **Nouvel admis**                                      | « Comprendre la structure de mon programme et construire ma première session. »                                              | 1 fois, puis comme ci-dessus                             | Ne pas se perdre dans les termes ; zéro cours à cocher                                                |
| **Direction de programme** (client)                   | « Garder les règles à jour, préparer la session, voir la demande, transmettre un rapport propre. »                           | Quelques fois par session                                | Retrouver son programme sans chercher, ne rien casser par erreur, un rapport imprimable sans retouche |

## 3. Objectifs mesurables

1. **Premier horaire en moins de 2 min** pour un nouvel étudiant (relevé importé), et **moins de 30 s au retour**. Mesuré au test chronométré, avec 5 étudiants.
2. **Zéro mention de la marque HEC Montréal** comme marque : ni logo, ni nom dans les titres, ni dans le rapport imprimé. Les seules mentions permises sont la source des données et le nom du portail d'inscription, au format décidé (voir § 9).
3. **Zéro terme interne du moteur** à l'écran. Vérifié par une relecture du glossaire (§ 6) sur chaque chaîne visible.
4. **Au moins 4 étudiants sur 5 terminent sans aide** au test : du dossier au scénario gardé.
5. **Une direction prépare sa session seule :** horaires importés, règles relues, rapport imprimé, sans quitter l'outil ni lire un chemin de fichier.

## 4. Hors périmètre (cette refonte)

- **Aucune nouvelle règle du moteur ni nouvelle donnée.** La refonte change la présentation, pas la décision.
- **Pas de comptes ni de connexion étudiante.** Le dossier reste sur l'appareil (décision du 2 nov.).
- **Pas de chat LLM.** C'est une couche future, à évaluer après le test.
- **Pas d'export agenda `.ics`.** Il vient en P1, après la refonte.
- **Pas de refonte de la palette.** On garde le marine et le turquoise, on change leur usage.

## 5. Le produit cible, parcours par parcours

### 5.1 Étudiant : première visite (onboarding)

Trois écrans, une question chacun, avec une barre de progression simple :

| Écran | Question                                         | Détail                                                                                                                                                                                                                                 |
| ----- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | « Quel est votre programme ? »                   | Recherche ; les résultats indiquent le cycle (« Maîtrise », « D.E.S.S. »).                                                                                                                                                             |
| 2     | « Quand avez-vous commencé, et quel parcours ? » | Année d'admission, puis **un seul** choix de parcours. Le « cheminement » mémoire/projet de la M. Sc. IA devient un parcours comme les autres. Une phrase dit à quoi sert l'année : « Elle fixe les règles de votre programme. »       |
| 3     | « Quels cours avez-vous déjà faits ? »           | Trois options de même poids :<br>• Importer mon relevé (PDF) ;<br>• Cocher mes cours ;<br>• Je commence le programme.<br>Si le relevé n'est pas reconnu, la liste à cocher s'ouvre d'elle-même à la place, sans renvoi « ci-dessous ». |

À la fin, l'étudiant arrive directement sur son tableau de bord. La saison d'entrée et la préparation 20712 (M. Sc. IA) passent dans « Mon dossier », comme réglages facultatifs.

### 5.2 Étudiant : tableau de bord (accueil, à chaque retour)

Lecture de haut en bas. Une colonne sur mobile, deux sur grand écran seulement pour les détails.

1. **Une phrase d'état, en grand.** Exemple : « Il vous reste 6 cours et le mémoire. Fin des cours prévue à l'automne 2027. »
2. **Une seule action principale :** « Préparer l'hiver 2027 » (la prochaine session ouverte).
3. **À ne pas rater :** les obligatoires donnés une seule saison, s'il y en a. Rien sinon, sans carte vide.
4. **Votre parcours jusqu'à la fin :** la frise des sessions, avec « reporter X retarde la fin d'une session ».
5. **Détails, repliés :** crédits par exigence, cours qui débloquent la suite, obligatoires restants, hypothèses.
6. **Pied de page :** « Mon dossier » (modifier, exporter, importer, effacer), à un seul endroit.

### 5.3 Étudiant : préparer une session

Un seul écran :

- la session, préremplie avec la prochaine ;
- le nombre de cours ;
- la grille de la semaine (libre / à éviter / impossible), avec une légende visible plutôt qu'une phrase d'aide ;
- **« Affiner (facultatif) »**, replié : cours à garder, à écarter, intérêts, langues, priorité.

Un bouton : « Voir mes horaires ».

### 5.4 Étudiant : résultats

- **Onglets A, B, C :** empilés sur mobile, chacun résumé par ses jours et ce qui le distingue (« avec 60231 »).
- **Calendrier, puis liste.** Pour chaque cours : code, titre, jour et heure, **une** raison principale. Les autres raisons s'affichent au clic. Pas de badge de catégorie sur chaque ligne : un seul repère « obligatoire » quand c'est le cas.
- **Actions par cours :** « Garder » et « Écarter ». Le même verbe partout, y compris à l'étape « Affiner ».
- **Action de fin :** « C'est mon choix ». Elle confirme, propose « Copier la liste pour mon inscription » et « Imprimer », et dit en petit que le clic est compté de façon anonyme pour améliorer l'outil.
- **Aucun horaire possible :** on garde le comportement actuel (ce qui bloque, puis les ajustements utiles), qui est bon.

### 5.5 Direction de programme

- **Connexion :** une phrase dit à qui demander le code ; le nombre d'essais restants s'affiche après une erreur.
- **Programme mémorisé :** le dernier choix est gardé sur l'appareil, et son nom figure en tête de chaque section. « Changer de programme » reste discret.
- **Sections dans l'ordre des tâches :**
  1. Horaires de la session ;
  2. Règles ;
  3. Suivi (l'ancien tableau de bord) ;
  4. Rapport de session.
- **Règles :**
  - une légende fixe des trois statuts : « Publiée par l'école, appliquée », « Proposée, à valider », « Ajoutée par vous » ;
  - pour les programmes IA, un bandeau permanent : « Ces règles valent pour la M. Sc., le D.E.S.S. et le microprogramme » ;
  - une confirmation avant toute suppression.
- **Structure du programme :** chaque bloc « à relire » se corrige dans l'interface (choix entre obligatoire, à option, activité), sans fichier JSON. C'est la dette n° 4, qui demande un stockage.
- **Horaires :** un exemple de fichier CSV téléchargeable ; une confirmation avant de retirer une session publiée.
- **Rapport :** en-tête neutre (nom de l'outil, programme, session), rien d'autre à l'impression ; une phrase dit « Imprimer > Enregistrer en PDF » pour l'envoyer.
- **Mobile :** sous 640 px, les tables deviennent des fiches, sans défilement horizontal.

## 6. Voix, nom et glossaire

### Voix : un conseiller pédagogique qui connaît le règlement et va droit au but

| Attribut                | Nous sommes                     | Nous ne sommes pas          | Exemple                                                      |
| ----------------------- | ------------------------------- | --------------------------- | ------------------------------------------------------------ |
| Direct                  | Une phrase, un fait, un chiffre | Sec ou administratif        | « 60105 n'est donné qu'à l'hiver. »                          |
| Rassurant par la preuve | Chaque conseil a sa raison      | Enthousiaste, « parfait ! » | « Reporter 60105 retarde la fin d'une session. »             |
| Honnête sur les limites | On dit ce qu'on suppose         | Inquiétant, juridique       | « Horaire de l'automne 2027 estimé d'après l'automne 2026. » |

**Règles de style**

- Vouvoiement, phrases de 20 mots au plus.
- Pas de point d'exclamation, pas d'emoji, aucun tiret long.
- Chiffres en numéraux, sessions écrites « hiver 2027 ».
- Un verbe d'action par bouton, au moins deux mots (« Voir mes horaires », jamais « Continuer » seul en fin de parcours).

### Glossaire : termes imposés à l'écran

| Dire                                                         | Ne plus dire                                         | Pourquoi                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------- |
| parcours                                                     | cheminement                                          | Un seul concept                                            |
| exigence (« 6 cours obligatoires, 18 crédits »)              | bloc, catégorie                                      | Ce que l'étudiant lit dans l'annuaire                      |
| cours obligatoire / cours à option                           | obligatoire de spécialisation, option bloc 1         | Les libellés du classeur n'ont pas de sens pour l'étudiant |
| à suivre avant                                               | préalable (gardé entre parenthèses la première fois) | Plus clair, sans perdre le terme officiel                  |
| à suivre avant ou en même temps                              | concomitant                                          | Idem                                                       |
| garder / écarter                                             | voulu, imposé, exclu                                 | Un seul couple de verbes                                   |
| horaire                                                      | scénario (sauf « horaire A, B, C »)                  | Le mot de l'étudiant                                       |
| le portail de l'école, nommé par la fiche (« HEC en ligne ») | « HEC en ligne » écrit en dur                        | Débrandage, plusieurs écoles possibles (§ 9)               |
| on compte 3 crédits par défaut                               | crédits présumés                                     | Langage simple                                             |

### Nom

**Credo** (décision D1), en mot-symbole typographique, sans logo dessiné. Accroche : « Vos cours, dans le bon ordre. »

## 7. Règles visuelles (anti-slop, palette gardée)

| Règle                    | Concrètement                                                                                                                                                                             |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Moins de cartes          | `.surface` réservée aux éléments autonomes (un horaire, une fiche). Le reste est séparé par l'espace et des filets fins. Jamais de carte dans une carte.                                 |
| Hiérarchie typographique | Un seul titre par écran. L'état clé en grand, le reste en corps de texte. Atkinson Hyperlegible Next, 3 graisses (400, 600, 700).                                                        |
| Icônes avec un sens      | Une icône seulement si elle dit l'action (imprimer, copier, supprimer). Pas d'icône décorative devant les titres ni les boutons principaux. On retire Sparkles et le médaillon d'import. |
| Couleur avec un rôle     | Marine pour le texte et l'action principale, turquoise pour l'état « fait » et les sélections, ambre pour « à éviter » et les avertissements. Pas de turquoise décoratif.                |
| Badges                   | Un repère « obligatoire » au plus par cours ; aucun badge de catégorie.                                                                                                                  |
| Rayons et ombres         | Rayon réduit (0,5 rem). Une seule ombre, sur l'élément actif.                                                                                                                            |
| Indicateurs              | Le chiffre principal plus gros que les secondaires ; les classements d'alerte (ce qui bloque) en ambre, pas en turquoise.                                                                |
| États                    | Squelettes de chargement à la place des phrases « Calcul… » génériques ; un texte d'attente exact (« Lecture de votre dossier »).                                                        |
| Accessibilité            | Contraste AA vérifié sur le muted, cibles de 44 px, focus visible, ordre clavier conforme à la lecture.                                                                                  |

## 8. Exigences et critères d'acceptation

**P0 : sans ça, on ne fait pas le test étudiant**

| #    | Exigence                                                                                         | Accepté quand                                                                                                                                                                                                                                                                      |
| ---- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0-1 | Débrandage                                                                                       | La marque affichée est Credo ; le nom de l'école n'apparaît que par la fiche `src/data/marque/ecole.ts` (source des données, portail d'inscription, pied de page) ; aucun « HEC » écrit en dur dans l'interface ni dans le rapport imprimé ; logo retiré ; un test le vérifie sur le code |
| P0-2 | Glossaire appliqué                                                                               | Aucun terme de la colonne « Ne plus dire » à l'écran ; un test lit les chaînes visibles                                                                                                                                                                                            |
| P0-3 | Onboarding en 3 écrans                                                                           | Un nouvel étudiant arrive au tableau de bord en 3 écrans ; parcours et cheminement unifiés ; « Je commence le programme » sans rien cocher ; relevé non reconnu : la liste s'ouvre seule                                                                                           |
| P0-4 | Tableau de bord narratif                                                                         | Phrase d'état et action principale visibles sans défiler à 375 px ; « Mon dossier » à un seul endroit                                                                                                                                                                              |
| P0-5 | Préparer une session en 1 écran                                                                  | Session préremplie ; « Affiner » replié ; même verbe garder/écarter partout                                                                                                                                                                                                        |
| P0-6 | Résultats lisibles sur mobile                                                                    | Onglets empilés sous 640 px ; une raison par cours, les autres au clic ; « C'est mon choix » explique le comptage anonyme                                                                                                                                                          |
| P0-7 | Règles visuelles du § 7                                                                          | Aucune carte imbriquée, aucune icône Sparkles, aucun badge de catégorie ; revue avant/après sur captures                                                                                                                                                                           |
| P0-8 | Direction : programme mémorisé, ordre des sections, confirmations, rapport neutre à l'impression | Une direction qui revient retrouve son programme ; suppression et retrait demandent confirmation ; l'aperçu d'impression ne montre que le rapport                                                                                                                                  |

**P1 : juste après**

- Correction des blocs dans l'interface (dette n° 4, avec stockage).
- Exemple CSV téléchargeable.
- Tables en fiches sur mobile.
- Essais de connexion restants.
- Légende des statuts de règle.
- Export agenda `.ics`.

**P2 : à prévoir dans l'architecture**

- Plusieurs écoles (le débrandage rend l'outil réutilisable).
- Comptes de la direction via l'authentification de l'école.
- Chat explicatif.

## 9. Décisions (prises le 3 nov. 2026)

| #   | Question                 | Décision                                                                                                                                                                                                                                                                                              |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Nom de l'outil           | **Credo** : identique en français et en anglais, il évoque les crédits. Affiché en mot-symbole typographique, sans logo dessiné.                                                                                                                                                                      |
| D2  | Comment citer l'école    | Pied de page neutre : « Outil indépendant, non affilié à HEC Montréal. Données publiques de hec.ca, relevées le 2 nov. 2026. »                                                                                                                                                                        |
| D3  | Le portail d'inscription | L'outil doit servir n'importe quelle école. Le nom de l'école, de son portail et de sa source de données vient d'une fiche de configuration (`src/data/marque/ecole.ts`). La seule fiche aujourd'hui est HEC Montréal (portail « HEC en ligne »). La marque du produit reste Credo, jamais celle de l'école. |
| D4  | Police                   | **Atkinson Hyperlegible Next** (400, 600, 700), choisie sur planche le 3 nov. : dessinée pour la lisibilité, zéro barré qui distingue 0 et O dans les codes de cours, rare dans les interfaces générées. Remplace Plus Jakarta Sans, signalée trop répandue par le détecteur.                         |

## 10. Plan par étapes

Chaque étape se termine par les tests, le build, des captures avant/après et un commit.

| Étape                                            | Contenu                                                                                                                                                                                                                                                                                                  | Exigences          | Taille |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ------ |
| 0                                                | Décisions D1 à D3 (faites) ; glossaire et voix figés dans `docs/`                                                                                                                                                                                                                                        |                    | S      |
| 1 (**fait le 3 nov.**)                           | Débrandage et correctifs rapides :<br>• logo, titres, mentions ;<br>• Sparkles et médaillon retirés ;<br>• message d'attente exact ;<br>• verbes unifiés ;<br>• tests anti-marque et glossaire                                                                                                           | P0-1, P0-2         | S      |
| 2 (**fait le 3 nov.**)                           | Fondations visuelles :<br>• rayons, ombre unique, usage de `.surface` ;<br>• hiérarchie typographique ;<br>• politique d'icônes et de badges ;<br>• squelettes de chargement                                                                                                                             | P0-7               | M      |
| 3 (**fait le 3 nov.**)                           | Onboarding en 3 écrans, parcours unifié, réglages facultatifs dans « Mon dossier »                                                                                                                                                                                                                       | P0-3               | M      |
| 4 (**fait le 3 nov.**)                           | Tableau de bord narratif, « Mon dossier » unique                                                                                                                                                                                                                                                         | P0-4               | M      |
| 5 (**fait le 3 nov.**)                           | Préparer une session en 1 écran ; résultats mobiles ; « C'est mon choix »                                                                                                                                                                                                                                | P0-5, P0-6         | M      |
| 6 (**fait le 3 nov.**)                           | Direction :<br>• programme mémorisé, ordre des tâches ;<br>• bandeau IA et légende des statuts ;<br>• confirmations ;<br>• impression neutre ;<br>• exemple CSV ;<br>• règles en fiches sur mobile                                                                                                       | P0-8, P1 en partie | M      |
| 7 (**fait le 3 nov., sauf le test chronométré**) | Contrôle final :<br>• relecture complète des textes (skill humanizer), dont les libellés d'exigences encore tirés du classeur (« Cours obligatoire de la spécialisation ») ;<br>• accessibilité (skill design:accessibility-review) ;<br>• 375 px et impression ;<br>• test chronométré avec 5 étudiants | Objectifs § 3      | M      |

Ordre : les étapes 1 et 2 d'abord, parce qu'elles touchent tout. Puis 3 à 5 dans l'ordre du parcours étudiant. L'étape 6 peut avancer en parallèle de 3 à 5 : elle ne touche pas les mêmes fichiers. Le test chronométré clôt la refonte et donne le chiffre de l'argumentaire.
