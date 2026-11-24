import { describe, expect, it } from "vitest";
import type { CoursPropose, Scenario } from "@/domain/etudiant/recommandation";
import { THEMES } from "@/data/marque/themes";
import { horaireEnSvg } from "@/lib/affichage/image-horaire";
import { lienDuCanal, texteDuPartage } from "@/lib/fichiers/partage";

const cours = (code: string, titre: string, jour_iso: number): CoursPropose => ({
  id: `C_${code}`,
  code,
  titre,
  credits: 3,
  categorie: "obligatoire",
  langue: "fr",
  groupe: "J01",
  groupe_id: `G_${code}`,
  lieu: null,
  seances: [{ jour_iso, debut: "08:30", fin: "11:30" }],
  groupes: [],
  raisons: [],
  remarques: [],
  alerte_report: null,
});

const SCENARIO: Scenario = {
  rang: 1,
  score: 0,
  cours: [cours("60600", "Data mining & <analyse>", 1), cours("60602", "Analyse", 3)],
  credits_total: 6,
  credits_par_bloc: {},
};
const LIEN = "https://credo.test";

describe("image de l'horaire", () => {
  const svg = horaireEnSvg(SCENARIO, "hiver 2027", LIEN);

  it("montre la session, chaque cours et le lien de l'outil", () => {
    expect(svg).toContain("Mon horaire, hiver 2027");
    expect(svg).toContain("60600");
    expect(svg).toContain("60602");
    expect(svg).toContain(LIEN);
  });

  it("donne au cours offert une seule saison la même couleur dans la grille et la légende", () => {
    const rare = { ...cours("60105", "Rare", 4), alerte_report: "Offert seulement à l'hiver" };
    const image = horaireEnSvg({ ...SCENARIO, cours: [rare] }, "hiver 2027", LIEN);
    expect(image.match(/fill="#f6c453"/g)).toHaveLength(2);
  });

  it("prend la couleur de l'école : le bandeau suit le thème, plus le marine", () => {
    const image = horaireEnSvg(SCENARIO, "hiver 2027", LIEN, THEMES.bordeaux);
    expect(image).toContain(`fill="${THEMES.bordeaux.primary}"`);
    expect(image).not.toContain(THEMES.marine.primary);
  });

  it("garde le marine sans thème demandé", () => {
    expect(svg).toContain(`fill="${THEMES.marine.primary}"`);
  });

  it("échappe les titres : un titre ne casse pas l'image", () => {
    expect(svg).toContain("Data mining &amp; &lt;analyse&gt;");
    expect(svg).not.toContain("<analyse>");
  });

  it("dessine un bloc par séance", () => {
    expect(svg.match(/<rect x=/g)).toHaveLength(2);
  });
});

describe("message et liens de partage", () => {
  const message = texteDuPartage(SCENARIO, "hiver 2027", LIEN);

  it("nomme les cours et renvoie vers l'outil", () => {
    expect(message).toContain("60600, 60602");
    expect(message).toContain(LIEN);
  });

  it("écrit le message dans chaque lien d'envoi", () => {
    const encode = encodeURIComponent(message);
    expect(lienDuCanal("whatsapp", "Titre", message)).toBe(`https://wa.me/?text=${encode}`);
    expect(lienDuCanal("courriel", "Titre", message)).toBe(`mailto:?subject=Titre&body=${encode}`);
    expect(lienDuCanal("gmail", "Titre", message)).toContain(`body=${encode}`);
  });
});
