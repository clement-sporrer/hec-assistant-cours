# Design

Écrit le 16 nov. 2026 depuis le site construit (`src/styles.css`, composants) et non depuis une intention. Vérité produit : `PRODUCT.md`. Raisons et maquettes : `docs/marque/07-direction-f.md`.

## Direction : « L'essentiel »

Retenue par vote de l'équipe (quatre voix pour B) face à « Les degrés » (`docs/marque/06-direction-e.md`). L'outil sert à choisir ses cours : ne reste à l'écran que ce qui aide à le faire. Page blanche, marine pour agir et titrer, une seule police, la navigation sous le pouce.

Ce que la direction refuse : les grands aplats de couleur, une seconde police pour les titres, le texte qui explique ce que l'écran montre déjà, les cartes dans des cartes.

## Couleur

Jetons dans `:root` de `src/styles.css`, exposés en classes Tailwind par `@theme inline`.

| Jeton                                     | Valeur                | Rôle                                                     | Contraste           |
| ----------------------------------------- | --------------------- | -------------------------------------------------------- | ------------------- |
| `--primary` (marine)                      | `#0b2b5c`             | Boutons, titres, onglet actif                            | Blanc dessus : 13,9 |
| `--primary-hover`                         | `#14407f`             | Survol des boutons                                       |                     |
| `--accent`, `--ring` (bleu)               | `#1466c0`             | Liens, jauges, choix retenu, focus                       | Sur blanc : 5,7     |
| `--ambre`                                 | `#f6c453`             | Le cours offert une seule saison, rien d'autre           | Encre dessus : 10,6 |
| `--foreground` (encre)                    | `#0f1b2d`             | Texte                                                    | Sur blanc : 17,3    |
| `--muted`                                 | `#f4f7fb`             | Fond de page                                             |                     |
| `--accent-soft`                           | `#e8f1fb`             | Choix retenu, cases libres                               |                     |
| `--eviter`                                | accent à 22 %         | Créneau « à éviter »                                     |                     |
| `--muted-foreground`                      | `#5b6779`             | Texte secondaire                                         | Sur blanc : 5,7     |
| `--warning-soft` / `--warning-foreground` | `#fdf1cf` / `#4a3600` | Alertes de report et avertissements (hypothèse, version) |                     |
| `--destructive`                           | `#b3261e`             | Erreurs, cours complet                                   |                     |
| `--border`, `--input`                     | `#dfe5ee`, `#7f8da3`  | Filets ; bord des champs (3:1 sur blanc)                 |                     |

Règles :

- L'ambre plein n'a qu'un emploi : le bloc du cours offert une seule saison dans le calendrier et sur l'image de partage. Les alertes prennent `warning-soft`.
- Les cours du calendrier ont six teintes autour du bleu (`--cours-1` à `--cours-6`). Aucune n'est ambre.
- Aucun aplat de marque, aucun dégradé. Une seule ombre, sous l'élément actif d'un sélecteur (`--shadow-actif`).

## Marque blanche

La couleur d'une école tient dans quatre jetons : `--primary`, `--primary-hover`, `--accent`, `--accent-soft`. Focus, bords et créneau « à éviter » en découlent. Les thèmes sont des données (`src/data/themes.ts` : marine, bordeaux, vert) ; un test vérifie le contraste de chacun. `?theme=bordeaux` dans l'adresse habille le site pour une démonstration. L'image de partage reste marine. Le marine d'origine est voisin de celui de HEC (`#002855` relevé sur hec.ca), pas identique ; le logo de HEC n'apparaît nulle part.

## Typographie

Une police : Hanken Grotesk 400, 500, 600, 700. Titres (`h1`, classe `titre`) en 700, marine, approche resserrée. Chiffres alignés (`.chiffres`, `time`).

Servie par le site (`public/fonts/`, deux fichiers variables, licence OFL) et déclarée dans `styles.css` : aucune requête vers un tiers.

## Formes

- Rayon de base : 8 px (`--radius`), boutons compris.
- `surface` : fond blanc, filet, rayon. Jamais une surface dans une surface.

## Navigation

`NavigationEtudiant.tsx` : les quatre lieux de l'étudiant. Sous 768 px, une barre fixée en bas de l'écran, l'onglet actif marqué d'un trait marine ; au-delà, dans l'en-tête. Le contenu garde une marge basse pour ne pas passer sous la barre.

## Signe et logo

`src/components/mise-en-page/Signe.tsx` : trois marches qui montent vers un point. Les marches prennent la couleur du texte, le point celle de l'accent. Fichiers : `docs/marque/logo/`, favicon `public/favicon.svg`.

- Petit : 20 px dans l'en-tête. Il signe, il ne décore pas.
- Version une couleur : le point prend la couleur des marches.
- Jamais étiré, tourné ni enfermé dans un cadre (le favicon, sur fond marine, est la seule exception).
- `credo-logo.svg` : le mot « Credo » est tracé en courbes depuis Hanken Grotesk 700, aucune police à installer.

## Composants

| Composant                                         | Où                                      | Note                                                                      |
| ------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| `btn-primary`, `btn-secondary`                    | `styles.css`                            | Marine plein ; blanc à filet                                              |
| `segment`, `tuile`, `field`                       | `styles.css`                            | Choix retenu : bord bleu et fond pâle                                     |
| `bloc-cours`, `bloc-cours-rare`, `pastille-cours` | `styles.css`, `CalendrierSemaine.tsx`   | Le cours une fois l'an est ambre                                          |
| Grille de la semaine                              | `GrilleSemaine.tsx`                     | Libre, à éviter (bleu pâle), indisponible (encre) ; chaque état est écrit |
| Alerte de report                                  | `ListeCours.tsx`, `FenetresUniques.tsx` | Fond ambre pâle, icône, phrase                                            |
| Image de partage                                  | `src/lib/image-horaire.ts`              | Bandeau marine, signe : la couleur de marque vit surtout ici              |

## Voix

Deux registres, une marque : `docs/marque/03-identite.md`. Glossaire : `docs/produit/spec-experience-2026-11-03.md`, section 6.

## Documents

One-pagers : `docs/one-pagers/page.css` porte la même palette et la même police.
