import { estProgrammeIa, PROGRAMMES } from "@/domain/etudiant/profil";
import { chargerCatalogue, groupesOfficiels } from "@/server/catalogue/charger-catalogue.server";
import { chargerProgrammeOfficiel } from "@/server/catalogue/programmes/charger-programme.server";
import { placesParCours, type PlacesCours } from "@/server/statistiques/rapport-session";
import { idDuCode } from "@/data/codes-cours";

// Ce qu'un rapport de session met en face de la demande : les places et les titres des cours du programme,
// et les programmes dont les recherches comptent.
interface ContexteRapport {
  places: Map<string, PlacesCours>;
  titres: Map<string, string>;
  // Date de la photo des places ; null sans données officielles.
  places_relevees_le: string | null;
  // Programmes dont les traces entrent dans le rapport.
  programmes: readonly string[];
}

export class ErreurContexteRapport extends Error {}

// Les trois programmes en intelligence d'affaires partagent leur direction, leur classeur et leur rapport.
function contexteIa(sessionId: string): ContexteRapport {
  const chargement = chargerCatalogue();
  if (!chargement.estDisponible) throw new ErreurContexteRapport(chargement.raison);
  const cours = chargement.catalogue.cours;
  const officiels = groupesOfficiels();
  return {
    places: placesParCours(
      officiels?.groupes ?? [],
      sessionId,
      new Map(cours.map((c) => [c.id, c.code])),
    ),
    titres: new Map(cours.map((c) => [c.code, c.titre])),
    places_relevees_le: officiels?.extrait_le ?? null,
    programmes: PROGRAMMES,
  };
}

// Tout autre programme : ses cours et ses groupes viennent de sa page officielle.
export async function chargerContexteRapport(
  programme: string,
  sessionId: string,
): Promise<ContexteRapport> {
  if (estProgrammeIa(programme)) return contexteIa(sessionId);
  const officiel = await chargerProgrammeOfficiel(programme);
  return {
    places: placesParCours(
      officiel.groupes,
      sessionId,
      new Map(officiel.cours.map((c) => [idDuCode(c.code), c.code])),
    ),
    titres: new Map(officiel.cours.flatMap((c) => (c.titre ? [[c.code, c.titre] as const] : []))),
    places_relevees_le: officiel.extrait_le,
    programmes: [programme],
  };
}
