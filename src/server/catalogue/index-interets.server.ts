import { chargerDescriptions } from "@/server/catalogue/descriptions.server";
import { classerParInteret } from "@/server/moteur/pertinence/classer";
import { construireIndexCours, type IndexCours } from "@/server/moteur/pertinence/index-cours";
import type { PertinenceInterets } from "@/server/moteur/pertinence/types";

// L'index des descriptions se construit à la première recherche par sujet, puis reste en mémoire.
let index: IndexCours | null = null;

export async function pertinencesDuSujet(texte: string): Promise<PertinenceInterets> {
  index ??= construireIndexCours(await chargerDescriptions());
  return classerParInteret(index, texte);
}
