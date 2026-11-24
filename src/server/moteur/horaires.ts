import type { Catalogue, Groupe } from "@/domain/catalogue";
import type { SeanceProposee, SessionResolue } from "@/domain/etudiant/recommandation";
import { libelleSession, SAISON_PAR_LETTRE } from "@/data/sessions";

const versMinutes = (heure: string) => Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3, 5));

interface Creneau {
  jour_iso: number;
  debut: number;
  fin: number;
}

const enMinutes = (s: SeanceProposee): Creneau => ({
  jour_iso: s.jour_iso,
  debut: versMinutes(s.debut),
  fin: versMinutes(s.fin),
});

const creneauxSeChevauchent = (a: Creneau, b: Creneau) =>
  a.jour_iso === b.jour_iso && a.debut < b.fin && b.debut < a.fin;

// Une recherche compare les mêmes groupes des milliers de fois : leurs minutes sont calculées une fois par tableau
// de séances (jamais modifié après sa construction).
const creneauxEnCache = new WeakMap<SeanceProposee[], Creneau[]>();
function creneauxDe(seances: SeanceProposee[]): Creneau[] {
  let creneaux = creneauxEnCache.get(seances);
  if (!creneaux) {
    creneaux = seances.map(enMinutes);
    creneauxEnCache.set(seances, creneaux);
  }
  return creneaux;
}

export const seChevauchent = (a: SeanceProposee, b: SeanceProposee) =>
  creneauxSeChevauchent(enMinutes(a), enMinutes(b));

export function groupesSeChevauchent(a: SeanceProposee[], b: SeanceProposee[]): boolean {
  const creneauxB = creneauxDe(b);
  return creneauxDe(a).some((x) => creneauxB.some((y) => creneauxSeChevauchent(x, y)));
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
