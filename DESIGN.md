# Design

Écrit le 16 nov. 2026 depuis le site construit (`src/styles.css`, composants) et non depuis une intention. Vérité produit : `PRODUCT.md`. Raisons et maquettes : `docs/marque/07-direction-f.md`.

## Direction : « L'essentiel »

Retenue par vote de l'équipe (quatre voix pour B) face à « Les degrés » (`docs/historique/marque/06-direction-e.md`). L'outil sert à choisir ses cours : ne reste à l'écran que ce qui aide à le faire. Page blanche, marine pour agir et titrer, une seule police, la navigation sous le pouce.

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

La couleur d'une école tient dans quatre jetons : `--primary`, `--primary-hover`, `--accent`, `--accent-soft`. Focus, bords et créneau « à éviter » en découlent. Les thèmes sont des données (`src/data/themes.ts` : marine, bordeaux, vert) ; un test vérifie le contraste de chacun. `?theme=bordeaux` dans l'adresse habille le site pour une démonstration. L'image de partage prend la couleur du thème (bandeau et signe). Le marine d'origine est voisin de celui de HEC (`#002855` relevé sur hec.ca), pas identique ; le logo de HEC n'apparaît nulle part.

## Typographie

Une police : Hanken Grotesk 400, 500, 600, 700. Titres (`h1`, classe `titre`) en 700, marine, approche resserrée. Chiffres alignés (`.chiffres`, `time`).

Servie par le site (`public/fonts/`, deux fichiers variables, licence OFL) et déclarée dans `styles.css` : aucune requête vers un tiers.

## Formes

- Rayon de base : 8 px (`--radius`), boutons compris.
- `surface` : fond blanc, filet, rayon. Jamais une surface dans une surface.

## La semaine, pièce maîtresse

Recomposition du 16 nov. 2026, après un audit du parcours (20/40 à la grille de Nielsen, `docs/historique/critique-parcours-2026-11-16.md`). L'identité ne change pas ; la composition, si.

- **Horaires** : le calendrier vient en premier, cadré sur les heures de cours (`plageCadree`, six heures au moins) et non plus sur 8 h à 22 h. Derrière les blocs, ce que l'étudiant a dit de sa semaine : hachures pour « indisponible », bleu pâle pour « à éviter ». L'image de partage garde la journée entière.
- **Une raison par cours** : sa place dans le programme est toujours écrite (« Obligatoire de la spécialisation »), puis ce qui le distingue ; au-delà de deux, au clic.
- **L'action fixée en bas** (`barre-action`) : « C'est mon choix » sur l'écran des horaires, « Voir mes horaires » sur celui de la semaine. Au téléphone, elle se pose au-dessus de la navigation. Partager, copier et imprimer viennent après le choix, sous la liste ; le partage montre l'image avant de l'envoyer.
- **Votre semaine** : un écran, une question. La session et le nombre de cours arrivent remplis, sur une ligne ; les précisions rares sont dans « Affiner ». Cases de 54 px au téléphone.
- **Bilan** : une jauge épaisse pour le diplôme entier, puis les deux lignes de crédits.
- **Dossier** : une barre d'avancement à la place de « Question 1 sur 4 ».

## Feuille et chat

- **Feuille** (`mise-en-page/Feuille.tsx`) : ce qui s'ouvre par-dessus l'écran sans le quitter. Au téléphone elle monte du bas, se tire vers le bas pour se fermer (l'élan du geste décide, `use-tirer-pour-fermer.ts`) ; sur grand écran, une fenêtre au centre. La fiche d'un cours et le chat y vivent.
- **Chat** (`assistant/chat/ChatHoraire.tsx`) : une tête posée en bas à droite de l'écran des horaires (`bulle-chat`), au-dessus de la barre d'action, présente seulement si l'école l'a branché. Sur grand écran, une étiquette « Une question ? » l'accompagne. La tête (`TeteChat.tsx`) : une bulle marine qui sourit, son antenne finie par le point bleu du signe ; elle suit le thème et ne bouge pas d'elle-même. Elle porte la seule autre ombre du site, pour se détacher de la page. Trois questions proposées à l'ouverture, bulles marine pour l'étudiant et grises pour la réponse, et sous le champ ce qui part au modèle et ce qui n'y part pas.
- **Haut de l'écran des horaires** : une rangée. Le titre, le rappel de la demande avec son lien « Modifier », et le nombre de cours à côté.
- **Raison d'un cours** : sa place dans le programme en gris, sans insister ; pour en savoir plus, le chat.
- **Un autre cours vous tente ?** (`resultats/AutresCours.tsx`) : sous la liste, les cours qui entrent aussi dans la semaine de l'étudiant, les mieux classés d'abord, cinq visibles. « Prendre » garde le cours et refait les horaires. Né d'un parcours réel du 16 nov. : sept recherches pour changer deux options, en écartant un cours à la fois. La liste vient du moteur (`server/moteur/autres-cours.ts`), qui ne propose que ce qui tient sans conflit.
- **Cours déjà faits** : listés à l'étape Dossier, sous les crédits, avec un bouton pour corriger.

## Accessibilité mesurée

Audit du 16 nov. 2026 sur dix écrans à 375 px, corrigé dans la foulée.

- Cible tactile de 44 px sur écran tactile (`--cible-tactile`, appliquée par `@media (pointer: coarse)` aux boutons secondaires, choix segmentés, champs et pastilles) ; à la souris, les contrôles gardent leur hauteur.
- Texte à 12 px au moins ; champs à 16 px au doigt pour que le téléphone ne zoome pas à la saisie.
- `scroll-padding-bottom` : un élément qui reçoit le focus ne passe pas sous la barre d'action.
- Texte à 200 % : aucun débordement sur le bilan, la semaine et les horaires.
- L'écran des horaires se charge à la demande (`lazy` dans `routes/index.tsx`).
- Non essayé : lecteur d'écran réel, appareil tactile réel.

## Mouvement

Une courbe (`--sortie`), trois gestes, rien d'autre.

- Tout bouton répond à l'appui (`scale(0.97)`, 100 ms).
- Un écran qui arrive monte de 8 px (`entree`, 320 ms).
- Les blocs de cours se posent dans la semaine l'un après l'autre (`bloc-pose`), à l'arrivée d'un horaire et à chaque changement entre A, B et C. C'est le seul mouvement appuyé.

`prefers-reduced-motion` coupe les entrées ; `prefers-reduced-transparency` rend la barre d'action opaque.

## Navigation

`NavigationEtudiant.tsx` : le parcours est une suite de trois étapes, toujours visibles et dans cet ordre : Dossier, Semaine, Horaires. Mêmes noms sur téléphone et sur ordinateur. « Horaires » reste éteint tant qu'aucune recherche n'est lancée. Modifier son dossier, c'est rester à l'étape Dossier ; effacer le dossier se fait là, plus par une icône dans l'en-tête.

- Sous 768 px : barre d'onglets fixée en bas, icône et libellé, l'étape en cours sur une pastille bleu pâle. Translucide, le contenu passe dessous.
- Au-delà : un fil dans l'en-tête, les étapes séparées par un chevron.

Sur l'écran des horaires, glisser le calendrier de côté passe à l'horaire voisin (`use-glissement.ts`, `lib/glissement.ts`) : il suit le doigt, résiste aux bords, et l'élan du geste décide au lâcher. Les onglets A, B, C restent le chemin au clavier et à la souris.

La page est blanche ; l'horaire n'est plus dans une carte. Les filets séparent, les cartes sont réservées à ce qui est autonome (le formulaire du dossier, la progression).

## Espace direction

Recomposé le 16 nov. 2026 pour que le gain se lise avant les tableaux.

- **Menu en deux temps** (`EspaceDirection.tsx`, `src/data/direction/direction.ts`) : Lire (vue d'ensemble, inscriptions, demande des étudiants, rapport de session), puis Régler (recommandations, règles). Colonne à gauche sur grand écran, rangée défilante au téléphone.
- **Portée choisie une fois** (`PorteeDirection.tsx`) : toute l'école ou un programme, et la session. Elle tient d'une section à l'autre ; un clic sur un programme dans une liste y descend.
- **Vue d'ensemble** (`SyntheseEcole.tsx`, `SyntheseProgramme.tsx`, `Constat.tsx`) : une phrase d'état, puis trois constats. Chaque constat est un chiffre en grand continué par sa phrase (« 49 groupes sont remplis à moins de la moitié »), puis ce qu'il coûte ou retarde. Rouge pour ce qui bloque des étudiants, marine pour le reste. Deux listes « où agir d'abord » renvoient au détail.
- **Un montant porte toujours son hypothèse** : `src/data/direction/hypotheses-gain.ts` nomme le coût supposé d'un groupe et sa source ; l'écran l'affiche sous le montant, sur fond d'avertissement.
- Les sommes et les tris de la vue d'ensemble sont dans `lib/synthese-direction.ts`, testés ; aucun calcul dans les composants.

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
| Image de partage                                  | `src/lib/affichage/image-horaire.ts`              | Bandeau à la couleur du thème, signe : la marque vit surtout ici          |

## Voix

Deux registres, une marque : `docs/marque/03-identite.md`. Glossaire : `docs/produit/spec-experience-2026-11-03.md`, section 6.

## Documents

One-pagers : `docs/one-pagers/page.css` porte la même palette et la même police.
