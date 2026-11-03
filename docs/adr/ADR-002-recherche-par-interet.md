# ADR-002 : recherche par intérêt, lexicale et déterministe

**Statut :** Acceptée (lexical retenu, dense mesuré et écarté pour l'instant)
**Date :** 3 nov. 2026
**Décideurs :** Clément Sporrer (équipe TECH60711)

## Contexte

Les thèmes fins (`src/data/etiquettes.ts`) sont attribués d'après les titres et jamais validés : ils sont masqués (dette n° 19) et ne couvrent que 30 cours sur 1 002 décrits. L'étudiant doit pouvoir écrire un intérêt en texte libre (« apprentissage automatique en finance ») et voir les cours classés d'après leur description publique, pour tous les programmes de HEC. Contraintes : même entrée, même sortie ; aucun LLM dans la décision ; l'intérêt classe, il n'exclut jamais ; chaque choix porte sa raison.

## Mesure

Corpus : `data/clean/descriptions-cours.json`, 1 002 cours (titre + description, tous programmes et cycles). Cinq jeux de requêtes à pertinences binaires (124 requêtes, `src/test/interets/`), jugées par l'équipe d'après les titres et descriptions, jamais par la direction :

| Jeu | Requêtes | Contenu | Statut vis-à-vis du glossaire |
| --- | --- | --- | --- |
| `requetes.json` | 38 | IA, données, finance, durable (français, un peu d'anglais) | a servi à le construire |
| `requetes-validation.json` | 16 | paraphrases et anglais, IA et gestion | écrit après la 1re version ; sert maintenant à le réviser |
| `requetes-hors-ia.json` | 38 | RH, finance, marketing, opérations, comptabilité, droit, sport, culture, économie | **vierge** pour la 1re version du glossaire ; sert ensuite à le réviser |
| `requetes-validation-2.json` | 16 | paraphrases et anglais, hors IA | écrit avant la révision ; sert à la réviser |
| `requetes-validation-3.json` | 16 | français et anglais, tous domaines | **écrit après la révision, jamais utilisé pour régler quoi que ce soit** |

Commande : `bun run evaluer-interets [dossiers de vecteurs]`. Les vecteurs denses se refont avec `scripts/vectoriser_cours.py` (sentence-transformers 6.2.0 ; `intfloat/multilingual-e5-small` rév. 614241f).

### Résultats (rappel@5 / MRR)

| Option | calibrage (38) | validation (16) | hors IA (38) | validation 2 (16) | **validation 3 (16)** | Moyenne pondérée (124) |
| --- | --- | --- | --- | --- | --- | --- |
| Étiquettes actuelles | 0,08 / 0,18 | 0,00 / 0,00 | 0,01 / 0,01 | 0,00 / 0,00 | 0,00 / 0,00 | 0,02 / 0,04 |
| BM25 sans racines | 0,59 / 0,82 | 0,50 / 0,61 | 0,66 / 0,84 | 0,35 / 0,48 | 0,77 / 0,80 | 0,60 / 0,74 |
| **BM25 + racines + titre ×3 + synonymes (retenu)** | **0,64 / 0,91** | **0,62 / 0,72** | **0,73 / 0,95** | **0,53 / 0,68** | **0,77 / 0,88** | **0,67 / 0,86** |
| Dense e5-small (Python, fp32) | 0,68 / 0,93 | 0,76 / 0,82 | 0,77 / 0,90 | 0,62 / 0,63 | 0,75 / 0,80 | 0,72 / 0,85 |
| Dense e5-small ONNX int8 (Node) | 0,68 / 0,93 | 0,77 / 0,85 | 0,74 / 0,91 | 0,62 / 0,63 | 0,75 / 0,76 | 0,71 / 0,84 |
| Dense bge-m3 | 0,73 / 0,92 | 0,77 / 0,97 | 0,82 / 0,89 | 0,62 / 0,74 | 0,79 / 0,81 | 0,76 / 0,88 |
| Hybride RRF (retenu + e5-small) | 0,69 / 0,94 | 0,71 / 0,86 | 0,80 / 0,91 | 0,51 / 0,63 | 0,77 / 0,82 | 0,71 / 0,87 |

Écarts de mesure : une requête de plus ou de moins sur un jeu de 16 déplace le rappel@5 d'environ 3 points. Seule la validation 3 est sans biais ; les autres jeux ont servi à régler le glossaire (voir ci-dessous). Les options écartées plus tôt (trigrammes, lissage par voisins denses, RRF lexical + trigrammes) n'ont rien apporté de net : le script les mesure toujours.

### Lecture

- Les étiquettes actuelles ne servent à rien pour un texte libre.
- Sur 124 requêtes, le lexical retenu est à 0,67 de rappel@5 et 0,86 de MRR ; le dense e5-small à 0,72 et 0,85. **L'écart est de 5 points de rappel@5 et nul en MRR**, pas de 20 comme le laissait croire le premier jeu d'IA.
- Sur le seul jeu vierge (validation 3), le lexical fait aussi bien ou mieux que le dense e5-small (0,77 / 0,88 contre 0,75 / 0,80).
- Le dense gagne surtout sur les paraphrases (« apprendre à coder », « investir en bourse ») et sur l'anglais requêté contre des cours français. Le lexical gagne quand le sujet ressemble à un titre ou à un thème de description, ce qui est la majorité des recherches.
- Le hybride RRF n'améliore pas le lexical seul de façon stable.
- Quantifier le modèle en int8 pour Node ne coûte rien en qualité.

### Par programme

Classement restreint aux cours de chaque programme (comme dans le moteur) ; seules comptent les requêtes dont un cours pertinent figure dans le programme. 149 programmes sur 153 ont au moins une requête applicable (rappel@5 pondéré : 0,90).

| Type de programme | Programmes | rappel@5 | MRR |
| --- | --- | --- | --- |
| Baccalauréat | 2 | 1,00 | 1,00 |
| Certificat | 24 | 0,94 | 0,89 |
| Microprogramme 1er cycle | 28 | 0,97 | 0,91 |
| Microprogramme 2e cycle | 30 | 0,91 | 0,86 |
| Microprogramme 3e cycle | 4 | 0,95 | 0,97 |
| D.E.S.S. | 25 | 0,85 | 0,80 |
| Maîtrise | 24 | 0,86 | 0,85 |
| MBA | 1 | 0,90 | 0,87 |
| Doctorat | 11 | 0,77 | 0,79 |

Les plus faibles (au moins 3 requêtes) : D.E.S.S. et microprogramme en entrepreneuriat et innovation (0,60), maîtrise en gestion des ressources humaines (0,64), D.E.S.S. en administration des affaires (0,67). Les doctorats sont plus bas : leurs cours sont des séminaires de recherche en anglais, que le glossaire couvre mal. Un programme à pool plus petit est plus facile à classer ; ces chiffres ne se comparent donc pas à ceux du corpus entier.

### Couverture des données

- Les 153 programmes référencent 841 numéros de cours distincts : 837 ont une description publique. **Quatre n'en ont pas** : 60032 et 60032A (Stratégies concurrentielle et commerciale), 80300 et 80300A (Théories fondamentales en ressources humaines). Un test (`tous-programmes.test.ts`) fixe cette liste : si elle change, il échoue.
- Sur les 1 018 fiches de hec.ca, 16 n'ont pas de description (56104, 46431A, 68006, 68050 à 68053, 60032, 46433A, 46434A, 46437A, 46440A, 46442A, 87000, 40413, 80300). Un cours sans description reçoit la remarque « Pas de description publique : votre sujet n'a pas pu être comparé à ce cours » ; il n'est pas pénalisé.
- Les 44 cours du classeur IA sont tous décrits (la version anglaise sans fiche propre lit la fiche française).
- Le moteur applique le sujet libre à tout programme servi : le test lance une recherche avec sujet sur le premier parcours d'un programme sur trois (51 sur 153) et vérifie que le statut est le même que sans sujet. Il ne reste que le planificateur, qui l'ignore (dette n° 22).
- Le glossaire de synonymes (70 groupes) est une liste française/anglaise du vocabulaire général de HEC, pas seulement de l'IA.

## Le dense en production : mesures réelles

Les vecteurs des 1 002 cours se précalculent hors ligne (3,5 Mo en JSON pour e5-small). Le vecteur de la **requête** de l'étudiant, lui, se calcule à l'exécution. Mesuré dans un dossier isolé, avec `@huggingface/transformers` 3.8.1 et `Xenova/multilingual-e5-small` quantifié int8 :

| Mesure | Résultat |
| --- | --- |
| Modèle | 118 Mo (`model_quantized.onnx`) |
| Dépendances installées (toutes plateformes) | 381 Mo (`onnxruntime-node` : 211 Mo, dont Linux x64 43 Mo, arm64 35 Mo) |
| Fichiers qu'embarquerait la fonction (trace `@vercel/nft`, outil qu'utilise Vercel) | **168 Mo sans le modèle, donc environ 286 Mo avec lui, au-dessus de la limite de 250 Mo** ; le binaire onnxruntime est tracé pour toutes les plateformes |
| Taille tenable après exclusions manuelles (Linux x64 seulement) | environ 180 à 200 Mo estimés, non vérifiés sur Vercel |
| Chargement du modèle, à froid | 0,5 à 0,7 s depuis le disque (17 s en le téléchargeant) |
| Latence par requête | 2 à 4 ms |
| Mémoire | 550 à 740 Mo résidents |
| Déterminisme | vecteur identique d'un appel à l'autre sur une même machine ; non vérifié entre macOS et Linux |
| Qualité | identique au fp32 (tableau plus haut) |

Autres voies écartées : une API d'embeddings externe (un aller-retour réseau par recherche, panne possible, le texte de l'étudiant part chez un tiers, version du modèle non maîtrisée) ; un vecteur statique par mot sans modèle à l'exécution (rappel@5 de 0,44 sur le calibrage, sous le lexical).

## Décision

Livrer la recherche **lexicale** : BM25 sur racines légères françaises et anglaises, titre compté trois fois, expressions équivalentes (`src/data/synonymes-interets.ts`, 70 groupes) ajoutées à poids 0,6.

Raisons :

- elle fait aussi bien que le dense en MRR (0,86 contre 0,85) et à 5 points près en rappel@5 sur 124 requêtes, et mieux que lui sur le jeu vierge ;
- le dense ne tient pas en production sans travail : 286 Mo par défaut contre une limite de 250 Mo, un modèle de 118 Mo à charger, 550 à 740 Mo de mémoire, une dépendance de 380 Mo à approuver, et un risque d'écarts de calcul entre plateformes pour un gain faible ;
- aucune nouvelle dépendance, aucun fichier à générer, index en 87 ms gardé en mémoire, classement en 3 à 80 ms (80 ms pour un mot très courant comme « gestion », qui touche des centaines de cours) ;
- même entrée, même sortie, par test ; explicable par les mots de l'étudiant retrouvés et une phrase de la description.

À quelles conditions le dense deviendrait préférable : la direction constate que les étudiants écrivent surtout des phrases libres, ou en anglais sur des cours français ; un déploiement d'essai sur Vercel confirme que `@huggingface/transformers` (avec exclusions des binaires macOS, Windows et arm64) tient sous 250 Mo et démarre en moins de 3 s. Dans ce cas : e5-small int8, vecteurs des cours précalculés et versionnés par `scripts/vectoriser_cours.py`, lexical gardé en repli.

### Comment le moteur s'en sert

- `preferences.interets.texte` (120 caractères) : champ « Un sujet précis » dans l'écran des envies.
- Le score d'un cours est rapporté au meilleur cours du corpus pour ce sujet (0 à 1). Sous 0,3, ni bonus ni raison.
- Bonus = `BONUS_DOMAINE[priorité] × score` : au plus 25 en priorité « obligatoires », 100 en priorité « intérêts », comme un domaine choisi. Un domaine et un sujet ne se cumulent pas (le plus grand compte).
- **Jamais un filtre.** Le sujet n'a pas d'option « obligatoire » ; un test lance une recherche avec et sans sujet sur un programme sur trois (51 sur 153) et vérifie que le statut est identique.
- Raisons : « Sa description recoupe votre sujet « … » : mots », et « Dans sa description : « phrase » ».
- Avertissements : sujet non lu (descriptions indisponibles) ; aucun cours proposé ne recoupe le sujet.
- Le texte du sujet n'est ni stocké ni tracé (`construireTrace` ne le lit pas).
- Calcul côté serveur (`src/server/moteur/pertinence/`, un fichier par rôle) ; le navigateur ne fait que saisir le texte.

## Conséquences

- Les titres entrent dans `descriptions-cours.json` (champ `titre`, `scripts/construire_descriptions.py`).
- Dettes ouvertes : n° 20 (dense), n° 21 (glossaire et jeux non validés par la direction), n° 22 (le planificateur ignore le sujet). Dette n° 19 : les thèmes fins n'ont plus de raison d'être.
