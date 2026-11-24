import { describe, expect, it } from "vitest";
import { contientEnveloppe, decouperConseils, nettoyerCourriel } from "@/lib/texte/conseils-texte";

const COURRIEL = `Bonjour,

La période d'inscription arrive à grand pas.
https://lbelzile.bitbucket.io/ia.html#cheminement-type

Vous devriez suivre les cours dans l'ordre suivant:
MATH 60619 Analyse et inférence statistique (SAS) - 1 seule section à l'hiver
MATH 60602 Analyse multidimensionnelle appliquée (R)
Il est fortement déconseillé de faire les trois le même trimestre.

Léo

bande Marque employeur – HEC Montréal
Léo Belzile, Ph.D.
Professeur agrégé
Département de sciences de la décision
514 340-6839`;

describe("nettoyerCourriel", () => {
  it("retire la salutation, la signature et le nom qui la précède", () => {
    const propre = nettoyerCourriel(COURRIEL);
    expect(propre.startsWith("La période d'inscription")).toBe(true);
    expect(propre.endsWith("le même trimestre.")).toBe(true);
    expect(propre).not.toMatch(/Léo|Marque employeur|514/);
  });

  it("laisse intact un texte sans enveloppe", () => {
    const texte = "Prenez MATH 60619 d'abord.\n\nPuis MATH 60602.";
    expect(nettoyerCourriel(texte)).toBe(texte);
    expect(contientEnveloppe(texte)).toBe(false);
  });

  it("garde une dernière ligne courte quand aucune signature n'est reconnue", () => {
    expect(nettoyerCourriel("Inscrivez-vous tôt.\n\nBonne session")).toBe(
      "Inscrivez-vous tôt.\n\nBonne session",
    );
  });

  it("ne prend pas le mot « professeurs » d'une phrase pour une signature", () => {
    const texte = "Les professeurs conseillent de suivre MATH 60619 en premier.";
    expect(nettoyerCourriel(texte)).toBe(texte);
  });

  it("est idempotent", () => {
    const une = nettoyerCourriel(COURRIEL);
    expect(nettoyerCourriel(une)).toBe(une);
    expect(contientEnveloppe(COURRIEL)).toBe(true);
  });
});

describe("decouperConseils", () => {
  const blocs = decouperConseils(nettoyerCourriel(COURRIEL));

  it("regroupe les lignes qui commencent par un cours en une liste", () => {
    const liste = blocs.find((b) => b.genre === "liste");
    expect(liste?.genre === "liste" && liste.elements).toHaveLength(2);
  });

  it("met un cours en évidence au début d'un élément de liste", () => {
    const liste = blocs.find((b) => b.genre === "liste");
    const premier = liste?.genre === "liste" ? liste.elements[0]![0] : undefined;
    expect(premier).toEqual({ genre: "cours", texte: "MATH 60619" });
  });

  it("reconnaît un lien et n'y inclut pas la ponctuation finale", () => {
    const [segment] = decouperConseils("Voir https://hec.ca/ia, puis revenez.");
    const lien =
      segment?.genre === "paragraphe" ? segment.segments.find((s) => s.genre === "lien") : null;
    expect(lien).toEqual({ genre: "lien", texte: "https://hec.ca/ia", url: "https://hec.ca/ia" });
  });

  it("reconnaît un cours au milieu d'une phrase", () => {
    const [segment] = decouperConseils("Le cours TECH 60771 est conseillé.");
    const cours =
      segment?.genre === "paragraphe" ? segment.segments.filter((s) => s.genre === "cours") : [];
    expect(cours).toEqual([{ genre: "cours", texte: "TECH 60771" }]);
  });

  it("garde chaque ligne non vide comme paragraphe séparé", () => {
    expect(blocs.filter((b) => b.genre === "paragraphe").length).toBeGreaterThanOrEqual(4);
  });

  it("ne produit rien pour un texte vide", () => {
    expect(decouperConseils("  \n\n ")).toEqual([]);
  });
});
