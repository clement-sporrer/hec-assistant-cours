import type { Catalogue, Cours } from "@/domain/catalogue";
import type {
  BilanProgramme,
  CoursBilan,
  CoursDebloquant,
  CoursFait,
  CoursRare,
} from "@/domain/etudiant/bilan";
import type { Profil } from "@/domain/etudiant/profil";
import { coursSatisfaisant, type Regle } from "@/domain/direction/regles";
import { catalogueDuProgramme } from "@/server/catalogue/vue-programme";
import { analyserAdmissibilite, estObligatoire } from "@/server/moteur/admissibilite";
import { construireBilanBlocs } from "@/server/moteur/bilan/bilan-blocs";
import { saisonsOffertes } from "@/server/moteur/bilan/progression";
import { estApplicable } from "@/server/moteur/regles";
import { estVersionDeLAdmission } from "@/server/moteur/recommander";

// Les quelques cours qui débloquent le plus de suite : au-delà, la liste ne guide plus.
const DEBLOQUANTS_MAX = 5;
const SUFFIXE_ANGLAIS = "A";

const versBilan = (c: Cours): CoursBilan => ({ code: c.code, titre: c.titre, credits: c.credits });

// Une ligne par cours : la version française quand les deux langues existent.
function uneVersionParCle(cours: Cours[], cle: (id: string) => string): Cours[] {
  const parCle = new Map<string, Cours>();
  for (const c of cours) {
    const deja = parCle.get(cle(c.id));
    if (!deja || (deja.code.endsWith(SUFFIXE_ANGLAIS) && !c.code.endsWith(SUFFIXE_ANGLAIS)))
      parCle.set(cle(c.id), c);
  }
  return [...parCle.values()];
}

function debloquants(
  restants: Cours[],
  regles: Regle[],
  profil: Profil,
  coursParCode: Map<string, Cours>,
  estFait: (code: string) => boolean,
): CoursDebloquant[] {
  const codesRestants = new Set(restants.map((c) => c.code));
  return restants
    .map((c) => {
      const debloque = regles
        .filter(
          (r) =>
            r.type === "prealable" &&
            estApplicable(r, profil) &&
            coursSatisfaisant(r).includes(c.code) &&
            // Une règle déjà remplie par un autre cours fait ne dépend plus de celui-ci.
            !coursSatisfaisant(r).some(estFait) &&
            codesRestants.has(r.cours),
        )
        .flatMap((r) => {
          const suite = coursParCode.get(r.cours);
          return suite ? [versBilan(suite)] : [];
        });
      return { ...versBilan(c), debloque };
    })
    .filter((c) => c.debloque.length > 0)
    .sort((a, b) => b.debloque.length - a.debloque.length || a.code.localeCompare(b.code))
    .slice(0, DEBLOQUANTS_MAX);
}

// Les cours déclarés faits, nommés d'après le catalogue. Un cours que le catalogue ne connaît pas n'est pas
// inventé : il ne figure pas dans la liste.
function coursFaits(complet: Catalogue, duProgramme: Catalogue, profil: Profil): CoursFait[] {
  const auProgramme = new Set(duProgramme.cours.map((c) => c.id));
  const parId = new Map(complet.cours.map((c) => [c.id, c]));
  return profil.cours_reussis
    .flatMap((id) => {
      const cours = parId.get(id);
      return cours ? [{ ...versBilan(cours), est_au_programme: auProgramme.has(id) }] : [];
    })
    .sort((a, b) => a.code.localeCompare(b.code));
}

// Où en est l'étudiant dans son programme, quelle que soit la session : crédits, blocs, obligatoires qui restent,
// cours donnés une seule saison, et cours dont dépend la suite. Chaque liste vient des données et des règles.
export function construireBilanProgramme(
  catalogueComplet: Catalogue,
  regles: Regle[],
  profil: Profil,
): BilanProgramme {
  const catalogue = catalogueDuProgramme(catalogueComplet, profil.programme);
  const admissibilite = analyserAdmissibilite(catalogue, profil);
  const restants = uneVersionParCle(admissibilite.admissibles, admissibilite.cleEquivalence);
  const saisons = saisonsOffertes(catalogue, admissibilite);
  const rares: CoursRare[] = restants.flatMap((c) => {
    const offertes = saisons.get(admissibilite.cleEquivalence(c.id));
    if (!offertes || offertes.size !== 1) return [];
    return [
      { ...versBilan(c), saison: [...offertes][0]!, est_obligatoire: estObligatoire(c.categorie) },
    ];
  });
  const bilanBlocs = construireBilanBlocs(catalogue, profil);
  const coursParCode = new Map(catalogue.cours.map((c) => [c.code, c]));
  return {
    version: catalogue.version_programme.annee_reference,
    est_version_admission: estVersionDeLAdmission(
      catalogue.version_programme.annee_reference,
      profil.annee_admission,
    ),
    credits: admissibilite.creditsProgramme,
    blocs: bilanBlocs.blocs,
    cours_faits: coursFaits(catalogueComplet, catalogue, profil),
    obligatoires_restants: restants.filter((c) => estObligatoire(c.categorie)).map(versBilan),
    rares,
    debloquants: debloquants(restants, regles, profil, coursParCode, (code) => {
      const cours = coursParCode.get(code);
      return (
        cours !== undefined &&
        admissibilite.clesReussies.has(admissibilite.cleEquivalence(cours.id))
      );
    }),
    est_credits_presumes: admissibilite.estHypotheseCreditsUtilisee || bilanBlocs.estPresume([]),
  };
}
