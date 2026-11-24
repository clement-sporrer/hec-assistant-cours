import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Débrandage (spec du 3 nov. 2026, P0-1) : le nom de l'école ne vit que dans sa fiche (src/data/marque/ecole.ts) et dans
// les données. Aucun texte de l'interface ou du moteur ne l'écrit en dur. Les commentaires, qui décrivent la source
// des données, ne comptent pas.
const RACINE = path.resolve(__dirname, "../..");
const DOSSIERS = ["components", "routes", "lib", "hooks", "server"];
const MARQUE = /\bHEC\b|hec\.ca|Montréal/;
const COMMENTAIRE = /^\s*(\/\/|\*|\/\*)/;

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = path.join(dossier, nom);
    if (statSync(chemin).isDirectory()) return fichiers(chemin);
    return /\.(ts|tsx)$/.test(nom) ? [chemin] : [];
  });
}

describe("débrandage", () => {
  it("n'écrit le nom de l'école dans aucun texte du code", () => {
    const trouvees = DOSSIERS.flatMap((d) => fichiers(path.join(RACINE, d))).flatMap((fichier) =>
      readFileSync(fichier, "utf-8")
        .split("\n")
        .flatMap((ligne, i) =>
          MARQUE.test(ligne) && !COMMENTAIRE.test(ligne)
            ? [`${path.relative(RACINE, fichier)}:${i + 1}`]
            : [],
        ),
    );
    expect(trouvees).toEqual([]);
  });
});
