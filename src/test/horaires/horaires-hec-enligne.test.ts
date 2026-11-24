import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { HorairesHec } from "@/domain/horaires";
import { appliquerHorairesHec } from "@/server/catalogue/horaires-hec-enligne";
import { chargerCatalogue } from "@/server/catalogue/charger-catalogue.server";
import { resoudreSession } from "@/server/moteur/horaires";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, requeteTest } from "@/test/moteur/fixture";

const AVERTISSEMENT_GROUPES = "Numéros de groupe provisoires";

const hec = (extra: Partial<HorairesHec> = {}): HorairesHec => ({
  source: "test",
  extrait_le: "2026-11-02",
  sessions: [{ id: "H2027", premiere_seance: "2027-01-07", derniere_seance: "2027-04-16" }],
  credits: { "10001": 3 },
  groupes: [
    {
      id: "H2027_10001_J01",
      cours_id: "C_10001",
      session_id: "H2027",
      numero: "J01",
      numero_classe: "1610",
      est_provisoire: false,
      statut: "ouvert",
      places: { restantes: 30, capacite: 30, est_liste_attente: false },
      est_complet: false,
      est_mesurable: true,
      seances: [{ jour_iso: 2, debut: "15:30", fin: "18:30" }],
      seances_ponctuelles: [{ date: "2027-04-01", debut: "15:30", fin: "18:30" }],
      dates: ["2027-01-12", "2027-04-01"],
    },
  ],
  ...extra,
});

describe("horaires extraits de HEC en ligne", () => {
  it("rend la session publiée plutôt que reprise d'une année antérieure", () => {
    const catalogue = appliquerHorairesHec(catalogueTest(), hec());
    expect(resoudreSession(catalogue, "H2027")?.est_horaire_simule).toBe(false);
  });

  it("garde le vrai numéro de groupe, non provisoire", () => {
    const groupe = appliquerHorairesHec(catalogueTest(), hec()).groupes.find(
      (g) => g.session_id === "H2027",
    );
    expect([groupe?.numero, groupe?.est_provisoire]).toEqual(["J01", false]);
  });

  it("ne place pas une journée de reprise dans la grille de la semaine", () => {
    const groupe = appliquerHorairesHec(catalogueTest(), hec()).groupes.find(
      (g) => g.session_id === "H2027",
    );
    expect(groupe?.seances).toEqual([{ jour_iso: 2, debut: "15:30", fin: "18:30" }]);
  });

  it("remplit les crédits absents de la BD sans écraser ceux qu'elle donne", () => {
    const base = catalogueTest();
    base.cours = base.cours.map((c) => (c.id === "C_10002" ? { ...c, credits: 6 } : c));
    const catalogue = appliquerHorairesHec(base, hec({ credits: { "10001": 3, "10002": 3 } }));
    const credits = (id: string) => catalogue.cours.find((c) => c.id === id)?.credits;
    expect([credits("C_10001"), credits("C_10002"), credits("C_20001")]).toEqual([3, 6, null]);
  });

  it("ne prévient des groupes provisoires que si un scénario en contient", () => {
    const avertit = (reponse: ReturnType<typeof recommander>) =>
      reponse.statut === "scenarios_disponibles" &&
      reponse.avertissements.some((a) => a.includes(AVERTISSEMENT_GROUPES));
    expect(avertit(recommander(catalogueTest(), [], requeteTest()))).toBe(true);
    const seulementOfficiels = appliquerHorairesHec(catalogueTest(), hec());
    const reponse = recommander(
      seulementOfficiels,
      [],
      requeteTest({ nombre_cours: { valeur: 1, imperatif: true } }),
    );
    expect(avertit(reponse)).toBe(false);
  });

  it("ne garde aucun statut d'inscription personnel dans l'extraction", () => {
    const brut = readFileSync(
      path.join(process.cwd(), "data", "raw", "hec-enligne", "complet", "cours.jsonl"),
      "utf-8",
    );
    expect(brut).not.toMatch(/Inscrit|Abandonn/);
  });
});

const chargement = chargerCatalogue();

describe.skipIf(!chargement.estDisponible)("catalogue réel avec HEC en ligne", () => {
  const catalogue = chargement.estDisponible ? chargement.catalogue : null!;

  it("publie Hiver 2027 et Été 2027 au lieu de les simuler", () => {
    for (const session of ["H2027", "E2027"])
      expect(resoudreSession(catalogue, session)?.est_horaire_simule).toBe(false);
  });

  it("donne 60701 en été le lundi et le jeudi", () => {
    const groupe = catalogue.groupes.find((g) => g.id === "E2027_60701_S01");
    expect(groupe?.seances.map((s) => s.jour_iso)).toEqual([1, 4]);
  });

  it("ne laisse plus de crédits inconnus aux cours de 2e cycle extraits", () => {
    expect(catalogue.cours.find((c) => c.code === "60619")?.credits).toBe(3);
  });
});
