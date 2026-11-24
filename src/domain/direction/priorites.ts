import type { RemplissageCours, RemplissageProgramme } from "@/domain/direction/remplissage";
import { COUT_ENSEIGNEMENT_PAR_GROUPE } from "@/data/direction/hypotheses-gain";

// Où la direction doit agir d'abord, d'après les inscriptions déjà calculées par le serveur :
// des sommes et des tris, sans mise en forme.

// Enseignement engagé dans des groupes à moitié vides : le nombre de groupes fois le coût supposé d'un groupe.
export const enseignementEngage = (groupes: number) => groupes * COUT_ENSEIGNEMENT_PAR_GROUPE;

// Les programmes où agir d'abord : ceux où un cours obligatoire est complet, les plus touchés en premier.
export const programmesBloques = (programmes: RemplissageProgramme[], limite: number) =>
  programmes
    .filter((p) => p.obligatoires_complets > 0)
    .sort(
      (a, b) => b.obligatoires_complets - a.obligatoires_complets || a.titre.localeCompare(b.titre),
    )
    .slice(0, limite);

// Les programmes qui portent le plus de cours à moitié vides.
export const programmesSousRemplis = (programmes: RemplissageProgramme[], limite: number) =>
  programmes
    .filter((p) => p.cours_sous_moitie > 0)
    .sort((a, b) => b.cours_sous_moitie - a.cours_sous_moitie || a.titre.localeCompare(b.titre))
    .slice(0, limite);

// Places restées libres dans les cours d'un programme remplis à moins de la moitié.
export const placesLibres = (cours: RemplissageCours[]) =>
  cours
    .filter((c) => c.signal === "sous_utilise" && c.places !== null && c.inscrits !== null)
    .reduce((somme, c) => somme + (c.places! - c.inscrits!), 0);

// Les cours complets d'un programme, les obligatoires d'abord : ce sont eux qui retardent un diplôme.
export const coursComplets = (cours: RemplissageCours[]) =>
  cours
    .filter((c) => c.signal === "sature")
    .sort(
      (a, b) =>
        Number(b.est_obligatoire) - Number(a.est_obligatoire) || a.code.localeCompare(b.code),
    );

// Les cours à moitié vides d'un programme, ceux qui laissent le plus de places libres en premier.
export const coursSousRemplis = (cours: RemplissageCours[]) =>
  cours
    .filter((c) => c.signal === "sous_utilise")
    .sort((a, b) => (b.places ?? 0) - (b.inscrits ?? 0) - ((a.places ?? 0) - (a.inscrits ?? 0)));
