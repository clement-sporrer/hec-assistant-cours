// Option dense : vecteurs précalculés hors ligne (scripts/interets/vectoriser_cours.py), produit scalaire en mémoire.
import { readFileSync } from "node:fs";
import { classerParScore, type Systeme } from "./systemes";

interface Vecteurs {
  ids: string[];
  dim: number;
  vecteurs: number[][];
}

const lire = (chemin: string): Vecteurs => JSON.parse(readFileSync(chemin, "utf-8")) as Vecteurs;

const FICHIERS_REQUETES = [
  "requetes.json",
  "requetes-validation.json",
  "requetes-hors-ia.json",
  "requetes-validation-2.json",
  "requetes-validation-3.json",
];

export function charger(dossier: string) {
  const cours = lire(`${dossier}/cours.json`);
  const parRequete = new Map<string, number[]>();
  for (const fichier of FICHIERS_REQUETES) {
    const requetes = lire(`${dossier}/${fichier}`);
    requetes.ids.forEach((id, i) =>
      parRequete.set(`${fichier}:${id}`, requetes.vecteurs[i] as number[]),
    );
  }
  return { cours, parRequete };
}

export function dense(dossier: string, idRequete: () => string): Systeme {
  const { cours, parRequete } = charger(dossier);
  return () => {
    const q = parRequete.get(idRequete());
    if (!q) throw new Error(`Aucun vecteur pour la requête ${idRequete()}`);
    const scores = new Map<string, number>();
    cours.ids.forEach((id, i) => {
      const v = cours.vecteurs[i] as number[];
      let produit = 0;
      for (let k = 0; k < q.length; k++) produit += (q[k] as number) * (v[k] as number);
      scores.set(id, produit);
    });
    return classerParScore(new Map([...scores].map(([id, s]) => [id, s + 1])));
  };
}

// Les k plus proches voisins de chaque cours (produit scalaire sur vecteurs normalisés), hors lui-même.
export function plusProchesVoisins(dossier: string, k: number): Map<string, string[]> {
  const { cours } = charger(dossier);
  const voisins = new Map<string, string[]>();
  cours.ids.forEach((id, i) => {
    const a = cours.vecteurs[i] as number[];
    const proches = cours.ids
      .map((autre, j) => ({
        autre,
        similarite:
          j === i ? -1 : a.reduce((s, x, d) => s + x * (cours.vecteurs[j]![d] as number), 0),
      }))
      .sort((x, y) => y.similarite - x.similarite || x.autre.localeCompare(y.autre))
      .slice(0, k)
      .map((v) => v.autre);
    voisins.set(id, proches);
  });
  return voisins;
}
