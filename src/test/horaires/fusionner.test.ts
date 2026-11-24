import { describe, expect, it } from "vitest";
import { fusionnerHoraires, type SessionHoraires } from "@/server/catalogue/fusionner-horaires";
import { resoudreSession } from "@/server/moteur/horaires";
import { catalogueTest } from "@/test/moteur/fixture";

const importee = (session_id: string, cours_id = "C_10001"): SessionHoraires => ({
  session_id,
  groupes: [
    {
      id: `${session_id}_X_G1`,
      cours_id,
      session_id,
      numero: "1",
      est_provisoire: true,
      seances: [{ jour_iso: 3, debut: "08:30", fin: "11:30" }],
    },
  ],
});

describe("fusion des horaires", () => {
  it("rend la session importée publiée plutôt que simulée", () => {
    const catalogue = catalogueTest();
    expect(resoudreSession(catalogue, "H2027")?.est_horaire_simule).toBe(true);
    const fusionne = fusionnerHoraires(catalogue, [importee("H2027")]);
    expect(resoudreSession(fusionne, "H2027")?.est_horaire_simule).toBe(false);
  });

  it("remplace tous les groupes du catalogue pour une session importée", () => {
    const catalogue = catalogueTest();
    const session = catalogue.groupes[0]!.session_id;
    const fusionne = fusionnerHoraires(catalogue, [importee(session)]);
    expect(fusionne.groupes.filter((g) => g.session_id === session)).toHaveLength(1);
  });

  it("ignore un groupe d'un cours absent du catalogue", () => {
    const fusionne = fusionnerHoraires(catalogueTest(), [importee("H2027", "C_99999")]);
    expect(fusionne.groupes.some((g) => g.cours_id === "C_99999")).toBe(false);
  });
});
