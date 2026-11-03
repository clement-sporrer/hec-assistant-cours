import { describe, expect, it } from "vitest";
import { preferencesInitiales } from "@/domain/preferences";
import type { PlanDemande } from "@/domain/plan";
import {
  NOTE_REPORTS_NON_CALCULES,
  planifier,
  planifierAvecReports,
} from "@/server/moteur/plan/planifier";
import { sessionsFutures } from "@/server/moteur/plan/sessions-futures";
import { catalogueTest, profilTest, regleTest } from "@/test/moteur/fixture";

const demande = (extra: Partial<PlanDemande> = {}): PlanDemande => ({
  profil: profilTest(),
  preferences: { ...preferencesInitiales(), nombre_cours: { valeur: 2, imperatif: false } },
  session_depart: "H2027",
  est_ete_inclus: false,
  ...extra,
});

describe("sessions à venir", () => {
  it("saute l'été quand l'étudiant n'y suit pas de cours", () => {
    expect(sessionsFutures("H2027", 4, false)).toEqual(["H2027", "A2027", "H2028", "A2028"]);
  });

  it("garde l'été quand l'étudiant y suit des cours", () => {
    expect(sessionsFutures("H2027", 4, true)).toEqual(["H2027", "E2027", "A2027", "H2028"]);
  });

  it("garde la session de départ, même en été", () => {
    expect(sessionsFutures("E2027", 2, false)).toEqual(["E2027", "A2027"]);
  });
});

describe("plan jusqu'à la fin des cours", () => {
  it("ne planifie jamais deux fois le même cours, ni ses deux langues", () => {
    const plan = planifier(catalogueTest(), [], demande());
    const codes = plan.sessions.flatMap((s) => s.cours.map((c) => c.code.replace(/A$/, "")));
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("place un cours après son préalable", () => {
    const regle = regleTest({ cours: "60701", requis: "10001" });
    const plan = planifier(catalogueTest(), [regle], demande());
    const rang = (code: string) =>
      plan.sessions.findIndex((s) => s.cours.some((c) => c.code === code));
    expect(rang("10001")).toBeGreaterThanOrEqual(0);
    expect(rang("60701")).toBeGreaterThan(rang("10001"));
  });

  it("donne la dernière session de cours quand tout est placé", () => {
    // Programme hors IA sans total publié : la fin, c'est le dernier cours connu.
    const profil = profilTest({ programme: "programme-test", cheminement: null });
    const plan = planifier(catalogueTest(), [], demande({ profil }));
    const derniere = plan.sessions.filter((s) => s.cours.length > 0).at(-1);
    expect(plan.fin_des_cours?.id).toBe(derniere?.id);
  });

  it("ne dit pas fini quand des crédits restent sans cours connus", () => {
    // La M. Sc. exige 45 crédits ; le catalogue de test n'en offre pas autant.
    const plan = planifier(catalogueTest(), [], demande());
    expect(plan.fin_des_cours).toBeNull();
    expect(plan.credits_sans_cours_connus).toBeGreaterThan(0);
  });

  it("dit que l'horaire d'une session non publiée est repris d'une autre", () => {
    const plan = planifier(catalogueTest(), [], demande());
    expect(plan.sessions[0]?.est_horaire_simule).toBe(true);
    expect(plan.hypotheses.length).toBeGreaterThan(0);
  });

  it("chiffre le report de chaque cours de la première session", () => {
    const plan = planifierAvecReports(catalogueTest(), [], demande());
    expect(plan.reports.map((r) => r.code).sort()).toEqual(
      plan.sessions[0]!.cours.map((c) => c.code).sort(),
    );
    for (const report of plan.reports)
      expect(report.sessions_de_plus === null || report.sessions_de_plus >= 0).toBe(true);
  });

  it("renonce aux reports quand le plan est trop long à calculer, et le dit", () => {
    let horloge = 0;
    const lente = () => (horloge += 10_000);
    const plan = planifierAvecReports(catalogueTest(), [], demande(), lente);
    expect(plan.reports).toEqual([]);
    expect(plan.hypotheses).toContain(NOTE_REPORTS_NON_CALCULES);
  });

  it("ne planifie rien quand le dossier est déjà complet", () => {
    const tout = catalogueTest().cours.map((c) => c.id);
    const plan = planifier(
      catalogueTest(),
      [],
      demande({ profil: profilTest({ cours_reussis: tout }) }),
    );
    expect(plan.sessions).toEqual([]);
  });
});
