# Comment Credo fonctionne

Le trajet d'une demande, de la donnée à l'horaire, puis la façon dont le moteur décide et pourquoi ce modèle a été choisi. Pour installer et lancer l'outil : `../README.md`.

## De bout en bout

| Étape              | Ce qui se passe                                                                                                                | Où                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| 1. Collecter       | L'offre de cours (cours, groupes, séances, places) est lue dans HEC en ligne ; les programmes, fiches et préalables sur hec.ca | `scripts/collecte/extraire_hec_ca.py`, `data/raw/`, `docs/fiche-donnees.md`                    |
| 2. Structurer      | Programmes, cours et groupes reliés ; un catalogue par programme                                                               | `scripts/structurer_*.py`, `relier_hec.py`, `construire_programmes.py`, `data/clean/` |
| 3. Lire le dossier | Le relevé PDF donne programme, admission et cours faits, en mémoire seulement                                                  | `src/server/releve/`                                                                  |
| 4. Décider         | Filtres stricts (indisponibilités, langues, règles), score, recherche exhaustive : 3 horaires, une raison par cours            | `src/server/moteur/`                                                                  |
| 5. Montrer         | Bilan, alerte des cours offerts une seule saison, horaires, partage                                                            | `src/components/`                                                                     |
| 6. Mesurer         | Trace anonyme de chaque recherche ; inscriptions réelles par cours, par programme et pour l'école                              | `src/server/statistiques/`, `scripts/mesurer_*.py`                                    |

Où trouver quoi : `docs/LISEZ-MOI.md`. Chiffres du pitch : `docs/pitch/`. One-pagers : `docs/one-pagers/`.

## Comment le moteur décide

1. **Session.** Si l'horaire de la session visée n'est pas publié, il est repris de la dernière session de même saison (Hiver 2027 reprend Hiver 2026), et c'est affiché.
2. **Admissibilité selon le catalogue.** Restent les cours du cheminement non encore faits ; une variante française ou anglaise compte comme faite. Sont exclus les activités de recherche, les cours retirés pour les cohortes A2025 et suivantes et les blocs déjà remplis. Le cours de préparation 20712 n'entre que si l'admission l'exige.
3. **Règles de la direction.** Les préalables manquants retirent des cours ; les concomitants deviennent une contrainte de scénario.
   3 bis. **Total du programme.** Les crédits faits (un cours compté une fois, quelle que soit sa langue ; la préparation exigée à l'admission hors total), plus les crédits gardés pour une activité pas encore faite (mémoire, projet supervisé, stage), ne laissent qu'un reste : aucun scénario ne le dépasse. Une option ne prend que les crédits que les obligatoires restants lui laissent : le total ne se comble jamais avec des options au détriment d'un obligatoire. Un étudiant qui a atteint le total ne reçoit aucun cours, avec la raison. Total lu dans les caractéristiques de chaque page de hec.ca (null pour le MBA, qui ne l'affiche pas).
4. **Contraintes strictes de l'étudiant.** Aucun cours sur une case « indisponible ». Aucun cours dans une langue non cochée. Aucun cours écarté par l'étudiant (ni sa variante linguistique), depuis le formulaire ou d'un clic sur « Écarter » dans les résultats. Si un nombre de cours obligatoires est fixé, chaque scénario en contient exactement ce nombre.
5. **Score.** Il ne départage que ce qui reste permis :

   | Critère                 | Effet                                                                                                                                                                                                                             | Pourquoi                                                                                                             |
   | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
   | Catégorie               | préparation exigée 110, obligatoire de spécialisation 100, obligatoire du programme 80, option 40, avancé 30, au choix 20                                                                                                         | La condition d'admission d'abord, puis ce qui fait avancer le diplôme                                                |
   | Offert une seule saison | +40 si le cours n'a été vu qu'à la saison visée dans les horaires 2024-2026 (groupes à horaire complet seulement)                                                                                                                 | Le reporter, c'est attendre un an (ex. 60105, obligatoire, seulement l'hiver)                                        |
   | Familles et sujet libre | +25 × proximité (0 à 1), ou +100 × proximité si la priorité est « explorer mes intérêts » ; sous 0,3 de proximité, rien. 27 familles (`src/data/familles-interets.ts`), proposées selon le programme ; le plus grand bonus compte | L'étudiant écrit un sujet, le moteur le compare aux descriptions publiques (ADR-002) ; il classe, il n'exclut jamais |
   | Créneau à éviter        | −30 si un groupe tombe sur une case « à éviter » (signalé sous le cours)                                                                                                                                                          | Préférence : évitée si une autre option existe, jamais bloquante                                                     |

6. **Recherche.** Toutes les combinaisons du nombre de cours demandé, sans chevauchement, sans les deux variantes d'un même cours, dans les plafonds de blocs. Les 3 meilleures dont les ensembles de cours diffèrent deviennent les scénarios. S'il n'y en a aucune, le moteur lève chaque contrainte de l'étudiant une à une et recalcule : celles dont le retrait suffit sont présentées comme « ce qui bloque », avec les cours en cause (conflit d'horaire, indisponibilité, langue, préalable manquant), les autres comme « ce qui réduit aussi le choix ». Il ne propose ensuite que les assouplissements qui donnent un résultat. Même explication quand un horaire a moins de cours que demandé. Il n'assouplit jamais une indisponibilité ni une règle de la direction.

La recommandation des professeurs (parcours type) s'affiche à côté des scénarios, avec les cours déjà faits cochés. Elle guide l'étudiant sans modifier le choix.

Pourquoi si peu de critères dans le score : tout ce qui est une exigence (indisponibilité, langue, règle de la direction, nombre d'obligatoires) est un filtre, pas des points. Le score ne départage que les horaires déjà valides, avec 5 critères que l'étudiant comprend en lisant les raisons affichées.

## Plan jusqu'à la fin des cours

Écrit et testé, plus affiché depuis le 3 nov. (dette n° 18). Le moteur enchaîne les sessions (sans l'été, sauf si l'étudiant le demande) : chacune reçoit le meilleur horaire du moment, avec les cours faits avant elle, jusqu'à ce que le programme soit complet côté cours (`src/server/moteur/plan/`). Il donne la dernière session de cours, les crédits encore dus au mémoire, au projet ou au stage, et, pour chaque cours de la première session, ce que coûte son report (on refait le plan sans lui). Hypothèses affichées : au-delà des sessions publiées, l'offre reprend celle de la même saison ; le plan est glouton. Il ne dit jamais « fini » quand des crédits restent sans cours connus (spécialisations du B.A.A.). Horizon de 9 sessions ; au-delà d'un budget de calcul, le prix des reports n'est pas calculé, et la page le dit.

## L'expérience étudiant

1. **Dossier** : le relevé PDF d'abord. Il donne le programme (la ligne « Programme : M.Sc. Intelligence d'affaires » du relevé : le sigle désigne la famille, le reste la spécialisation ; sans cette ligne, le programme dont le relevé contient le plus de cours), l'année et la saison d'admission (premier trimestre passé dans ce programme) et les cours faits ou en cours. L'étudiant ne répond qu'à ce que le relevé ne dit pas (le parcours, par exemple) et vérifie le reste. Deux programmes à égalité sont proposés, jamais choisis à sa place. Sans relevé : programme, admission, cours à cocher. Rien du relevé n'est conservé.
2. **Semaine** : la session et le nombre de cours arrivent remplis, sur une ligne ; puis une grille lundi-vendredi sur les 4 créneaux HEC, libre au départ. Un toucher = à éviter, deux = indisponible. La légende dit l'effet de chaque état. « Affiner », replié sous la grille : nombre d'obligatoires, cours à garder ou à écarter, familles d'intérêts, sujet précis, priorité, langues.
3. **Horaires** : jusqu'à 3 horaires, la semaine en premier. Sous la liste, « Un autre cours vous tente ? » propose les cours qui entrent aussi dans la semaine (`src/server/moteur/autres-cours.ts`) ; en prendre un refait les horaires. L'image de partage prend la couleur du thème de l'école.

Résultats : 3 onglets A, B, C résumés par leurs jours de présence, un calendrier de la semaine (une couleur par cours), la liste des cours avec leurs raisons, la progression par bloc de crédits (fait, ajouté par le scénario affiché, restant), la recommandation du programme, un encadré toujours visible sur ce qui reste à confirmer dans HEC en ligne (horaire estimé, crédits supposés, préalables non saisis), et trois sorties : partager, copier la liste des cours et groupes, imprimer. Un cours offert une seule saison porte une alerte à part (« le reporter, c'est attendre un an »), dans la liste et sur le calendrier. Le bilan prévient quand ses exigences ne sont pas celles de l'année d'admission.

**Partager** produit une image de l'horaire (SVG dessiné depuis le scénario, converti en PNG dans le navigateur) avec le lien de l'outil. Sur téléphone, la feuille de partage du système l'envoie où l'étudiant veut (WhatsApp, Instagram, Messages, courriel). Sur ordinateur : télécharger, copier, ou ouvrir WhatsApp, le courriel ou Gmail avec le message écrit. Aucune clé, aucun compte, aucun envoi au serveur. Le moyen utilisé est compté de façon anonyme (événement `partage_horaire` de Vercel Analytics).

Les poids sont dans `src/server/moteur/evaluation.ts`, un test par règle dans `src/test/moteur/`.

## Le modèle de décision choisi, et pourquoi

### Où est l'IA

Le moteur de décision est le système d'IA du projet. La définition vue en séance 1 du cours : un système qui perçoit son environnement par des données, produit une prédiction, une catégorisation ou une recommandation, et influence ainsi son environnement. Ici, le moteur perçoit le profil de l'étudiant, le catalogue et les règles du programme, puis recommande un horaire qui oriente l'inscription.

Il relève de l'IA symbolique, pas de l'apprentissage automatique. Les trois techniques sont des chapitres classiques de Russell et Norvig, _Artificial Intelligence: A Modern Approach_ :

- **Système à base de connaissances** : les règles du catalogue et de la direction encodent l'expertise du programme. Chaque décision est tracée jusqu'à la règle qui l'a produite.
- **Satisfaction de contraintes** : conflits d'horaire, indisponibilités, langues, plafonds de blocs, préalables.
- **Agent fondé sur l'utilité** : la somme pondérée est une fonction d'utilité, et la recherche trouve la combinaison qui la maximise.

Le choix du type d'IA suit le produit : les données décrivent des règles et des horaires, pas un historique de choix d'étudiants. Un modèle appris n'aurait rien sur quoi s'entraîner, alors que des règles explicites existent et doivent être respectées à coup sûr. L'IA générative (le chat, facultatif) est une deuxième couche, côté interface.

### Ce qu'est le modèle

Un modèle d'aide à la décision multicritère, en trois temps :

1. **Contraintes éliminatoires.** Tout ce qui est une exigence retire des options : cheminement, cours déjà faits, règles de la direction, indisponibilités, langues, nombre d'obligatoires, domaine obligatoire. Une option qui viole une exigence n'est jamais proposée, quel que soit son score.
2. **Somme pondérée.** Chaque cours restant reçoit des points selon 4 facteurs (catégorie, rareté de l'offre, intérêt, créneau à éviter). Les poids traduisent une priorité explicite : d'abord ce qui fait avancer le diplôme, ensuite ce que l'étudiant préfère.
3. **Recherche exhaustive des combinaisons.** Le moteur évalue toutes les combinaisons du nombre de cours demandé, sans conflit d'horaire, et garde les 3 meilleures qui diffèrent par leurs cours. Le meilleur horaire n'est pas une suite de bons cours pris un par un : c'est le meilleur ensemble compatible.

Le résultat donne, pour chaque cours, les facteurs qui l'ont fait choisir, et pour chaque cours écarté, la règle qui l'écarte.

### Pourquoi ce modèle répond au problème

Le problème est une sélection sous contraintes, pas une tâche de langage. Un étudiant a quelques dizaines de cours admissibles et en choisit 3 à 5. Les horaires peuvent se chevaucher, et les blocs de crédits et les préalables imposent des règles. Le diagnostic du 28 oct. 2026 (`docs/historique/diagnostic-2026-10-28.md`) l'établit à partir du code et des séances 6 et 8.

- **Il suit la décision d'équipe de la séance 6.** Le LLM sert d'interface (comprendre, reformuler) et l'horaire est calculé de façon déterministe pour éviter les hallucinations. Le prototype N8N faisait l'inverse : le LLM construisait les scénarios.
- **Explicable.** Chaque choix porte sa raison. Un étudiant ou la direction peut contester une règle précise ou un poids précis, pas une boîte noire.
- **Optimal sur ce qu'il sait.** Aucune combinaison valide n'est oubliée. Sur le vrai catalogue, 6 cours se calculent en moins de 2 s (testé).
- **Reproductible et testable.** Même entrée, même sortie. Chaque règle a son test dans `src/test/moteur/`.
- **Réglable par le programme.** Les poids sont des constantes nommées (`src/server/moteur/evaluation.ts`) et les règles se modifient dans `/direction`, sans réentraîner quoi que ce soit.
- **Honnête sur ses limites.** Aucune donnée inventée. Les hypothèses (crédits présumés, horaires repris d'une session antérieure) sont affichées à l'étudiant.
- **Sans coût par recherche.** Le moteur n'appelle aucun LLM ; pas de serveur N8N, pas de tunnel. Seul le chat, facultatif, appelle un modèle, une fois par question posée.

### Modèles écartés

| Modèle                                                             | Raison du rejet                                                                                                            |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| LLM qui choisit les cours (prototype N8N)                          | Résultat différent à chaque appel, peut inventer un cours ou un horaire, coût et latence à chaque requête (jusqu'à 180 s)  |
| Modèle appris (classification, filtrage collaboratif)              | Aucun historique d'étudiants pour l'entraîner : les tables étudiantes de la BD sont vides                                  |
| Solveur d'optimisation (programmation linéaire ou par contraintes) | Surdimensionné pour quelques milliers de combinaisons, et un score additif se lit plus facilement qu'une fonction objectif |
| Classement cours par cours, sans recherche de combinaisons         | Peut proposer 3 bons cours qui se chevauchent, ou rater un meilleur ensemble                                               |

L'IA générative garde une place, comme interface : le chat de l'écran des horaires, éteint sans `MISTRAL_API_KEY`, répond aux questions sur l'horaire affiché. Il ne traduit pas encore une demande (« rien le vendredi ») en préférences. Le moteur calcule, le LLM ne décide pas.
