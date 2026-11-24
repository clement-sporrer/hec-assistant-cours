import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Intégrité du référentiel relié (scripts/collecte/relier_hec.py) : chaque lien programme ↔ cours existe dans les deux sens.
const FICHIER = path.join(process.cwd(), "data", "clean", "referentiel-hec.json");

interface Appartenance {
  programme: string;
  parcours: string | null;
  bloc: string | null;
  sous_bloc: string | null;
}
interface CoursReferentiel {
  code_complet: string;
  variante_de: string | null;
  programmes: Appartenance[];
  sessions: Record<string, { statut: string | null }[]>;
}
interface Referentiel {
  programmes: { id: string; type: string | null; parcours: string[]; cours: string[] }[];
  cours: CoursReferentiel[];
}

describe.skipIf(!existsSync(FICHIER))("référentiel HEC relié", () => {
  const ref = JSON.parse(readFileSync(FICHIER, "utf-8")) as Referentiel;
  const cours = new Map(ref.cours.map((c) => [c.code_complet, c]));
  const programme = (id: string) => ref.programmes.find((p) => p.id === id)!;
  const blocs = (code: string, id: string) =>
    cours
      .get(code)!
      .programmes.filter((a) => a.programme === id)
      .map((a) => [a.parcours, a.bloc]);

  it("relie chaque cours d'un programme au programme, dans les deux sens", () => {
    for (const p of ref.programmes)
      for (const code of p.cours)
        expect(cours.get(code)?.programmes.map((a) => a.programme)).toContain(p.id);
  });

  it("donne un type à chaque programme", () => {
    expect(ref.programmes.filter((p) => p.type === null).map((p) => p.id)).toEqual([]);
  });

  it("range 60619 dans les obligatoires des deux cheminements de la M. Sc. IA", () => {
    expect(blocs("MATH 60619", "maitrise-intelligence-affaires")).toEqual([
      ["Mémoire", "6 cours obligatoires (18 crédits)"],
      ["Projet supervisé", "6 cours obligatoires (18 crédits)"],
    ]);
  });

  it("ne confond pas un bloc du D.E.S.S. avec un parcours", () => {
    expect(programme("dess-gestion-intelligence-affaires").parcours).toEqual([]);
    expect(blocs("MATH 60619", "dess-gestion-intelligence-affaires")).toEqual([
      [null, "5 cours obligatoires (15 crédits)"],
    ]);
  });

  it("rattache une version anglaise aux programmes de sa version française", () => {
    const anglais = cours.get("MATH 60629A");
    expect(anglais?.variante_de).toBe("MATH 60629");
    expect(anglais?.programmes.map((a) => a.programme)).toContain("maitrise-intelligence-affaires");
  });

  it("ne garde aucun statut d'inscription personnel", () => {
    const statuts = ref.cours.flatMap((c) =>
      Object.values(c.sessions)
        .flat()
        .map((g) => g.statut),
    );
    expect(
      statuts.filter((s) => s !== null && !["ouvert", "liste_attente", "ferme"].includes(s)),
    ).toEqual([]);
  });
});
