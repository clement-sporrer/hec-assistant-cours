import { describe, expect, it } from "vitest";
import { codeAnglais, codeDeLId } from "@/data/codes-cours";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { chargerTousLesProgrammes } from "@/server/catalogue/programmes/charger-programme.server";

// Le dépôt lie un cours à sa version anglaise par le suffixe A (data/codes-cours.ts) : chaque équivalence
// publiée par HEC doit suivre cette règle, sinon l'affichage, le bilan et les statistiques divergeraient du moteur.
describe("équivalences de langue", () => {
  it("suivent le suffixe A dans chaque programme officiel", async () => {
    const programmes = await chargerTousLesProgrammes();
    const horsRegle = programmes.flatMap((p) =>
      p.equivalences.filter(([fr, en]) => en !== codeAnglais(fr)).map((e) => `${p.id} ${e}`),
    );
    expect(horsRegle).toEqual([]);
  });

  it("suivent le suffixe A dans le catalogue du classeur", () => {
    const chargement = chargerCatalogue();
    if (!chargement.estDisponible) return;
    const horsRegle = chargement.catalogue.equivalences.filter(
      ([fr, en]) => codeDeLId(en) !== codeAnglais(codeDeLId(fr)),
    );
    expect(horsRegle).toEqual([]);
  });
});
