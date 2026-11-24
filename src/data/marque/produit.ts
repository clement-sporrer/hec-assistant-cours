import { ECOLE } from "@/data/marque/ecole";

// Le produit porte son propre nom, jamais celui de l'école (spec du 3 nov. 2026, décision D1).
export const NOM_PRODUIT = "Credo";
export const ACCROCHE = "Vos cours, dans le bon ordre.";
export const MENTION_SOURCE = `Outil indépendant, non affilié à ${ECOLE.nom}. Données publiques de ${ECOLE.source}, relevées le ${ECOLE.date_releve}.`;
