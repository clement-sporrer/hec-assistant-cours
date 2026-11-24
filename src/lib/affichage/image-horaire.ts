import type { Scenario } from "@/domain/etudiant/recommandation";
import { JOURS_OUVRES } from "@/data/creneaux";
import { NOM_PRODUIT } from "@/data/marque/produit";
import { titreDuPartage } from "@/lib/fichiers/partage";
import { THEME_PAR_DEFAUT, THEMES, type Theme } from "@/data/marque/themes";
import { enHeures, plageHoraire, PAS_REPERES } from "@/lib/affichage/scenario-affichage";

// L'horaire en image, à partager : un SVG dessiné depuis le scénario, sans capture d'écran ni bibliothèque.
// Format portrait 4:5, lisible dans une conversation comme dans une story. Mise en forme seulement.

export const LARGEUR_IMAGE = 1080;
export const HAUTEUR_IMAGE = 1350;

const MARGE = 64;
const HAUT_BANDEAU = 196;
const HAUT_GRILLE = 250;
const BAS_GRILLE = 900;
const LARGEUR_HEURES = 70;
const HAUT_LEGENDE = 960;
const PAS_LEGENDE = 50;
const COURS_EN_LEGENDE_MAX = 6;
const TITRE_LEGENDE_MAX = 52;
// Teintes des cours : les mêmes que --cours-1 à --cours-6 de styles.css. L'image est dessinée hors de la page,
// sans accès à ses variables ni à ses polices : la couleur de l'école lui arrive par le thème, le reste est ici.
const TEINTES = [255, 215, 290, 185, 150, 330];
const AMBRE = "#f6c453";
const ENCRE = "#0f1b2d";
const ENCRE_DOUCE = "#5b6779";
const TRAIT = "#dfe5ee";
const POLICE = "system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

const echapper = (texte: string) =>
  texte.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const couper = (texte: string, max: number) =>
  texte.length > max ? `${texte.slice(0, max - 1).trimEnd()}…` : texte;

const texte = (
  x: number,
  y: number,
  contenu: string,
  { taille = 28, graisse = 400, couleur = ENCRE, ancre = "start" } = {},
) =>
  `<text x="${x}" y="${y}" font-family="${POLICE}" font-size="${taille}" font-weight="${graisse}" fill="${couleur}" text-anchor="${ancre}">${echapper(contenu)}</text>`;

// Le signe de Credo (trois marches vers un point), posé dans le bandeau.
const signe = (x: number, y: number, taille: number, point: string) =>
  `<g transform="translate(${x} ${y}) scale(${taille / 64})"><path d="M8 56V44h16V32h16V20h16v36z" fill="white"/><circle cx="48" cy="10" r="6" fill="${point}"/></g>`;

// Le bandeau prend la couleur de l'école (thème) : l'image partagée porte la même marque que le site.
export function horaireEnSvg(
  scenario: Scenario,
  libelleSession: string,
  lien: string,
  theme: Theme = THEMES[THEME_PAR_DEFAUT],
): string {
  const seances = scenario.cours.flatMap((c) => c.seances);
  const { debut, fin } = plageHoraire(seances);
  const largeurJour = (LARGEUR_IMAGE - 2 * MARGE - LARGEUR_HEURES) / JOURS_OUVRES.length;
  const gauche = MARGE + LARGEUR_HEURES;
  const y = (heures: number) =>
    HAUT_GRILLE + ((heures - debut) / (fin - debut)) * (BAS_GRILLE - HAUT_GRILLE);
  const xJour = (jourIso: number) =>
    gauche + JOURS_OUVRES.findIndex((j) => j.iso === jourIso) * largeurJour;

  const reperes = Array.from(
    { length: (fin - debut) / PAS_REPERES + 1 },
    (_, i) => debut + i * PAS_REPERES,
  );
  const grille = [
    ...reperes.map(
      (h) =>
        `<line x1="${gauche}" x2="${LARGEUR_IMAGE - MARGE}" y1="${y(h)}" y2="${y(h)}" stroke="${TRAIT}" stroke-width="2"/>` +
        texte(gauche - 14, y(h) + 8, `${h} h`, { taille: 22, couleur: ENCRE_DOUCE, ancre: "end" }),
    ),
    ...JOURS_OUVRES.map((j) =>
      texte(xJour(j.iso) + largeurJour / 2, HAUT_GRILLE - 22, j.court.toUpperCase(), {
        taille: 24,
        graisse: 700,
        couleur: ENCRE_DOUCE,
        ancre: "middle",
      }),
    ),
  ];

  const blocs = scenario.cours.flatMap((c, index) => {
    const teinte = TEINTES[index % TEINTES.length]!;
    return c.seances
      .filter((s) => JOURS_OUVRES.some((j) => j.iso === s.jour_iso))
      .map((s) => {
        const haut = y(enHeures(s.debut));
        const hauteur = y(enHeures(s.fin)) - haut;
        const x = xJour(s.jour_iso) + 6;
        // Le cours offert une seule saison est ambre, comme à l'écran.
        const estRare = c.alerte_report !== null;
        const fond = estRare ? AMBRE : `oklch(0.94 0.045 ${teinte})`;
        const bord = estRare ? AMBRE : `oklch(0.82 0.08 ${teinte})`;
        const encre = estRare ? ENCRE : `oklch(0.3 0.09 ${teinte})`;
        return (
          `<rect x="${x}" y="${haut}" width="${largeurJour - 12}" height="${hauteur}" rx="14" fill="${fond}" stroke="${bord}" stroke-width="2"/>` +
          texte(x + 14, haut + 38, c.code, { taille: 28, graisse: 700, couleur: encre }) +
          texte(x + 14, haut + 68, `${s.debut} à ${s.fin}`, { taille: 20, couleur: encre })
        );
      });
  });

  const legende = scenario.cours.slice(0, COURS_EN_LEGENDE_MAX).flatMap((c, index) => {
    const ligne = HAUT_LEGENDE + index * PAS_LEGENDE;
    const teinte = TEINTES[index % TEINTES.length]!;
    // La pastille reprend la couleur du bloc : ambre pour le cours offert une seule saison.
    const pastille = c.alerte_report !== null ? AMBRE : `oklch(0.6 0.12 ${teinte})`;
    return [
      `<circle cx="${MARGE + 12}" cy="${ligne - 9}" r="12" fill="${pastille}"/>`,
      texte(MARGE + 40, ligne, c.code, { graisse: 700 }),
      texte(MARGE + 150, ligne, couper(c.titre, TITRE_LEGENDE_MAX), { taille: 26 }),
    ];
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGEUR_IMAGE}" height="${HAUTEUR_IMAGE}" viewBox="0 0 ${LARGEUR_IMAGE} ${HAUTEUR_IMAGE}" font-family="${POLICE}">`,
    `<rect width="${LARGEUR_IMAGE}" height="${HAUTEUR_IMAGE}" fill="white"/>`,
    `<rect width="${LARGEUR_IMAGE}" height="${HAUT_BANDEAU}" fill="${theme.primary}"/>`,
    texte(MARGE, 104, titreDuPartage(libelleSession), {
      taille: 58,
      graisse: 700,
      couleur: "white",
    }),
    texte(MARGE, 152, `${scenario.cours.length} cours, fait avec ${NOM_PRODUIT}`, {
      taille: 28,
      couleur: theme.accent_soft,
    }),
    signe(LARGEUR_IMAGE - MARGE - 72, 54, 72, theme.accent_soft),
    ...grille,
    ...blocs,
    ...legende,
    `<line x1="${MARGE}" x2="${LARGEUR_IMAGE - MARGE}" y1="${HAUTEUR_IMAGE - 110}" y2="${HAUTEUR_IMAGE - 110}" stroke="${TRAIT}" stroke-width="2"/>`,
    texte(MARGE, HAUTEUR_IMAGE - 60, `Composez le vôtre : ${lien}`, { taille: 28, graisse: 700 }),
    "</svg>",
  ].join("");
}
