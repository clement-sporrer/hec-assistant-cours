# ADR-002 : recherche par intérêt, lexicale et déterministe

**Statut :** Acceptée pour le lexical ; le dense reste à décider (voir « Suite »)
**Date :** 3 nov. 2026
**Décideurs :** Clément Sporrer (équipe TECH60711)

## Contexte

Les thèmes fins (`src/data/etiquettes.ts`) sont attribués d'après les titres et jamais validés : ils sont masqués (dette n° 19). Ils couvrent 30 cours sur 1 002 décrits. L'étudiant doit pouvoir écrire un intérêt en texte libre (« apprentissage automatique en finance ») et voir les cours classés d'après leur description publique. Contraintes du projet : même entrée, même sortie ; aucun LLM dans la décision ; l'intérêt classe, il n'exclut jamais ; chaque choix porte sa raison.

## Mesure

Corpus : `data/clean/descriptions-cours.json`, 1 002 cours (titre + description). Deux jeux de requêtes à pertinences binaires, jugées par l'équipe d'après les titres et descriptions :

- **calibrage** (38 requêtes, `src/test/interets/requetes.json`) : vu pendant la conception, dont le glossaire de synonymes qui en a été tiré en partie ;
- **validation** (16 requêtes, `src/test/interets/requetes-validation.json`) : rédigé après le glossaire et jamais utilisé pour le régler. C'est le chiffre qui compte.

Commande : `bun run evaluer-interets [dossiers de vecteurs]`. Les vecteurs denses se refont avec `scripts/vectoriser_cours.py` (sentence-transformers 6.2.0, modèles aux révisions Hugging Face du 3 nov. 2026, par exemple `intfloat/multilingual-e5-small` rév. 614241f).

| Option | rappel@5 calib. | MRR calib. | rappel@5 valid. | MRR valid. | nDCG@10 valid. | ms/requête |
| --- | --- | --- | --- | --- | --- | --- |
| (d) étiquettes actuelles | 0,083 | 0,180 | 0,000 | 0,000 | 0,000 | < 0,1 |
| (a0) BM25, mots entiers | 0,592 | 0,820 | 0,497 | 0,609 | 0,555 | 0,1 |
| (a1) BM25 + racines légères | 0,569 | 0,855 | 0,510 | 0,605 | 0,534 | 0,1 |
| (a2) a1 + titre ×3 | 0,587 | 0,882 | 0,542 | 0,615 | 0,559 | 0,1 |
| (a3) BM25 sur trigrammes | 0,576 | 0,878 | 0,615 | 0,689 | 0,593 | 1 à 2 |
| **(a4) a2 + synonymes (retenu)** | **0,631** | **0,914** | **0,563** | **0,636** | **0,594** | **0,1** |
| (b) dense e5-small (118 M param.) | 0,677 | 0,927 | 0,757 | 0,818 | 0,768 | 0,6 (+ requête, voir plus bas) |
| (b) dense e5-base | 0,686 | 0,913 | 0,716 | 0,833 | 0,776 | 1 |
| (b) dense bge-m3 | 0,734 | 0,921 | 0,765 | 0,969 | 0,836 | 1,4 |
| (b) dense MiniLM multilingue | 0,488 | 0,702 | 0,498 | 0,478 | 0,444 | 0,6 |
| (c) hybride RRF a4 + e5-small | 0,652 | 0,939 | 0,623 | 0,778 | 0,667 | 1 |
| (c) hybride RRF a4 + e5-base | 0,680 | 0,930 | 0,635 | 0,733 | 0,661 | 1,3 |
| (a5) a4 lissé par 5 à 10 voisins denses | 0,670 à 0,697 | 0,889 à 0,920 | 0,540 | 0,536 à 0,635 | 0,558 à 0,602 | 0,3 à 1 |
| (a6) RRF a4 + trigrammes | 0,621 | 0,898 | 0,606 | 0,698 | 0,618 | 1,6 |

Latences : temps de classement en mémoire sur un portable, requête déjà vectorisée pour le dense. Les écarts d'une exécution à l'autre sont de l'ordre de ×2 : seul l'ordre de grandeur compte.

### Lecture

- Les étiquettes actuelles ne servent à rien pour un texte libre : 8 % de rappel@5 et 0 % en validation.
- Le lexical simple trouve déjà la moitié des cours pertinents dans le top 5. Les racines légères et le titre ×3 ajoutent peu ; les synonymes corrigent surtout l'écart français/anglais (calibrage).
- Le dense bat nettement le lexical sur la validation (rappel@5 de 0,76 contre 0,56, MRR de 0,82 à 0,97 contre 0,64) : il comprend les paraphrases (« apprendre à coder », « gérer une équipe diversifiée ») et le passage d'une langue à l'autre.
- Le hybride RRF ne bat pas le dense seul ici : le lexical dilue un bon classement.
- Le lissage par voisins denses (a5) n'aide pas en validation.
- Aucun modèle n'est « le meilleur partout » : MiniLM est nettement moins bon, e5-small suffit face à e5-base, bge-m3 est le plus fort et 5 fois plus gros.

Limites de la mesure : 54 requêtes, jugées par une seule équipe d'après les titres, jamais par la direction. Le jeu favorise un peu le lexical (pertinences fixées d'après des titres) et pénalise le dense sur les requêtes anglaises sur cours français. La validation n'a que 16 requêtes : deux requêtes de plus ou de moins déplacent le rappel d'environ 3 points.

## Le dense exige un calcul à l'exécution

Les vecteurs des 1 002 cours se précalculent hors ligne (3,5 Mo en JSON pour e5-small, environ 0,4 Mo en int8). Mais le vecteur de la **requête** de l'étudiant ne peut pas être précalculé : c'est un texte libre. Trois voies, mesurées ou chiffrées :

| Voie | Taille et coût | Latence | Déterminisme | Verdict |
| --- | --- | --- | --- | --- |
| Modèle embarqué (ONNX, `@huggingface/transformers` 3.8.1, e5-small int8) | modèle 118 Mo ; dépendances installées 334 Mo (dont `onnxruntime-node` 212 Mo), au-dessus de la limite de 250 Mo d'une fonction Vercel sans élagage | non mesurée ici (l'installation d'essai a échoué à l'extraction) ; Python/CPU : 88 ms par requête, chargement du modèle en plus au démarrage à froid | vecteur identique d'un appel à l'autre sur la même machine ; un ex æquo peut changer d'une plateforme à l'autre | Possible, lourd, à valider en préproduction |
| API d'embeddings externe | coût négligeable (quelques tokens par requête) | un aller-retour réseau par recherche, plus la panne possible | le fournisseur peut changer de modèle ; le texte de l'étudiant part chez un tiers | Rejetée : contredit « sans réseau » et la confidentialité |
| Vecteur statique par mot (moyenne des vecteurs de mots, sans modèle à l'exécution) | 8 300 mots du corpus, ≈ 3 Mo en int8 | < 1 ms | oui | Rejetée : rappel@5 de 0,44 sur le calibrage, sous le lexical |

## Décision

Livrer la recherche **lexicale (a4)** : BM25 sur racines légères françaises et anglaises, titre compté trois fois, expressions équivalentes (`src/data/synonymes-interets.ts`, 45 groupes) ajoutées à poids 0,6.

Pourquoi :

- aucune nouvelle dépendance, aucun fichier à générer, index de 1 002 cours construit en 70 ms et gardé en mémoire ;
- même entrée, même sortie, vérifié par test ; classement stable (égalités départagées par numéro) ;
- explicable : les mots de l'étudiant retrouvés dans la description et la phrase qui les contient, telle que publiée ;
- bien au-dessus de l'existant (0,56 à 0,63 de rappel@5 contre 0,08).

Rejetées : le dense seul et le hybride, **pour le coût d'exécution et non pour la qualité** (voir ci-dessus) ; les trigrammes (10 à 20 fois plus lents, pas meilleurs au calibrage, gain non confirmé) ; le lissage par voisins ; l'étiquetage manuel par la direction comme voie principale.

### Comment le moteur s'en sert

- `preferences.interets.texte` (120 caractères) : champ « Un sujet précis » dans l'écran des envies.
- Le score d'un cours est rapporté au meilleur cours du corpus pour ce sujet (0 à 1). Sous 0,3, ni bonus ni raison.
- Bonus = `BONUS_DOMAINE[priorité] × score` : au plus 25 en priorité « obligatoires », 100 en priorité « intérêts », comme un domaine choisi. Un domaine et un sujet ne se cumulent pas (le plus grand compte).
- **Jamais un filtre.** Le sujet n'a pas d'option « obligatoire » : un cours sans correspondance reste proposable, test à l'appui.
- Raisons : « Sa description recoupe votre sujet « … » : mots », et « Dans sa description : « phrase » ».
- Donnée absente : un cours sans description publique n'est pas pénalisé, il reçoit la remarque « Pas de description publique : votre sujet n'a pas pu être comparé à ce cours ».
- Avertissements : sujet non lu (descriptions indisponibles) ; aucun cours proposé ne recoupe le sujet.
- Le texte du sujet n'est ni stocké ni tracé (`construireTrace` ne le lit pas).
- Le calcul se fait côté serveur (`src/server/moteur/pertinence/`, un fichier par rôle) ; le navigateur ne fait que saisir le texte.

## Conséquences

- Les titres entrent maintenant dans `descriptions-cours.json` (champ `titre`, `scripts/construire_descriptions.py`).
- Dette ouverte : n° 20 (dense), n° 21 (glossaire et jeu d'évaluation non validés), n° 22 (le planificateur ignore le sujet). Dette n° 19 : les thèmes fins n'ont plus de raison d'être.

## Suite

Décision à prendre : le gain du dense (environ +20 points de rappel@5 en validation) vaut-il un modèle embarqué (≈ 330 Mo de dépendances, démarrage à froid) ? Si oui : e5-small int8 via `@huggingface/transformers`, vecteurs des cours précalculés par `scripts/vectoriser_cours.py` et versionnés, lexical conservé en repli. Sinon : étendre le glossaire d'après les recherches réelles.
