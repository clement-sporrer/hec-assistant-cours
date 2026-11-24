# Direction F : « L'essentiel » (10 nov. 2026)

Proposition faite à la demande d'un coéquipier, pour la comparer à la direction E (`../historique/marque/06-direction-e.md`), alors en ligne. Sa consigne : rester dans une couleur qui rappelle celle de HEC et ne pas saturer l'interface d'informations (logo, texte), pour que l'étudiant navigue facilement.

Dans la comparaison, E est l'**option A** et F l'**option B**. Planches dans `maquettes/f/`, comparaison côte à côte dans `maquettes/comparaison.png`. Résultat : l'équipe a voté B (quatre voix). Appliquée au site, à l'image de partage et aux one-pagers le 16 nov. 2026 ; règles dans `DESIGN.md`.

## Ce qui change par rapport à E

| Élément                    | Option A (E)                            | Option B (F)                                        |
| -------------------------- | --------------------------------------- | --------------------------------------------------- |
| Couleur de marque          | Prune `#35173F`                         | Marine `#0B2B5C`                                    |
| Accent                     | Abricot `#FFB25E`, action et cours rare | Bleu `#1466C0` pour les liens et les jauges         |
| Cours offert une fois l'an | Abricot                                 | Ambre `#F6C453`, seule couleur chaude de la page    |
| Fonds                      | Aplat prune en tête, lilas              | Blanc partout, ciel `#E8F1FB` pour la section école |
| Titres                     | Hedvig Letters Serif                    | Hanken Grotesk 700, la police du texte              |
| Logo                       | 36 px sur prune                         | 22 px sur blanc                                     |
| Texte de l'accueil         | 285 mots                                | 109 mots                                            |
| Navigation, téléphone      | Quatre onglets en haut                  | Quatre onglets en bas, sous le pouce                |
| Boutons                    | Pilule                                  | Rectangle, rayon de 8 px                            |

Ce qui est gardé : le signe des degrés, le titre « Votre session, sans conflit d'horaire. », le vrai horaire comme première image, les chiffres et les écrans.

## D'où vient le bleu

Relevé sur hec.ca avec dembrandt le 10 nov. 2026 : marine `#002855`, bleu `#0069BF`, bleu clair `#92C1E9`. Les teintes de F en sont voisines, pas identiques, et le logo de HEC n'apparaît nulle part : Credo reste un outil indépendant.

## Contrastes mesurés (WCAG, texte courant : 4,5 au moins)

| Paire                   | Rapport |
| ----------------------- | ------- |
| Blanc sur marine        | 13,9    |
| Encre sur blanc         | 17,3    |
| Bleu sur blanc          | 5,7     |
| Gris de texte sur blanc | 5,7     |
| Gris de texte sur ciel  | 5,0     |
| Encre sur ambre         | 10,6    |

## Pour et contre

- Pour : familier à un étudiant de HEC, moins à lire, une action par écran, navigation sous le pouce.
- Contre : peut passer pour un outil officiel de HEC ; marine et bleu sont la palette de beaucoup d'outils, donc moins reconnaissable ; à revoir pour vendre à une école qui n'est pas bleue.
- La sobriété et la navigation en bas ne dépendent pas de la couleur : on peut les reprendre dans A en gardant la prune.

## Marque blanche

`maquettes/f/marque-blanche.png` : le même écran aux couleurs de trois écoles (marine, bordeaux, vert). Depuis le 16 nov., le site porte ces trois thèmes (`src/data/marque/themes.ts`, essai par `?theme=bordeaux`). Habiller Credo pour une école revient à changer quatre jetons de `src/styles.css` (`DESIGN.md`, section « Marque blanche »). Pour le pitch : HEC est la preuve, la planche montre que l'outil se livre à toute école.
