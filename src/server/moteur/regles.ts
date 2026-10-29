import type { Catalogue, Cours } from "@/domain/catalogue";
import type { Profil } from "@/domain/profil";
import type { Regle } from "@/domain/regles";
import type { Admissibilite } from "@/server/moteur/admissibilite";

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
  // Clé d'un cours -> clés des cours à suivre la même session s'ils ne sont pas encore réussis.
  concomitants: Map<string, string[]>;
}

const estApplicable = (regle: Regle, profil: Profil) =>
  regle.est_active && (regle.condition === "toujours" || profil.est_preparation_exigee);

function raisonBlocage(regle: Regle, requis: Cours | undefined) {
  const libelle = requis ? `${requis.code} ${requis.titre}` : regle.requis;
  const note = regle.note ? ` (${regle.note})` : "";
  return `Préalable du programme : réussir ${libelle} avant${note}`;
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
    admissibilite.cleEquivalence(coursParCode.get(code)?.id ?? `C_${code}`);
  const admissiblesParCle = new Map(
    admissibilite.admissibles.map((c) => [admissibilite.cleEquivalence(c.id), c]),
  );
  const bloques = new Map<string, CoursBloque>();
  const concomitants = new Map<string, string[]>();

  for (const regle of regles.filter((r) => estApplicable(r, profil))) {
    const cle = cleDuCode(regle.cours);
    const cleRequis = cleDuCode(regle.requis);
    const cours = admissiblesParCle.get(cle);
    if (!cours || admissibilite.clesReussies.has(cleRequis)) continue;
    if (regle.type === "concomitant") {
      concomitants.set(cle, [...(concomitants.get(cle) ?? []), cleRequis]);
      continue;
    }
    const raison = raisonBlocage(regle, coursParCode.get(regle.requis));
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
