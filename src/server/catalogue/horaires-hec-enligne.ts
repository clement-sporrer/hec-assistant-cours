import type { Catalogue } from "@/domain/catalogue";
import type { HorairesHec } from "@/domain/horaires";
import { fusionnerHoraires } from "@/server/horaires/fusionner";

// Applique l'extraction de HEC en ligne au catalogue : ses sessions remplacent les horaires du classeur
// (groupes officiels, non provisoires) et ses crédits remplissent ceux que la BD n'a pas.
export function appliquerHorairesHec(catalogue: Catalogue, hec: HorairesHec): Catalogue {
  const sessions = [...new Set(hec.groupes.map((g) => g.session_id))].map((session_id) => ({
    session_id,
    importe_le: hec.extrait_le,
    groupes: hec.groupes
      .filter((g) => g.session_id === session_id)
      .map(({ id, cours_id, session_id: s, numero, est_provisoire, seances, lieu, places }) => ({
        id,
        cours_id,
        session_id: s,
        numero,
        est_provisoire,
        seances,
        lieu: lieu ?? null,
        places,
      })),
  }));
  const fusionne = fusionnerHoraires(catalogue, sessions);
  return {
    ...fusionne,
    cours: fusionne.cours.map((c) => ({ ...c, credits: c.credits ?? hec.credits[c.code] ?? null })),
  };
}
