import type { Scenario } from "@/domain/recommandation";
import { JOURS_OUVRES } from "@/data/creneaux";
import { NOM_PRODUIT } from "@/data/produit";
import { plageHoraire, PAS_REPERES } from "@/lib/scenario-affichage";

// L'horaire en image, à partager : un SVG dessiné depuis le scénario, sans capture d'écran ni bibliothèque.
// Format portrait 4:5, lisible dans une conversation comme dans une story. Mise en forme seulement.

export const LARGEUR_IMAGE = 1080;
export const HAUTEUR_IMAGE = 1350;

const MARGE = 64;
const HAUT_GRILLE = 250;
const BAS_GRILLE = 900;
const LARGEUR_HEURES = 70;
const HAUT_LEGENDE = 960;
const PAS_LEGENDE = 50;
const COURS_EN_LEGENDE_MAX = 6;
const TITRE_LEGENDE_MAX = 52;
// Teintes des cours : les mêmes que --cours-1 à --cours-6 de styles.css.
const TEINTES = [192, 265, 145, 25, 310, 75];
const ENCRE = "oklch(0.3 0.08 257)";
const ENCRE_DOUCE = "oklch(0.5 0.03 255)";
const TRAIT = "oklch(0.91 0.012 250)";
const POLICE = "system-ui, -apple-system, 'Segoe UI', Helvetica, Arial, sans-serif";

const enHeures = (hhmm: string) => Number(hhmm.slice(0, 2)) + Number(hhmm.slice(3, 5)) / 60;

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
  `<text x="${x}" y="${y}" font-size="${taille}" font-weight="${graisse}" fill="${couleur}" text-anchor="${ancre}">${echapper(contenu)}</text>`;

export function horaireEnSvg(scenario: Scenario, libelleSession: string, lien: string): string {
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
        return (
          `<rect x="${x}" y="${haut}" width="${largeurJour - 12}" height="${hauteur}" rx="14" fill="oklch(0.94 0.045 ${teinte})" stroke="oklch(0.82 0.08 ${teinte})" stroke-width="2"/>` +
          texte(x + 14, haut + 38, c.code, {
            taille: 28,
            graisse: 700,
            couleur: `oklch(0.3 0.09 ${teinte})`,
          }) +
          texte(x + 14, haut + 68, `${s.debut} à ${s.fin}`, {
            taille: 20,
            couleur: `oklch(0.3 0.09 ${teinte})`,
          })
        );
      });
  });

  const legende = scenario.cours.slice(0, COURS_EN_LEGENDE_MAX).flatMap((c, index) => {
    const ligne = HAUT_LEGENDE + index * PAS_LEGENDE;
    const teinte = TEINTES[index % TEINTES.length]!;
    return [
      `<circle cx="${MARGE + 12}" cy="${ligne - 9}" r="12" fill="oklch(0.6 0.12 ${teinte})"/>`,
      texte(MARGE + 40, ligne, c.code, { graisse: 700 }),
      texte(MARGE + 150, ligne, couper(c.titre, TITRE_LEGENDE_MAX), { taille: 26 }),
    ];
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${LARGEUR_IMAGE}" height="${HAUTEUR_IMAGE}" viewBox="0 0 ${LARGEUR_IMAGE} ${HAUTEUR_IMAGE}" font-family="${POLICE}">`,
    `<rect width="${LARGEUR_IMAGE}" height="${HAUTEUR_IMAGE}" fill="white"/>`,
    texte(MARGE, 110, `Mon horaire, ${libelleSession}`, { taille: 56, graisse: 700 }),
    texte(MARGE, 160, `${scenario.cours.length} cours, fait avec ${NOM_PRODUIT}`, {
      taille: 28,
      couleur: ENCRE_DOUCE,
    }),
    ...grille,
    ...blocs,
    ...legende,
    `<line x1="${MARGE}" x2="${LARGEUR_IMAGE - MARGE}" y1="${HAUTEUR_IMAGE - 110}" y2="${HAUTEUR_IMAGE - 110}" stroke="${TRAIT}" stroke-width="2"/>`,
    texte(MARGE, HAUTEUR_IMAGE - 60, `Composez le vôtre : ${lien}`, { taille: 28, graisse: 700 }),
    "</svg>",
  ].join("");
}
