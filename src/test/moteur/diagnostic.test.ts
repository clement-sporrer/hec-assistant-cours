import { describe, expect, it } from "vitest";
import type { Preferences } from "@/domain/etudiant/preferences";
import type { Blocage, Reponse, Requete } from "@/domain/etudiant/recommandation";
import type { Regle } from "@/domain/direction/regles";
import { recommander } from "@/server/moteur/recommander";
import { catalogueTest, regleTest, requeteTest } from "@/test/moteur/fixture";

const LUNDI_MATIN = { jour_iso: 1, debut: "08:00", fin: "12:00", niveau: "indisponible" as const };
const EXACTEMENT = (valeur: number) => ({ nombre_cours: { valeur, imperatif: true } });

const executer = (
  preferences: Partial<Preferences> = {},
  extra: Partial<Requete> = {},
  regles: Regle[] = [],
) => recommander(catalogueTest(), regles, requeteTest(preferences, extra));

function blocages(reponse: Reponse): Blocage[] {
  if (reponse.statut !== "aucune_solution") throw new Error(`Statut inattendu : ${reponse.statut}`);
  return reponse.blocages;
}

const decisifs = (reponse: Reponse) => blocages(reponse).filter((b) => b.est_decisif);
const texte = (liste: Blocage[]) => liste.flatMap((b) => [b.cause, ...b.details]).join(" | ");

describe("diagnostic : expliquer une absence d'horaire", () => {
  it("nomme deux cours imposés qui ont toujours lieu en même temps", () => {
    const reponse = executer({ cours_imposes: ["C_10001", "C_60701"] });
    expect(texte(decisifs(reponse))).toContain(
      "10001 Cours C_10001 et 60701 Cours C_60701 ont lieu en même temps (lundi 08:30-11:30)",
    );
  });

  it("dit qu'un cours imposé tombe sur une indisponibilité, avec son horaire", () => {
    const reponse = executer({ cours_imposes: ["C_10001"], plages_interdites: [LUNDI_MATIN] });
    expect(texte(blocages(reponse))).toContain(
      "10001 Cours C_10001 tombe sur vos indisponibilités (lundi 08:30-11:30)",
    );
  });

  it("donne le nombre de cours possible et les conflits qui l'expliquent", () => {
    const [nombre] = decisifs(executer(EXACTEMENT(6)));
    expect(nombre?.cause).toBe(
      "Vous voulez exactement 6 cours, mais au plus 5 tiennent ensemble avec vos autres critères.",
    );
    expect(nombre?.details.join(" ")).toContain("ont lieu en même temps");
  });

  it("désigne la langue comme cause décisive et liste les cours écartés", () => {
    const reponse = executer({ ...EXACTEMENT(3), langues: ["en"] });
    const langue = decisifs(reponse).find((b) => b.cause.startsWith("Vous n'acceptez que"));
    expect(langue?.details).toContain("10001 Cours C_10001 (en français)");
  });

  it("donne le préalable manquant d'un cours imposé, même visé par sa variante linguistique", () => {
    const prealable = regleTest({ cours: "10002A", requis: "20712" });
    const reponse = executer({ cours_imposes: ["C_10002"] }, {}, [prealable]);
    expect(texte(decisifs(reponse))).toContain(
      "10002 Cours C_10002 : Préalable du programme : réussir 20712 Cours C_20712 avant",
    );
  });

  it("n'accuse pas une autre règle quand seul le cours imposé est retenu", () => {
    const imposee = regleTest({ cours: "10002", requis: "20712" });
    const autre = regleTest({
      id: "00000000-0000-4000-8000-000000000002",
      cours: "20004",
      requis: "20712",
    });
    const reponse = executer({ cours_imposes: ["C_10002"] }, {}, [imposee, autre]);
    const regles = blocages(reponse).find((b) => b.cause.includes("direction du programme"));
    expect(regles?.est_decisif).toBe(false);
  });

  it("liste tous les préalables manquants d'un même cours", () => {
    const premier = regleTest({ cours: "10002", requis: "20712" });
    const second = regleTest({
      id: "00000000-0000-4000-8000-000000000003",
      cours: "10002",
      requis: "20004",
    });
    const reponse = executer({ cours_imposes: ["C_10002"] }, {}, [premier, second]);
    const details = texte(decisifs(reponse));
    expect(details).toContain("réussir 20712 Cours C_20712 avant");
    expect(details).toContain("réussir 20004 Cours C_20004 avant");
  });

  it("désigne une règle du programme comme cause décisive", () => {
    const prealable = regleTest({ cours: "10002", requis: "20712" });
    const reponse = executer(EXACTEMENT(5), {}, [prealable]);
    const regles = decisifs(reponse).find((b) => b.cause.includes("direction du programme"));
    expect(regles?.details.join(" ")).toContain("Préalable du programme");
  });

  it("ne déclare aucune cause décisive quand seule la combinaison bloque", () => {
    const reponse = executer({ ...EXACTEMENT(3), nombre_obligatoires: 3, langues: ["en"] });
    expect(decisifs(reponse)).toEqual([]);
    expect(blocages(reponse).length).toBeGreaterThan(1);
  });
});

describe("diagnostic : expliquer un horaire plus court que demandé", () => {
  it("explique pourquoi il manque un cours quand le nombre n'est pas obligatoire", () => {
    const reponse = executer({ nombre_cours: { valeur: 6, imperatif: false } });
    if (reponse.statut !== "scenarios_disponibles") throw new Error("Scénarios attendus");
    expect(reponse.limites[0]?.cause).toContain("au plus 5");
  });

  it("n'ajoute aucune explication quand le nombre demandé est atteint", () => {
    const reponse = executer();
    if (reponse.statut !== "scenarios_disponibles") throw new Error("Scénarios attendus");
    expect(reponse.limites).toEqual([]);
  });
});
