import type { Catalogue } from "@/domain/catalogue";
import { chargerDescriptions, ErreurDescriptions } from "@/server/catalogue/descriptions.server";
import { famillesDisponibles, type FamilleDisponible } from "@/server/moteur/pertinence/familles";
import { pertinencesDesInterets, type InteretsSaisis } from "@/server/moteur/pertinence/fusion";
import {
  construireIndexCours,
  type IndexCours,
} from "@/server/moteur/pertinence/lexique/index-cours";
import type { PertinenceInterets } from "@/server/moteur/pertinence/types";

// L'index des descriptions se construit à la première recherche par intérêt, puis reste en mémoire.
let index: IndexCours | null = null;

async function indexDesCours(): Promise<IndexCours> {
  index ??= construireIndexCours(await chargerDescriptions());
  return index;
}

// Le sujet libre et les familles de l'étudiant, comparés aux descriptions ; null s'il n'a rien demandé.
export async function pertinencesDeLEtudiant(
  interets: InteretsSaisis,
): Promise<PertinenceInterets | null> {
  return pertinencesDesInterets(await indexDesCours(), interets);
}

// Familles qui ont assez de cours dans ce catalogue ; aucune si les descriptions sont illisibles : mieux vaut
// ne rien proposer qu'une tuile sans effet.
export async function famillesDuCatalogue(catalogue: Catalogue): Promise<FamilleDisponible[]> {
  try {
    return famillesDisponibles(
      await indexDesCours(),
      catalogue.cours.map((c) => c.code),
    );
  } catch (erreur) {
    if (!(erreur instanceof ErreurDescriptions)) throw erreur;
    console.error(erreur.message);
    return [];
  }
}
