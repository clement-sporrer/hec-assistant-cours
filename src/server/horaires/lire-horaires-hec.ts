import type { Groupe } from "@/domain/catalogue";
import { lireCsv } from "@/server/horaires/lire-csv";

// Format de l'horaire publié par HEC (data/raw/horaire_*.csv) :
// - une ligne d'en-tête avec les sessions en colonnes 3 et suivantes (« A-2025 », « H-2026 ») ;
// - une ligne par cours : code, titre, puis une cellule par session ;
// - dans une cellule, un groupe par ligne, ses séances jointes par « + » (« Lun. de 18:45 à 21:45 + Jeu. de 18:45 à 21:45 ») ;
// - « - » ou vide : pas de groupe cette session.
const COLONNE_CODE = 0;
const PREMIERE_COLONNE_SESSION = 2;
const CODE_COURS = /^\d{5}A?$/;
const SESSION_EN_TETE = /^([AHE])-(\d{4})$/;
const SEANCE = /^(Lun|Mar|Mer|Jeu|Ven|Sam|Dim)\. de (\d{2}:\d{2}) à (\d{2}:\d{2})$/;
const JOURS_ABREGES = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const CELLULE_VIDE = new Set(["", "-"]);

export interface HorairesLus {
  // Sessions de l'en-tête, dans l'ordre des colonnes (« A2025 »).
  sessions: string[];
  groupes: Groupe[];
  codesInconnus: string[];
  erreurs: string[];
}

function trouverSessions(lignes: string[][]): Map<number, string> | null {
  for (const ligne of lignes) {
    const colonnes = new Map<number, string>();
    ligne.forEach((cellule, i) => {
      const trouve = SESSION_EN_TETE.exec(cellule.trim());
      if (trouve && i >= PREMIERE_COLONNE_SESSION) colonnes.set(i, `${trouve[1]}${trouve[2]}`);
    });
    if (colonnes.size > 0) return colonnes;
  }
  return null;
}

function lireGroupe(texte: string) {
  const seances = [];
  for (const morceau of texte.split("+").map((m) => m.trim())) {
    const trouve = SEANCE.exec(morceau);
    if (!trouve) return null;
    seances.push({
      jour_iso: JOURS_ABREGES.indexOf(trouve[1]!) + 1,
      debut: trouve[2]!,
      fin: trouve[3]!,
    });
  }
  return seances;
}

// Lit l'export HEC. Les cours absents du catalogue et les cellules illisibles sont signalés, jamais devinés.
export function lireHorairesHec(texte: string, codesConnus: Set<string>): HorairesLus {
  const lignes = lireCsv(texte);
  const colonnes = trouverSessions(lignes);
  if (!colonnes)
    return {
      sessions: [],
      groupes: [],
      codesInconnus: [],
      erreurs: ["Aucune colonne de session trouvée (en-tête attendu : « A-2026 », « H-2027 »…)."],
    };
  const groupes: Groupe[] = [];
  const codesInconnus = new Set<string>();
  const erreurs: string[] = [];

  lignes.forEach((ligne, numero) => {
    const code = (ligne[COLONNE_CODE] ?? "").trim();
    if (!CODE_COURS.test(code)) return;
    if (!codesConnus.has(code)) {
      codesInconnus.add(code);
      return;
    }
    for (const [colonne, sessionId] of colonnes) {
      const cellule = (ligne[colonne] ?? "").trim();
      if (CELLULE_VIDE.has(cellule)) continue;
      const textes = cellule
        .split(/\n/)
        .map((t) => t.trim())
        .filter(Boolean);
      textes.forEach((texteGroupe, i) => {
        const seances = lireGroupe(texteGroupe);
        if (!seances) {
          erreurs.push(
            `Ligne ${numero + 1}, ${code} en ${sessionId} : « ${texteGroupe} » illisible.`,
          );
          return;
        }
        // L'export ne donne pas les numéros de groupe : ils sont provisoires, comme dans le catalogue.
        groupes.push({
          id: `${sessionId}_${code}_G${i + 1}`,
          cours_id: `C_${code}`,
          session_id: sessionId,
          numero: String(i + 1),
          est_provisoire: true,
          seances,
        });
      });
    }
  });
  return {
    sessions: [...colonnes.values()],
    groupes,
    codesInconnus: [...codesInconnus].sort(),
    erreurs,
  };
}
