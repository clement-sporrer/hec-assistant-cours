import { describe, expect, it } from "vitest";
import { ErreurReleve, extraireTexte } from "@/server/releve/extraire-texte.server";
import { reconnaitreCours } from "@/server/releve/reconnaitre-cours";
import { catalogueTest } from "@/test/moteur/fixture";
import { pdfDeTest } from "@/test/releve/pdf-de-test";

describe("reconnaitreCours", () => {
  it("retrouve les codes du catalogue, avec ou sans A", () => {
    const texte = "MATH 10001 Cours un A 3,0\n10002A Course two B+ 3,0";
    expect(reconnaitreCours(texte, catalogueTest())).toEqual(["C_10001", "C_10002A"]);
  });

  it("rattache une version anglaise absente du catalogue à sa version française", () => {
    expect(reconnaitreCours("10001A Course one A 3,0", catalogueTest())).toEqual(["C_10001"]);
  });

  it("ignore les nombres qui ne sont pas des cours du catalogue", () => {
    const texte = "Matricule 11234567 Code postal 30001X Session 20261 99999";
    expect(reconnaitreCours(texte, catalogueTest())).toEqual([]);
  });

  it("ignore les activités de recherche, qui ne se cochent pas", () => {
    expect(reconnaitreCours("40001 Mémoire", catalogueTest())).toEqual([]);
  });

  it("ne compte pas un cours échoué, mais compte un cours en cours", () => {
    const texte = "MATH 10001 Cours un 3.0 E 0.0\nMATH 20001 Option 3.0 **";
    expect(reconnaitreCours(texte, catalogueTest())).toEqual(["C_20001"]);
  });

  it("compte un cours échoué puis réussi à une session suivante", () => {
    const texte = "MATH 10001 Cours un 3.0 E 0.0\nMATH 10001 Cours un 3.0 B+ 3.3";
    expect(reconnaitreCours(texte, catalogueTest())).toEqual(["C_10001"]);
  });
});

describe("extraireTexte", () => {
  it("lit le texte d'un PDF", async () => {
    const texte = await extraireTexte(
      pdfDeTest(["Releve de notes", "10001 Cours un A", "20001 Option B"]),
    );
    expect(reconnaitreCours(texte, catalogueTest())).toEqual(["C_10001", "C_20001"]);
  });

  it("garde une ligne par cours, pour écarter un échec lu dans un PDF", async () => {
    const texte = await extraireTexte(
      pdfDeTest(["Releve de notes", "MATH 10001 Cours un 3.0 E 0.0", "MATH 20001 Option 3.0 A"]),
    );
    expect(reconnaitreCours(texte, catalogueTest())).toEqual(["C_20001"]);
  });

  it("refuse un fichier qui n'est pas un PDF", async () => {
    await expect(extraireTexte(new TextEncoder().encode("bonjour"))).rejects.toThrow(ErreurReleve);
  });

  it("refuse un PDF sans texte", async () => {
    await expect(extraireTexte(pdfDeTest([]))).rejects.toThrow("ne contient pas de texte");
  });
});
