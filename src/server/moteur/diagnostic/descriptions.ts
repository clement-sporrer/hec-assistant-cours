import type { Cours } from "@/domain/catalogue";
import type { SeanceProposee } from "@/domain/recommandation";
import { jourLabel, libelleBloc, libelleCategorie } from "@/data/libelles";
import { CREDITS_PAR_COURS_PRESUMES } from "@/server/moteur/admissibilite";
import type { ContexteMoteur } from "@/server/moteur/contexte";
import { groupesSeChevauchent, seancesCompletes } from "@/server/moteur/horaires";
import type { Option } from "@/server/moteur/recherche";

// Au-delà, la liste est résumée : l'étudiant doit voir l'essentiel, pas tout le catalogue.
export const DETAILS_MAX = 6;

export const nomCours = (cours: Pick<Cours, "code" | "titre">) => `${cours.code} ${cours.titre}`;

const decrireSeance = (s: SeanceProposee) =>
  `${jourLabel(s.jour_iso).toLowerCase()} ${s.debut}-${s.fin}`;

export const decrireSeances = (seances: SeanceProposee[]) => seances.map(decrireSeance).join(", ");

// Horaires de chaque groupe du cours à la session source, ex. « lundi 08:30-11:30 ou mardi 08:30-11:30 ».
export function horairesDuCours(contexte: ContexteMoteur, cours: Cours): string {
  const horaires = contexte.catalogue.groupes
    .filter((g) => g.cours_id === cours.id && g.session_id === contexte.session.session_source.id)
    .map(seancesCompletes)
    .filter((s): s is SeanceProposee[] => s !== null)
    .map(decrireSeances);
  return [...new Set(horaires)].join(" ou ");
}

export function resumer(lignes: string[]): string[] {
  if (lignes.length <= DETAILS_MAX) return lignes;
  const restants = lignes.length - (DETAILS_MAX - 1);
  return [...lignes.slice(0, DETAILS_MAX - 1), `et ${restants} autres`];
}

// Un cours par clé d'équivalence : ses groupes possibles, regroupés.
export function coursCandidats(options: Option[]): Option[][] {
  const parCle = new Map<string, Option[]>();
  for (const o of options) parCle.set(o.cle, [...(parCle.get(o.cle) ?? []), o]);
  return [...parCle.values()];
}

// Deux cours dont tous les groupes se chevauchent ne peuvent jamais être pris ensemble.
export function conflitsInevitables(candidats: Option[][]): string[] {
  const lignes: string[] = [];
  candidats.forEach((a, i) => {
    for (const b of candidats.slice(i + 1)) {
      const sontToujoursEnConflit = a.every((x) =>
        b.every((y) => groupesSeChevauchent(x.seances, y.seances)),
      );
      if (!sontToujoursEnConflit) continue;
      lignes.push(
        `${nomCours(a[0]!.cours)} et ${nomCours(b[0]!.cours)} ont lieu en même temps (${decrireSeances(a[0]!.seances)})`,
      );
    }
  });
  return lignes;
}

// Blocs de crédits dont la place restante limite l'horaire : plus de cours possibles que de place, et moins de place que demandé.
export function plafondsAtteints(
  contexte: ContexteMoteur,
  candidats: Option[][],
  demande: number,
): string[] {
  const lignes: string[] = [];
  for (const [categorie, plafond] of contexte.admissibilite.plafonds) {
    const nombre = candidats.filter((c) => c[0]!.cours.categorie === categorie).length;
    if (nombre <= plafond || plafond >= demande) continue;
    const bloc = contexte.catalogue.blocs.find((b) => b.categorie === categorie);
    lignes.push(
      `${bloc ? libelleBloc(bloc) : libelleCategorie(categorie)} : les crédits restants de ce bloc ne permettent que ${plafond} cours de plus`,
    );
  }
  const credits = contexte.admissibilite.creditsProgramme;
  const coursPossibles = credits ? Math.floor(credits.restants / CREDITS_PAR_COURS_PRESUMES) : null;
  if (credits && coursPossibles !== null && coursPossibles < demande)
    lignes.push(
      `Total du programme : il vous reste ${credits.restants} crédits de cours sur ${credits.total}, soit environ ${coursPossibles} cours`,
    );
  return lignes;
}
