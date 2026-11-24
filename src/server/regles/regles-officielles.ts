import { createHash } from "node:crypto";
import type { ProgrammeOfficiel } from "@/domain/programmes";
import type { Regle } from "@/domain/direction/regles";
import { ECOLE } from "@/data/marque/ecole";
export { NOTE_DESACTIVATION } from "@/domain/direction/regles";

// Préalables et concomitants publiés par HEC, appliqués d'office quand la phrase est sans ambiguïté
// (décision du 2 nov. 2026). Une phrase dont une partie n'a pas pu être convertie (liste ambiguë, cours hors
// du programme, condition d'admission) n'est pas appliquée : en retirer une alternative rendrait la règle plus
// stricte que ce que HEC publie.
const NOTE_REGLE_OFFICIELLE = `publié sur ${ECOLE.source}`;

// Clé stable d'une règle dans son programme : une règle de la direction de même clé remplace l'officielle.
export const cleRegleOfficielle = (
  programme: string,
  regle: Pick<Regle, "cours" | "type" | "requis">,
) => `${programme}:${regle.cours}:${regle.type}:${regle.requis}`;

// Identifiant au format UUID tiré de la clé : la même règle garde le même identifiant d'une collecte à l'autre.
function idDeCle(cle: string): string {
  const h = createHash("sha1").update(cle).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function reglesOfficielles(programme: ProgrammeOfficiel): Regle[] {
  return programme.prealables
    .filter((p) => p.raison === null)
    .flatMap((p) => p.regles)
    .map((r) => {
      const cle = cleRegleOfficielle(programme.id, r);
      return {
        id: idDeCle(cle),
        programme: programme.id,
        type: r.type,
        cours: r.cours,
        requis: r.requis,
        alternatives: r.alternatives,
        condition: "toujours" as const,
        note: NOTE_REGLE_OFFICIELLE,
        est_active: true,
        mis_a_jour_le: programme.extrait_le,
      };
    });
}

// Règles appliquées à un programme : celles de sa direction, plus les officielles qu'elle n'a pas remplacées.
// Désactiver une officielle, c'est enregistrer une règle de la direction inactive sur le même lien.
export function reglesApplicables(
  direction: Regle[],
  officielles: Regle[],
  portee: string,
): Regle[] {
  const dePortee = direction.filter((r) => r.programme === portee);
  const remplacees = new Set(dePortee.map((r) => cleRegleOfficielle(portee, r)));
  return [
    ...officielles.filter((r) => !remplacees.has(cleRegleOfficielle(portee, r))),
    ...dePortee,
  ];
}
