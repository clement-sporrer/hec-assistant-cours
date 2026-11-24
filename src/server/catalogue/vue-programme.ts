import { estCatalogueParBlocs, type Bloc, type Catalogue } from "@/domain/catalogue";
import { aUnCheminement, estProgrammeIa, type Programme } from "@/domain/etudiant/profil";
import { codeDeBase } from "@/data/codes-cours";
import {
  CREDITS_PAR_COURS_PROGRAMME,
  CREDITS_PROGRAMME_IA,
  STRUCTURES_PROGRAMME,
} from "@/data/programmes";

// Le catalogue vu depuis un programme : seulement ses cours, avec la catégorie de leur bloc,
// sans cheminement ni parcours type. Les horaires et les équivalences restent ceux de la M. Sc.
export function catalogueDuProgramme(catalogue: Catalogue, programme: Programme): Catalogue {
  // La M. Sc. et les programmes officiels arrivent déjà découpés pour l'étudiant.
  // Un programme officiel, ou un programme IA dans sa version officielle, arrive déjà découpé.
  if (!estProgrammeIa(programme) || estCatalogueParBlocs(catalogue)) return catalogue;
  const credits_programme = CREDITS_PROGRAMME_IA[programme];
  if (aUnCheminement(programme)) return { ...catalogue, credits_programme };
  const structure = STRUCTURES_PROGRAMME[programme];
  const blocDuCode = new Map(structure.blocs.flatMap((b) => b.codes.map((code) => [code, b])));

  const cours = catalogue.cours.flatMap((c) => {
    const bloc = blocDuCode.get(codeDeBase(c.code));
    if (!bloc || c.type !== "cours") return [];
    // Crédits publiés sur la page du programme : 3 par cours.
    const credits = c.credits ?? CREDITS_PAR_COURS_PROGRAMME;
    return [{ ...c, credits, categorie: bloc.categorie, cheminement: null }];
  });
  const blocs: Bloc[] = structure.blocs.map((b) => ({
    id: b.id,
    categorie: b.categorie,
    cheminement: null,
    nom: b.nom,
    credits_min: b.nombre_cours * CREDITS_PAR_COURS_PROGRAMME,
    credits_max: b.nombre_cours * CREDITS_PAR_COURS_PROGRAMME,
  }));
  const ids = new Set(cours.map((c) => c.id));

  return {
    ...catalogue,
    credits_programme,
    cours,
    blocs,
    groupes: catalogue.groupes.filter((g) => ids.has(g.cours_id)),
    parcours_types: [],
  };
}
