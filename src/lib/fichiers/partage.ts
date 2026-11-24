import type { Scenario } from "@/domain/etudiant/recommandation";
import { NOM_PRODUIT } from "@/data/marque/produit";

// Ce qu'on envoie avec l'image : une phrase, les codes des cours, le lien de l'outil. Mise en forme seulement.

export const CANAUX = ["whatsapp", "courriel", "gmail"] as const;
type Canal = (typeof CANAUX)[number];

export const LIBELLE_CANAL: Record<Canal, string> = {
  whatsapp: "WhatsApp",
  courriel: "Courriel",
  gmail: "Gmail",
};

export const titreDuPartage = (libelleSession: string) => `Mon horaire, ${libelleSession}`;

export function texteDuPartage(scenario: Scenario, libelleSession: string, lien: string): string {
  const codes = scenario.cours.map((c) => c.code).join(", ");
  return `${titreDuPartage(libelleSession)} : ${codes}. Fait avec ${NOM_PRODUIT}, composez le vôtre : ${lien}`;
}

// Liens d'envoi sans compte ni clé : ils ouvrent l'application de l'étudiant, message déjà écrit.
// L'image ne passe pas par un lien : elle se joint depuis le téléchargement ou le presse-papiers.
export function lienDuCanal(canal: Canal, titre: string, message: string): string {
  const sujet = encodeURIComponent(titre);
  const corps = encodeURIComponent(message);
  if (canal === "whatsapp") return `https://wa.me/?text=${corps}`;
  if (canal === "gmail") return `https://mail.google.com/mail/?view=cm&su=${sujet}&body=${corps}`;
  return `mailto:?subject=${sujet}&body=${corps}`;
}
