import type { Scenario, SessionResolue } from "@/domain/recommandation";
import { jourLabel } from "@/data/libelles";
import { ECOLE } from "@/data/ecole";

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
    const seances = c.seances
      .map((s) => `${jourLabel(s.jour_iso)} ${s.debut} à ${s.fin}`)
      .join(", ");
    const groupe = c.groupe ? `, groupe ${c.groupe}` : "";
    return `- ${c.code} ${c.titre}${groupe} : ${seances}`;
  });
  return [
    `Scénario ${lettre}, ${session.libelle}${origine}`,
    ...lignes,
    `À vérifier dans ${ECOLE.portail} avant l'inscription : groupes, horaires et préalables.`,
  ].join("\n");
}
