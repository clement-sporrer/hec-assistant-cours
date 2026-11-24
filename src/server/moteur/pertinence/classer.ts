import { scorerBm25 } from "@/server/moteur/pertinence/lexique/bm25";
import { termesDeRequete } from "@/server/moteur/pertinence/lexique/expansion";
import { meilleurExtrait, termesCommuns } from "@/server/moteur/pertinence/explication";
import { SEUIL_PERTINENCE } from "@/server/moteur/pertinence/lecture";
import type { IndexCours } from "@/server/moteur/pertinence/lexique/index-cours";
import type {
  OriginePertinence,
  PertinenceCours,
  PertinenceInterets,
} from "@/server/moteur/pertinence/types";

// Classe les cours publiés selon un sujet écrit librement. Même sujet, même index : même résultat.
// Ne filtre rien : le moteur s'en sert pour départager, jamais pour écarter.
export interface OptionsClassement {
  // Faux : on ne calcule ni mots communs ni phrase d'extrait (mesures d'ordre, comptes de cours).
  avecExplications?: boolean;
}

// Proximité de chaque cours à une requête, rapportée au meilleur cours du corpus ; au moins `seuilMin`, sinon écarté
// de la liste (le cours reste proposable, il ne gagne simplement rien).
export function proximites(
  index: IndexCours,
  requete: string,
  origine: OriginePertinence,
  { avecExplications = true }: OptionsClassement = {},
  seuilMin = 0,
): Map<string, PertinenceCours> {
  const sujet = requete.trim();
  const scores =
    sujet === "" ? new Map<string, number>() : scorerBm25(index.bm25, termesDeRequete(sujet));
  const meilleur = Math.max(0, ...scores.values());
  const parCode = new Map<string, PertinenceCours>();
  if (meilleur > 0)
    for (const [code, score] of scores) {
      const fiche = index.fiches.get(code);
      if (!fiche) continue;
      const proximite = score / meilleur;
      if (proximite < seuilMin) continue;
      // L'explication coûte plus que le score : seuls les cours qui dépasseront le seuil en ont besoin, et les mesures
      // d'ordre s'en passent.
      if (!avecExplications || proximite < SEUIL_PERTINENCE) {
        parCode.set(code, { score: proximite, termes: [], extrait: null, origine });
        continue;
      }
      parCode.set(code, {
        score: proximite,
        termes: termesCommuns(sujet, `${fiche.titre ?? ""} ${fiche.description}`),
        extrait: meilleurExtrait(sujet, fiche.description),
        origine,
      });
    }
  return parCode;
}

export function classerParInteret(
  index: IndexCours,
  texte: string,
  options: OptionsClassement = {},
): PertinenceInterets {
  const sujet = texte.trim();
  const parCode = proximites(index, sujet, { type: "sujet", libelle: sujet }, options);
  return { sujet, familles: [], parCode, codesDecrits: new Set(index.fiches.keys()) };
}

// Cours dans l'ordre de pertinence (égalités départagées par numéro) : sert aux mesures et aux tests.
export const ordreDePertinence = (pertinences: PertinenceInterets): string[] =>
  [...pertinences.parCode.entries()]
    .sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0]))
    .map(([code]) => code);
