import type { Catalogue, Groupe } from "@/domain/catalogue";
import type { SeanceProposee, SessionResolue } from "@/domain/recommandation";
import { libelleSession, SAISON_PAR_LETTRE } from "@/data/sessions";

export const versMinutes = (heure: string) =>
  Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3, 5));

export function seChevauchent(a: SeanceProposee, b: SeanceProposee): boolean {
  if (a.jour_iso !== b.jour_iso) return false;
  return versMinutes(a.debut) < versMinutes(b.fin) && versMinutes(b.debut) < versMinutes(a.fin);
}

export function groupesSeChevauchent(a: SeanceProposee[], b: SeanceProposee[]): boolean {
  return a.some((x) => b.some((y) => seChevauchent(x, y)));
}

// Un groupe n'est planifiable que si chaque séance a un début et une fin connus (pas de durée supposée).
export function seancesCompletes(groupe: Groupe): SeanceProposee[] | null {
  if (groupe.seances.length === 0) return null;
  const completes: SeanceProposee[] = [];
  for (const s of groupe.seances) {
    if (!s.debut || !s.fin) return null;
    completes.push({ jour_iso: s.jour_iso, debut: s.debut, fin: s.fin });
  }
  return completes;
}

const aDesHorairesComplets = (catalogue: Catalogue, sessionId: string) =>
  catalogue.groupes.some((g) => g.session_id === sessionId && seancesCompletes(g) !== null);

// Session publiée si elle existe dans le catalogue, sinon reprise de la plus récente session de même saison.
export function resoudreSession(catalogue: Catalogue, sessionCible: string): SessionResolue | null {
  const saison = SAISON_PAR_LETTRE[sessionCible.charAt(0)];
  if (!saison) return null;
  const libelle = libelleSession(sessionCible);
  if (aDesHorairesComplets(catalogue, sessionCible)) {
    return {
      id: sessionCible,
      libelle,
      saison,
      est_horaire_simule: false,
      session_source: { id: sessionCible, libelle },
    };
  }
  const source = catalogue.sessions
    .filter((s) => s.saison === saison && aDesHorairesComplets(catalogue, s.id))
    .sort((a, b) => b.annee - a.annee)[0];
  if (!source) return null;
  return {
    id: sessionCible,
    libelle,
    saison,
    est_horaire_simule: true,
    session_source: { id: source.id, libelle: source.libelle },
  };
}
