import type { ChoixProgramme, ResumeProgramme } from "@/domain/programmes";
import { CHEMINEMENTS } from "@/domain/catalogue";
import type { ProgrammeIa } from "@/domain/etudiant/profil";
import { LIBELLE_CHEMINEMENT } from "@/data/libelles";

// Pages officielles des programmes en intelligence d'affaires : servis par le classeur, sous leur identifiant court.
export const IA_PAR_ID_OFFICIEL: Record<string, ProgrammeIa> = {
  "maitrise-intelligence-affaires": "msc",
  "dess-gestion-intelligence-affaires": "dess",
  "microprogramme-intelligence-affaires": "microprogramme",
};

// La M. Sc. IA propose ses deux cheminements comme parcours : l'étudiant choisit son parcours de la même façon
// dans tous les programmes.
const PARCOURS_IA: Record<ProgrammeIa, string[]> = {
  msc: CHEMINEMENTS.map((c) => LIBELLE_CHEMINEMENT[c]),
  dess: [],
  microprogramme: [],
};

// Liste de choix : chaque programme une fois, les programmes IA sous leur identifiant court.
export function listerChoixProgrammes(resumes: ResumeProgramme[]): ChoixProgramme[] {
  return resumes.map((r) => {
    const ia = IA_PAR_ID_OFFICIEL[r.id];
    return {
      id: ia ?? r.id,
      titre: r.titre,
      type: r.type,
      parcours: ia ? PARCOURS_IA[ia] : r.parcours,
    };
  });
}
