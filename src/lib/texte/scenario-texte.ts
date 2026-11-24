import type { Scenario, SessionResolue } from "@/domain/etudiant/recommandation";
import { jourLabel } from "@/data/libelles";
import { ECOLE } from "@/data/marque/ecole";

// « Mardi 12:00 à 15:00, Jeudi 08:30 à 11:30 » : les séances d'un cours ou d'un groupe, en une ligne.
export const seancesEnTexte = (seances: { jour_iso: number; debut: string; fin: string }[]) =>
  seances.map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`).join(", ");

// Texte brut d'un scénario, à copier dans HEC en ligne ou à envoyer à un conseiller. Mise en forme seulement.
export function scenarioEnTexte(
  scenario: Scenario,
  lettre: string,
  session: SessionResolue,
): string {
  const origine = session.est_horaire_simule
    ? ` (horaire estimé d'après ${session.session_source.libelle})`
    : "";
  const lignes = scenario.cours.map((c) => {
    const groupe = c.groupe ? `, groupe ${c.groupe}` : "";
    return `- ${c.code} ${c.titre}${groupe} : ${seancesEnTexte(c.seances)}`;
  });
  return [
    `Horaire ${lettre}, ${session.libelle}${origine}`,
    ...lignes,
    `À vérifier dans ${ECOLE.portail} avant l'inscription : groupes, horaires et préalables.`,
  ].join("\n");
}
