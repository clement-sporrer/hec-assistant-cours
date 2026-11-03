import type { Catalogue } from "@/domain/catalogue";
import type { ApercuHoraires, SessionImportee } from "@/domain/horaires";
import { libelleSession } from "@/data/sessions";
import type { HorairesLus } from "@/server/horaires/lire-horaires-hec";

// Sessions de l'export qui ont au moins un groupe lisible : une colonne vide n'est pas encore publiée par HEC.
export function sessionsAvecGroupes(lus: HorairesLus): string[] {
  return lus.sessions.filter((id) => lus.groupes.some((g) => g.session_id === id));
}

export function versSessionsImportees(
  lus: HorairesLus,
  sessions: string[],
  maintenant: Date,
): SessionImportee[] {
  return sessions.map((id) => ({
    session_id: id,
    groupes: lus.groupes.filter((g) => g.session_id === id),
    importe_le: maintenant.toISOString(),
  }));
}

// Ce que la direction vérifie avant de publier : volumes par session et ce qui sera remplacé.
export function construireApercu(lus: HorairesLus, catalogueActuel: Catalogue): ApercuHoraires {
  return {
    sessions: sessionsAvecGroupes(lus).map((id) => {
      const groupes = lus.groupes.filter((g) => g.session_id === id);
      return {
        session_id: id,
        libelle: libelleSession(id),
        nombre_cours: new Set(groupes.map((g) => g.cours_id)).size,
        nombre_groupes: groupes.length,
        remplace: catalogueActuel.groupes.some((g) => g.session_id === id),
      };
    }),
    codes_inconnus: lus.codesInconnus,
    erreurs: lus.erreurs,
  };
}
