import type { ChoixProgramme, ResumeProgramme } from "@/domain/programmes";
import type { ProgrammeIa } from "@/domain/profil";

// Pages officielles des programmes en intelligence d'affaires : servis par le classeur, sous leur identifiant court.
export const IA_PAR_ID_OFFICIEL: Record<string, ProgrammeIa> = {
  "maitrise-intelligence-affaires": "msc",
  "dess-gestion-intelligence-affaires": "dess",
  "microprogramme-intelligence-affaires": "microprogramme",
};

// Liste de choix : chaque programme une fois, les programmes IA sous leur identifiant court
// (leur cheminement se choisit à part, comme avant).
export function listerChoixProgrammes(resumes: ResumeProgramme[]): ChoixProgramme[] {
  return resumes.map((r) => {
    const ia = IA_PAR_ID_OFFICIEL[r.id];
    return {
      id: ia ?? r.id,
      titre: r.titre,
      type: r.type,
      parcours: ia ? [] : r.parcours,
    };
  });
}
