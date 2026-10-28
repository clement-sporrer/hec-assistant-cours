import { describe, expect, it } from "vitest";
import { resoudreSession, seChevauchent } from "@/server/moteur/horaires";
import { catalogueTest } from "@/test/moteur/fixture";

describe("seChevauchent", () => {
  it("détecte un chevauchement le même jour", () => {
    expect(
      seChevauchent(
        { jour_iso: 1, debut: "08:30", fin: "11:30" },
        { jour_iso: 1, debut: "11:00", fin: "14:00" },
      ),
    ).toBe(true);
  });

  it("accepte deux séances qui se suivent", () => {
    expect(
      seChevauchent(
        { jour_iso: 1, debut: "08:30", fin: "11:30" },
        { jour_iso: 1, debut: "11:30", fin: "14:30" },
      ),
    ).toBe(false);
  });

  it("ignore les jours différents", () => {
    expect(
      seChevauchent(
        { jour_iso: 1, debut: "08:30", fin: "11:30" },
        { jour_iso: 2, debut: "08:30", fin: "11:30" },
      ),
    ).toBe(false);
  });
});

describe("resoudreSession", () => {
  it("reprend la dernière session de même saison quand la cible n'est pas publiée", () => {
    const session = resoudreSession(catalogueTest(), "H2027");
    expect(session).toMatchObject({
      id: "H2027",
      libelle: "Hiver 2027",
      est_horaire_simule: true,
      session_source: { id: "H2026" },
    });
  });

  it("utilise la session elle-même quand elle est publiée", () => {
    expect(resoudreSession(catalogueTest(), "H2026")?.est_horaire_simule).toBe(false);
  });

  it("renvoie null sans horaire de même saison", () => {
    expect(resoudreSession(catalogueTest(), "E2027")).toBeNull();
  });
});
