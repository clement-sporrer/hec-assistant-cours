# Design

Écrit le 10 nov. 2026 depuis le site construit (`src/styles.css`, composants) et non depuis une intention. Vérité produit : `PRODUCT.md`. Raisons et maquettes : `docs/marque/06-direction-e.md`.

## Direction : « Les degrés »

Un degré est une marche et un grade. Chaque session est une marche vers le diplôme. La marque monte, posément : prune des toges, un abricot pour ce qui compte, des titres à empattements en graisse normale.

Ce que la direction refuse : le ton magazine (aplats vifs, titres très gras), le bleu marine et turquoise, les cartes dans des cartes, toute métaphore qu'il faut expliquer.

## Couleur

Jetons dans `:root` de `src/styles.css`, exposés en classes Tailwind par `@theme inline`.

| Jeton                                     | Valeur                | Rôle                                                                   | Contraste           |
| ----------------------------------------- | --------------------- | ---------------------------------------------------------------------- | ------------------- |
| `--primary` (prune)                       | `#35173f`             | Aplats de marque, boutons, titres                                      | Blanc dessus : 15,6 |
| `--prune-vive`                            | `#5a2a6b`             | Survol, jauges, marches en motif, focus, liens                         | Sur blanc : 10,6    |
| `--abricot`                               | `#ffb25e`             | L'action principale sur aplat prune ; le cours offert une seule saison | Encre dessus : 10,3 |
| `--foreground` (encre)                    | `#1c1024`             | Texte                                                                  | Sur blanc : 18,3    |
| `--muted`                                 | `#f7f2fa`             | Fond de page                                                           |                     |
| `--accent-soft`                           | `#f3ecf7`             | Choix retenu, cases libres                                             |                     |
| `--lilas`                                 | `#e0cfea`             | Créneau « à éviter », texte secondaire sur prune                       |                     |
| `--muted-foreground`                      | `#6b5a75`             | Texte secondaire                                                       | Sur blanc : 6,3     |
| `--warning-soft` / `--warning-foreground` | `#ffe8cc` / `#6a3b08` | Avertissements ordinaires (hypothèse, version du programme)            |                     |
| `--destructive`                           | `#b3261e`             | Erreurs, cours complet                                                 |                     |
| `--border`, `--input`                     | `#e2d8ea`, `#94809f`  | Filets ; bord des champs (3:1 sur blanc)                               |                     |

Règles :

- L'abricot plein n'a que deux emplois : le bouton `btn-abricot` sur un aplat prune, et le cours offert une seule saison (bloc du calendrier, alerte). Un avertissement ordinaire prend `warning-soft`.
- Les cours du calendrier ont six teintes autour de la prune (`--cours-1` à `--cours-6`). Aucune n'est abricot.
- Aucun dégradé. Une seule ombre, sous l'élément actif d'un sélecteur (`--shadow-actif`).
- Les fonds sont teintés de prune, jamais gris ni crème.

## Typographie

| Usage                         | Police                            | Règle                                                                                                                                                           |
| ----------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Titres (`h1`, classe `titre`) | Hedvig Letters Serif              | Graisse normale, la seule qu'elle ait. Jamais en gras, en capitales ni en italique. Une règle hors couche dans `styles.css` passe devant les classes de graisse |
| Texte, tableaux, boutons      | Hanken Grotesk 400, 500, 600, 700 | Chiffres alignés (`.chiffres`, `time`)                                                                                                                          |

Chargées depuis Google Fonts (`src/routes/__root.tsx`). À héberger chez nous avant un déploiement dans une école.

## Formes

- Rayon de base : 10 px (`--radius`). Boutons en pilule.
- `surface` : fond blanc, filet, rayon. Jamais une surface dans une surface.
- Le motif `degres` : trois marches en pied d'un aplat prune, derrière le contenu. Utilisé sur le bilan.

## Signe et logo

`src/components/mise-en-page/Signe.tsx` : trois marches qui montent vers un point abricot. Les marches prennent la couleur du texte. Fichiers : `docs/marque/logo/`, favicon `public/favicon.svg`.

- Version une couleur : le point prend la couleur des marches.
- Jamais étiré, tourné ni enfermé dans un cadre (le favicon, sur fond prune, est la seule exception).
- Le mot « Credo » est composé dans la police des titres ; à vectoriser pour tout usage hors du web.

## Composants

| Composant                                         | Où                                      | Note                                                                                                        |
| ------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `btn-primary`, `btn-secondary`, `btn-abricot`     | `styles.css`                            | Prune sur blanc ; abricot seulement sur prune                                                               |
| `segment`, `tuile`, `field`                       | `styles.css`                            | Choix retenu : bord prune vive et fond pâle                                                                 |
| `bloc-cours`, `bloc-cours-rare`, `pastille-cours` | `styles.css`, `CalendrierSemaine.tsx`   | Le cours une fois l'an est abricot                                                                          |
| Grille de la semaine                              | `GrilleSemaine.tsx`                     | Libre, à éviter (lilas), indisponible (encre) ; chaque état est écrit                                       |
| Alerte de report                                  | `ListeCours.tsx`, `FenetresUniques.tsx` | Abricot plein, icône, phrase                                                                                |
| Image de partage                                  | `src/lib/image-horaire.ts`              | Bandeau prune, signe ; titre en empattements du système, car une image n'a pas accès aux polices de la page |

## Voix

Deux registres, une marque : `docs/marque/03-identite.md`. Glossaire : `docs/produit/spec-experience-2026-11-03.md`, section 6.

## Documents

One-pagers : `docs/one-pagers/page.css` porte la même palette et les mêmes polices.
