import type { CreditsBilan } from "@/domain/bilan";
import { SAISON_PAR_LETTRE } from "@/data/sessions";
import { SAISON_DANS_LA_PHRASE } from "@/data/libelles";

// Mise en forme seulement : la phrase d'état du tableau de bord, à partir du bilan et du plan du moteur.

const ARTICLE_SAISON: Record<string, string> = {
  automne: "l'automne",
  hiver: "l'hiver",
  ete: "l'été",
};

// « H2027 » -> « l'hiver 2027 » (pour « Préparer l'hiver 2027 »).
export function sessionAvecArticle(id: string): string {
  const saison = SAISON_PAR_LETTRE[id.charAt(0)];
  return saison ? `${ARTICLE_SAISON[saison]} ${id.slice(1)}` : id;
}

// « A2027 » -> « à l'automne 2027 ».
export function sessionDansLaPhrase(id: string): string {
  const saison = SAISON_PAR_LETTRE[id.charAt(0)];
  return saison ? `${SAISON_DANS_LA_PHRASE[saison]} ${id.slice(1)}` : id;
}

// L'activité de fin de programme nommée d'après le parcours quand on la connaît.
export function libelleActivite(parcours: string | null, credits: number): string {
  const nom = (parcours ?? "").toLowerCase();
  if (nom.includes("mémoire")) return `le mémoire (${credits} crédits)`;
  if (nom.includes("projet")) return `le projet supervisé (${credits} crédits)`;
  if (nom.includes("stage")) return `le stage (${credits} crédits)`;
  return `l'activité de fin de programme (${credits} crédits)`;
}

// Où en est l'étudiant, en une phrase.
export function phraseEtat(credits: CreditsBilan | null, parcours: string | null): string {
  if (!credits) return "Votre programme ne publie pas son total de crédits.";
  const activite = credits.reserves > 0 ? libelleActivite(parcours, credits.reserves) : null;
  if (credits.restants > 0)
    return `Il vous reste ${credits.restants} crédits de cours${activite ? ` et ${activite}` : ""}.`;
  return activite ? `Vos cours sont faits ; il reste ${activite}.` : "Votre programme est complet.";
}

// Quand les cours finissent, d'après le plan ; null tant que le plan n'est pas calculé.
export function phraseFin(
  plan: { fin_des_cours: { id: string } | null; credits_sans_cours_connus: number } | null,
): string | null {
  if (!plan) return null;
  if (plan.fin_des_cours)
    return `Fin des cours prévue ${sessionDansLaPhrase(plan.fin_des_cours.id)}.`;
  if (plan.credits_sans_cours_connus > 0)
    return `${plan.credits_sans_cours_connus} crédits restent sans cours connus de l'outil : impossible de dater la fin.`;
  return "La fin des cours dépasse l'horizon du plan.";
}
