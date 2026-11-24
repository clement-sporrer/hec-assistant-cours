import type { Catalogue, Cours } from "@/domain/catalogue";
import type { Profil } from "@/domain/etudiant/profil";
import { coursSatisfaisant, type Regle } from "@/domain/direction/regles";
import type { Admissibilite } from "@/server/moteur/admissibilite";
import { idDuCode } from "@/data/codes-cours";

// Cours retiré par une règle : sert à expliquer une absence de solution, pas affiché à l'étudiant.
export interface CoursBloque {
  code: string;
  titre: string;
  // Une raison par préalable manquant : un cours peut en exiger plusieurs.
  raisons: string[];
}

export interface ApplicationRegles {
  // Cours retirés des options parce qu'un préalable manque.
  bloques: CoursBloque[];
  // Clé d'un cours -> exigences à remplir la même session ; chaque exigence liste les clés qui la satisfont (l'une suffit).
  concomitants: Map<string, string[][]>;
}

export const estApplicable = (regle: Regle, profil: Profil) =>
  regle.est_active && (regle.condition === "toujours" || profil.est_preparation_exigee);

// « 60600 Titre », « 60600 Titre ou 60602 Titre », « 60600 Titre, 60602 Titre ou 60619 Titre ».
function listerAlternatives(libelles: string[]) {
  if (libelles.length === 1) return libelles[0];
  return `${libelles.slice(0, -1).join(", ")} ou ${libelles.at(-1)}`;
}

function raisonBlocage(regle: Regle, coursParCode: Map<string, Cours>) {
  const libelles = coursSatisfaisant(regle).map((code) => {
    const requis = coursParCode.get(code);
    return requis ? `${requis.code} ${requis.titre}` : code;
  });
  const note = regle.note ? ` (${regle.note})` : "";
  return `Préalable du programme : réussir ${listerAlternatives(libelles)} avant${note}`;
}

// Applique les règles de la direction aux cours admissibles. Une règle vise un code et vaut aussi pour sa variante linguistique.
export function appliquerRegles(
  catalogue: Catalogue,
  profil: Profil,
  admissibilite: Admissibilite,
  regles: Regle[],
): ApplicationRegles {
  const coursParCode = new Map(catalogue.cours.map((c) => [c.code, c]));
  const cleDuCode = (code: string) =>
    admissibilite.cleEquivalence(coursParCode.get(code)?.id ?? idDuCode(code));
  const admissiblesParCle = new Map(
    admissibilite.admissibles.map((c) => [admissibilite.cleEquivalence(c.id), c]),
  );
  const bloques = new Map<string, CoursBloque>();
  const concomitants = new Map<string, string[][]>();

  for (const regle of regles.filter((r) => estApplicable(r, profil))) {
    const cle = cleDuCode(regle.cours);
    const clesSatisfaisantes = coursSatisfaisant(regle).map(cleDuCode);
    const cours = admissiblesParCle.get(cle);
    if (!cours || clesSatisfaisantes.some((c) => admissibilite.clesReussies.has(c))) continue;
    if (regle.type === "concomitant") {
      concomitants.set(cle, [...(concomitants.get(cle) ?? []), clesSatisfaisantes]);
      continue;
    }
    const raison = raisonBlocage(regle, coursParCode);
    const bloque = bloques.get(cle);
    if (bloque) bloque.raisons.push(raison);
    else bloques.set(cle, { code: cours.code, titre: cours.titre, raisons: [raison] });
  }
  return { bloques: [...bloques.values()], concomitants };
}

export function retirerBloques(
  admissibilite: Admissibilite,
  application: ApplicationRegles,
): Admissibilite {
  const codesBloques = new Set(application.bloques.map((b) => b.code));
  const clesBloquees = new Set(
    admissibilite.admissibles
      .filter((c) => codesBloques.has(c.code))
      .map((c) => admissibilite.cleEquivalence(c.id)),
  );
  return {
    ...admissibilite,
    admissibles: admissibilite.admissibles.filter(
      (c) => !clesBloquees.has(admissibilite.cleEquivalence(c.id)),
    ),
  };
}
