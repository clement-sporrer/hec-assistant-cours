import type { Catalogue } from "@/domain/catalogue";
import { PROGRAMMES, type Programme } from "@/domain/profil";
import type { CoursReferentiel, Referentiel } from "@/domain/recommandation";
import { ETIQUETTES, etiquettesDuCode } from "@/data/etiquettes";
import { SESSIONS_CIBLES } from "@/data/sessions";
import { resoudreSession } from "@/server/moteur/horaires";
import { catalogueDuProgramme } from "@/server/catalogue/vue-programme";

// Ce que l'interface a besoin de connaître du catalogue : les intérêts proposés et les cours à cocher,
// avec leur catégorie dans chaque programme. Un programme officiel arrive seul, déjà découpé.
export function construireReferentiel(
  catalogue: Catalogue,
  programmes: readonly Programme[] = PROGRAMMES,
): Referentiel {
  const categories = new Map<string, Record<Programme, string>>();
  for (const programme of programmes)
    for (const c of catalogueDuProgramme(catalogue, programme).cours)
      categories.set(c.id, { ...categories.get(c.id), [programme]: c.categorie });

  const cours: CoursReferentiel[] = catalogue.cours
    .filter((c) => c.type === "cours")
    .map((c) => ({
      id: c.id,
      code: c.code,
      titre: c.titre,
      categories: categories.get(c.id) ?? {},
      cheminement: c.cheminement,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
  const domaines = [
    ...new Set(catalogue.cours.map((c) => c.domaine).filter((d): d is string => d !== null)),
  ].sort();
  const portees = new Set(
    catalogue.cours.flatMap((c) => etiquettesDuCode(c.code).map((e) => e.id)),
  );
  const etiquettes = ETIQUETTES.filter((e) => portees.has(e.id)).map(({ id, libelle }) => ({
    id,
    libelle,
  }));
  const sessions = SESSIONS_CIBLES.map(({ id, libelle }) => {
    const resolue = resoudreSession(catalogue, id);
    return {
      id,
      libelle,
      est_horaire_officiel: resolue !== null && !resolue.est_horaire_simule,
      source_libelle: resolue?.session_source.libelle ?? null,
    };
  });
  return {
    version_programme: catalogue.version_programme.annee_reference,
    sessions,
    domaines,
    etiquettes,
    familles: [],
    cours,
  };
}
