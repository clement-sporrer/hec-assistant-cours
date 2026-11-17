# Direction E : « Les degrés » (10 nov. 2026)

Planches retirées du dépôt le 17 nov. 2026 : elles restent dans l'historique git (`docs/marque/maquettes/`).

Cinquième proposition. La direction D (`05-direction-d.md`) a été jugée trop vive et trop « magazine » : elle ne disait ni l'université, ni le parcours, ni l'élévation, et ne faisait pas premium. Planches dans `maquettes/e/`, logos dans `logo/`.

## Les trois choix du fondateur

| Question          | Réponse               |
| ----------------- | --------------------- |
| Monde de couleur  | Prune et abricot      |
| Image du logo     | Les degrés            |
| Police des titres | Empattements modernes |

## L'idée

En français, un **degré** est à la fois une marche et un grade universitaire. Chaque session est une marche ; le diplôme est en haut. L'image dit le parcours sans explication.

| Élément           | Choix                                                                                 | Pourquoi                                                       |
| ----------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Signe             | Trois marches qui montent vers un point abricot                                       | Les sessions, puis le diplôme                                  |
| Couleur de marque | Prune `#35173F`, en aplats                                                            | La couleur des toges ; profonde, premium, celle d'aucune école |
| Accent            | Abricot `#FFB25E` : l'action principale et le cours offert une fois l'an              | Chaud, vivant ; un lever de soleil sur la prune                |
| Fonds             | Blanc, pâle `#F3ECF7`, lilas `#E0CFEA`                                                | Teintés de prune plutôt que gris ou crème                      |
| Titres            | Hedvig Letters Serif, graisse normale, jamais en capitales                            | Académique sans être ancienne ; le calme fait premium          |
| Texte             | Hanken Grotesk, chiffres alignés                                                      | Lisible dans les tableaux                                      |
| Formes            | Rayons de 10 px, boutons en pilule, une seule ombre douce sous l'horaire de l'accueil | Plus doux que les blocs de D                                   |
| Motif             | Les marches, en pied des aplats prune                                                 | L'élévation, sans jamais passer devant le contenu              |

Ce qui est gardé de D : la première image est un vrai horaire, le titre « Votre session, sans conflit d'horaire. », la structure des pages, les deux registres.

## Contrastes mesurés (WCAG, texte courant : 4,5 au moins)

| Paire                   | Rapport |
| ----------------------- | ------- |
| Blanc sur prune         | 15,6    |
| Encre sur blanc         | 18,3    |
| Encre sur abricot       | 10,3    |
| Abricot sur prune       | 8,8     |
| Gris de texte sur blanc | 6,3     |

## Ce qui reste fragile

- Trois marches peuvent évoquer un podium ou un graphique de croissance (critique de Codex sur la direction D). Le point au sommet et le mot « degrés » aident ; à tester sur cinq personnes.
- Hedvig Letters Serif n'a qu'une graisse et pas d'italique : toute emphase passe par la taille ou la couleur.
- L'abricot a deux rôles (action, cours une fois l'an). Codex l'avait reproché au jaune de D. Ici l'action est un bouton, l'alerte un bandeau avec une icône : à surveiller à l'usage.
- Le mot « Credo » du logo est du texte : à vectoriser avant diffusion hors du web.
- Planches en largeur ordinateur ; polices chargées depuis Google Fonts pour la maquette.

## Si elle est retenue

1. Polices hébergées, jetons de couleur et de rayon dans `src/styles.css`.
2. Site étudiant, espace direction, image de partage.
3. One-pagers et deck.
4. `DESIGN.md` écrit depuis le résultat construit.
