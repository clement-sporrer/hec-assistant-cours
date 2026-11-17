# Direction D : « Le bloc » (10 nov. 2026)

**Non retenue (10 nov.) :** trop vive, ton de magazine, ne dit pas l'université. Suite : `06-direction-e.md`. Ses logos ont été remplacés dans `logo/` par ceux de la direction E.

Quatrième proposition, après le refus des trois premières (`04-maquettes.md`). Planches retirées du dépôt le 17 nov. (historique git, `docs/marque/maquettes/d/`) : `accueil`, `application`, `marque`. Logos dans `logo/`.

## Ce que le refus nous a appris

| Maquette      | Ce qui plaisait                | Ce qui a fait refuser                                    |
| ------------- | ------------------------------ | -------------------------------------------------------- |
| A. Partition  | La couleur, la typographie     | On ne comprend pas le rapport avec les cours             |
| B. Réseau     | La clarté, le côté sympathique | Trop proche de Pipeline, l'autre entreprise du fondateur |
| C. Indicateur | Le sérieux, la grille          | Fait journal papier à l'ancienne                         |

Conclusion : une métaphore rapportée demande une explication ou ressemble à autre chose. La consigne est « le plus clair, le plus beau, le plus cohérent ».

## L'idée

Aucune métaphore. La marque vient de l'objet même du produit : **un bloc de cours posé dans la semaine**. La première image qu'on voit est un vrai horaire.

| Élément          | Choix                                                       | D'où il vient                                                   |
| ---------------- | ----------------------------------------------------------- | --------------------------------------------------------------- |
| Signe            | Le C de Credo tracé sur la grille, qui tient un carré jaune | Le carré est un cours ; le jaune, celui qu'il ne faut pas rater |
| Nom              | Credo, écrit en entier                                      | Demande du fondateur                                            |
| Couleur possédée | Outremer `#1F2BD6`, en aplats                               | Gardée de A                                                     |
| Jaune `#FFD84A`  | Un seul sens : le cours offert une fois l'an                | Codex a relevé qu'il servait à deux choses                      |
| Titres           | Bricolage Grotesque, 300 et 800                             | Gardée de A                                                     |
| Texte            | Hanken Grotesk, chiffres alignés                            |                                                                 |
| Formes           | Blocs à 6 px de rayon, espacés de 6 px, ni ombre ni dégradé | La grille de C, sans ses filets ni ses capitales                |
| Ton de l'accueil | Une phrase qui dit ce qu'on obtient, un bouton              | La clarté de B                                                  |

Titre de l'accueil : « Votre session, sans conflit d'horaire. » (proposé par Codex, plus concret). La signature « Vos cours, dans le bon ordre. » reste en pied de page.

## Ce que Codex a critiqué, et ce qu'on en a fait

| Critique                                                                                               | Suite donnée                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trois blocs qui montent évoquent un graphique de croissance, et le territoire d'Asana et de monday.com | Signe abandonné                                                                                                                                                     |
| Des blocs sans repère peuvent être des tâches ou des immeubles                                         | Le signe est d'abord une lettre ; les blocs vivent dans la grille de la semaine, jamais seuls                                                                       |
| Le jaune a deux fonctions                                                                              | Un seul sens gardé. L'action principale est blanche sur outremer, noire sur blanc                                                                                   |
| À 16 px les petits arrondis et les espacements fins disparaissent                                      | Formes pleines, alignées sur une grille de 4 ; à vérifier sur un vrai favicon                                                                                       |
| Sa proposition : le C construit en trois blocs                                                         | Retenue, puis retravaillée deux fois : trois barres ressemblaient à une icône de menu, un montant et deux bras séparés se lisaient « E ». Le C est maintenant plein |

## Contrastes mesurés (WCAG, texte courant : 4,5 au moins)

| Paire                      | Rapport |
| -------------------------- | ------- |
| Blanc sur outremer         | 8,8     |
| Encre sur blanc            | 19,2    |
| Encre sur jaune            | 13,9    |
| Jaune sur outremer (signe) | 6,4     |
| Outremer sur pâle          | 7,5     |
| Gris de texte sur blanc    | 6,3     |

## Ce qui reste fragile

- Le signe peut encore se lire « E » ou « crochet » pour un œil pressé. À tester sur cinq personnes : « quelle lettre voyez-vous ? »
- Le mot « Credo » du logo est du texte : il faut le vectoriser avant de l'envoyer hors du web.
- L'outremer est vif : sur de longs écrans de saisie, il reste en bandeau et en boutons, pas en fond.
- Planches en largeur ordinateur ; les deux écrans de téléphone sont des maquettes, pas l'application.
- Polices chargées depuis Google Fonts pour la maquette ; à héberger chez nous à l'application.

## Si elle est retenue

1. Polices hébergées, jetons de couleur et de rayon dans `src/styles.css`.
2. Site étudiant, puis espace direction, puis image de partage.
3. One-pagers et deck.
4. `DESIGN.md` écrit depuis le résultat construit.
